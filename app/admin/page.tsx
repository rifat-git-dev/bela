'use client';
import { useState } from 'react';
import { Only } from '@/components/Bits';
import { ROLES, STORAGE, givenBy, soldBy } from '@/lib/rules';
import { saveSettings, setPaused, setRole, useBela } from '@/lib/store';
import type { Role, Storage } from '@/lib/types';

const CAN_BE: Role[] = ['donor', 'buyer', 'shelter', 'volunteer', 'moderator'];
function Admin() {
  const { db } = useBela(), [find, setFind] = useState(''), [draft, setDraft] = useState(() => db?.settings); if (!db || !draft) return null;
  const donors = db.users.filter(u => u.role === 'donor'), given = donors.reduce((n, u) => n + givenBy(db, u), 0), sold = donors.reduce((n, u) => n + soldBy(db, u), 0), area: Record<string, number> = {};
  donors.forEach(u => { area[u.area] = (area[u.area] ?? 0) + givenBy(db, u); });
  const bars = Object.entries(area).filter(a => a[1]).sort((a, b) => b[1] - a[1]), top = bars[0]?.[1] ?? 1, people = db.users.filter(u => `${u.name} ${ROLES[u.role].name} ${u.area}`.toLowerCase().includes(find.trim().toLowerCase()));
  return <div className="wrap"><h1>{(given + sold).toLocaleString('en-US')} meals did not go to waste</h1>
    <dl className="totals num"><div><dt>Gifted</dt><dd>{given.toLocaleString('en-US')}</dd></div><div><dt>Sold at a low price</dt><dd>{sold.toLocaleString('en-US')}</dd></div><div><dt>Kitchens</dt><dd>{donors.length}</dd></div><div><dt>Shelters</dt><dd>{db.users.filter(u => u.role === 'shelter' && u.verified).length}</dd></div></dl>
    <section className="gap"><h2>Gifted meals by area</h2><p className="sub">Where the kitchens that sent them are.</p><ul className="bars num">{bars.map(([a, n]) => <li key={a}><span>{a}</span><i style={{ width: `${n / top * 100}%` }} /><span>{n}</span></li>)}</ul></section>
    <section className="gap"><h2>People</h2><label className="field" style={{ margin: '12px 0', maxWidth: 380 }}><span>Search by name, role or area</span><input className="input" type="search" value={find} onChange={e => setFind(e.target.value)} /></label>
      <ul className="rows">{people.map(u => <li className="item" key={u.id}><div><h3>{u.name}</h3><p className="soft">{u.area}{u.suspended && ', paused'}{!u.verified && ', waiting for approval'}</p></div>{u.role === 'super' ? <b>Super Admin</b> : <div className="acts"><select className="input" aria-label={`Role of ${u.name}`} value={u.role} onChange={e => setRole(u.id, e.target.value as Role)}>{CAN_BE.map(r => <option key={r} value={r}>{ROLES[r].name}</option>)}</select><button className="btn small plain" onClick={() => setPaused(u.id, !u.suspended)}>{u.suspended ? 'Allow again' : 'Pause'}</button></div>}</li>)}</ul>{!people.length && <p className="sub">Nobody matches “{find}”.</p>}</section>
    <section className="gap"><h2>Limits</h2><p className="sub">New food follows these. Confirm the hours with official food safety advice before real use.</p>
      <form onSubmit={e => { e.preventDefault(); saveSettings(draft); }}><div className="two">{(Object.keys(STORAGE) as Storage[]).map(k => <label className="field" key={k}><span>{STORAGE[k]}: safe hours after cooking</span><input className="input num" type="number" min={1} max={72} value={draft.hours[k] || ''} onChange={e => setDraft({ ...draft, hours: { ...draft.hours, [k]: +e.target.value } })} /></label>)}<label className="field"><span>Highest sale price, % of usual</span><input className="input num" type="number" min={10} max={90} value={draft.maxPricePercent || ''} onChange={e => setDraft({ ...draft, maxPricePercent: +e.target.value })} /></label></div><button className="btn" style={{ marginTop: 18 }}>Save limits</button></form></section></div>;
}
export default function Page() { return <Only roles={['super']}><Admin /></Only>; }
