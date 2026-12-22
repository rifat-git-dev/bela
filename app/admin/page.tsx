'use client';
import { useState } from 'react';
import { Only } from '@/components/Bits';
import { ROLES, STORAGE, givenBy, soldBy } from '@/lib/rules';
import { saveSettings, setPaused, setRole, useBela } from '@/lib/store';
import type { Role, Storage } from '@/lib/types';
import { digits, latin, own, tr } from '@/lib/lang';

const CAN_BE: Role[] = ['donor', 'buyer', 'shelter', 'volunteer', 'moderator'];
function Admin() {
  const { db } = useBela(), [find, setFind] = useState(''), [draft, setDraft] = useState(() => db?.settings); if (!db || !draft) return null;
  const donors = db.users.filter(u => u.role === 'donor'), given = donors.reduce((n, u) => n + givenBy(db, u), 0), sold = donors.reduce((n, u) => n + soldBy(db, u), 0), area: Record<string, number> = {};
  donors.forEach(u => { area[u.area] = (area[u.area] ?? 0) + givenBy(db, u); });
  const bars = Object.entries(area).filter(a => a[1]).sort((a, b) => b[1] - a[1]), top = bars[0]?.[1] ?? 1, people = db.users.filter(u => `${u.name} ${own(u.name)} ${ROLES[u.role].name} ${tr(ROLES[u.role].name)} ${u.area} ${own(u.area)}`.toLowerCase().includes(find.trim().toLowerCase()));
  return <div className="wrap"><h1>{tr('{n} meals did not go to waste', { n: digits((given + sold).toLocaleString('en-US')) })}</h1>
    <dl className="totals num"><div><dt>{tr('Gifted')}</dt><dd>{digits(given.toLocaleString('en-US'))}</dd></div><div><dt>{tr('Sold at a low price')}</dt><dd>{digits(sold.toLocaleString('en-US'))}</dd></div><div><dt>{tr('Kitchens')}</dt><dd>{digits(donors.length)}</dd></div><div><dt>{tr('Shelters')}</dt><dd>{digits(db.users.filter(u => u.role === 'shelter' && u.verified).length)}</dd></div></dl>
    <section className="gap"><h2>{tr('Gifted meals by area')}</h2><p className="sub">{tr('Where the kitchens that sent them are.')}</p><ul className="bars num">{bars.map(([a, n]) => <li key={a}><span>{own(a)}</span><i style={{ width: `${n / top * 100}%` }} /><span>{digits(n)}</span></li>)}</ul></section>
    <section className="gap"><h2>{tr('People')}</h2><label className="field" style={{ margin: '12px 0', maxWidth: 380 }}><span>{tr('Search by name, role or area')}</span><input className="input" type="search" value={find} onChange={e => setFind(e.target.value)} /></label>
      <ul className="rows">{people.map(u => <li className="item" key={u.id}><div><h3>{own(u.name)}</h3><p className="soft">{own(u.area)}{u.suspended && `, ${tr('paused')}`}{!u.verified && `, ${tr('waiting for approval')}`}</p></div>{u.role === 'super' ? <b>{tr('Super Admin')}</b> : <div className="acts"><select className="input" aria-label={tr('Role of {name}', { name: own(u.name) })} value={u.role} onChange={e => setRole(u.id, e.target.value as Role)}>{CAN_BE.map(r => <option key={r} value={r}>{tr(ROLES[r].name)}</option>)}</select><button className="btn small plain" onClick={() => setPaused(u.id, !u.suspended)}>{u.suspended ? tr('Allow again') : tr('Pause')}</button></div>}</li>)}</ul>{!people.length && <p className="sub">{tr('Nobody matches “{find}”.', { find })}</p>}</section>
    <section className="gap"><h2>{tr('Limits')}</h2><p className="sub">{tr('New food follows these. Confirm the hours with official food safety advice before real use.')}</p>
      <form onSubmit={e => { e.preventDefault(); saveSettings(draft); }}><div className="two">{(Object.keys(STORAGE) as Storage[]).map(k => <label className="field" key={k}><span>{tr('{kept}: safe hours after cooking', { kept: tr(STORAGE[k]) })}</span><input className="input num" inputMode="numeric" maxLength={2} value={digits(draft.hours[k] || '')} onChange={e => setDraft({ ...draft, hours: { ...draft.hours, [k]: +latin(e.target.value) || 0 } })} /></label>)}<label className="field"><span>{tr('Highest sale price, % of usual')}</span><input className="input num" inputMode="numeric" maxLength={2} value={digits(draft.maxPricePercent || '')} onChange={e => setDraft({ ...draft, maxPricePercent: +latin(e.target.value) || 0 })} /></label></div><button className="btn" style={{ marginTop: 18 }}>{tr('Save limits')}</button></form></section></div>;
}
export default function Page() { return <Only roles={['super']}><Admin /></Only>; }
