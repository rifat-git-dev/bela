'use client';
import { useSyncExternalStore } from 'react';
import { HOUR, MIN, SALE_STOPS_BEFORE, available, canReach, isLive, isOpen, isStaff, ranOut, stageOf } from './rules';
import { newCode, newId, sampleFoods, seed } from './seed';
import type { Art, Claim, DB, Food, Mode, Role, Settings, Storage, User } from './types';

/* Phase 1 keeps the records in this browser. Every rule is checked here again,
   so hiding a button is never the only control. Phase 2 moves these actions to a server. */

interface State { db: DB | null; userId: string | null; now: number; ahead: number; toast: string }
const KEY = 'bela:data:v1', WHO = 'bela:user:v1';
let state: State = { db: null, userId: null, now: 0, ahead: 0, toast: '' };
const blank = state, listeners = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach(l => l()); };
const read = (): DB | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };

let running = false;
function start() {
  if (running) return; running = true;
  const now = Date.now(); let db = read();
  if (!db) { db = seed(now); localStorage.setItem(KEY, JSON.stringify(db)); }
  /* The signed-in person is kept per tab, so two tabs can show two roles side by side. */
  set({ db, now, userId: sessionStorage.getItem(WHO) });
  setInterval(() => set({ now: Date.now() + state.ahead }), 1000);
  addEventListener('storage', e => { if (e.key === KEY) set({ db: read() ?? state.db }); });
}
const subscribe = (l: () => void) => { listeners.add(l); start(); return () => { listeners.delete(l); }; };

export function useBela() {
  const s = useSyncExternalStore(subscribe, () => state, () => blank);
  return { ...s, user: s.db?.users.find(u => u.id === s.userId) ?? null };
}

let timer: ReturnType<typeof setTimeout>;
export function say(toast: string) { clearTimeout(timer); set({ toast }); timer = setTimeout(() => set({ toast: '' }), 4500); }

/** Runs one action on a copy. A returned string is the reason it was refused; nothing is saved then. */
function act(done: string, fn: (db: DB, me: User, now: number) => string | void): string {
  const db = structuredClone(read() ?? state.db!), me = db.users.find(u => u.id === state.userId);
  const no = !me ? 'Sign in first.' : me.suspended ? 'This account is paused. Contact a moderator.' : fn(db, me, state.now);
  if (no) { say(no); return no; }
  localStorage.setItem(KEY, JSON.stringify(db)); set({ db }); if (done) say(done);
  return '';
}
const NOT_YOURS = 'Your account cannot do this.';
const food = (db: DB, id: string) => db.foods.find(f => f.id === id)!;
const claimOf = (db: DB, id: string) => { const c = db.claims.find(x => x.id === id)!; return { c, f: food(db, c.foodId) }; };
const areaOf = (db: DB, id: string) => db.users.find(u => u.id === id)!.area;
const LATE = 'The safe time has passed. This food must not be served.';

/* ---------- Session and demo tools ---------- */
export function signIn(id: string) { sessionStorage.setItem(WHO, id); set({ userId: id }); }
export function signOut() { sessionStorage.removeItem(WHO); set({ userId: null }); }
export function signUp(v: { name: string; role: Role; area: string }) {
  if (!['donor', 'buyer', 'shelter', 'volunteer'].includes(v.role)) return;
  const db = structuredClone(read() ?? state.db!), u: User = { id: newId(), name: v.name.trim(), role: v.role, area: v.area, verified: v.role !== 'shelter', suspended: false, past: { given: 0, sold: 0 } };
  db.users.push(u); localStorage.setItem(KEY, JSON.stringify(db)); set({ db }); signIn(u.id);
}
export const setAhead = (ahead: number) => set({ ahead, now: Date.now() + ahead });
export function freshEvening() {
  const db = structuredClone(state.db!); db.foods.push(...sampleFoods(Date.now()));
  localStorage.setItem(KEY, JSON.stringify(db)); set({ db }); setAhead(0); say('Sample food for tonight is ready.');
}
export function startOver() { const db = seed(Date.now()); localStorage.setItem(KEY, JSON.stringify(db)); signOut(); set({ db }); setAhead(0); say('The demo is back to the beginning.'); }

/* ---------- Kitchens ---------- */
export interface NewFood { name: string; art: Art; total: number; cookedAgo: number; storage: Storage; mode: Mode; price: number; was: number }
/** Shared by the form and the save action, so both always agree. */
export function planFood(v: NewFood, s: Settings, now: number) {
  const cookedAt = now - v.cookedAgo * MIN, safeAt = cookedAt + s.hours[v.storage] * HOUR, left = safeAt - now;
  const saleEnds = v.mode === 'give' ? 0 : safeAt - SALE_STOPS_BEFORE[v.mode], maxPrice = Math.floor(v.was * s.maxPricePercent / 100);
  const time = left < 30 * MIN ? 'This food has too little safe time left to hand over.' : v.mode !== 'give' && saleEnds - now < 10 * MIN ? 'There is not enough time left to sell this. Gift it instead.' : '';
  const price = v.mode === 'give' ? '' : v.was <= 0 ? 'Enter the usual price.' : v.price <= 0 ? 'Enter your price.' : v.price > maxPrice ? `The price can be ৳${maxPrice} at most, ${s.maxPricePercent}% of the usual price.` : '';
  const name = v.name.trim() ? '' : 'Give the food a name.', total = v.total >= 1 && v.total <= 1000 && Number.isInteger(v.total) ? '' : 'Enter a number from 1 to 1000.';
  return { cookedAt, safeAt, saleEnds, maxPrice, errors: { name, total, time, price } };
}
export const postFood = (v: NewFood) => act('Your food is on Bela now.', (db, me, now) => {
  if (me.role !== 'donor') return NOT_YOURS;
  const p = planFood(v, db.settings, now), bad = Object.values(p.errors).find(Boolean);
  if (bad) return bad;
  const free = v.mode === 'give';
  db.foods.push({ id: newId(), donorId: me.id, name: v.name.trim(), art: v.art, total: v.total, storage: v.storage, mode: v.mode, cookedAt: p.cookedAt, safeAt: p.safeAt, saleEnds: p.saleEnds, price: free ? 0 : v.price, was: free ? 0 : v.was, hidden: false });
});
export const giveRest = (id: string) => act('Thank you. The rest is now a gift for shelters.', (db, me, now) => {
  const f = food(db, id); if (f.donorId !== me.id) return NOT_YOURS;
  if (stageOf(db, f, now) !== 'sale') return 'This food is not on sale.';
  f.mode = 'give';
});
export const takeDown = (id: string) => act('Taken down.', (db, me) => {
  const f = food(db, id); if (f.donorId !== me.id && !isStaff(me)) return NOT_YOURS;
  if (!isStaff(me) && db.claims.some(c => c.foodId === id && isOpen(c))) return 'People are waiting for this food. Hand it over first.';
  f.hidden = true;
});
export const handOver = (id: string, code: string) => act('Handed over. Enjoy the meal!', (db, me, now) => {
  const { c, f } = claimOf(db, id); if (f.donorId !== me.id) return NOT_YOURS;
  if (c.status !== 'reserved') return 'This order is already closed.';
  if (ranOut(c, f, now)) return LATE;
  if (code !== c.pickupCode) return 'That code does not match. Ask the buyer to show it again.';
  c.status = 'collected';
});

/* ---------- Buyers and shelters ---------- */
export const claimFood = (id: string, qty: number) => act('', (db, me, now) => {
  const f = food(db, id), s = stageOf(db, f, now);
  if (!isLive(s)) return 'This food is no longer available.';
  if (s === 'sale' && me.role !== 'buyer') return 'Only buyers can buy food.';
  if (s === 'give' && me.role !== 'shelter') return 'This gift is for shelters.';
  if (!me.verified) return 'A moderator has to check your shelter first.';
  if (!Number.isInteger(qty) || qty < 1 || qty > available(db, f)) return 'There are not that many meals left.';
  if (s === 'give' && !canReach(f, areaOf(db, f.donorId), me.area, now)) return 'This food cannot reach you in time.';
  db.claims.push({ id: newId(), foodId: id, userId: me.id, kind: s === 'sale' ? 'sale' : 'gift', qty, price: s === 'sale' ? f.price : 0, status: s === 'sale' ? 'reserved' : 'requested', volunteerId: null, pickupCode: newCode(), dropCode: newCode(), at: now, feedback: null });
});
export const cancel = (id: string) => act('Cancelled. The meals are available again.', (db, me) => {
  const { c } = claimOf(db, id); if (c.userId !== me.id && !isStaff(me)) return NOT_YOURS;
  if (!['reserved', 'requested', 'assigned'].includes(c.status)) return 'It is too late to cancel this.';
  c.status = 'cancelled';
});
export const rate = (id: string, good: boolean, note = '') => act(good ? 'Thank you.' : 'Thank you. A moderator will look at this.', (db, me) => {
  const { c } = claimOf(db, id); if (c.userId !== me.id) return NOT_YOURS;
  if (!['collected', 'delivered'].includes(c.status) || c.feedback) return 'This cannot be rated.';
  if (!good && !note.trim()) return 'Say what was wrong.';
  c.feedback = { good, note: note.trim(), solved: good };
});

/* ---------- Volunteers ---------- */
function join(db: DB, c: Claim, f: Food, volunteer: User, now: number) {
  if (c.status !== 'requested') return 'Someone has already taken this delivery.';
  if (!canReach(f, areaOf(db, f.donorId), areaOf(db, c.userId), now)) return 'There is no longer enough time for this delivery.';
  c.status = 'assigned'; c.volunteerId = volunteer.id;
}
export const takeJob = (id: string) => act('The delivery is yours. Go to the kitchen first.', (db, me, now) => { const { c, f } = claimOf(db, id); return me.role !== 'volunteer' ? NOT_YOURS : join(db, c, f, me, now); });
export const pickUp = (id: string, code: string) => act('Picked up. Now take it to the shelter.', (db, me, now) => {
  const { c, f } = claimOf(db, id); if (c.volunteerId !== me.id) return NOT_YOURS;
  if (c.status !== 'assigned') return 'This delivery cannot be picked up.';
  if (ranOut(c, f, now)) return LATE;
  if (code !== c.pickupCode) return 'That code does not match. Ask the kitchen to show it again.';
  c.status = 'picked';
});
export const reject = (id: string) => act('Rejected. Thank you for checking.', (db, me) => {
  const { c } = claimOf(db, id); if (c.volunteerId !== me.id || c.status !== 'assigned') return NOT_YOURS;
  c.status = 'rejected'; c.feedback = { good: false, note: 'The volunteer refused this food at pickup.', solved: false };
});
export const deliver = (id: string, code: string) => act('Delivered. Thank you for carrying it.', (db, me, now) => {
  const { c, f } = claimOf(db, id); if (c.volunteerId !== me.id) return NOT_YOURS;
  if (c.status !== 'picked') return 'Pick this food up first.';
  if (ranOut(c, f, now)) return LATE;
  if (code !== c.dropCode) return 'That code does not match. Ask the shelter to show it again.';
  c.status = 'delivered';
});

/* ---------- Moderators and the Super Admin ---------- */
export const assign = (id: string, volunteerId: string) => act('Volunteer assigned.', (db, me, now) => {
  const { c, f } = claimOf(db, id), v = db.users.find(u => u.id === volunteerId);
  return !isStaff(me) || v?.role !== 'volunteer' || v.suspended ? NOT_YOURS : join(db, c, f, v, now);
});
export const verify = (id: string) => act('Shelter approved.', (db, me) => { const u = db.users.find(x => x.id === id)!; if (!isStaff(me) || u.role !== 'shelter') return NOT_YOURS; u.verified = true; });
export const solve = (id: string) => act('Marked as solved.', (db, me) => { const { c } = claimOf(db, id); if (!isStaff(me) || !c.feedback) return NOT_YOURS; c.feedback.solved = true; });
export const setPaused = (id: string, paused: boolean) => act(paused ? 'Account paused.' : 'Account active again.', (db, me) => {
  const u = db.users.find(x => x.id === id)!;
  /* Moderators can pause ordinary accounts. Only the Super Admin can pause a moderator. */
  if (!isStaff(me) || u.role === 'super' || (u.role === 'moderator' && me.role !== 'super')) return NOT_YOURS;
  u.suspended = paused;
});
export const setRole = (id: string, role: Role) => act('Role changed.', (db, me) => {
  const u = db.users.find(x => x.id === id)!; if (me.role !== 'super' || u.role === 'super' || role === 'super') return NOT_YOURS;
  if (db.claims.some(c => isOpen(c) && (c.userId === id || c.volunteerId === id || food(db, c.foodId).donorId === id))) return 'This person has unfinished orders or deliveries.';
  u.role = role; u.verified = role !== 'shelter';
});
export const saveSettings = (s: Settings) => act('Limits saved.', (db, me) => {
  if (me.role !== 'super') return NOT_YOURS;
  if (Object.values(s.hours).some(h => !(h >= 1 && h <= 72)) || !(s.maxPricePercent >= 10 && s.maxPricePercent <= 90)) return 'Hours must be 1 to 72, and the price limit 10 to 90%.';
  db.settings = s;
});
