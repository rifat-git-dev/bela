'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AREAS, ROLES } from '@/lib/rules';
import { DEMO } from '@/lib/seed';
import { signIn, signUp, useBela } from '@/lib/store';
import type { Role } from '@/lib/types';

const HOME: Record<Role, string> = { donor: '/give', buyer: '/', shelter: '/', volunteer: '/my', moderator: '/desk', super: '/admin' };
const OPEN: Role[] = ['donor', 'shelter', 'volunteer', 'buyer'];

export default function SignIn() {
  const { db } = useBela(), router = useRouter(), [fresh, setFresh] = useState(false), [role, setRole] = useState<Role>('donor'), [name, setName] = useState(''), [area, setArea] = useState('Dhanmondi'), [err, setErr] = useState('');
  if (!db) return <div className="wrap slim"><p className="soft">Loading…</p></div>;
  return <div className="wrap slim">{!fresh ? <><h1>Who are you today?</h1><p className="lead">Choose a sample account to look around. Open a second tab to be two people at once.</p>
    <div className="people">{DEMO.map(id => db.users.find(u => u.id === id)!).map(u => <button key={u.id} onClick={() => { signIn(u.id); router.push(HOME[u.role]); }}><b>{ROLES[u.role].name}</b>{ROLES[u.role].does}<br /><span className="soft">{u.name}</span></button>)}</div>
    <p style={{ marginTop: 26 }}>New here? <button className="link" onClick={() => setFresh(true)}>Make an account</button></p></>
    : <><h1>Make an account</h1><p className="lead">This version keeps your account in this browser only, so there is no password yet.</p>
      <form className="form" onSubmit={e => { e.preventDefault(); if (name.trim().length < 2) return setErr('Enter a name.'); signUp({ name, role, area }); router.push(HOME[role]); }}>
        <fieldset><legend><h2>I am a</h2></legend><div className="opts">{OPEN.map(r => <label className="pick" key={r}><input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} /><span><b>{ROLES[r].name}</b>{ROLES[r].does}{r === 'shelter' && '. A moderator checks new shelters first.'}</span></label>)}</div></fieldset>
        <div className="two"><label className="field"><span>{role === 'donor' || role === 'shelter' ? 'Name of the place' : 'Your name'}</span><input className="input" value={name} maxLength={50} autoComplete="off" onChange={e => { setName(e.target.value); setErr(''); }} />{err && <p className="err" role="alert">{err}</p>}</label>
          <label className="field"><span>Area</span><select className="input" value={area} onChange={e => setArea(e.target.value)}>{Object.keys(AREAS).map(a => <option key={a}>{a}</option>)}</select></label></div>
        <div className="acts"><button className="btn">Make account</button><button type="button" className="btn plain" onClick={() => setFresh(false)}>Back</button></div></form></>}</div>;
}
