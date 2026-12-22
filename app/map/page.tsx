'use client';
import { useState } from 'react';
import CityMap from '@/components/CityMap';
import FoodPanel from '@/components/FoodPanel';
import { canReach, isLive, stageOf, travelMin } from '@/lib/rules';
import { useBela } from '@/lib/store';

export default function MapPage() {
  const { db, user, now } = useBela(), [pick, setPick] = useState('');
  const live = db ? db.foods.filter(f => isLive(stageOf(db, f, now))).sort((a, b) => a.safeAt - b.safeAt) : [];
  const chosen = live.find(f => f.id === pick) ?? (db && live.find(f => stageOf(db, f, now) === 'give' && f.safeAt - now > 50 * 60_000)) ?? live[0], from = db?.users.find(u => u.id === chosen?.donorId)?.area ?? '';
  const homes = !db ? [] : db.users.filter(u => u.role === 'shelter' && u.verified && !u.suspended).map(u => ({ u, min: chosen ? travelMin(from, u.area) : 0, ok: !!chosen && canReach(chosen, from, u.area, now) })).sort((a, b) => a.min - b.min);
  const target = homes.find(h => h.ok && h.u.id === user?.id) ?? (user?.role === 'shelter' ? undefined : homes.find(h => h.ok));
  return <div className="mappage"><div className="side">
    <h1>How far can it still go?</h1><p className="lead">The red circle shows where this food can arrive while it is still good. It gets smaller every minute.</p>
    {chosen ? <><FoodPanel key={chosen.id} food={chosen} /><div className="near"><h3>Nearest shelters</h3><ul>{homes.slice(0, 4).map(h => <li key={h.u.id} className={h.ok ? '' : 'no'}><span>{h.u.name}</span><span>{h.ok ? `${h.min} min` : 'Too far now'}</span></li>)}</ul></div></> : db && <div className="panel"><h2>No food right now.</h2><p className="soft">New food will appear here as soon as a kitchen adds it.</p></div>}
  </div><CityMap foods={live} chosen={chosen} onChoose={setPick} shelters={homes} target={target?.u} /></div>;
}
