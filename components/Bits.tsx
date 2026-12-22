'use client';
import Link from 'next/link';
import { memo, useState, type ReactNode } from 'react';
import { foodArt } from '@/lib/art';
import { PARTS, badgeFor, contents, type Badge } from '@/lib/rules';
import type { Art, Food, Part, Role } from '@/lib/types';
import { useBela } from '@/lib/store';
import { digits, latin, own, tr } from '@/lib/lang';

export const Dish = memo(function Dish({ art }: { art: Art }) { return <svg viewBox="-46 -46 92 92" aria-hidden="true" dangerouslySetInnerHTML={{ __html: foodArt(art) }} />; });

/** Four vessels, each larger than the last: a bowl, a plate, a pot and a feast pot. */
export const Vessel = ({ id, size }: { id: Badge['id']; size?: number }) => {
  const c = { mutho: '#b87333', thala: '#8d989e', hari: '#0b8f7e', dekchi: '#d99a14' }[id];
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{{
    mutho: <><path d="M8 24H40Q39 40 24 40T8 24Z" fill={c} /><path d="M11 23Q16 12 24 13T37 23Z" fill="#f0d9a0" /></>,
    thala: <><ellipse cx="24" cy="30" rx="22" ry="10" fill={c} /><ellipse cx="24" cy="28" rx="16.500" ry="6.500" fill="#e8ecee" /><path d="M13 28Q17 15 24 15T35 28Q24 32 13 28Z" fill="#f0d9a0" /></>,
    hari: <><path d="M12 15H36Q35 19 38 22Q44 30 38 38Q35 43 24 43T10 38Q4 30 10 22Q13 19 12 15Z" fill={c} /><rect x="8" y="10" width="32" height="6" rx="3" fill={c} /><path d="M12 26Q24 31 36 26" stroke="#fff" strokeWidth="2.500" fill="none" strokeLinecap="round" /></>,
    dekchi: <><path d="M6 17H42V22Q46 33 41 39Q38 44 24 44T7 39Q2 33 6 22Z" fill={c} /><rect x="1" y="12" width="46" height="7" rx="3.500" fill={c} /><path d="M10 16Q14 4 24 4T38 16Z" fill="#7d0f26" /><circle cx="24" cy="4" r="3" fill="#7d0f26" /><path d="M10 27H38M10 33H38" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" /></>,
  }[id]}</svg>;
};
export const BadgeTag = ({ given }: { given: number }) => { const b = badgeFor(given); return b && <span className="badge" title={tr('{means}: {n} meals gifted', { means: tr(b.means), n: b.at })}><Vessel id={b.id} />{tr('{name} badge', { name: tr(b.name) })}</span>; };

/** Shows the text between two stars in bold. */
export const Rich = ({ text }: { text: string }) => <>{text.split('**').map((s, i) => i % 2 ? <strong key={i}>{s}</strong> : s)}</>;

/** What the food is, then what is in it. */
export const About = ({ food }: { food: Food }) => <p className="about-food">{own(food.about)} <b>{contents(food)}</b></p>;

/** Kitchens must answer this: tick what is in the food, or say that none of it is. */
export function Contains({ value, onChange }: { value: Part[] | null; onChange: (has: Part[]) => void }) {
  return <div className="parts">{(Object.keys(PARTS) as Part[]).map(p => <label className="pick" key={p}><input type="checkbox" checked={!!value?.includes(p)} onChange={e => onChange(e.target.checked ? [...(value ?? []), p] : (value ?? []).filter(x => x !== p))} /><span>{tr(PARTS[p])}</span></label>)}
    <label className="pick"><input type="checkbox" checked={value?.length === 0} onChange={() => onChange([])} /><span>{tr('None of these')}</span></label></div>;
}

export function CodeEntry({ label, button, onEnter }: { label: string; button: string; onEnter: (code: string) => string }) {
  const [code, setCode] = useState(''), [err, setErr] = useState('');
  return <form className="enter" onSubmit={e => { e.preventDefault(); setErr(code.length < 4 ? tr('Enter all four digits.') : onEnter(code)); }}>
    <label className="field"><span>{label}</span><input className="input" inputMode="numeric" autoComplete="off" maxLength={4} value={digits(code)} onChange={e => { setCode(latin(e.target.value).replace(/\D/g, '')); setErr(''); }} aria-invalid={!!err} /></label>
    <button className="btn">{button}</button>{err && <p className="err" role="alert" style={{ flexBasis: '100%' }}>{err}</p>}
  </form>;
}

/** Shows a page only to the roles that may use it. */
export function Only({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { db, user } = useBela();
  if (!db) return <div className="wrap"><p className="soft">{tr('Loading…')}</p></div>;
  if (user && roles.includes(user.role)) return children;
  return <div className="wrap slim"><h1>{user ? tr('This page is for another account.') : tr('Sign in to open this page.')}</h1><p className="lead">{user ? tr('You are signed in as {name}.', { name: own(user.name) }) : tr('Choose an account to continue.')}</p><Link className="btn" href="/signin">{user ? tr('Change account') : tr('Sign in')}</Link></div>;
}
