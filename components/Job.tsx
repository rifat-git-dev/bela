'use client';
import { useState } from 'react';
import { About, CodeEntry, Dish } from './Bits';
import { STORAGE, clock, meals, ranOut, short, travelMin } from '@/lib/rules';
import { cancel, deliver, handOver, pickUp, rate, reject, takeJob, useBela } from '@/lib/store';
import type { Claim } from '@/lib/types';
import { digits, own, tr } from '@/lib/lang';

const STEPS = ['requested', 'assigned', 'picked', 'delivered'], STEP_NAMES = ['Requested', 'Volunteer found', 'On the way', 'Delivered'];

function Rate({ id }: { id: string }) {
  const [bad, setBad] = useState(false), [note, setNote] = useState('');
  return bad ? <form className="enter" onSubmit={e => { e.preventDefault(); rate(id, false, note); }}><label className="field"><span>{tr('What was wrong?')}</span><input className="input" style={{ width: 'min(340px, 78vw)', fontSize: 17, fontWeight: 400, letterSpacing: 0 }} value={note} maxLength={200} onChange={e => setNote(e.target.value)} /></label><button className="btn">{tr('Send')}</button></form>
    : <div className="acts"><span>{tr('How was the food?')}</span><button className="btn small good" onClick={() => rate(id, true)}>{tr('Good')}</button><button className="btn small plain" onClick={() => setBad(true)}>{tr('There was a problem')}</button></div>;
}

/** One order or delivery. Each person sees only their own next step. */
export default function Job({ claim: c }: { claim: Claim }) {
  const { db, user, now } = useBela(), [fresh, setFresh] = useState(false);
  if (!db || !user) return null;
  const f = db.foods.find(x => x.id === c.foodId)!, who = (id: string | null) => db.users.find(u => u.id === id), from = who(f.donorId)!, to = who(c.userId)!, v = who(c.volunteerId), late = ranOut(c, f, now);
  const mine = c.userId === user.id, kitchen = f.donorId === user.id, driver = c.volunteerId === user.id, step = STEPS.indexOf(c.status);
  const status = late ? tr('Time ran out. This food must not be served.') : { reserved: tr('Collect before {time}. Pay ৳{sum} in cash.', { time: clock(f.safeAt), sum: c.qty * c.price }), collected: tr('Collected.'), requested: tr('Looking for a volunteer.'), assigned: driver ? tr('Go to the kitchen and check the food.') : tr('{name} is going to the kitchen.', { name: own(v?.name ?? '') }), picked: driver ? tr('Take it to the shelter.') : tr('{name} is on the way.', { name: own(v?.name ?? '') }), delivered: tr('Delivered.'), rejected: tr('The volunteer refused this food because it was not good enough.'), cancelled: tr('Cancelled.') }[c.status];
  return <li className="job"><span className="thumb"><Dish art={f.art} /></span><div>
    <div className="top"><h3>{tr('{meals} of {food}', { meals: meals(c.qty), food: own(f.name) })}</h3>{['reserved', 'requested', 'assigned', 'picked'].includes(c.status) && !late && <b className="num">{tr('{time} left', { time: short(f.safeAt - now) })}</b>}</div>
    <p>{tr(kitchen ? tr('For {to}') : c.kind === 'sale' ? tr('From {from}') : tr('From {from}, to {to}'), { from: `${own(from.name)}, ${own(from.area)}`, to: `${own(to.name)}, ${own(to.area)}` })}</p>
    {!late && ['reserved', 'requested', 'assigned', 'picked'].includes(c.status) && <About food={f} />}
    <p className={late || c.status === 'rejected' ? 'err' : 'soft'}>{status}{c.status === 'requested' && user.role === 'volunteer' && ` ${tr('The trip takes about {n} minutes.', { n: travelMin(from.area, to.area) })}`}</p>
    {c.kind === 'gift' && step >= 0 && !late && <ol className="track">{STEP_NAMES.map((n, i) => <li key={n} className={i <= step ? 'on' : ''}>{tr(n)}</li>)}</ol>}
    {!late && <>
      {mine && c.status === 'reserved' && <p className="code">{tr('Show this code at the kitchen')} <b>{digits(c.pickupCode)}</b></p>}
      {mine && (c.status === 'assigned' || c.status === 'picked') && <p className="code">{tr('Give this code when it arrives')} <b>{digits(c.dropCode)}</b></p>}
      {kitchen && c.status === 'assigned' && <p className="code">{tr('Give {name} this code', { name: own(v?.name ?? '') })} <b>{digits(c.pickupCode)}</b></p>}
      {kitchen && c.status === 'reserved' && <CodeEntry label={tr('Buyer’s code')} button={tr('Hand over {meals}', { meals: meals(c.qty) })} onEnter={x => handOver(c.id, x)} />}
      {user.role === 'volunteer' && c.status === 'requested' && <div className="acts"><button className="btn" onClick={() => takeJob(c.id)}>{tr('Take this delivery')}</button></div>}
      {driver && c.status === 'assigned' && (fresh ? <CodeEntry label={tr('Kitchen’s code')} button={tr('Pick up')} onEnter={x => pickUp(c.id, x)} /> : <><p style={{ marginTop: 10 }}><b>{tr('Is the food covered, and does it look and smell fresh?')}</b> {tr('The kitchen says: {kept}.', { kept: tr(STORAGE[f.storage]).toLowerCase() })}</p><div className="acts"><button className="btn" onClick={() => setFresh(true)}>{tr('Yes, pick it up')}</button><button className="btn plain" onClick={() => { if (confirm(tr('Refuse this food? It cannot be picked up afterwards.'))) reject(c.id); }}>{tr('No, refuse it')}</button></div></>)}
      {driver && c.status === 'picked' && <CodeEntry label={tr('Shelter’s code')} button={tr('Finish delivery')} onEnter={x => deliver(c.id, x)} />}
      {mine && ['reserved', 'requested', 'assigned'].includes(c.status) && <div className="acts"><button className="link" onClick={() => cancel(c.id)}>{tr('Cancel')}</button></div>}
    </>}
    {mine && (c.status === 'collected' || c.status === 'delivered') && (c.feedback ? <p className="soft">{c.feedback.good ? tr('You said it was good.') : tr('You told us: {note}', { note: own(c.feedback.note) })}</p> : <Rate id={c.id} />)}
  </div></li>;
}
