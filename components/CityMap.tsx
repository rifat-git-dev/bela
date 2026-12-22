'use client';
import { useEffect, useRef, useState } from 'react';
import { foodArt } from '@/lib/art';
import { AREAS, HANDOVER_MIN, KM_PER_HOUR, MIN, place, project, short, stageOf, travelMin } from '@/lib/rules';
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
const park = (p: P, w: number, h: number, a: number) => { const [x, y] = project(p); return `<rect class="park" x="${x - w}" y="${y - h}" width="${w * 2}" height="${h * 2}" rx="18" transform="rotate(${a} ${x} ${y})"/>`; };
const BASE = park([23.813, 90.345], 46, 40, 10) + park([23.7645, 90.378], 40, 28, -8) + park([23.7335, 90.3985], 28, 30, 5) + park([23.822, 90.392], 60, 38, 0)
  + `<path class="water" d="${curve(RIVER)}" stroke-width="66"/><path class="water" d="${curve([[23.93, 90.47], [23.85, 90.475], [23.79, 90.468], [23.74, 90.474], [23.69, 90.49]])}" stroke-width="38"/><path class="water" d="${curve([[23.752, 90.396], [23.757, 90.405], [23.766, 90.41], [23.77, 90.418]])}" stroke-width="24"/><path class="water" d="${curve([[23.757, 90.366], [23.75, 90.369], [23.743, 90.372], [23.739, 90.376]])}" stroke-width="13"/><path class="water" d="${curve([[23.806, 90.414], [23.796, 90.409], [23.784, 90.411]])}" stroke-width="14"/>`
  + SMALL.map(r => `<path class="road b" d="${line(r)}"/>`).join('') + MAIN.map(r => `<path class="road a" d="${line(r)}"/>`).join('');
const RIVER_LINE = curve(RIVER);
/* Well-known places that are not one of the areas people can choose. */
const EXTRA: [string, P][] = [['Shahbag', [23.741, 90.396]], ['Sadarghat', [23.708, 90.411]], ['Kuril', [23.822, 90.42]]];

const R = 20, C = 2 * Math.PI * R, SPREAD = [[0, 0], [56, 0], [28, 66], [-56, 0], [-28, 66], [84, 66]];
interface View { x: number; y: number; w: number }
const WIDEST = 1900, CLOSEST = 320;

/** A sketch map that can be dragged and zoomed. Markers keep the same size on screen at every zoom. */
export default function CityMap({ foods, chosen, onChoose, shelters, here }: { foods: Food[]; chosen?: Food; onChoose: (id: string) => void; shelters: { u: User; ok: boolean }[]; here: string }) {
  const { db, now } = useBela(), box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 0, h: 0 }), [view, setView] = useState<View>({ x: 0, y: 0, w: 1300 });
  const at = useRef(view), glide = useRef<ReturnType<typeof setInterval>>(undefined), fingers = useRef(new Map<number, { x: number; y: number }>()), moved = useRef(false);
  const show = (v: View) => { at.current = { x: Math.max(-700, Math.min(750, v.x)), y: Math.max(-800, Math.min(900, v.y)), w: Math.max(CLOSEST, Math.min(WIDEST, v.w)) }; setView(at.current); };
  const move = (to: View) => {
    clearInterval(glide.current); const from = at.current, t0 = Date.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350;
    glide.current = setInterval(() => { const p = ms ? Math.min(1, (Date.now() - t0) / ms) : 1, e = 1 - (1 - p) ** 3; show({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e }); if (p === 1) clearInterval(glide.current); }, 16);
  };
  const areaOf = (f: Food) => db!.users.find(u => u.id === f.donorId)!.area;
  const reach = (f: Food) => Math.max(0, ((f.safeAt - now) / MIN - HANDOVER_MIN) / 60 * KM_PER_HOUR * 100);
  /** Fits a set of points on the screen, with room for markers around them. */
  const fit = (pts: number[][]) => {
    if (!pts.length || !size.w) return; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const w = Math.max(520, (x1 - x0) / Math.max(.4, 1 - 130 / size.w), (y1 - y0) / Math.max(.4, 1 - 250 / size.h) * size.w / size.h);
    /* Sits a little high, because the chat and clock buttons cover the bottom corner. */
    move({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 34 * w / size.w, w });
  };
  const everything = () => fit([...foods.map(f => place(areaOf(f))), ...(here ? [place(here)] : [])]);
  useEffect(() => { const el = box.current!, o = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); o.observe(el); return () => { o.disconnect(); clearInterval(glide.current); }; }, []);
  useEffect(() => {
    if (!db || !size.w) return;
    if (!chosen) return everything();
    const k = place(areaOf(chosen)), r = Math.min(700, reach(chosen)); fit(here ? [k, place(here), ...shelters.filter(s => s.ok).slice(0, 2).map(s => place(s.u.area))] : [[k[0] - r, k[1] - r], [k[0] + r, k[1] + r]]);
  }, [chosen?.id, here, !db, size.w, size.h]);
  useEffect(() => {
    const el = box.current!, wheel = (e: WheelEvent) => { e.preventDefault(); clearInterval(glide.current); zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }, []);
  /** Zooms while keeping the point under the finger or mouse in place. */
  function zoom(by: number, px?: number, py?: number) {
    const b = box.current!.getBoundingClientRect(), v = at.current, w = Math.max(CLOSEST, Math.min(WIDEST, v.w * by)), dx = px === undefined ? 0 : (px - b.left) / b.width - .5, dy = py === undefined ? 0 : ((py - b.top) / b.height - .5) * b.height / b.width;
    show({ x: v.x + dx * (v.w - w), y: v.y + dy * (v.w - w), w });
  }
  const step = (by: number) => move({ ...at.current, w: Math.max(CLOSEST, Math.min(WIDEST, at.current.w * by)) });
  const down = (e: React.PointerEvent) => { if (!fingers.current.size) moved.current = false; fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); clearInterval(glide.current); };
  const drag = (e: React.PointerEvent) => {
    const all = fingers.current, was = all.get(e.pointerId); if (!was) return;
    if (!moved.current && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 6) return;
    moved.current = true; box.current!.setPointerCapture(e.pointerId);
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1], u = at.current.w / size.w;
    if (other) zoom(Math.hypot(was.x - other.x, was.y - other.y) / Math.max(20, Math.hypot(e.clientX - other.x, e.clientY - other.y)), (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
    else show({ ...at.current, x: at.current.x - (e.clientX - was.x) * u, y: at.current.y - (e.clientY - was.y) * u });
    all.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const up = (e: React.PointerEvent) => { fingers.current.delete(e.pointerId); };

  const k = view.w / (size.w || 900), h = view.w * (size.h || 700) / (size.w || 900), seen: Record<string, number> = {};
  const pins = !db ? [] : foods.map(f => { const a = areaOf(f), i = seen[a] = (seen[a] ?? -1) + 1, [x, y] = place(a), [dx, dy] = SPREAD[i % SPREAD.length]; return { f, x: x + dx * k, y: y + dy * k }; });
  const mine = pins.find(p => p.f.id === chosen?.id), r = chosen ? reach(chosen) : 0, [cx, cy] = chosen && db ? place(areaOf(chosen)) : [0, 0], me = here ? place(here) : null, busy = new Set([...Object.keys(seen), ...shelters.map(s => s.u.area), here]);
  const put = (x: number, y: number) => `translate(${x} ${y}) scale(${k})`;
  return <div className="mapbox" ref={box}>
    {size.w > 0 && <svg className="map" viewBox={`${view.x - view.w / 2} ${view.y - h / 2} ${view.w} ${h}`} role="group" aria-label="Sketch map of Dhaka city with food and shelters" onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
      <g dangerouslySetInnerHTML={{ __html: BASE }} /><path id="buri" d={RIVER_LINE} fill="none" /><text className="river" style={{ fontSize: Math.min(40, 14 * k) }} dy={4 * k}><textPath href="#buri" startOffset="66%">Buriganga river</textPath></text>
      {chosen && r > 0 && <><path className="veil" d={`M-5000-5000H5000V5000H-5000ZM${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`} /><circle className="reach" cx={cx} cy={cy} r={r} style={{ strokeWidth: 3.5 * k }} /></>}
      {[...Object.entries(AREAS).map(([t, p]) => [t, p] as const), ...EXTRA].map(([t, p]) => busy.has(t) || k < 2.3 ? <text key={t} className="placename" transform={put(...project(p))} y={t === here ? 20 : busy.has(t) ? -30 : 5}>{t}</text> : null)}
      {shelters.map(({ u, ok }) => <g key={u.id} className={ok ? 'hut' : 'hut no'} transform={put(...place(u.area))}><title>{u.name}</title><path d="M-15 1L0-14L15 1L11 1L11 14L-11 14L-11 1Z" /><path className="door" d="M-3.500 14L-3.500 5Q0 1.500 3.500 5L3.500 14Z" /><text y="28">Shelter</text></g>)}
      {mine && me && <path className="route" d={`M${mine.x} ${mine.y}L${me}`} style={{ strokeWidth: 5 * k, strokeDasharray: `${.1 * k} ${10 * k}` }} />}
      {me && <g className="me" transform={put(...me)}><path d="M0 0C-6-11-15-17-15-27A15 15 0 0 1 15-27C15-17 6-11 0 0Z" /><circle cy="-27" r="5.500" /><text x="21" y="-22">You</text></g>}
      {pins.map(({ f, x, y }) => { const s = stageOf(db!, f, now), tag = s === 'sale' ? `৳${f.price}` : 'Gift', share = Math.max(0, Math.min(1, (f.safeAt - now) / (4 * 60 * MIN))), on = f.id === chosen?.id, choose = () => { if (!moved.current) onChoose(f.id); };
        return <g key={f.id} className="pin" role="button" tabIndex={0} data-s={s} aria-pressed={on} aria-label={`${f.name}, ${areaOf(f)}, ${tag}, ${short(f.safeAt - now)} left`} transform={put(x, y)} onClick={choose} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChoose(f.id); } }}><circle className="disc" r="24.500" /><circle className="rail" r={R} /><circle className="ring" r={R} transform="rotate(-90)" strokeDasharray={C} strokeDashoffset={C * (1 - share)} /><g transform="scale(.4)" dangerouslySetInnerHTML={{ __html: foodArt(f.art) }} /><text y="39">{tag}</text><text className="full" y="-48">{f.name}</text></g>; })}
      {/* Left out when the two markers are too close together for a label. */}
      {mine && me && Math.hypot(mine.x - me[0], mine.y - me[1]) > 125 * k && <g className="trip" transform={put((mine.x + me[0]) / 2, (mine.y + me[1]) / 2)}><rect x="-34" y="-15" width="68" height="29" rx="14.500" /><text y="5">{travelMin(areaOf(chosen!), here)} min</text></g>}
      {chosen && r > 0 && <g className="limit" transform={put(cx, cy - r)}><rect x="-86" y="-13" width="172" height="26" rx="13" /><text y="5">Still good up to here</text></g>}
    </svg>}
    <div className="zoom"><button onClick={() => step(1 / 1.5)} aria-label="Zoom in">+</button><button onClick={() => step(1.5)} aria-label="Zoom out">−</button><button className="whole" onClick={everything}>All</button></div>
  </div>;
}
