/* Collects the driving route between every two areas once, so the site never waits for a route service.
   Run it again after changing AREAS in lib/areas.ts:  node --experimental-strip-types scripts/roads.mjs
   Routes: OSRM demo server. Road data: © OpenStreetMap contributors (ODbL). */
import fs from 'node:fs';
const { AREAS } = await import('../lib/areas.ts');
const names = Object.keys(AREAS), n = names.length;

/* One round trip that drives every ordered pair exactly once (Hierholzer), so a few long requests are enough. */
const left = names.map((_, i) => names.map((_, j) => j).filter(j => j !== i)), stack = [0], tour = [];
while (stack.length) { const v = stack[stack.length - 1]; if (left[v].length) stack.push(left[v].pop()); else tour.push(stack.pop()); }
tour.reverse();

/** Keeps the shape of a road within about eight metres and drops the other points. */
function simple(p, most = 8) {
  if (p.length < 3) return p;
  const kx = 101600, ky = 111000, [ax, ay] = p[0], [bx, by] = p[p.length - 1], dx = (bx - ax) * kx, dy = (by - ay) * ky, L = Math.hypot(dx, dy);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const x = (p[i][0] - ax) * kx, y = (p[i][1] - ay) * ky, d = L ? Math.abs(x * dy - y * dx) / L : Math.hypot(x, y); if (d > far) { far = d; at = i; } }
  return far > most ? [...simple(p.slice(0, at + 1), most).slice(0, -1), ...simple(p.slice(at), most)] : [p[0], p[p.length - 1]];
}

const km = names.map(() => names.map(() => 0)), paths = {}, STEP = 60;
for (let s = 0; s < tour.length - 1; s += STEP) {
  const part = tour.slice(s, s + STEP + 1), spots = part.map(i => { const [lat, lon] = AREAS[names[i]]; return `${lon},${lat}`; }).join(';');
  const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${spots}?steps=true&geometries=geojson&overview=false&continue_straight=false`), data = await r.json();
  if (data.code !== 'Ok') throw new Error(`${data.code}: ${data.message}`);
  data.routes[0].legs.forEach((leg, i) => {
    const [a, b] = [part[i], part[i + 1]], all = leg.steps.flatMap(x => x.geometry.coordinates).filter((p, k, q) => !k || p[0] !== q[k - 1][0] || p[1] !== q[k - 1][1]);
    km[a][b] = +(leg.distance / 1000).toFixed(2);
    /* Whole numbers, each point as the step from the one before: 1 = 0.00001 degree. */
    let [x, y] = [0, 0]; paths[`${a}-${b}`] = simple(all).flatMap(([lon, lat]) => { const [u, v] = [Math.round(lon * 1e5), Math.round(lat * 1e5)], out = [u - x, v - y]; [x, y] = [u, v]; return out; });
  });
  console.log(`${Math.min(s + STEP, tour.length - 1)} of ${tour.length - 1} routes`);
  await new Promise(r => setTimeout(r, 1200));
}
fs.writeFileSync('lib/road-km.json', JSON.stringify({ areas: names, km }) + '\n');
fs.writeFileSync('lib/road-paths.json', JSON.stringify(paths) + '\n');
