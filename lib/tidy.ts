/* Finds a free place on the map for every area name and price tag, so nothing is printed half under a food picture. */
export type XY = [number, number];
/** left, top, right, bottom in pixels */
export type Box = [number, number, number, number];
export interface Pin { id: string; area: string; x: number; y: number; r: number; tag: number; first: boolean }
export interface Name { id: string; x: number; y: number; r: number; w: number; food: boolean }

const GAP = 2, TAG = 15, NAME = 17;
const box = (x: number, y: number, w: number, h: number): Box => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
const cross = (a: Box, b: Box) => a[0] < b[2] + GAP && a[2] + GAP > b[0] && a[1] < b[3] + GAP && a[3] + GAP > b[1];
const under = (a: Box, p: Pin) => Math.hypot(p.x - Math.max(a[0], Math.min(p.x, a[2])), p.y - Math.max(a[1], Math.min(p.y, a[3]))) < p.r + 1;

/** The answer holds the middle of each word, measured from its own marker. Null means there is no room until the person zooms in. */
export function tidy(pins: Pin[], names: Name[], taken: Box[]) {
  const used = [...taken], tags: Record<string, XY | null> = {}, words: Record<string, XY | null> = {};
  const seat = (x: number, y: number, w: number, h: number, places: XY[]) => {
    const spot = places.find(([dx, dy]) => { const b = box(x + dx, y + dy, w, h); return !pins.some(p => under(b, p)) && !used.some(u => cross(b, u)); });
    if (spot) used.push(box(x + spot[0], y + spot[1], w, h));
    return spot ?? null;
  };
  const tag = (p: Pin) => { const side = p.r + 5 + p.tag / 2, down = p.r + 11; tags[p.id] = seat(p.x, p.y, p.tag, TAG, [[0, down], [side, 0], [-side, 0], [0, -down], [side * .8, p.r * .8], [-side * .8, p.r * .8]]); };
  pins.filter(p => p.first).forEach(tag);
  for (const n of names) {
    const up = n.r + 11.5, low = n.r + 34, side = n.r + 7 + n.w / 2, slide = n.w * .38;
    /* A name that lands nearer to the food of another area would mislead, so that place is skipped. */
    const clear = ([dx, dy]: XY) => !pins.some(p => p.area !== n.id && Math.hypot(n.x + dx - p.x, n.y + dy - p.y) < Math.hypot(dx, dy));
    const places: XY[] = n.food ? [[0, -up], [slide, -up], [-slide, -up], [-side, 0], [side, 0], [-side, -n.r * .7], [side, -n.r * .7], [0, low], [0, n.r + 11.5]] : [[0, 15], [-side, 0], [side, 0], [0, 34], [0, -58]];
    words[n.id] = seat(n.x, n.y, n.w, NAME, places.filter(clear));
  }
  pins.filter(p => !p.first).forEach(tag);
  return { tags, words };
}
