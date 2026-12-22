import { HOUR, MIN, SALE_STOPS_BEFORE } from './rules';
import type { Art, Claim, DB, Food, Mode, Role, Settings, Storage, User } from './types';

/* Everyone and everything here is made up for the demonstration. */

/** Starting limits. A Super Admin can change them. Confirm them against official food safety advice before real use. */
export const SETTINGS: Settings = { hours: { hot: 4, chilled: 24, counter: 2 }, maxPricePercent: 50 };

const user = (id: string, name: string, role: Role, area: string, given = 0, sold = 0, verified = true): User => ({ id, name, role, area, verified, suspended: false, past: { given, sold } });

const USERS: User[] = [
  user('megh', 'Megh Restaurant', 'donor', 'Motijheel', 164, 212), user('rongmohol', 'Rong Mohol Community Centre', 'donor', 'Mirpur', 640, 180),
  user('pathshala', 'Pathshala Hostel kitchen', 'donor', 'Dhanmondi', 88, 0), user('nobanno', 'Nobanno Convention Hall', 'donor', 'Mohammadpur', 305, 60),
  user('shondhya', 'Shondhya Party Centre', 'donor', 'Banani', 36, 140), user('modhumita', 'Modhumita Sweets', 'donor', 'Lalbagh', 12, 95),
  user('tania', 'Tania Rahman', 'buyer', 'Rampura'), user('rafi', 'Rafi Ahmed', 'buyer', 'Mirpur'),
  user('alo', 'Alo Night Shelter', 'shelter', 'Mohakhali'), user('shapla', 'Shapla Children’s Home', 'shelter', 'Mirpur 1'), user('nodi', 'Nodi Orphanage', 'shelter', 'Kamrangirchar'),
  user('asha', 'Asha Women’s Shelter', 'shelter', 'Khilgaon'), user('dhansiri', 'Dhansiri Old Home', 'shelter', 'Jatrabari'), user('notun', 'Notun Kuri Home', 'shelter', 'Badda', 0, 0, false),
  user('imran', 'Imran Hossain', 'volunteer', 'Farmgate'), user('sadia', 'Sadia Islam', 'volunteer', 'Dhanmondi'),
  user('farhana', 'Farhana Akter', 'moderator', 'Farmgate'), user('admin', 'Bela Admin', 'super', 'Farmgate'),
];
/** One ready-made account for each role, used by the sign-in page. */
export const DEMO: string[] = ['megh', 'tania', 'alo', 'imran', 'farhana', 'admin'];

export const newId = () => Math.random().toString(36).slice(2, 10);
export const newCode = () => String(Math.floor(1000 + Math.random() * 9000));

/** Tonight's food, always placed around the current time so the demo never opens on an empty plate. */
export function sampleFoods(now: number): Food[] {
  const f = (id: string, donorId: string, name: string, art: Art, total: number, left: number, mode: Mode, price = 0, was = 0, storage: Storage = 'hot'): Food => {
    const safeAt = now + left * MIN;
    return { id: id + '-' + newId(), donorId, name, art, total, safeAt, cookedAt: safeAt - SETTINGS.hours[storage] * HOUR, storage, mode, price, was, saleEnds: mode === 'give' ? 0 : safeAt - SALE_STOPS_BEFORE[mode], hidden: false };
  };
  return [
    f('roast', 'nobanno', 'Chicken roast', 'roast', 24, 38, 'give'), f('dal', 'pathshala', 'Mug dal', 'dal', 30, 67, 'give'),
    f('khichuri', 'megh', 'Bhuna khichuri', 'khichuri', 40, 100, 'both', 70, 160), f('biryani', 'rongmohol', 'Kacchi biryani', 'biryani', 60, 130, 'both', 120, 280),
    f('sabji', 'megh', 'Mixed vegetables', 'sabji', 20, 160, 'give'), f('polao', 'shondhya', 'Plain polao', 'polao', 45, 192, 'both', 60, 130),
    f('paratha', 'megh', 'Paratha', 'paratha', 36, 226, 'sell', 12, 25), f('sweets', 'modhumita', 'Roshogolla', 'sweets', 50, 262, 'both', 15, 35, 'chilled'),
  ];
}

export function seed(now: number): DB {
  const foods = sampleFoods(now), find = (k: string) => foods.find(f => f.id.startsWith(k + '-'))!;
  const old: Food = { ...find('biryani'), id: 'old-tehari', donorId: 'shondhya', name: 'Beef tehari', mode: 'give', price: 0, was: 0, total: 20, safeAt: now - 3 * HOUR, cookedAt: now - 7 * HOUR, saleEnds: 0 };
  const c = (food: Food, userId: string, qty: number, status: Claim['status'], volunteerId: string | null = null, feedback: Claim['feedback'] = null): Claim => {
    const kind = status === 'reserved' || status === 'collected' ? 'sale' : 'gift';
    return { id: newId(), foodId: food.id, userId, kind, qty, price: kind === 'sale' ? food.price : 0, status, volunteerId, pickupCode: newCode(), dropCode: newCode(), at: now - 20 * MIN, feedback };
  };
  return {
    users: structuredClone(USERS), foods: [...foods, old], settings: structuredClone(SETTINGS),
    claims: [
      c(find('dal'), 'alo', 10, 'requested'), c(find('sabji'), 'asha', 8, 'assigned', 'imran'),
      c(find('roast'), 'shapla', 9, 'delivered', 'sadia', { good: true, note: '', solved: true }), c(find('khichuri'), 'rafi', 12, 'collected'),
      c(find('paratha'), 'tania', 4, 'reserved'), c(find('biryani'), 'rafi', 14, 'collected'), c(find('polao'), 'tania', 9, 'collected'), c(find('sweets'), 'rafi', 16, 'collected'),
      c(old, 'alo', 20, 'delivered', 'sadia', { good: false, note: 'It arrived cold and one lid was open.', solved: false }),
    ],
  };
}
