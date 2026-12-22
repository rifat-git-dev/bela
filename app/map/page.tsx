'use client';
import { useEffect, useState } from 'react';
import { Dish, Rich } from '@/components/Bits';
import CityMap from '@/components/CityMap';
import FoodPanel from '@/components/FoodPanel';
import { AREAS, MIN, canReach, clock, isLive, isStaff, nearestArea, short, stageOf, travelMin } from '@/lib/rules';
import { useBela } from '@/lib/store';
import { digits, own, tr } from '@/lib/lang';

export default function MapPage() {
  const { db, user, now, lang } = useBela(), [pick, setPick] = useState(''), [area, setArea] = useState(''), [filter, setShow] = useState<'all' | 'give' | 'sale' | null>(null), [note, setNote] = useState(''), [big, setBig] = useState(false);
  useEffect(() => { if (!big) return; const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setBig(false); }; addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, [big]);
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
    if (!navigator.geolocation) return setNote(tr('This browser cannot find your location. Choose your area instead.'));
    setNote(tr('Finding you…'));
    navigator.geolocation.getCurrentPosition(p => { const a = nearestArea(p.coords.latitude, p.coords.longitude); if (a) setArea(a); setNote(a ? tr('You are nearest to {area}.', { area: own(a) }) : tr('You seem to be outside Dhaka city. Choose an area to look around.')); },
      () => setNote(tr('Your location is turned off. Choose your area instead.')), { timeout: 10_000, maximumAge: 300_000 });
  };
  const choose = (id: string) => { setPick(id); if (!big && matchMedia('(max-width: 960px)').matches) document.querySelector('.mapbox')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  const spare = chosen ? Math.floor((chosen.f.safeAt - now) / MIN) - chosen.min : 0;
  const verdict = chosen && here && !(fixed && !chosen.ok) && <p className={chosen.ok ? 'verdict' : 'verdict late'}>{chosen.ok ? <><b>{tr('It can reach {area} in time.', { area: own(here) })}</b> {tr('The trip takes about {n} min, with {spare} to spare.', { n: chosen.min, spare: short(spare * MIN) })}</> : <><b>{tr('{area} is too far for this food.', { area: own(here) })}</b> {tr('The trip takes about {n} min, but it is only good until {time}.', { n: chosen.min, time: clock(chosen.f.safeAt) })}</>}</p>;
  return <div className={big ? 'mappage big' : 'mappage'}>
    <div className="where"><h1>{tr('Food near you')}</h1>
      {fixed ? <p><Rich text={tr('You are in **{area}**.', { area: own(here) })} /></p> : <><label className="field"><span>{tr('Where are you?')}</span><select className="input" value={here} onChange={e => { setArea(e.target.value); setNote(''); }}><option value="" disabled>{tr('Choose your area')}</option>{Object.keys(AREAS).sort((a, b) => own(a).localeCompare(own(b), lang)).map(a => <option key={a} value={a}>{own(a)}</option>)}</select></label><button className="link" onClick={locate}>{tr('Use my location')}</button></>}
      {note && <p className="soft" role="status">{note}</p>}<p className="soft">{tr('Bela works in Dhaka city for now.')}</p></div>
    <CityMap foods={foods.map(x => x.f)} chosen={chosen?.f} onChoose={choose} shelters={homes} here={here} big={big} setBig={setBig} />
    {big && chosen && <div className="strip"><div><h2>{own(chosen.f.name)}</h2><p className="soft">{own(chosen.from.name)}, {own(chosen.from.area)}</p></div>{verdict}<button className="btn" onClick={() => setBig(false)}>{tr('See the food')}</button></div>}
    <div className="found">{!db ? null : chosen ? <>
      <button className="btn plain small" onClick={() => setPick('')}>‹ {tr('All food')}</button>
      <FoodPanel key={chosen.f.id} food={chosen.f} />
      {verdict}
      {homes.length > 0 && <div className="near"><h3>{tr('Nearest shelters')}</h3><ul>{homes.slice(0, 4).map(h => <li key={h.u.id} className={h.ok ? '' : 'no'}><span>{own(h.u.name)}</span><span>{h.ok ? tr('{n} min', { n: h.min }) : tr('Too far now')}</span></li>)}</ul></div>}
    </> : <>
      <div className="filter" role="group" aria-label={tr('Show')}>{([['all', 'Everything'], ['give', 'Gifts'], ['sale', 'Low price']] as const).map(([k, name]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{tr(name)}</button>)}</div>
      {foods.length ? <ul className="rows">{foods.map(({ f, from, min, ok }) => { const sale = stageOf(db, f, now) === 'sale'; return <li key={f.id}><button className="spot" onClick={() => choose(f.id)}><span className="thumb"><Dish art={f.art} /></span><span><b>{own(f.name)}</b><span className="soft">{own(from.name)}, {own(from.area)}</span></span><span className="end"><b className={sale ? 'is-sale' : 'is-give'}>{sale ? `৳${digits(f.price)}` : tr('Gift')}</b><span className={ok ? '' : 'soft'}>{!here ? tr('{time} left', { time: short(f.safeAt - now) }) : ok ? tr('{n} min away', { n: min }) : tr('Too far now')}</span></span></button></li>; })}</ul>
        : <p className="empty">{show === 'all' ? tr('No food right now. New food appears here as soon as a kitchen adds it.') : tr('Nothing here at the moment. Try “Everything”.')}</p>}
    </>}</div>
  </div>;
}
