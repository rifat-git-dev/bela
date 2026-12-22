'use client';
import { useEffect, useRef } from 'react';
import { foodArt } from '@/lib/art';
import { HANDOVER_MIN, KM_PER_HOUR, MIN, isLive, place, project, short, stageOf } from '@/lib/rules';
import { useBela } from '@/lib/store';
import type { Food, User } from '@/lib/types';

/* Real places with simplified lines. */
type P = [number, number];
const line = (p: P[]) => 'M' + p.map(x => project(x).map(n => n.toFixed(0)).join(' ')).join('L');
const curve = (p: P[]) => { const q = p.map(project); let d = `M${q[0]}`; for (let i = 1; i < q.length - 1; i++) d += `Q${q[i]} ${(q[i][0] + q[i + 1][0]) / 2} ${(q[i][1] + q[i + 1][1]) / 2}`; return d + `L${q.at(-1)}`; };
const MAIN: P[][] = [
  [[23.92, 90.395], [23.852, 90.408], [23.822, 90.42], [23.806, 90.405], [23.778, 90.399], [23.758, 90.39], [23.738, 90.395], [23.728, 90.41], [23.71, 90.43], [23.69, 90.48]],
  [[23.83, 90.345], [23.795, 90.353], [23.774, 90.365], [23.752, 90.378], [23.733, 90.384], [23.72, 90.4]],
  [[23.822, 90.42], [23.781, 90.425], [23.763, 90.421], [23.75, 90.413], [23.733, 90.418], [23.71, 90.43]],
  [[23.84, 90.38], [23.807, 90.369], [23.778, 90.38], [23.758, 90.39]]];
const SMALL: P[][] = [[[23.807, 90.369], [23.795, 90.353]], [[23.807, 90.369], [23.806, 90.405]], [[23.794, 90.402], [23.793, 90.426]], [[23.779, 90.38], [23.778, 90.426]], [[23.752, 90.378], [23.75, 90.413], [23.75, 90.45]], [[23.766, 90.352], [23.758, 90.39]], [[23.733, 90.384], [23.733, 90.418], [23.735, 90.46]], [[23.733, 90.384], [23.717, 90.375]], [[23.72, 90.4], [23.708, 90.407]], [[23.752, 90.433], [23.733, 90.434], [23.711, 90.434]]];
const RIVER: P[] = [[23.93, 90.35], [23.87, 90.342], [23.83, 90.332], [23.79, 90.337], [23.76, 90.336], [23.735, 90.347], [23.711, 90.36], [23.704, 90.385], [23.705, 90.408], [23.693, 90.425], [23.675, 90.44], [23.64, 90.45]];
const name = (t: string, p: P, dy = 0) => { const [x, y] = project(p); return `<text class="placename" x="${x}" y="${y + dy}">${t}</text>`; };
const park = (p: P, w: number, h: number, a: number) => { const [x, y] = project(p); return `<rect class="park" x="${x - w}" y="${y - h}" width="${w * 2}" height="${h * 2}" rx="18" transform="rotate(${a} ${x} ${y})"/>`; };
const BASE = park([23.813, 90.345], 46, 40, 10) + park([23.7645, 90.378], 40, 28, -8) + park([23.7335, 90.3985], 28, 30, 5) + park([23.822, 90.392], 60, 38, 0)
  + `<path class="water" d="${curve(RIVER)}" stroke-width="66"/><path class="water" d="${curve([[23.93, 90.47], [23.85, 90.475], [23.79, 90.468], [23.74, 90.474], [23.69, 90.49]])}" stroke-width="38"/><path class="water" d="${curve([[23.752, 90.396], [23.757, 90.405], [23.766, 90.41], [23.77, 90.418]])}" stroke-width="24"/><path class="water" d="${curve([[23.757, 90.366], [23.75, 90.369], [23.743, 90.372], [23.739, 90.376]])}" stroke-width="13"/><path class="water" d="${curve([[23.806, 90.414], [23.796, 90.409], [23.784, 90.411]])}" stroke-width="14"/>`
  + SMALL.map(r => `<path class="road b" d="${line(r)}"/>`).join('') + MAIN.map(r => `<path class="road a" d="${line(r)}"/>`).join('')
  + `<path id="buri" d="${curve(RIVER)}" fill="none"/><text class="river" dy="7"><textPath href="#buri" startOffset="73%">Buriganga</textPath></text>` + name('Farmgate', [23.7595, 90.398]) + name('Shahbag', [23.741, 90.402]) + name('Agargaon', [23.78, 90.374], -16) + name('Rampura', [23.764, 90.433]) + name('Sadarghat', [23.711, 90.411]) + name('Kuril', [23.824, 90.431]);

const R = 41, C = 2 * Math.PI * R, SPREAD = [[0, 0], [128, 0], [64, 140], [-128, 0], [-64, 140], [192, 140]];

/** The circle is the area this food can still reach. It shrinks as the safe time runs down. */
export default function CityMap({ foods, chosen, onChoose, shelters, target }: { foods: Food[]; chosen?: Food; onChoose: (id: string) => void; shelters: { u: User; ok: boolean }[]; target?: User }) {
  const { db, user, now } = useBela(), box = useRef<HTMLDivElement>(null), id = chosen?.id;
  /* On phones the map is wider than the screen, so bring the chosen food to the middle. */
  useEffect(() => { const b = box.current, p = b?.querySelector('.pin[aria-pressed="true"]')?.getBoundingClientRect(); if (!b || !p || b.scrollWidth <= b.clientWidth) return; const o = b.getBoundingClientRect(); b.scrollBy({ left: p.left - o.left - o.width / 2 + p.width / 2, top: p.top - o.top - o.height / 2 + p.height / 2 }); }, [id]);
  if (!db) return <div className="mapbox" />;
  const areaOf = (f: Food) => db.users.find(u => u.id === f.donorId)!.area, seen: Record<string, number> = {};
  const pins = foods.map(f => { const a = areaOf(f), i = seen[a] = (seen[a] ?? -1) + 1, [x, y] = place(a), [dx, dy] = SPREAD[i % SPREAD.length]; return { f, x: x + dx, y: y + dy }; });
  const [x, y] = chosen ? place(areaOf(chosen)) : [0, 0], r = chosen && isLive(stageOf(db, chosen, now)) ? Math.max(0, ((chosen.safeAt - now) / MIN - HANDOVER_MIN) / 60 * KM_PER_HOUR * 100) : 0, mine = pins.find(p => p.f.id === id);
  return <div className="mapbox" ref={box}><svg className="map" viewBox="-640 -720 1290 1420" role="group" aria-label="Sketch map of Dhaka with food and shelters">
    <g dangerouslySetInnerHTML={{ __html: BASE }} />
    <path className="veil" d={'M-3000-3000H3000V3000H-3000Z' + (r ? `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` : '')} /><circle className="reach" cx={x} cy={y} r={r} />
    {target && mine && <path className="route" d={`M${mine.x} ${mine.y}L${place(target.area)}`} />}
    {shelters.map(({ u, ok }) => <g key={u.id} className={`hut${ok ? '' : ' no'}${u.id === user?.id ? ' mine' : ''}`} transform={`translate(${place(u.area)})`}><path d="M-27 2L0-24L27 2L20 2L20 24L-20 24L-20 2Z" /><path className="door" d="M-6 24L-6 8Q0 2 6 8L6 24Z" /><text y="48">{u.id === user?.id ? 'You' : u.area}</text></g>)}
    {pins.map(({ f, x, y }) => { const s = stageOf(db, f, now), tag = s === 'gone' ? 'All taken' : s === 'over' ? 'Time up' : short(f.safeAt - now), share = Math.max(0, Math.min(1, (f.safeAt - now) / (4 * 60 * MIN)));
      return <g key={f.id} className="pin" role="button" tabIndex={0} data-s={s} aria-pressed={f.id === id} aria-label={`${f.name}, ${areaOf(f)}, ${tag}`} transform={`translate(${x} ${y})`} onClick={() => onChoose(f.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoose(f.id); } }}><circle className="disc" r="50" /><circle className="rail" r={R} /><circle className="ring" r={R} transform="rotate(-90)" strokeDasharray={C} strokeDashoffset={C * (1 - share)} /><g transform="scale(.8)" dangerouslySetInnerHTML={{ __html: foodArt(f.art) }} /><text y="75">{tag}</text></g>; })}
  </svg><p className="key"><span><i />For sale</span><span><i className="g" />Gift for shelters</span></p></div>;
}
