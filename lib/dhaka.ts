import { AREAS } from './areas';
import table from './road-km.json';

/* Real driving routes between the areas, collected once by scripts/roads.mjs from OpenStreetMap data. */

export type LonLat = [number, number];
export type Paths = Record<string, number[]>;
const id = (area: string) => table.areas.indexOf(area in AREAS ? area : 'Farmgate');

export const spot = (area: string): LonLat => { const [lat, lon] = AREAS[area] ?? AREAS.Farmgate; return [lon, lat]; };
/** Kilometres along the road from one area to another. */
export const roadKm = (from: string, to: string) => table.km[id(from)][id(to)];
/** The shapes are only needed on the map, so they are loaded there. */
export const loadPaths = () => import('./road-paths.json').then(m => m.default as Paths);

const length = (a: LonLat, b: LonLat) => Math.hypot((a[0] - b[0]) * 101.6, (a[1] - b[1]) * 111);
const total = (p: LonLat[]) => p.slice(1).reduce((n, q, i) => n + length(p[i], q), 0);
export function roadPath(paths: Paths, from: string, to: string): LonLat[] {
  const steps = paths[`${id(from)}-${id(to)}`] ?? [], out: LonLat[] = []; let [x, y] = [0, 0];
  for (let i = 0; i < steps.length; i += 2) { x += steps[i]; y += steps[i + 1]; out.push([x / 1e5, y / 1e5]); }
  return out;
}
/** The point halfway along a path. */
export function middleOf(path: LonLat[]): LonLat {
  let left = total(path) / 2;
  for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], d = length(a, b); if (d >= left && d > 0) return [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d]; left -= d; }
  return path[0];
}
