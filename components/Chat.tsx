'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { About, BadgeTag, Contains, Dish } from './Bits';
import { COOKED, DISHES, MAX_ABOUT, MAX_TEXT, ROLES, STORAGE, TOPICS, ago, available, canReach, clock, givenBy, isLive, isStaff, meals, peopleFor, promised, short, stageOf, talkOf, talkTitle } from '@/lib/rules';
import { askFood, claimFood, markSeen, planFood, removePost, reportPost, reportTalk, say, sendGift, sendTalk, sendText, useBela, type NewFood } from '@/lib/store';
import type { DB, Post, Storage, Topic } from '@/lib/types';

const Step = ({ value, by, max, onChange }: { value: number; by: number; max: number; onChange: (n: number) => void }) => <div className="step" role="group" aria-label="Number of meals">
  <button type="button" onClick={() => onChange(Math.max(1, value - by))} aria-label="Fewer meals">−</button><output className="num">{value}</output><button type="button" onClick={() => onChange(Math.min(max, value === 1 && by > 1 ? by : value + by))} aria-label="More meals">+</button></div>;

/** The food inside a gift message, with the button that receives it. */
function Gift({ post, close }: { post: Post; close: () => void }) {
  const { db, user, now } = useBela(), [want, setWant] = useState(10), f = db?.foods.find(x => x.id === post.foodId);
  if (!db || !f) return null;
  const from = db.users.find(u => u.id === f.donorId)!, n = available(db, f), s = stageOf(db, f, now), open = s === 'give', qty = Math.min(want, n);
  const mine = user && db.claims.filter(c => c.foodId === f.id && c.userId === user.id && c.status !== 'cancelled').at(-1), to = post.forId && db.users.find(u => u.id === db.posts.find(p => p.id === post.forId)?.userId);
  const why = !open || !user || mine ? '' : user.role !== 'shelter' ? '' : !user.verified ? 'A moderator is checking your shelter first.' : !canReach(f, from.area, user.area, now) ? `Too far to reach ${user.area} in time.` : '';
  return <div className="gift">
    <Dish art={f.art} />
    <div><b>{f.name}</b><p>{open ? <><span className="is-give">{n} of {f.total} left</span>, good for {short(f.safeAt - now)}</> : s === 'gone' ? 'Every meal has a home.' : 'This gift has ended.'}</p>{to && <p>For {to.name}{open && ', and the rest for anyone'}</p>}</div>
    {open && <div className="full"><About food={f} /></div>}
    {mine ? <p className="full"><b>{mine.status === 'delivered' ? `${meals(mine.qty)} received.` : mine.status === 'rejected' ? 'The volunteer refused this food.' : `${meals(mine.qty)} coming to you.`}</b> <Link className="link" href="/my" onClick={close}>My requests</Link></p>
      : why ? <p className="full"><b>{why}</b></p>
      : open && user?.role === 'shelter' ? <div className="full acts"><Step value={qty} by={5} max={n} onChange={setWant} /><button className="btn good" onClick={() => { if (!claimFood(f.id, qty)) say(`${meals(qty)} on the way to you. We are looking for a volunteer.`); }}>Receive {qty}</button></div> : null}
  </div>;
}

function Need({ post, onGift }: { post: Post; onGift: () => void }) {
  const { db, user } = useBela(); if (!db) return null;
  const got = Math.min(promised(db, post), post.need), done = got >= post.need;
  return <div className="need"><b>{meals(post.need)} needed</b><div className="next"><i style={{ width: `${got / post.need * 100}%` }} /></div><p>{done ? 'All covered. Thank you!' : got ? `${got} on the way, ${post.need - got} still needed` : 'Nobody has answered yet'}</p>{!done && user?.role === 'donor' && <button className="btn good small" onClick={onGift}>Gift food for them</button>}</div>;
}

function GiftForm({ forId, back }: { forId: string | null; back: (sent: boolean) => void }) {
  const { db, now } = useBela(), need = db?.posts.find(p => p.id === forId), to = need && db!.users.find(u => u.id === need.userId);
  const [v, setV] = useState<NewFood>({ name: 'Biryani', about: DISHES[0][2], has: null, art: 'biryani', total: need ? need.need - promised(db!, need) : 20, cookedAgo: 30, storage: 'hot', mode: 'give', price: 0, was: 0 });
  if (!db) return null;
  const put = (p: Partial<NewFood>) => setV(o => ({ ...o, ...p })), plan = planFood(v, db.settings, now);
  return <form className="giftform" onSubmit={e => { e.preventDefault(); if (!sendGift(v, forId)) { say(to ? `Thank you. ${to.name} can see your gift.` : 'Your gift is in the chat.'); back(true); } }}>
    <h3>{to ? `A gift for ${to.name}` : 'Gift food'}</h3>
    <fieldset><legend>What is it?</legend><div className="foods">{DISHES.map(([art, name, about]) => <label className="pick" key={art}><input type="radio" name="chat-art" checked={v.art === art} onChange={() => put({ art, name, about, has: null })} /><span><Dish art={art} />{name}</span></label>)}</div></fieldset>
    <label className="field"><span>Describe it</span><input className="input" value={v.about} maxLength={MAX_ABOUT} onChange={e => put({ about: e.target.value })} /></label>
    <fieldset><legend>What is in it?</legend><Contains value={v.has} onChange={has => put({ has })} /></fieldset>
    <div className="line2"><span>How many meals?</span><Step value={v.total} by={5} max={1000} onChange={total => put({ total })} /></div>
    <label className="line2"><span>Cooked</span><select className="input" value={v.cookedAgo} onChange={e => put({ cookedAgo: +e.target.value })}>{COOKED.map(([m, t]) => <option key={m} value={m}>{t}</option>)}</select></label>
    <label className="line2"><span>Kept</span><select className="input" value={v.storage} onChange={e => put({ storage: e.target.value as Storage })}>{(Object.keys(STORAGE) as Storage[]).map(k => <option key={k} value={k}>{STORAGE[k]}</option>)}</select></label>
    <p className={plan.errors.time ? 'err' : 'soft'} aria-live="polite">{plan.errors.time || `Good until ${clock(plan.safeAt)}.`}</p>
    <div className="acts"><button className="btn good" disabled={!!plan.errors.time}>Gift {meals(v.total)}</button><button type="button" className="btn plain" onClick={() => back(false)}>Back</button></div>
  </form>;
}

type Side = { view: 'list' } | { view: 'who'; post: Post } | { view: 'talk'; postId: string; to: string; back: Side | null };

/** Everyone this person is talking to privately, newest first. */
function Talks({ open }: { open: (postId: string, to: string) => void }) {
  const { db, user, now, seen } = useBela(); if (!db || !user) return null;
  const mine = db.talks.filter(t => t.people.includes(user.id)).sort((a, b) => b.lines.at(-1)!.at - a.lines.at(-1)!.at);
  return <div className="talk"><h3>My talks</h3>{mine.length ? <ul className="who-list">{mine.map(t => { const to = db.users.find(u => u.id === t.people.find(id => id !== user.id))!, last = t.lines.at(-1)!, n = newLines(t, seen, user.id); return <li key={t.id}><button onClick={() => open(t.postId, to.id)}><b>{to.name}</b>{n > 0 && <i aria-label={`${n} new`}>{n}</i>}<span>About {talkTitle(db, db.posts.find(p => p.id === t.postId))}, {ago(now - last.at)}</span><span className="last">{last.userId === user.id && 'You: '}{last.text}</span></button></li>; })}</ul> : <p className="about">No private talks yet. Choose Talk privately under any message.</p>}</div>;
}

/** Shown when a message connects this person to more than one other person. */
function Who({ post, open, back }: { post: Post; open: (to: string) => void; back: () => void }) {
  const { db, user } = useBela(); if (!db || !user) return null;
  return <div className="talk"><h3>Who do you want to talk to?</h3><p className="about">About {talkTitle(db, post)}</p><ul className="who-list">{peopleFor(db, post, user).map(p => { const u = db.users.find(x => x.id === p.id)!; return <li key={p.id}><button onClick={() => open(p.id)}><b>{u.name}</b><span>{p.why}</span></button></li>; })}</ul><button className="btn plain" onClick={back}>Back</button></div>;
}

function Private({ postId, to, back }: { postId: string; to: string; back: () => void }) {
  const { db, user, now } = useBela(), [text, setText] = useState(''), end = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null);
  const t = db && user ? talkOf(db, postId, user.id, to) : undefined, n = t?.lines.length ?? 0, id = t?.id;
  useEffect(() => { end.current?.scrollTo(0, end.current.scrollHeight); if (id) markSeen(`talk-${id}`, n); }, [id, n]);
  useEffect(() => { if (matchMedia('(min-width: 961px)').matches) box.current?.focus({ preventScroll: true }); }, []);
  if (!db || !user) return null;
  const you = db.users.find(u => u.id === to)!, post = db.posts.find(p => p.id === postId), food = post?.foodId ? db.foods.find(f => f.id === post.foodId) : null;
  return <>
    <div className="with"><button className="back" onClick={back} aria-label="Back">‹</button><div><b>{you.name}</b><p>{ROLES[you.role].name}, {you.area}</p></div>{t && (t.reportedBy.includes(user.id) ? <span>Reported</span> : <button className="link" onClick={() => reportTalk(t.id)}>Report</button>)}</div>
    <div className="talk" ref={end} role="log" aria-label={`Private talk with ${you.name}`} tabIndex={0}>
      <div className="topic-of">{food && <Dish art={food.art} />}<p>About <b>{talkTitle(db, post)}</b></p></div>
      <p className="about">Only you two can read this. A moderator can read it if one of you reports it.</p>
      {t?.lines.map((l, i) => <article key={i} className={l.userId === user.id ? 'msg me' : 'msg'}><div className="says"><p>{l.text}</p></div><p className="tools"><span>{ago(now - l.at)}</span></p></article>)}
    </div>
    <footer>{t?.closed ? <p>A moderator closed this talk.</p> : user.suspended ? <p>This account is paused. Contact a moderator.</p> : <form onSubmit={e => { e.preventDefault(); if (text.trim() && !sendTalk(postId, to, text)) setText(''); }}><input ref={box} className="input" value={text} maxLength={MAX_TEXT} onChange={e => setText(e.target.value)} placeholder={`Write to ${you.name}`} aria-label={`Message to ${you.name}`} autoComplete="off" /><button className="btn" disabled={!text.trim()}>Send</button></form>}</footer>
  </>;
}

export default function Chat({ close }: { close: () => void }) {
  const { db, user, now, seen } = useBela(), [topic, setTopic] = useState<Topic>('gifts'), [text, setText] = useState(''), [ask, setAsk] = useState(0), [gift, setGift] = useState<{ forId: string | null } | null>(null), [side, setSide] = useState<Side | null>(null);
  const list = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null), posts = db?.posts.filter(p => p.topic === topic) ?? [], count = posts.length;
  useEffect(() => { x.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (gift || side) return; list.current?.scrollTo(0, list.current.scrollHeight); markSeen(topic, count); }, [topic, count, gift, side, user?.id]);
  useEffect(() => { setSide(null); setGift(null); }, [user?.id]);
  if (!db) return null;
  const here = TOPICS.find(t => t.id === topic)!, shown = posts.filter(p => !p.removed), waiting = db.claims.filter(c => c.status === 'requested' && db.foods.find(f => f.id === c.foodId)!.safeAt > now).length, h = db.settings.hours;
  const go = (t: Topic) => { setTopic(t); setGift(null); setSide(null); setAsk(0); };
  const talkAbout = (p: Post) => { const who = peopleFor(db, p, user!); setSide(who.length === 1 ? { view: 'talk', postId: p.id, to: who[0].id, back: null } : { view: 'who', post: p }); };
  const fresh = newTalks(db, seen, user?.id);
  const send = () => { if (ask ? !askFood(ask, text) : text.trim() && !sendText(topic, text)) { setText(''); setAsk(0); } };
  return <section className="chat" id="chat-box" role="dialog" aria-label="Adda, the community chat">
    <header><h2><span lang="bn">আড্ডা</span> Adda</h2><p>Talk, gift and receive</p>{user && <button className="mine" aria-pressed={side?.view === 'list'} onClick={() => { setGift(null); setSide({ view: 'list' }); }}>My talks{fresh > 0 && <i aria-label={`${fresh} new`}>{fresh}</i>}</button>}<button ref={x} className="close" onClick={close} aria-label="Close chat">×</button></header>
    <nav className="topics" aria-label="Topics">{TOPICS.map(t => { const n = unread(db.posts, seen, user?.id, t.id); return <button key={t.id} aria-pressed={t.id === topic && !side} onClick={() => go(t.id)}>{t.name}{n > 0 && (t.id !== topic || side) && <i aria-label={`${n} new`}>{n}</i>}</button>; })}</nav>
    {side?.view === 'list' ? <Talks open={(postId, to) => setSide({ view: 'talk', postId, to, back: side })} /> : side?.view === 'who' ? <Who post={side.post} open={to => setSide({ view: 'talk', postId: side.post.id, to, back: side })} back={() => setSide(null)} /> : side?.view === 'talk' ? <Private key={side.postId + side.to} postId={side.postId} to={side.to} back={() => setSide(side.back)} />
    : gift ? <GiftForm forId={gift.forId} back={sent => { setGift(null); if (sent) setTopic('gifts'); }} /> : <>
      <div className="talk" ref={list} role="log" aria-label={here.name} tabIndex={0}>
        <p className="about">{here.about}{topic === 'safety' && ` Hot food keeps ${h.hot} hours, the fridge ${h.chilled}, the counter ${h.counter}.`}{topic === 'rides' && waiting > 0 && <> <b>{waiting === 1 ? '1 delivery needs' : `${waiting} deliveries need`} a volunteer.</b>{user?.role === 'volunteer' && <> <Link className="link" href="/my" onClick={close}>See them</Link></>}</>}</p>
        {shown.map(p => { const by = db.users.find(u => u.id === p.userId)!, me = p.userId === user?.id; return <article key={p.id} className={me ? 'msg me' : 'msg'}>
          <p className="by"><b>{me ? 'You' : by.name}</b> <span>{ROLES[by.role].name}, {ago(now - p.at)}</span></p>
          <div className="says">{p.text && <p>{p.text}</p>}{p.foodId && <Gift post={p} close={close} />}{p.need > 0 && <Need post={p} onGift={() => setGift({ forId: p.id })} />}</div>
          <p className="tools">{by.role === 'donor' && p.foodId && <BadgeTag given={givenBy(db, by)} />}{user && !user.suspended && peopleFor(db, p, user).length > 0 && <button className="fork" onClick={() => talkAbout(p)}>Talk privately</button>}{user && !me && !isStaff(user) && (p.reports.includes(user.id) ? <span>Reported</span> : <button onClick={() => reportPost(p.id)}>Report</button>)}{((me && !p.foodId) || isStaff(user)) && <button onClick={() => { if (confirm('Remove this message?')) removePost(p.id); }}>{me ? 'Delete' : 'Remove'}</button>}</p>
        </article>; })}
        {!shown.length && <p className="about">Nothing here yet. Say the first word.</p>}
      </div>
      {!user ? <footer><Link className="btn" href="/signin" onClick={close}>Sign in to talk</Link></footer> : user.suspended ? <footer><p>This account is paused. Contact a moderator.</p></footer> : <footer>
        {topic === 'gifts' && user.role === 'donor' && <button className="btn good" onClick={() => setGift({ forId: null })}>Gift food</button>}
        {topic === 'needs' && user.role === 'shelter' && user.verified && (ask ? <div className="line2"><span>Meals needed</span><Step value={ask} by={5} max={500} onChange={setAsk} /></div> : <button className="btn good" onClick={() => setAsk(20)}>Ask for food</button>)}
        <form onSubmit={e => { e.preventDefault(); send(); }}><input className="input" value={text} maxLength={MAX_TEXT} onChange={e => setText(e.target.value)} placeholder={ask ? 'Who is it for? (optional)' : 'Write a message'} aria-label="Message" autoComplete="off" /><button className="btn" disabled={!ask && !text.trim()}>{ask ? 'Ask' : 'Send'}</button>{ask > 0 && <button type="button" className="link" onClick={() => setAsk(0)}>Cancel</button>}</form>
      </footer>}
    </>}
  </section>;
}

const newLines = (t: DB['talks'][number], seen: Record<string, number>, userId: string) => t.lines.slice(seen[`${userId}:talk-${t.id}`] ?? 0).filter(l => l.userId !== userId).length;
export const newTalks = (db: DB, seen: Record<string, number>, userId?: string) => userId ? db.talks.filter(t => t.people.includes(userId)).reduce((n, t) => n + newLines(t, seen, userId), 0) : 0;
/** New messages from other people since this person last opened the topic. */
export function unread(posts: Post[], seen: Record<string, number>, userId: string | undefined, topic?: Topic): number {
  if (!topic) return TOPICS.reduce((n, t) => n + unread(posts, seen, userId, t.id), 0);
  return posts.filter(p => p.topic === topic).slice(seen[`${userId ?? 'guest'}:${topic}`] ?? 0).filter(p => !p.removed && p.userId !== userId).length;
}
