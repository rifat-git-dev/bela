'use client';
import { useState } from 'react';
import { Dish } from '@/components/Bits';
import CityMap from '@/components/CityMap';
import FoodPanel from '@/components/FoodPanel';
import { AREAS, MIN, canReach, clock, isLive, isStaff, nearestArea, short, stageOf, travelMin } from '@/lib/rules';
import { useBela } from '@/lib/store';

export default function MapPage() {
  const { db, user, now } = useBela(), [pick, setPick] = useState(''), [area, setArea] = useState(''), [filter, setShow] = useState<'all' | 'give' | 'sale' | null>(null), [note, setNote] = useState('');
  /* A shelter receives food at its own address, so its area is fixed. Everyone else can look around. */
  const fixed = user?.role === 'shelter', here = fixed ? user.area : area || user?.area || '';
  /* People first see the food they can take. */
  const show = filter ?? (user?.role === 'shelter' ? 'give' : user?.role === 'buyer' ? 'sale' : 'all');
  const kitchen = (id: string) => db!.users.find(u => u.id === id)!;
  const foods = !db ? [] : db.foods.filter(f => { const s = stageOf(db, f, now); return isLive(s) && (show === 'all' || s === show); })
    .map(f => { const from = kitchen(f.donorId); return { f, from, min: here ? travelMin(from.area, here) : 0, ok: !here || canReach(f, from.area, here, now) }; })
    .sort((a, b) => Number(b.ok) - Number(a.ok) || (here ? a.min - b.min : a.f.safeAt - b.f.safeAt));
  const chosen = foods.find(x => x.f.id === pick), gift = !!chosen && stageOf(db!, chosen.f, now) === 'give';
  const planner = user?.role === 'volunteer' || user?.role === 'donor' || isStaff(user);
  const homes = !db || !chosen || !gift || !planner ? [] : db.users.filter(u => u.role === 'shelter' && u.verified && !u.suspended).map(u => ({ u, min: travelMin(chosen.from.area, u.area), ok: canReach(chosen.f, chosen.from.area, u.area, now) })).sort((a, b) => a.min - b.min);
  const locate = () => {
    if (!navigator.geolocation) return setNote('This browser cannot find your location. Choose your area instead.');
    setNote('Finding you…');
    navigator.geolocation.getCurrentPosition(p => { const a = nearestArea(p.coords.latitude, p.coords.longitude); if (a) setArea(a); setNote(a ? `You are nearest to ${a}.` : 'You seem to be outside Dhaka city. Choose an area to look around.'); },
      () => setNote('Your location is turned off. Choose your area instead.'), { timeout: 10_000, maximumAge: 300_000 });
  };
  const choose = (id: string) => { setPick(id); if (matchMedia('(max-width: 960px)').matches) document.querySelector('.mapbox')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  const spare = chosen ? Math.floor((chosen.f.safeAt - now) / MIN) - chosen.min : 0;
  return <div className="mappage">
    <div className="where"><h1>Food near you</h1>
      {fixed ? <p>You are in <b>{here}</b>.</p> : <><label className="field"><span>Where are you?</span><select className="input" value={here} onChange={e => { setArea(e.target.value); setNote(''); }}><option value="" disabled>Choose your area</option>{Object.keys(AREAS).sort().map(a => <option key={a}>{a}</option>)}</select></label><button className="link" onClick={locate}>Use my location</button></>}
      {note && <p className="soft" role="status">{note}</p>}<p className="soft">Bela works in Dhaka city for now.</p></div>
    <CityMap foods={foods.map(x => x.f)} chosen={chosen?.f} onChoose={choose} shelters={homes} here={here} />
    <div className="found">{!db ? null : chosen ? <>
      <button className="btn plain small" onClick={() => setPick('')}>‹ All food</button>
      <FoodPanel key={chosen.f.id} food={chosen.f} />
      {here && !(fixed && !chosen.ok) && <p className={chosen.ok ? 'verdict' : 'verdict late'}>{chosen.ok ? <><b>It can reach {here} in time.</b> The trip takes about {chosen.min} min, with {short(spare * MIN)} to spare.</> : <><b>{here} is too far for this food.</b> The trip takes about {chosen.min} min, but it is only good until {clock(chosen.f.safeAt)}.</>}</p>}
      {homes.length > 0 && <div className="near"><h3>Nearest shelters</h3><ul>{homes.slice(0, 4).map(h => <li key={h.u.id} className={h.ok ? '' : 'no'}><span>{h.u.name}</span><span>{h.ok ? `${h.min} min` : 'Too far now'}</span></li>)}</ul></div>}
    </> : <>
      <div className="filter" role="group" aria-label="Show">{([['all', 'Everything'], ['give', 'Gifts'], ['sale', 'Low price']] as const).map(([k, name]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{name}</button>)}</div>
      {foods.length ? <ul className="rows">{foods.map(({ f, from, min, ok }) => { const sale = stageOf(db, f, now) === 'sale'; return <li key={f.id}><button className="spot" onClick={() => choose(f.id)}><span className="thumb"><Dish art={f.art} /></span><span><b>{f.name}</b><span className="soft">{from.name}, {from.area}</span></span><span className="end"><b className={sale ? 'is-sale' : 'is-give'}>{sale ? `৳${f.price}` : 'Gift'}</b><span className={ok ? '' : 'soft'}>{!here ? `${short(f.safeAt - now)} left` : ok ? `${min} min away` : 'Too far now'}</span></span></button></li>; })}</ul>
        : <p className="empty">{show === 'all' ? 'No food right now. New food appears here as soon as a kitchen adds it.' : 'Nothing here at the moment. Try “Everything”.'}</p>}
    </>}</div>
  </div>;
}
