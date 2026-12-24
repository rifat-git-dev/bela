'use client';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { GeoJSONSource, Map as StreetMap, StyleSpecification } from 'maplibre-gl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { foodArt } from '@/lib/art';
import { ROW, SPREAD, cityStyle, line, loadStyle, marks, nameSize, type Room } from '@/lib/citymap';
import { loadPaths, middleOf, roadPath, spot, type LonLat, type Paths } from '@/lib/dhaka';
import { areaNames } from '@/lib/names';
import { MIN, short, stageOf, travelMin } from '@/lib/rules';
import { useBela } from '@/lib/store';
import { tidy, type Box, type XY } from '@/lib/tidy';
import type { Food, User } from '@/lib/types';
import { digits, own, tr } from '@/lib/lang';

const R = 20, C = 2 * Math.PI * R;
/* Dhaka and its edges. The map cannot be dragged away from the city. */
const CITY: [LonLat, LonLat] = [[90.15, 23.5], [90.65, 24]];
/* The width of a word on the street map. */
let pen: CanvasRenderingContext2D | null = null;
const wide = (word: string, size: number) => { pen ??= document.createElement('canvas').getContext('2d'); if (!pen) return word.length * size * .6; pen.font = `700 ${size}px "Noto Sans", "Noto Sans Bengali", sans-serif`; return pen.measureText(word).width * 1.06; };
interface Parts { map: StreetMap; base: StyleSpecification; paths: Paths }
interface Props {
  foods: { f: Food; ok: boolean }[]; chosen?: Food; hot: string; onChoose: (id: string) => void; shelters: { u: User; ok: boolean }[]; here: string;
  /** The food cards and the area box lie over the map, so less of it is free. */
  float: boolean; narrow: boolean; big: boolean; setBig: (big: boolean) => void;
}

/** The street map of Dhaka. Food, shelters and the person are drawn over it and keep their size at every zoom. */
export default function CityMap({ foods, chosen, hot, onChoose, shelters, here, float, narrow, big, setBig }: Props) {
  const { db, now, lang } = useBela(), box = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), over = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }), [parts, setParts] = useState<Parts | null>(null), [failed, setFailed] = useState(false), [turn, setTurn] = useState(0), [dark, setDark] = useState(false), [moved, setMoved] = useState(false);
  const map = parts?.map, areaOf = (f: Food) => db!.users.find(u => u.id === f.donorId)!.area, clear = useRef(() => {}); clear.current = () => onChoose('');

  /* Markers are moved straight in the page, in step with the map, so they never lag behind a finger. */
  const place = (m: StreetMap) => {
    const spots = over.current?.querySelectorAll<SVGGElement>('[data-at]') ?? [], on = (at: string) => m.project(at.split(',').map(Number) as LonLat);
    for (const el of spots) {
      const { x, y } = on(el.dataset.at!), [dx, dy] = (el.dataset.by ?? '0,0').split(',').map(Number); el.setAttribute('transform', `translate(${x + dx} ${y + dy})`);
      /* The time label is left out when the two ends are too close together. */
      if (el.dataset.ends) { const [a, b] = el.dataset.ends.split(' ').map(on); el.style.display = Math.hypot(a.x - b.x, a.y - b.y) > 125 ? '' : 'none'; }
    }
  };

  useEffect(() => { const el = box.current!, o = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); o.observe(el); return () => o.disconnect(); }, []);
  useEffect(() => {
    const root = document.documentElement, read = () => setDark(root.dataset.theme === 'dark'), o = new MutationObserver(read); read();
    o.observe(root, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect();
  }, []);
  useEffect(() => {
    let gone = false, made: StreetMap | undefined; setFailed(false);
    Promise.all([import('maplibre-gl'), loadStyle(), loadPaths()]).then(([gl, base, paths]) => {
      if (gone) return;
      gl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
      const m = made = new gl.Map({ container: ground.current!, center: [90.395, 23.762], zoom: 11.5, minZoom: 9.6, maxZoom: 18, maxBounds: CITY, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false });
      m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation();
      m.on('move', e => { place(m); settle.current(m, false); if (e.originalEvent) setMoved(true); }); m.on('moveend', () => settle.current(m, true)); m.on('style.load', () => draw(m));
      /* A tap on the empty map closes the chosen food. */
      m.on('click', e => { if (!(e.originalEvent.target as Element).closest('.pin')) clear.current(); });
      setParts({ map: m, base, paths });
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; made?.remove(); setParts(null); };
  }, [turn]);

  const from = chosen && db ? areaOf(chosen) : '', way: LonLat[] = parts && from && here && from !== here ? [spot(from), ...roadPath(parts.paths, from, here), spot(here)] : [];
  const trip = useRef(way), level = useRef(0), told = useRef(''), settle = useRef<(m: StreetMap, now: boolean) => void>(() => {}); trip.current = way;
  const draw = (m: StreetMap) => { (m.getSource('way') as GeoJSONSource | undefined)?.setData(line(trip.current)); told.current = ''; settle.current(m, true); };
  useEffect(() => { parts?.map.setStyle(cityStyle(parts.base, dark, lang === 'bn')); }, [parts, dark, lang]);
  useEffect(() => { if (map) draw(map); }, [map, from, here]);

  const spread = narrow ? ROW : SPREAD, seen: Record<string, number> = {}, pins = !db ? [] : foods.map(({ f, ok }) => { const a = areaOf(f), i = seen[a] = (seen[a] ?? -1) + 1; return { f, ok, a, by: spread[i % spread.length] }; }), mine = pins.find(p => p.f.id === chosen?.id);
  /* The chosen food is drawn last, so nothing covers it. */
  if (mine) pins.push(...pins.splice(pins.indexOf(mine), 1));

  /* Names and tags move to a free side of their marker. The street map is then told which room is taken, so its other names stay clear too. */
  settle.current = (m, now) => {
    const zoom = m.getZoom(), svg = over.current, view = { w: box.current!.clientWidth, h: box.current!.clientHeight }; if (!svg || !db || (!now && Math.abs(zoom - level.current) < .08)) return; level.current = zoom;
    /* On a phone the food is a little smaller while the whole city is in view. */
    const k = narrow ? Math.max(.78, Math.min(1, .78 + (zoom - 11) * .22)) : 1, size = nameSize(zoom), r = 24.5 * k, rooms: Room[] = [], taken: Box[] = []; svg.style.setProperty('--k', `${k}`);
    const els = Object.fromEntries([...svg.querySelectorAll<SVGGElement>('.pin')].map(el => [el.dataset.id!, el])), text = (id: string, kind: string) => els[id]?.querySelector<SVGTextElement>(kind);
    const spots = pins.map(p => { const at = m.project(spot(p.a)), on = p.f.id === chosen?.id; return { id: p.f.id, area: p.a, x: at.x + p.by[0], y: at.y + p.by[1], r: on ? r * 1.16 : r, tag: (text(p.f.id, '.tagged')?.getComputedTextLength() ?? 34) + 4, first: on }; });
    pins.forEach((p, i) => { rooms.push({ at: spot(p.a), x: p.by[0], y: p.by[1], size: 46 * k, shape: 'M' }); if (spots[i].first) { const w = (text(p.f.id, '.full')?.getComputedTextLength() ?? 0) + 4, { x, y } = spots[i]; taken.push([x - w / 2, y - 71, x + w / 2, y - 52]); } });
    if (here) { const { x, y } = m.project(spot(here)), w = svg.querySelector<SVGTextElement>('.me text')?.getComputedTextLength() ?? 40; taken.push([x - 16, y - 43, x + 23 + w, y]); rooms.push({ at: spot(here), x: 20, y: -21, size: 44, shape: 'MI' }); }
    for (const { u } of shelters) { const { x, y } = m.project(spot(u.area)); taken.push([x - 25, y - 21, x + 25, y + 40]); rooms.push({ at: spot(u.area), x: 0, y: 10, size: 56, shape: 'M' }); }
    if (way.length) { const { x, y } = m.project(middleOf(way)), a = m.project(way[0]), b = m.project(way.at(-1)!); if (Math.hypot(a.x - b.x, a.y - b.y) > 125) taken.push([x - 38, y - 15, x + 38, y + 14]); }
    /* No word may run off the side of the screen. */
    taken.push([-999, -999, 2, view.h + 999], [view.w - 2, -999, view.w + 999, view.h + 999]);
    /* On a phone the upper edge belongs to the area box and the lower edge to the food cards and the map credit. */
    if (narrow) taken.push([0, 0, view.w, 118], [0, view.h - 176, view.w, view.h]);
    const areas = [...new Set([...pins.map(p => p.a), ...shelters.map(s => s.u.area), ...(here ? [here] : [])])].map(a => ({ id: a, ...m.project(spot(a)), r: pins.some(p => p.f.id === chosen?.id && p.a === a) ? r * 1.16 : r, w: wide(own(a), size), food: a !== here || pins.some(p => p.a === a) || shelters.some(s => s.u.area === a) }));
    const { tags, words } = tidy(spots, areas.map(a => ({ id: a.id, x: a.x, y: a.y, r: a.r, w: a.w, food: a.food })), taken);
    pins.forEach((p, i) => { const el = text(p.f.id, '.tagged'), to = tags[p.f.id]; if (!el) return; el.style.visibility = to ? '' : 'hidden'; if (!to) return; el.setAttribute('x', `${to[0]}`); el.setAttribute('y', `${to[1] + 5}`); rooms.push({ at: spot(p.a), x: p.by[0] + to[0], y: p.by[1] + to[1], size: 17, shape: spots[i].tag > 30 ? 'MM' : 'M' }); });
    const news = { areas: areaNames(Object.fromEntries(Object.entries(words).map(([a, to]) => [a, to && [to[0] / size, to[1] / size] as XY]))), marks: marks(rooms) }, all = JSON.stringify(news);
    if (all === told.current || !m.getSource('areas')) return; told.current = all;
    for (const [id, data] of Object.entries(news)) (m.getSource(id) as GeoJSONSource).setData(data);
  };
  useLayoutEffect(() => { if (map) { place(map); settle.current(map, true); } });

  const low = narrow && size.h < 560, pad = float ? { top: low ? 152 : narrow ? 164 : 150, bottom: low ? 192 : narrow ? 232 : 252, left: 56, right: narrow ? 50 + Math.max(0, ...pins.map(p => p.by[0])) : 110 } : { top: 90, bottom: 200, left: 80, right: 110 };
  /** Shows a set of points. When they can already be seen well, the map stays where it is. */
  const fit = (pts: LonLat[], always = false) => {
    if (!map || !pts.length) return; const spots = pts.map(p => map.project(p)), xs = spots.map(p => p.x), ys = spots.map(p => p.y), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const seen = x0 >= pad.left - 10 && x1 <= size.w - pad.right + 10 && y0 >= pad.top - 10 && y1 <= size.h - pad.bottom + 10, large = pts.length === 1 || Math.max((x1 - x0) / size.w, (y1 - y0) / size.h) > .25;
    if (!always && seen && large) return;
    const lon = pts.map(p => p[0]), lat = pts.map(p => p[1]), still = map.isStyleLoaded();
    if (pts.length === 1) return void map.easeTo({ center: pts[0], padding: pad, duration: still ? 500 : 0 }).once('moveend', () => map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }));
    map.fitBounds([[Math.min(...lon), Math.min(...lat)], [Math.max(...lon), Math.max(...lat)]], { padding: pad, maxZoom: 14.5, duration: still ? 500 : 0 });
  };
  const everything = () => { setMoved(false); fit([...foods.map(x => spot(areaOf(x.f))), ...(here ? [spot(here)] : [])], true); };
  const ready = !!db && !!map && size.w > 0, shape = `${float} ${Math.round(size.w / 40)} ${Math.round(size.h / 40)}`;
  const showChosen = () => fit(way.length ? way : [spot(from)]);
  useEffect(() => { if (ready) { map!.resize(); if (chosen) showChosen(); else everything(); } }, [ready, here, shape]);
  /* Closing a food leaves the map where the person left it. */
  useEffect(() => { if (ready && chosen) showChosen(); }, [chosen?.id]);

  return <div className="mapbox" ref={box}>
    <div className="ground" ref={ground} />
    {map && createPortal(<svg className="map" ref={over} role="group" aria-label={tr('Map of Dhaka city with food and shelters')}>
      {shelters.map(({ u, ok }) => <g key={u.id} className={ok ? 'hut' : 'hut no'} data-at={spot(u.area)}><title>{own(u.name)}</title><circle r="21" /><path d="M-13 1L0-12L13 1L9.500 1L9.500 12L-9.500 12L-9.500 1Z" /><path className="door" d="M-3 12L-3 4.500Q0 1.500 3 4.500L3 12Z" /><text y="37">{tr('Shelter')}</text></g>)}
      {mine && way.length > 0 && mine.by.some(n => n) && <g data-at={spot(from)}><path className="join" d={`M0 0L${mine.by}`} /></g>}
      {here && <g className="me" data-at={spot(here)}><path d="M0 0C-6-11-15-17-15-27A15 15 0 0 1 15-27C15-17 6-11 0 0Z" /><circle cy="-27" r="5.500" /><text x="21" y="-22">{tr('You')}</text></g>}
      {pins.map(({ f, ok, a, by }) => { const s = stageOf(db!, f, now), tag = s === 'sale' ? `৳${digits(f.price)}` : tr('Gift'), share = Math.max(0, Math.min(1, (f.safeAt - now) / (4 * 60 * MIN)));
        return <g key={f.id} data-id={f.id} className="pin" role="button" tabIndex={0} data-s={s} data-far={ok ? undefined : ''} data-hot={hot === f.id ? '' : undefined} data-at={spot(a)} data-by={by} aria-pressed={f.id === chosen?.id} aria-label={`${own(f.name)}, ${own(a)}, ${tag}, ${tr('{time} left', { time: short(f.safeAt - now) })}`} onClick={() => onChoose(f.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoose(f.id); } }}><g className="face"><circle className="disc" r="24.500" /><circle className="rail" r={R} /><circle className="ring" r={R} transform="rotate(-90)" strokeDasharray={C} strokeDashoffset={C * (1 - share)} /><g transform="scale(.4)" dangerouslySetInnerHTML={{ __html: foodArt(f.art) }} /></g><text className="tagged" y="41">{tag}</text><text className="full" y="-57">{own(f.name)}</text></g>; })}
      {way.length > 0 && <g className="trip" data-at={middleOf(way)} data-ends={`${way[0]} ${way.at(-1)}`}><rect x="-38" y="-15" width="76" height="29" rx="14.500" /><text y="5">{tr('{n} min', { n: travelMin(from, here) })}</text></g>}
    </svg>, map.getCanvasContainer())}
    {failed && <div className="nomap" role="status"><p>{tr('The map could not load. Check your internet. The food list still works.')}</p><button className="btn small" onClick={() => setTurn(n => n + 1)}>{tr('Try again')}</button></div>}
    {moved && !failed && <button className="btn small showall" onClick={() => { onChoose(''); everything(); }}>{tr('Show all food')}</button>}
    <p className="credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>, <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a>, <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a></p>
    {!narrow && <div className="zoom"><button onClick={() => map?.zoomIn()} aria-label={tr('Zoom in')}>+</button><button onClick={() => map?.zoomOut()} aria-label={tr('Zoom out')}>−</button><button onClick={() => setBig(!big)} aria-pressed={big} aria-label={tr(big ? 'Make the map smaller' : 'Full screen map')} title={tr(big ? 'Make the map smaller' : 'Full screen map')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={big ? 'M10 4V10H4M14 4V10H20M10 20V14H4M14 20V14H20' : 'M4 10V4H10M14 4H20V10M4 14V20H10M20 14V20H14'} fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg></button></div>}
  </div>;
}
