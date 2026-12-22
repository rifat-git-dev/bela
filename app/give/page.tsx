'use client';
import Link from 'next/link';
import { memo, useState, type CSSProperties } from 'react';
import { About, Only, Rich, Vessel } from '@/components/Bits';
import Job from '@/components/Job';
import { potArt } from '@/lib/art';
import { HOUR, MIN, available, badgeFor, clock, givenBy, isLive, isOpen, meals, nextBadge, ranOut, short, stageOf } from '@/lib/rules';
import { giveRest, takeDown, useBela } from '@/lib/store';
import type { Art } from '@/lib/types';
import { digits, own, tr } from '@/lib/lang';

const PotArt = memo(function PotArt({ id, art }: { id: string; art: Art }) { return <svg viewBox="0 0 200 212" aria-hidden="true" dangerouslySetInnerHTML={{ __html: potArt(id, art) }} />; });
const Pandal = () => <svg className="pandal" aria-hidden="true"><defs><pattern id="pn" width="192" height="74" patternUnits="userSpaceOnUse"><path d="M0 0H64V40Q64 70 32 70T0 40Z" fill="#4a0918" /><path d="M64 0H128V40Q128 70 96 70T64 40Z" fill="#fff" /><path d="M128 0H192V40Q192 70 160 70T128 40Z" fill="#0b8f7e" /><path d="M0 0H192V9H0Z" fill="#7d0f26" /><path d="M9 14V40Q9 61 32 61T55 40V14M137 14V40Q137 61 160 61T183 40V14" fill="none" stroke="#fff" strokeWidth="3" /><path d="M73 14V40Q73 61 96 61T119 40V14" fill="none" stroke="#c5203d" strokeWidth="3" /><path d="M32 24L41 35L32 46L23 35ZM160 24L169 35L160 46L151 35Z" fill="#fff" /><path d="M96 24L105 35L96 46L87 35Z" fill="#0b8f7e" /></pattern></defs><rect width="100%" height="74" fill="url(#pn)" /></svg>;

function Kitchen() {
  const { db, user, now } = useBela(), [pick, setPick] = useState(''); if (!db || !user) return null;
  const pots = db.foods.filter(f => f.donorId === user.id && !f.hidden && f.safeAt > now - 2 * HOUR).sort((a, b) => a.safeAt - b.safeAt), f = pots.find(x => x.id === pick) ?? pots.find(x => isLive(stageOf(db, x, now))) ?? pots[0];
  const ids = new Set(db.foods.filter(x => x.donorId === user.id).map(x => x.id)), waiting = db.claims.filter(c => ids.has(c.foodId) && isOpen(c) && !ranOut(c, db.foods.find(x => x.id === c.foodId)!, now)).sort((a, b) => a.at - b.at);
  const given = givenBy(db, user), badge = badgeFor(given), next = nextBadge(given), s = f && stageOf(db, f, now), sum = (kind: string) => db.claims.reduce((n, c) => n + (c.foodId === f?.id && c.kind === kind && c.status !== 'cancelled' ? c.qty : 0), 0);
  return <>
    <div className="wall"><Pandal /><div className="in"><h1>{pots.length ? tr('What is left in your pots') : tr('Your pots are empty')}</h1><p>{pots.length ? tr('The pot goes down as people take food. The steam fades as time runs out.') : tr('Any food left over today? Add it in a minute.')}</p></div>
      <div className="line" role="group" aria-label={tr('Your food')}>{pots.map(p => { const st = stageOf(db, p, now), live = isLive(st), share = live ? available(db, p) / p.total : 0;
        return <button key={p.id} className="pot" aria-pressed={p.id === f?.id} onClick={() => setPick(p.id)} style={{ '--w': `${Math.min(178, 108 + p.total)}px`, '--heat': live ? Math.min(.95, .12 + (p.safeAt - now) / (150 * MIN)) : 0, '--drop': `${((1 - share) * 125).toFixed(1)}px` } as CSSProperties}><PotArt id={p.id} art={p.art} /><b>{own(p.name)}</b><small>{st === 'gone' ? tr('All taken') : live ? short(p.safeAt - now) : tr('Time up')}</small></button>; })}
        <Link className="pot" href="/give/new" style={{ '--w': '116px' } as CSSProperties}><svg viewBox="0 0 200 212" aria-hidden="true"><path d="M22 66H178V78Q190 130 174 172Q164 206 128 208H72Q36 206 26 172Q10 130 22 78ZM10 58H190Q196 58 196 64T190 71H10Q4 71 4 64T10 58Z" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="12 10" /><path d="M100 104V168M68 136H132" stroke="#fff" strokeWidth="11" strokeLinecap="round" /></svg><b>{tr('Add food')}</b><small>{tr('Takes a minute')}</small></Link></div></div>
    <div className="under"><div>
      {f && s && <section><h2>{own(f.name)}</h2><p className="soft">{s === 'sale' ? tr('On sale for ৳{price} until {time}.', { price: f.price, time: clock(f.saleEnds) }) : s === 'give' ? tr('A gift for shelters until {time}.', { time: clock(f.safeAt) }) : s === 'gone' ? tr('Every meal has a home.') : tr('No longer offered.')}{s === 'sale' && f.mode === 'both' && ` ${tr('After that, the rest becomes a gift for shelters.')}`}</p>
        <About food={f} />
        <dl className="facts num"><div><dt>{tr('Left')}</dt><dd>{digits(available(db, f))}</dd></div><div><dt>{tr('For shelters')}</dt><dd>{digits(sum('gift'))}</dd></div><div><dt>{tr('Sold')}</dt><dd>{digits(sum('sale'))}</dd></div></dl>
        {isLive(s) && <div className="acts">{s === 'sale' && <button className="btn good" onClick={() => giveRest(f.id)}>{tr('Gift the rest now')}</button>}<button className="btn plain" onClick={() => { if (confirm(tr('Take down {food}? People will no longer see it.', { food: own(f.name) }))) takeDown(f.id); }}>{tr('Take it down')}</button></div>}</section>}
      <section className="gap"><h2>{tr('Waiting for you')}</h2>{waiting.length ? <ul className="rows" style={{ marginTop: 12 }}>{waiting.map(c => <Job key={c.id} claim={c} />)}</ul> : <p className="sub">{tr('Nobody is waiting. New orders and requests appear here.')}</p>}</section></div>
      <aside><h2>{tr('You have gifted {meals}', { meals: meals(given) })}</h2>{badge ? <p className="acts" style={{ marginTop: 12 }}><Vessel id={badge.id} size={64} /><span><b>{tr('{name} badge', { name: tr(badge.name) })}</b><br /><span className="soft">{tr(badge.means)}</span></span></p> : <p className="sub">{tr('Your first badge comes at 10 meals.')}</p>}
        {next && <><div className="next"><i style={{ width: `${Math.max(3, given / next.at * 100)}%` }} /></div><p><Rich text={tr('{meals} more for the **{name}** badge.', { meals: meals(next.at - given), name: tr(next.name) })} /></p></>}<p className="sub">{tr('Only gifted meals that reach a shelter count.')} <Link className="link" href="/donors">{tr('See all badges')}</Link></p></aside></div>
  </>;
}
export default function Page() { return <Only roles={['donor']}><Kitchen /></Only>; }
