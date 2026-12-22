import { roadLength } from './dhaka';
import { digits, isBangla, latin, own, tr } from './lang';
import type { Art, Claim, DB, Food, Part, Post, Role, Stage, Storage, Topic, User } from './types';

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

export { AREAS, nearestArea, place, project } from './dhaka';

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

/** Planning values for this version: time to pack, and speed along the roads through traffic. */
export const HANDOVER_MIN = 15, KM_PER_HOUR = 9;
export const travelMin = (a: string, b: string) => Math.round(HANDOVER_MIN + roadLength(a, b) / 100 / KM_PER_HOUR * 60);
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

/* ---------- Adda, the community chat ---------- */

export const TOPICS: { id: Topic; name: string; about: string }[] = [
  { id: 'gifts', name: 'Gifts', about: 'Kitchens gift food here. Shelters receive it here.' },
  { id: 'needs', name: 'Needs', about: 'Shelters say how many meals they need tonight.' },
  { id: 'safety', name: 'Food safety', about: 'Ask before you serve.' },
  { id: 'rides', name: 'Volunteers', about: 'Plan who carries what.' },
];
/** Meals already on the way to the shelter that asked. */
export function promised(db: DB, need: Post) {
  const gifts = new Set(db.posts.filter(p => p.forId === need.id).map(p => p.foodId));
  return db.claims.reduce((n, c) => n + (c.userId === need.userId && gifts.has(c.foodId) && c.status !== 'cancelled' && c.status !== 'rejected' ? c.qty : 0), 0);
}
/** Who this person may talk to about a message: its writer, and anyone who shares a delivery of that gift with them. */
export function peopleFor(db: DB, post: Post, me: User): { id: string; why: string }[] {
  const out = new Map<string, string>(), add = (id: string | null, why: string) => { if (id && id !== me.id && !out.has(id)) out.set(id, why); };
  const gifts = post.need ? db.posts.filter(p => p.forId === post.id) : post.foodId ? [post] : [];
  add(post.userId, post.foodId ? 'Gave this food' : post.need ? 'Asked for food' : 'Wrote this message');
  for (const g of gifts) {
    const claims = db.claims.filter(c => c.foodId === g.foodId && c.status !== 'cancelled');
    for (const c of claims) if (me.id === g.userId || me.id === c.userId || me.id === c.volunteerId) { add(g.userId, 'Gave this food'); add(c.userId, 'Receives this food'); add(c.volunteerId, 'Carries this food'); }
  }
  return [...out].map(([id, why]) => ({ id, why }));
}
export const talkOf = (db: DB, postId: string, a: string, b: string) => db.talks.find(t => t.postId === postId && t.people.includes(a) && t.people.includes(b));
export const talkTitle = (db: DB, p?: Post) => !p ? tr('a message') : p.foodId ? own(db.foods.find(f => f.id === p.foodId)?.name ?? '') || tr('a gift') : p.need ? tr('{meals} needed', { meals: meals(p.need) }) : own(p.text);
export const MAX_TEXT = 300;
/** Finds a Bangladeshi mobile number, also when it is written with spaces, dashes or Bangla digits. */
export const hasPhone = (text: string) => /(?:^|\D)(?:880|0)?1[3-9]\d{8}(?!\d)/.test(latin(text).replace(/(\d)[\s().-]+(?=\d)/g, '$1'));

/* ---------- Choices in the food forms ---------- */

/** Picture, name, and a first description that the kitchen can change. */
export const DISHES: [Art, string, string][] = [
  ['biryani', 'Biryani', 'Spiced rice cooked with meat.'], ['khichuri', 'Khichuri', 'Rice and lentils cooked soft together.'], ['polao', 'Polao', 'Fragrant plain rice with light spices.'], ['roast', 'Meat curry', 'Meat in a thick, spiced gravy.'],
  ['dal', 'Dal', 'Cooked lentils. Soft and easy to eat.'], ['sabji', 'Vegetables', 'Mixed vegetables with light spices.'], ['paratha', 'Bread', 'Flat bread fried on a pan.'], ['sweets', 'Sweets', 'Soft sweets in sugar syrup.'],
];
export const PARTS: Record<Part, string> = { beef: 'Beef', mutton: 'Mutton', chicken: 'Chicken', fish: 'Fish', egg: 'Egg', milk: 'Milk', nuts: 'Nuts' };
export const MAX_ABOUT = 120;
/** One plain sentence about what is in the food. */
export const contents = (f: Food) => f.has.length ? tr('Contains {list}.', { list: f.has.map(p => tr(PARTS[p]).toLowerCase()).join(', ').replace(/, ([^,]+)$/, ` ${tr('and')} $1`) }) : tr('The kitchen says it has no meat, fish, egg, milk or nuts.');
export const COOKED: [number, string][] = [[0, 'Just now'], [30, '30 minutes ago'], [60, '1 hour ago'], [120, '2 hours ago'], [180, '3 hours ago'], [360, '6 hours ago'], [720, '12 hours ago']];

/* ---------- Words ---------- */

export function ago(ms: number) { const m = Math.floor(ms / MIN); return m < 1 ? tr('now') : m < 60 ? tr('{n} min ago', { n: m }) : tr('{n}h ago', { n: Math.floor(m / 60) }); }

/** Bangla names the part of the day instead of am and pm. */
const PARTS_OF_DAY: [number, string][] = [[4, 'রাত'], [6, 'ভোর'], [12, 'সকাল'], [15, 'দুপুর'], [18, 'বিকাল'], [20, 'সন্ধ্যা'], [24, 'রাত']];
export const hands = (t: number) => { const d = new Date(t); return digits(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`); };
export const clock = (t: number) => isBangla() ? `${PARTS_OF_DAY.find(([end]) => new Date(t).getHours() < end)![1]} ${hands(t)}` : new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(/\s/g, ' ');
export function countdown(ms: number) {
  if (ms <= 0) return digits('0:00');
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
  return digits(h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`);
}
export function short(ms: number) {
  if (ms <= 0) return tr('Time up');
  const m = Math.ceil(ms / MIN);
  return m < 60 ? tr('{n} min', { n: m }) : tr('{h}h {m}m', { h: Math.floor(m / 60), m: m % 60 });
}
/** The same time with shorter Bangla units, for the narrow tags on the plate. */
export const tiny = (ms: number) => short(ms).replace('ঘণ্টা', 'ঘ').replace('মিনিট', 'মি');
export const meals = (n: number) => n === 1 ? tr('1 meal') : tr('{n} meals', { n });
