'use client';
import { useState } from 'react';
import { About, CodeEntry, Dish } from './Bits';
import { STORAGE, clock, meals, ranOut, short, travelMin } from '@/lib/rules';
import { cancel, deliver, handOver, pickUp, rate, reject, takeJob, useBela } from '@/lib/store';
import type { Claim } from '@/lib/types';

const STEPS = ['requested', 'assigned', 'picked', 'delivered'], STEP_NAMES = ['Requested', 'Volunteer found', 'On the way', 'Delivered'];

function Rate({ id }: { id: string }) {
  const [bad, setBad] = useState(false), [note, setNote] = useState('');
  return bad ? <form className="enter" onSubmit={e => { e.preventDefault(); rate(id, false, note); }}><label className="field"><span>What was wrong?</span><input className="input" style={{ width: 'min(340px, 78vw)', fontSize: 17, fontWeight: 400, letterSpacing: 0 }} value={note} maxLength={200} onChange={e => setNote(e.target.value)} /></label><button className="btn">Send</button></form>
    : <div className="acts"><span>How was the food?</span><button className="btn small good" onClick={() => rate(id, true)}>Good</button><button className="btn small plain" onClick={() => setBad(true)}>There was a problem</button></div>;
}

/** One order or delivery. Each person sees only their own next step. */
export default function Job({ claim: c }: { claim: Claim }) {
  const { db, user, now } = useBela(), [fresh, setFresh] = useState(false);
  if (!db || !user) return null;
  const f = db.foods.find(x => x.id === c.foodId)!, who = (id: string | null) => db.users.find(u => u.id === id), from = who(f.donorId)!, to = who(c.userId)!, v = who(c.volunteerId), late = ranOut(c, f, now);
  const mine = c.userId === user.id, kitchen = f.donorId === user.id, driver = c.volunteerId === user.id, step = STEPS.indexOf(c.status);
  const status = late ? 'Time ran out. This food must not be served.' : { reserved: `Collect before ${clock(f.safeAt)}. Pay ৳${c.qty * c.price} in cash.`, collected: 'Collected.', requested: 'Looking for a volunteer.', assigned: driver ? 'Go to the kitchen and check the food.' : `${v?.name} is going to the kitchen.`, picked: driver ? 'Take it to the shelter.' : `${v?.name} is on the way.`, delivered: 'Delivered.', rejected: 'The volunteer refused this food because it was not good enough.', cancelled: 'Cancelled.' }[c.status];
  return <li className="job"><span className="thumb"><Dish art={f.art} /></span><div>
    <div className="top"><h3>{meals(c.qty)} of {f.name}</h3>{['reserved', 'requested', 'assigned', 'picked'].includes(c.status) && !late && <b className="num">{short(f.safeAt - now)} left</b>}</div>
    <p>{kitchen ? `For ${to.name}, ${to.area}` : c.kind === 'sale' ? `From ${from.name}, ${from.area}` : `From ${from.name}, ${from.area}, to ${to.name}, ${to.area}`}</p>
    {!late && ['reserved', 'requested', 'assigned', 'picked'].includes(c.status) && <About food={f} />}
    <p className={late || c.status === 'rejected' ? 'err' : 'soft'}>{status}{c.status === 'requested' && user.role === 'volunteer' && ` The trip takes about ${travelMin(from.area, to.area)} minutes.`}</p>
    {c.kind === 'gift' && step >= 0 && !late && <ol className="track">{STEP_NAMES.map((n, i) => <li key={n} className={i <= step ? 'on' : ''}>{n}</li>)}</ol>}
    {!late && <>
      {mine && c.status === 'reserved' && <p className="code">Show this code at the kitchen <b>{c.pickupCode}</b></p>}
      {mine && (c.status === 'assigned' || c.status === 'picked') && <p className="code">Give this code when it arrives <b>{c.dropCode}</b></p>}
      {kitchen && c.status === 'assigned' && <p className="code">Give {v?.name} this code <b>{c.pickupCode}</b></p>}
      {kitchen && c.status === 'reserved' && <CodeEntry label="Buyer’s code" button={`Hand over ${meals(c.qty)}`} onEnter={x => handOver(c.id, x)} />}
      {user.role === 'volunteer' && c.status === 'requested' && <div className="acts"><button className="btn" onClick={() => takeJob(c.id)}>Take this delivery</button></div>}
      {driver && c.status === 'assigned' && (fresh ? <CodeEntry label="Kitchen’s code" button="Pick up" onEnter={x => pickUp(c.id, x)} /> : <><p style={{ marginTop: 10 }}><b>Is the food covered, and does it look and smell fresh?</b> The kitchen says: {STORAGE[f.storage].toLowerCase()}.</p><div className="acts"><button className="btn" onClick={() => setFresh(true)}>Yes, pick it up</button><button className="btn plain" onClick={() => { if (confirm('Refuse this food? It cannot be picked up afterwards.')) reject(c.id); }}>No, refuse it</button></div></>)}
      {driver && c.status === 'picked' && <CodeEntry label="Shelter’s code" button="Finish delivery" onEnter={x => deliver(c.id, x)} />}
      {mine && ['reserved', 'requested', 'assigned'].includes(c.status) && <div className="acts"><button className="link" onClick={() => cancel(c.id)}>Cancel</button></div>}
    </>}
    {mine && (c.status === 'collected' || c.status === 'delivered') && (c.feedback ? <p className="soft">{c.feedback.good ? 'You said it was good.' : `You told us: ${c.feedback.note}`}</p> : <Rate id={c.id} />)}
  </div></li>;
}
