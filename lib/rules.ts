import type { Claim, DB, Food, Role, Stage, Storage, User } from './types';

export const MIN = 60_000, HOUR = 60 * MIN;

export const ROLES: Record<Role, { name: string; does: string }> = {
  donor: { name: 'Kitchen', does: 'Gifts or sells extra food' },
  buyer: { name: 'Buyer', does: 'Buys meals at a low price' },
  shelter: { name: 'Shelter', does: 'Receives gifted meals' },
  volunteer: { name: 'Volunteer', does: 'Carries food to shelters' },
  moderator: { name: 'Moderator', does: 'Checks shelters and solves problems' },
  super: { name: 'Super Admin', does: 'Runs the whole system' },
};
export const isStaff = (u?: User | null) => u?.role === 'moderator' || u?.role === 'super';

export const STORAGE: Record<Storage, string> = { hot: 'Kept hot', chilled: 'In the fridge', counter: 'On the counter' };

export const AREAS: Record<string, [number, number]> = {
  Agargaon: [23.778, 90.374], Badda: [23.781, 90.427], Banani: [23.795, 90.4], Dhanmondi: [23.752, 90.376], Farmgate: [23.758, 90.39],
  Gulshan: [23.793, 90.416], Jatrabari: [23.711, 90.434], Kamrangirchar: [23.713, 90.372], Khilgaon: [23.752, 90.433], Lalbagh: [23.722, 90.388],
  Mirpur: [23.807, 90.372], 'Mirpur 1': [23.795, 90.352], Mohakhali: [23.777, 90.398], Mohammadpur: [23.766, 90.359], Motijheel: [23.733, 90.417], Rampura: [23.763, 90.421],
};

/* ---------- Food ---------- */

/** Available = total, minus every claim that was not cancelled. Never typed in by hand. */
export const available = (db: DB, f: Food) => f.total - db.claims.reduce((n, c) => n + (c.foodId === f.id && c.status !== 'cancelled' ? c.qty : 0), 0);

export function stageOf(db: DB, f: Food, now: number): Stage {
  if (f.hidden || f.safeAt <= now) return 'over';
  if (available(db, f) <= 0) return 'gone';
  if (f.mode === 'give') return 'give';
  if (now < f.saleEnds) return 'sale';
  return f.mode === 'both' ? 'give' : 'over';
}
export const isLive = (s: Stage) => s === 'sale' || s === 'give';

/** A sale stops early enough for the rest to reach a shelter. */
export const SALE_STOPS_BEFORE = { both: 90 * MIN, sell: 30 * MIN };

/* ---------- Claims ---------- */

export const OPEN: Claim['status'][] = ['reserved', 'requested', 'assigned', 'picked'];
export const isOpen = (c: Claim) => OPEN.includes(c.status);
/** An unfinished claim ends when the food is no longer safe. */
export const ranOut = (c: Claim, f: Food, now: number) => isOpen(c) && f.safeAt <= now;

/* ---------- Distance ---------- */

/** 100 units are one kilometre. */
export const project = ([lat, lon]: [number, number]): [number, number] => [(lon - 90.395) * 10160, -(lat - 23.762) * 11100];
export const place = (area: string) => project(AREAS[area] ?? AREAS.Farmgate);
/** Planning values for this version: time to pack, and straight-line speed through traffic. */
export const HANDOVER_MIN = 15, KM_PER_HOUR = 7;
export function travelMin(a: string, b: string) {
  const [x1, y1] = place(a), [x2, y2] = place(b);
  return Math.round(HANDOVER_MIN + Math.hypot(x1 - x2, y1 - y2) / 100 / KM_PER_HOUR * 60);
}
export const canReach = (f: Food, from: string, to: string, now: number) => travelMin(from, to) * MIN <= f.safeAt - now;

/* ---------- Badges: only meals that really arrived at a shelter count ---------- */

export const BADGES = [
  { id: 'mutho', name: 'Mutho', bn: 'মুঠো', means: 'A handful', at: 10 },
  { id: 'thala', name: 'Thala', bn: 'থালা', means: 'A full plate', at: 50 },
  { id: 'hari', name: 'Hari', bn: 'হাঁড়ি', means: 'A cooking pot', at: 200 },
  { id: 'dekchi', name: 'Dekchi', bn: 'ডেকচি', means: 'A feast pot', at: 500 },
] as const;
export type Badge = (typeof BADGES)[number];

function mealsOf(db: DB, donorId: string, done: Claim['status']) {
  const mine = new Set(db.foods.filter(f => f.donorId === donorId).map(f => f.id));
  return db.claims.reduce((n, c) => n + (c.status === done && mine.has(c.foodId) ? c.qty : 0), 0);
}
export const givenBy = (db: DB, u: User) => u.past.given + mealsOf(db, u.id, 'delivered');
export const soldBy = (db: DB, u: User) => u.past.sold + mealsOf(db, u.id, 'collected');
export const badgeFor = (meals: number): Badge | null => BADGES.filter(b => meals >= b.at).at(-1) ?? null;
export const nextBadge = (meals: number): Badge | null => BADGES.find(b => meals < b.at) ?? null;

/* ---------- Words ---------- */

export const clock = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(/\s/g, ' ');
export function countdown(ms: number) {
  if (ms <= 0) return '0:00';
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
}
export function short(ms: number) {
  if (ms <= 0) return 'Time up';
  const m = Math.ceil(ms / MIN);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
}
export const meals = (n: number) => `${n} meal${n === 1 ? '' : 's'}`;
