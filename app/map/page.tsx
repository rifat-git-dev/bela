'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Dish, Rich } from '@/components/Bits';
import CityMap from '@/components/CityMap';
import FoodPanel from '@/components/FoodPanel';
import { AREAS, MIN, canReach, clock, isLive, isStaff, nearestArea, short, stageOf, travelMin } from '@/lib/rules';
import { useBela } from '@/lib/store';
import { digits, own, tr } from '@/lib/lang';

const NARROW = '(max-width: 960px)';
const watch = (f: () => void) => { const m = matchMedia(NARROW); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };

/** On a wide screen the list stands beside the map. On a phone, or with the full screen map, food cards lie over the map. */
export default function MapPage() {
  const { db, user, now, lang } = useBela(), [pick, setPick] = useState(''), [area, setArea] = useState(''), [filter, setShow] = useState<'all' | 'give' | 'sale' | null>(null), [note, setNote] = useState(''), [big, setBig] = useState(false), [hot, setHot] = useState(''), [sheet, setSheet] = useState(false);
  const narrow = useSyncExternalStore(watch, () => matchMedia(NARROW).matches, () => false), float = narrow || big, cards = useRef<HTMLUListElement>(null), swiping = useRef(false), rest = useRef<ReturnType<typeof setTimeout>>(undefined), closer = useRef<HTMLButtonElement>(null);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (sheet) setSheet(false); else if (big) setBig(false); }; addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, [big, sheet]);
  useEffect(() => { if (sheet) closer.current?.focus(); }, [sheet]);
  /* The card of the chosen food slides to the middle. */
  useEffect(() => { const row = cards.current, card = row?.querySelector<HTMLElement>(`[data-id="${pick}"]`); if (row && card && !swiping.current) row.scrollTo({ left: card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' }); }, [pick, float]);
  /* A shelter receives food at its own address, so its area is fixed. Everyone else can look around. */
  const fixed = user?.role === 'shelter', here = fixed ? user.area : area || user?.area || '';
  /* A new area sorts the cards again, so the row starts from the nearest food. */
  useEffect(() => { if (!pick) cards.current?.scrollTo({ left: 0 }); }, [here]);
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
  const choose = (id: string) => { setPick(id); if (!id) setSheet(false); };
  /* When a swipe comes to rest, the card in the middle becomes the chosen food. */
  const swiped = () => {
    clearTimeout(rest.current); if (!swiping.current) return;
    rest.current = setTimeout(() => {
      const row = cards.current; swiping.current = false; if (!row) return; const mid = row.scrollLeft + row.clientWidth / 2, off = (c: HTMLElement) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      const near = [...row.querySelectorAll<HTMLElement>('[data-id]')].sort((a, b) => off(a) - off(b))[0]; if (near) setPick(near.dataset.id!);
    }, 140);
  };
  const spare = chosen ? Math.floor((chosen.f.safeAt - now) / MIN) - chosen.min : 0;
  const verdict = chosen && !here ? <p className="verdict late">{tr('Choose your area to see the way there.')}</p> : chosen && !(fixed && !chosen.ok) && <p className={chosen.ok ? 'verdict' : 'verdict late'}>{chosen.ok ? <><b>{tr('It can reach {area} in time.', { area: own(here) })}</b> {tr('The trip takes about {n} min, with {spare} to spare.', { n: chosen.min, spare: short(spare * MIN) })}</> : <><b>{tr('{area} is too far for this food.', { area: own(here) })}</b> {tr('The trip takes about {n} min, but it is only good until {time}.', { n: chosen.min, time: clock(chosen.f.safeAt) })}</>}</p>;
  const end = ({ f, min, ok }: (typeof foods)[number]) => { const sale = stageOf(db!, f, now) === 'sale'; return <span className="end"><b className={sale ? 'is-sale' : 'is-give'}>{sale ? `৳${digits(f.price)}` : tr('Gift')}</b><span className={ok ? '' : 'soft'}>{!here ? tr('{time} left', { time: short(f.safeAt - now) }) : ok ? tr('{n} min away', { n: min }) : tr('Too far now')}</span></span>; };
  const none = <p className="empty">{show === 'all' ? tr('No food right now. New food appears here as soon as a kitchen adds it.') : tr('Nothing here at the moment. Try “Everything”.')}</p>;
  return <div className={`mappage${float ? ' float' : ''}${big && !narrow ? ' big' : ''}`}>
    <CityMap foods={foods} chosen={chosen?.f} hot={hot} onChoose={choose} shelters={homes} here={here} float={float} narrow={narrow} big={big} setBig={setBig} />
    <div className="where"><h1>{tr('Food near you')}</h1>
      {fixed ? <p className="fixed"><Rich text={tr('You are in **{area}**.', { area: own(here) })} /></p> : <><label className="field"><span>{tr('Where are you?')}</span><select className="input" value={here} onChange={e => { setArea(e.target.value); setNote(''); }}><option value="" disabled>{tr('Choose your area')}</option>{Object.keys(AREAS).sort((a, b) => own(a).localeCompare(own(b), lang)).map(a => <option key={a} value={a}>{own(a)}</option>)}</select></label>
        <button className="find" onClick={locate} aria-label={tr('Use my location')} title={tr('Use my location')}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.500" fill="none" stroke="currentColor" strokeWidth="2.200" /><circle cx="12" cy="12" r="2.600" fill="currentColor" /><path d="M12 1.500V5.500M12 18.500V22.500M1.500 12H5.500M18.500 12H22.500" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" /></svg></button></>}
      {note && <p className="note" role="status">{note}</p>}
      <div className="filter" role="group" aria-label={tr('Show')}>{([['all', 'Everything'], ['give', 'Gifts'], ['sale', 'Low price']] as const).map(([k, name]) => <button key={k} aria-pressed={show === k} onClick={() => { setShow(k); choose(''); }}>{tr(name)}</button>)}</div></div>
    {float && db && (foods.length ? <ul className="cards" ref={cards} aria-label={tr('Food near you')} onScroll={swiped} onPointerDown={() => { swiping.current = narrow; }} onTouchStart={() => { swiping.current = narrow; }} onWheel={e => { if (narrow) swiping.current = true; else if (!e.deltaX) e.currentTarget.scrollLeft += e.deltaY; }}>{foods.map(x => <li key={x.f.id} data-id={x.f.id} className={`${x.f.id === pick ? 'on' : ''}${x.ok ? '' : ' far'}`}>
      <button className="spot" onClick={() => { swiping.current = false; choose(x.f.id); }}><span className="thumb"><Dish art={x.f.art} /></span><span><b>{own(x.f.name)}</b><span className="soft">{own(x.from.name)}, {own(x.from.area)}</span></span>{end(x)}</button>
      <button className="btn small" onClick={() => { swiping.current = false; choose(x.f.id); setSheet(true); }} aria-label={`${tr('See the food')}: ${own(x.f.name)}`}>{tr('See the food')}</button></li>)}</ul> : <div className="cards">{none}</div>)}
    {float && sheet && chosen && <div className="shade" onClick={() => setSheet(false)} />}
    {db && (!float || (sheet && chosen)) && <div className="found">{chosen ? <>
      {float ? <button className="btn plain small" ref={closer} onClick={() => setSheet(false)}>{tr('Back to the map')}</button> : <button className="btn plain small" onClick={() => choose('')}>‹ {tr('All food')}</button>}
      <FoodPanel key={chosen.f.id} food={chosen.f} />
      {verdict}
      {homes.length > 0 && <div className="near"><h3>{tr('Nearest shelters')}</h3><ul>{homes.slice(0, 4).map(h => <li key={h.u.id} className={h.ok ? '' : 'no'}><span>{own(h.u.name)}</span><span>{h.ok ? tr('{n} min', { n: h.min }) : tr('Too far now')}</span></li>)}</ul></div>}
    </> : foods.length ? <ul className="rows">{foods.map(x => <li key={x.f.id}><button className="spot" onClick={() => choose(x.f.id)} onMouseEnter={() => setHot(x.f.id)} onMouseLeave={() => setHot('')} onFocus={() => setHot(x.f.id)} onBlur={() => setHot('')}><span className="thumb"><Dish art={x.f.art} /></span><span><b>{own(x.f.name)}</b><span className="soft">{own(x.from.name)}, {own(x.from.area)}</span></span>{end(x)}</button></li>)}</ul> : none}</div>}
  </div>;
}
