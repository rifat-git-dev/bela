/* Dhaka as a sketch: real places, simplified roads. Trips follow these roads. */

type Geo = [number, number];
export type Point = [number, number];

export const AREAS: Record<string, Geo> = {
  Agargaon: [23.778, 90.374], Badda: [23.781, 90.427], Banani: [23.795, 90.4], Dhanmondi: [23.752, 90.376], Farmgate: [23.758, 90.39],
  Gulshan: [23.793, 90.416], Jatrabari: [23.711, 90.434], Kamrangirchar: [23.713, 90.372], Khilgaon: [23.752, 90.433], Lalbagh: [23.722, 90.388],
  Mirpur: [23.807, 90.372], 'Mirpur 1': [23.795, 90.352], Mohakhali: [23.777, 90.398], Mohammadpur: [23.766, 90.359], Motijheel: [23.733, 90.417], Rampura: [23.763, 90.421],
};
export const MAIN_ROADS: Geo[][] = [
  [[23.92, 90.395], [23.852, 90.408], [23.822, 90.42], [23.806, 90.405], [23.778, 90.399], [23.758, 90.39], [23.738, 90.395], [23.728, 90.41], [23.71, 90.43], [23.69, 90.48]],
  [[23.83, 90.345], [23.795, 90.353], [23.774, 90.365], [23.752, 90.378], [23.733, 90.384], [23.72, 90.4]],
  [[23.822, 90.42], [23.781, 90.425], [23.763, 90.421], [23.75, 90.413], [23.733, 90.418], [23.71, 90.43]],
  [[23.84, 90.38], [23.807, 90.369], [23.778, 90.38], [23.758, 90.39]],
];
export const SMALL_ROADS: Geo[][] = [
  [[23.807, 90.369], [23.795, 90.353]], [[23.807, 90.369], [23.806, 90.405]], [[23.794, 90.402], [23.793, 90.426]], [[23.779, 90.38], [23.778, 90.426]],
  [[23.752, 90.378], [23.75, 90.413], [23.75, 90.45]], [[23.766, 90.352], [23.758, 90.39]], [[23.733, 90.384], [23.733, 90.418], [23.735, 90.46]],
  [[23.733, 90.384], [23.717, 90.375]], [[23.72, 90.4], [23.708, 90.407]], [[23.752, 90.433], [23.733, 90.434], [23.711, 90.434]],
  [[23.774, 90.365], [23.779, 90.38]], [[23.759, 90.4186], [23.752, 90.433]], [[23.717, 90.375], [23.7205, 90.388], [23.72, 90.4]],
];

/** 100 units are one kilometre. */
export const project = ([lat, lon]: Geo): Point => [(lon - 90.395) * 10160, -(lat - 23.762) * 11100];
export const place = (area: string) => project(AREAS[area] ?? AREAS.Farmgate);
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The closest area to a real position, or nothing when it is far outside the city. */
export function nearestArea(lat: number, lon: number): string | null {
  const here = project([lat, lon]), [area, d] = Object.keys(AREAS).map(a => [a, far(place(a), here)] as const).sort((a, b) => a[1] - b[1])[0];
  return d < 800 ? area : null;
}

/* ---------- The road network ---------- */

const nodes: Point[] = [], links: { to: number; d: number }[][] = [];
/** Points closer than three units are one crossing. */
function node(p: Point) { const i = nodes.findIndex(n => far(n, p) < 3); if (i >= 0) return i; links.push([]); return nodes.push(p) - 1; }
function link(a: number, b: number) { if (a === b || links[a].some(l => l.to === b)) return; const d = far(nodes[a], nodes[b]); links[a].push({ to: b, d }); links[b].push({ to: a, d }); }
const along = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** How far along a stretch of road the closest point to p lies, from 0 to 1. */
const nearestOn = (a: Point, b: Point, p: Point) => Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / far(a, b) ** 2));

const stretches = [...MAIN_ROADS, ...SMALL_ROADS].flatMap(r => { const p = r.map(project); return p.slice(1).map((b, i) => ({ a: p[i], b, stops: [0, 1] })); });
const spurs: [Point, Point][] = [];
/* Roads that cross meet there. A road that ends just beside another one joins it. */
for (const s of stretches) for (const o of stretches) {
  if (s === o) continue;
  const [rx, ry] = [s.b[0] - s.a[0], s.b[1] - s.a[1]], [qx, qy] = [o.b[0] - o.a[0], o.b[1] - o.a[1]], cross = rx * qy - ry * qx;
  if (Math.abs(cross) > 1e-6) { const t = ((o.a[0] - s.a[0]) * qy - (o.a[1] - s.a[1]) * qx) / cross, u = ((o.a[0] - s.a[0]) * ry - (o.a[1] - s.a[1]) * rx) / cross; if (t > 0 && t < 1 && u >= 0 && u <= 1) s.stops.push(t); }
  for (const end of [o.a, o.b]) { const t = nearestOn(s.a, s.b, end), p = along(s.a, s.b, t); if (far(p, end) < 25) { s.stops.push(t); spurs.push([p, end]); } }
}
/* Every area joins the road nearest to it. */
for (const area of Object.keys(AREAS)) {
  const p = place(area), [best] = stretches.map(s => { const t = nearestOn(s.a, s.b, p); return { s, t, d: far(along(s.a, s.b, t), p) }; }).sort((a, b) => a.d - b.d);
  best.s.stops.push(best.t); spurs.push([along(best.s.a, best.s.b, best.t), p]);
}
for (const s of stretches) { const ids = s.stops.sort((a, b) => a - b).map(t => node(along(s.a, s.b, t))); ids.slice(1).forEach((id, i) => link(ids[i], id)); }
for (const [a, b] of spurs) link(node(a), node(b));

/** Shortest road distance from one area to every crossing, and the way back. */
const known = new Map<string, { dist: number[]; back: number[] }>();
function search(area: string) {
  const old = known.get(area); if (old) return old;
  const dist = nodes.map(() => Infinity), back = nodes.map(() => -1), open = new Set([node(place(area))]); dist[[...open][0]] = 0;
  while (open.size) { const i = [...open].reduce((a, b) => dist[b] < dist[a] ? b : a); open.delete(i); for (const { to, d } of links[i]) if (dist[i] + d < dist[to]) { dist[to] = dist[i] + d; back[to] = i; open.add(to); } }
  const found = { dist, back }; known.set(area, found); return found;
}
export const roadLength = (from: string, to: string) => search(from).dist[node(place(to))];
export function roadPath(from: string, to: string): Point[] {
  const { back } = search(from), path: Point[] = []; for (let i = node(place(to)); i >= 0; i = back[i]) path.unshift(nodes[i]);
  return path;
}
/** Every piece of road that can be reached from an area within a distance. */
export function roadsWithin(from: string, most: number): [Point, Point][] {
  const { dist } = search(from), out: [Point, Point][] = [];
  links.forEach((ls, i) => ls.forEach(({ to, d }) => { const left = most - dist[i]; if (left > 0) out.push([nodes[i], along(nodes[i], nodes[to], Math.min(1, left / d))]); }));
  return out;
}
/** The point halfway along a path. */
export function halfway(path: Point[]): Point {
  let left = path.slice(1).reduce((n, p, i) => n + far(path[i], p), 0) / 2;
  for (let i = 1; i < path.length; i++) { const d = far(path[i - 1], path[i]); if (d >= left) return along(path[i - 1], path[i], d ? left / d : 0); left -= d; }
  return path[0];
}
