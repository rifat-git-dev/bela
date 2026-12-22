'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { About, BadgeTag, Contains, Dish, Rich } from './Bits';
import { COOKED, DISHES, MAX_ABOUT, MAX_TEXT, ROLES, STORAGE, TOPICS, ago, available, canReach, clock, givenBy, isLive, isStaff, meals, peopleFor, promised, short, stageOf, talkOf, talkTitle } from '@/lib/rules';
import { askFood, claimFood, markSeen, planFood, removePost, reportPost, reportTalk, say, sendGift, sendTalk, sendText, useBela, type NewFood } from '@/lib/store';
import type { DB, Post, Storage, Topic } from '@/lib/types';
import { digits, own, tr } from '@/lib/lang';

const Step = ({ value, by, max, onChange }: { value: number; by: number; max: number; onChange: (n: number) => void }) => <div className="step" role="group" aria-label={tr('Number of meals')}>
  <button type="button" onClick={() => onChange(Math.max(1, value - by))} aria-label={tr('Fewer meals')}>−</button><output className="num">{digits(value)}</output><button type="button" onClick={() => onChange(Math.min(max, value === 1 && by > 1 ? by : value + by))} aria-label={tr('More meals')}>+</button></div>;

/** The food inside a gift message, with the button that receives it. */
function Gift({ post, close }: { post: Post; close: () => void }) {
  const { db, user, now } = useBela(), [want, setWant] = useState(10), f = db?.foods.find(x => x.id === post.foodId);
  if (!db || !f) return null;
  const from = db.users.find(u => u.id === f.donorId)!, n = available(db, f), s = stageOf(db, f, now), open = s === 'give', qty = Math.min(want, n);
  const mine = user && db.claims.filter(c => c.foodId === f.id && c.userId === user.id && c.status !== 'cancelled').at(-1), to = post.forId && db.users.find(u => u.id === db.posts.find(p => p.id === post.forId)?.userId);
  const why = !open || !user || mine ? '' : user.role !== 'shelter' ? '' : !user.verified ? tr('A moderator is checking your shelter first.') : !canReach(f, from.area, user.area, now) ? tr('Too far to reach {area} in time.', { area: own(user.area) }) : '';
  return <div className="gift">
    <Dish art={f.art} />
    <div><b>{own(f.name)}</b><p>{open ? <><span className="is-give">{tr('{n} of {total} left', { n, total: f.total })}</span>, {tr('good for {time}', { time: short(f.safeAt - now) })}</> : s === 'gone' ? tr('Every meal has a home.') : tr('This gift has ended.')}</p>{to && <p>{tr(open ? tr('For {name}, and the rest for anyone') : tr('For {name}'), { name: own(to.name) })}</p>}</div>
    {open && <div className="full"><About food={f} /></div>}
    {mine ? <p className="full"><b>{mine.status === 'delivered' ? tr('{meals} received.', { meals: meals(mine.qty) }) : mine.status === 'rejected' ? tr('The volunteer refused this food.') : tr('{meals} coming to you.', { meals: meals(mine.qty) })}</b> <Link className="link" href="/my" onClick={close}>{tr('My requests')}</Link></p>
      : why ? <p className="full"><b>{why}</b></p>
      : open && user?.role === 'shelter' ? <div className="full acts"><Step value={qty} by={5} max={n} onChange={setWant} /><button className="btn good" onClick={() => { if (!claimFood(f.id, qty)) say(tr('{meals} requested. We are looking for a volunteer.', { meals: meals(qty) })); }}>{tr('Receive {n}', { n: qty })}</button></div> : null}
  </div>;
}

function Need({ post, onGift }: { post: Post; onGift: () => void }) {
  const { db, user } = useBela(); if (!db) return null;
  const got = Math.min(promised(db, post), post.need), done = got >= post.need;
  return <div className="need"><b>{tr('{meals} needed', { meals: meals(post.need) })}</b><div className="next"><i style={{ width: `${got / post.need * 100}%` }} /></div><p>{done ? tr('All covered. Thank you!') : got ? tr('{got} on the way, {rest} still needed', { got, rest: post.need - got }) : tr('Nobody has answered yet')}</p>{!done && user?.role === 'donor' && <button className="btn good small" onClick={onGift}>{tr('Gift food for them')}</button>}</div>;
}

function GiftForm({ forId, back }: { forId: string | null; back: (sent: boolean) => void }) {
  const { db, now } = useBela(), need = db?.posts.find(p => p.id === forId), to = need && db!.users.find(u => u.id === need.userId);
  const [v, setV] = useState<NewFood>({ name: tr('Biryani'), about: tr(DISHES[0][2]), has: null, art: 'biryani', total: need ? need.need - promised(db!, need) : 20, cookedAgo: 30, storage: 'hot', mode: 'give', price: 0, was: 0 });
  if (!db) return null;
  const put = (p: Partial<NewFood>) => setV(o => ({ ...o, ...p })), plan = planFood(v, db.settings, now);
  return <form className="giftform" onSubmit={e => { e.preventDefault(); if (!sendGift(v, forId)) { say(to ? tr('Thank you. {name} can see your gift.', { name: own(to.name) }) : tr('Your gift is in the chat.')); back(true); } }}>
    <h3>{to ? tr('A gift for {name}', { name: own(to.name) }) : tr('Gift food')}</h3>
    <fieldset><legend>{tr('What is it?')}</legend><div className="foods">{DISHES.map(([art, name, about]) => <label className="pick" key={art}><input type="radio" name="chat-art" checked={v.art === art} onChange={() => put({ art, name: tr(name), about: tr(about), has: null })} /><span><Dish art={art} />{tr(name)}</span></label>)}</div></fieldset>
    <label className="field"><span>{tr('Describe it')}</span><input className="input" value={v.about} maxLength={MAX_ABOUT} onChange={e => put({ about: e.target.value })} /></label>
    <fieldset><legend>{tr('What is in it?')}</legend><Contains value={v.has} onChange={has => put({ has })} /></fieldset>
    <div className="line2"><span>{tr('How many meals?')}</span><Step value={v.total} by={5} max={1000} onChange={total => put({ total })} /></div>
    <label className="line2"><span>{tr('Cooked')}</span><select className="input" value={v.cookedAgo} onChange={e => put({ cookedAgo: +e.target.value })}>{COOKED.map(([m, t]) => <option key={m} value={m}>{tr(t)}</option>)}</select></label>
    <label className="line2"><span>{tr('Kept')}</span><select className="input" value={v.storage} onChange={e => put({ storage: e.target.value as Storage })}>{(Object.keys(STORAGE) as Storage[]).map(k => <option key={k} value={k}>{tr(STORAGE[k])}</option>)}</select></label>
    <p className={plan.errors.time ? 'err' : 'soft'} aria-live="polite">{plan.errors.time || tr('Good until {time}.', { time: clock(plan.safeAt) })}</p>
    <div className="acts"><button className="btn good" disabled={!!plan.errors.time}>{tr('Gift {meals}', { meals: meals(v.total) })}</button><button type="button" className="btn plain" onClick={() => back(false)}>{tr('Back')}</button></div>
  </form>;
}

type Side = { view: 'list' } | { view: 'who'; post: Post } | { view: 'talk'; postId: string; to: string; back: Side | null };

/** Everyone this person is talking to privately, newest first. */
function Talks({ open }: { open: (postId: string, to: string) => void }) {
  const { db, user, now, seen } = useBela(); if (!db || !user) return null;
  const mine = db.talks.filter(t => t.people.includes(user.id)).sort((a, b) => b.lines.at(-1)!.at - a.lines.at(-1)!.at);
  return <div className="talk"><h3>{tr('My talks')}</h3>{mine.length ? <ul className="who-list">{mine.map(t => { const to = db.users.find(u => u.id === t.people.find(id => id !== user.id))!, last = t.lines.at(-1)!, n = newLines(t, seen, user.id); return <li key={t.id}><button onClick={() => open(t.postId, to.id)}><b>{own(to.name)}</b>{n > 0 && <i aria-label={tr('{n} new', { n })}>{digits(n)}</i>}<span>{tr('About {what}', { what: talkTitle(db, db.posts.find(p => p.id === t.postId)) })}, {ago(now - last.at)}</span><span className="last">{last.userId === user.id && `${tr('You')}: `}{own(last.text)}</span></button></li>; })}</ul> : <p className="about">{tr('No private talks yet. Choose Talk privately under any message.')}</p>}</div>;
}

/** Shown when a message connects this person to more than one other person. */
function Who({ post, open, back }: { post: Post; open: (to: string) => void; back: () => void }) {
  const { db, user } = useBela(); if (!db || !user) return null;
  return <div className="talk"><h3>{tr('Who do you want to talk to?')}</h3><p className="about">{tr('About {what}', { what: talkTitle(db, post) })}</p><ul className="who-list">{peopleFor(db, post, user).map(p => { const u = db.users.find(x => x.id === p.id)!; return <li key={p.id}><button onClick={() => open(p.id)}><b>{own(u.name)}</b><span>{tr(p.why)}</span></button></li>; })}</ul><button className="btn plain" onClick={back}>{tr('Back')}</button></div>;
}

function Private({ postId, to, back }: { postId: string; to: string; back: () => void }) {
  const { db, user, now } = useBela(), [text, setText] = useState(''), end = useRef<HTMLDivElement>(null), box = useRef<HTMLInputElement>(null);
  const t = db && user ? talkOf(db, postId, user.id, to) : undefined, n = t?.lines.length ?? 0, id = t?.id;
  useEffect(() => { end.current?.scrollTo(0, end.current.scrollHeight); if (id) markSeen(`talk-${id}`, n); }, [id, n]);
  useEffect(() => { if (matchMedia('(min-width: 961px)').matches) box.current?.focus({ preventScroll: true }); }, []);
  if (!db || !user) return null;
  const you = db.users.find(u => u.id === to)!, post = db.posts.find(p => p.id === postId), food = post?.foodId ? db.foods.find(f => f.id === post.foodId) : null;
  return <>
    <div className="with"><button className="back" onClick={back} aria-label={tr('Back')}>‹</button><div><b>{own(you.name)}</b><p>{tr(ROLES[you.role].name)}, {own(you.area)}</p></div>{t && (t.reportedBy.includes(user.id) ? <span>{tr('Reported')}</span> : <button className="link" onClick={() => reportTalk(t.id)}>{tr('Report')}</button>)}</div>
    <div className="talk" ref={end} role="log" aria-label={tr('Private talk with {name}', { name: own(you.name) })} tabIndex={0}>
      <div className="topic-of">{food && <Dish art={food.art} />}<p><Rich text={tr('About **{what}**', { what: talkTitle(db, post) })} /></p></div>
      <p className="about">{tr('Only you two can read this. A moderator can read it if one of you reports it.')}</p>
      {t?.lines.map((l, i) => <article key={i} className={l.userId === user.id ? 'msg me' : 'msg'}><div className="says"><p>{own(l.text)}</p></div><p className="tools"><span>{ago(now - l.at)}</span></p></article>)}
    </div>
    <footer>{t?.closed ? <p>{tr('A moderator closed this talk.')}</p> : user.suspended ? <p>{tr('This account is paused. Contact a moderator.')}</p> : <form onSubmit={e => { e.preventDefault(); if (text.trim() && !sendTalk(postId, to, text)) setText(''); }}><input ref={box} className="input" value={text} maxLength={MAX_TEXT} onChange={e => setText(e.target.value)} placeholder={tr('Write to {name}', { name: own(you.name) })} aria-label={tr('Write to {name}', { name: own(you.name) })} autoComplete="off" /><button className="btn" disabled={!text.trim()}>{tr('Send')}</button></form>}</footer>
  </>;
}

export default function Chat({ close }: { close: () => void }) {
  const { db, user, now, seen, lang } = useBela(), [topic, setTopic] = useState<Topic>('gifts'), [text, setText] = useState(''), [ask, setAsk] = useState(0), [gift, setGift] = useState<{ forId: string | null } | null>(null), [side, setSide] = useState<Side | null>(null);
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
  return <section className="chat" id="chat-box" role="dialog" aria-label={tr('Adda, the community chat')}>
    <header><h2><span lang="bn">আড্ডা</span>{lang === 'en' && ' Adda'}</h2><p>{tr('Talk, gift and receive')}</p>{user && <button className="mine" aria-pressed={side?.view === 'list'} onClick={() => { setGift(null); setSide({ view: 'list' }); }}>{tr('My talks')}{fresh > 0 && <i aria-label={tr('{n} new', { n: fresh })}>{digits(fresh)}</i>}</button>}<button ref={x} className="close" onClick={close} aria-label={tr('Close chat')}>×</button></header>
    <nav className="topics" aria-label={tr('Topics')}>{TOPICS.map(t => { const n = unread(db.posts, seen, user?.id, t.id); return <button key={t.id} aria-pressed={t.id === topic && !side} onClick={() => go(t.id)}>{tr(t.name)}{n > 0 && (t.id !== topic || side) && <i aria-label={tr('{n} new', { n })}>{digits(n)}</i>}</button>; })}</nav>
    {side?.view === 'list' ? <Talks open={(postId, to) => setSide({ view: 'talk', postId, to, back: side })} /> : side?.view === 'who' ? <Who post={side.post} open={to => setSide({ view: 'talk', postId: side.post.id, to, back: side })} back={() => setSide(null)} /> : side?.view === 'talk' ? <Private key={side.postId + side.to} postId={side.postId} to={side.to} back={() => setSide(side.back)} />
    : gift ? <GiftForm forId={gift.forId} back={sent => { setGift(null); if (sent) setTopic('gifts'); }} /> : <>
      <div className="talk" ref={list} role="log" aria-label={tr(here.name)} tabIndex={0}>
        <p className="about">{tr(here.about)}{topic === 'safety' && ` ${tr('Hot food keeps {hot} hours, the fridge {fridge}, the counter {counter}.', { hot: h.hot, fridge: h.chilled, counter: h.counter })}`}{topic === 'rides' && waiting > 0 && <> <b>{waiting === 1 ? tr('1 delivery needs a volunteer.') : tr('{n} deliveries need a volunteer.', { n: waiting })}</b>{user?.role === 'volunteer' && <> <Link className="link" href="/my" onClick={close}>{tr('See them')}</Link></>}</>}</p>
        {shown.map(p => { const by = db.users.find(u => u.id === p.userId)!, me = p.userId === user?.id; return <article key={p.id} className={me ? 'msg me' : 'msg'}>
          <p className="by"><b>{me ? tr('You') : own(by.name)}</b> <span>{tr(ROLES[by.role].name)}, {ago(now - p.at)}</span></p>
          <div className="says">{p.text && <p>{own(p.text)}</p>}{p.foodId && <Gift post={p} close={close} />}{p.need > 0 && <Need post={p} onGift={() => setGift({ forId: p.id })} />}</div>
          <p className="tools">{by.role === 'donor' && p.foodId && <BadgeTag given={givenBy(db, by)} />}{user && !user.suspended && peopleFor(db, p, user).length > 0 && <button className="fork" onClick={() => talkAbout(p)}>{tr('Talk privately')}</button>}{user && !me && !isStaff(user) && (p.reports.includes(user.id) ? <span>{tr('Reported')}</span> : <button onClick={() => reportPost(p.id)}>{tr('Report')}</button>)}{((me && !p.foodId) || isStaff(user)) && <button onClick={() => { if (confirm(tr('Remove this message?'))) removePost(p.id); }}>{me ? tr('Delete') : tr('Remove')}</button>}</p>
        </article>; })}
        {!shown.length && <p className="about">{tr('Nothing here yet. Say the first word.')}</p>}
      </div>
      {!user ? <footer><Link className="btn" href="/signin" onClick={close}>{tr('Sign in to talk')}</Link></footer> : user.suspended ? <footer><p>{tr('This account is paused. Contact a moderator.')}</p></footer> : <footer>
        {topic === 'gifts' && user.role === 'donor' && <button className="btn good" onClick={() => setGift({ forId: null })}>{tr('Gift food')}</button>}
        {topic === 'needs' && user.role === 'shelter' && user.verified && (ask ? <div className="line2"><span>{tr('Meals needed')}</span><Step value={ask} by={5} max={500} onChange={setAsk} /></div> : <button className="btn good" onClick={() => setAsk(20)}>{tr('Ask for food')}</button>)}
        <form onSubmit={e => { e.preventDefault(); send(); }}><input className="input" value={text} maxLength={MAX_TEXT} onChange={e => setText(e.target.value)} placeholder={ask ? tr('Who is it for? (optional)') : tr('Write a message')} aria-label={tr('Message')} autoComplete="off" /><button className="btn" disabled={!ask && !text.trim()}>{ask ? tr('Ask') : tr('Send')}</button>{ask > 0 && <button type="button" className="link" onClick={() => setAsk(0)}>{tr('Cancel')}</button>}</form>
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
