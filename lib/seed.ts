import { HOUR, MIN, SALE_STOPS_BEFORE } from './rules';
import type { Art, Claim, DB, Food, Mode, Part, Post, Role, Settings, Storage, Talk, User } from './types';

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

/** What each sample dish is, and what is in it. */
const ABOUT: Record<Art, [string, Part[]]> = {
  roast: ['Chicken in a thick, slightly sweet gravy. Good with plain rice.', ['chicken', 'milk']],
  dal: ['Yellow lentils with garlic. Soft, so it suits children and elders.', []],
  khichuri: ['Roasted lentils and rice cooked together, with boiled egg on top.', ['egg']],
  biryani: ['Fragrant rice layered with mutton and potato. A little spicy.', ['mutton', 'milk']],
  sabji: ['Carrot, beans and cauliflower with light spices.', []],
  polao: ['Fragrant rice cooked in ghee, with green peas. Not spicy.', ['milk']],
  paratha: ['Flat bread fried in oil. Eat it with dal or vegetables.', []],
  sweets: ['Soft white milk balls in sugar syrup. Very sweet.', ['milk']],
};

/** Tonight's food, always placed around the current time so the demo never opens on an empty plate. */
export function sampleFoods(now: number): Food[] {
  const f = (id: string, donorId: string, name: string, art: Art, total: number, left: number, mode: Mode, price = 0, was = 0, storage: Storage = 'hot'): Food => {
    const safeAt = now + left * MIN;
    return { id: id + '-' + newId(), donorId, name, about: ABOUT[art][0], has: ABOUT[art][1], art, total, safeAt, cookedAt: safeAt - SETTINGS.hours[storage] * HOUR, storage, mode, price, was, saleEnds: mode === 'give' ? 0 : safeAt - SALE_STOPS_BEFORE[mode], hidden: false };
  };
  return [
    f('roast', 'nobanno', 'Chicken roast', 'roast', 24, 38, 'give'), f('dal', 'pathshala', 'Mug dal', 'dal', 30, 67, 'give'),
    f('khichuri', 'megh', 'Bhuna khichuri', 'khichuri', 40, 100, 'both', 70, 160), f('biryani', 'rongmohol', 'Kacchi biryani', 'biryani', 60, 130, 'both', 120, 280),
    f('sabji', 'megh', 'Mixed vegetables', 'sabji', 20, 160, 'give'), f('polao', 'shondhya', 'Plain polao', 'polao', 45, 192, 'both', 60, 130),
    f('paratha', 'megh', 'Paratha', 'paratha', 36, 226, 'sell', 12, 25), f('sweets', 'modhumita', 'Roshogolla', 'sweets', 50, 262, 'both', 15, 35, 'chilled'),
  ];
}

export const newPost = (p: Pick<Post, 'topic' | 'userId' | 'text' | 'at'> & Partial<Post>): Post => ({ id: newId(), foodId: null, need: 0, forId: null, reports: [], removed: false, ...p });
/** A few messages in every topic, so the chat does not open empty. */
export function samplePosts(foods: Food[], now: number): Post[] {
  const say = (topic: Post['topic'], userId: string, min: number, text: string, more: Partial<Post> = {}) => newPost({ topic, userId, text, at: now - min * MIN, ...more });
  const gift = (key: string, min: number, text: string) => foods.filter(f => f.id.startsWith(key + '-')).slice(-1).map(f => say('gifts', f.donorId, min, text, { foodId: f.id }));
  return [
    ...gift('sabji', 34, 'Cooked for a lunch that finished early.'), ...gift('dal', 21, 'Two pots left after dinner. Please bring a lid.'),
    say('gifts', 'rafi', 15, 'I will pay extra if someone sells me the gifted roast.', { reports: ['tania'] }), ...gift('roast', 9, 'The wedding is over and this is still hot.'),
    say('needs', 'nodi', 26, '35 children are here tonight. Rice or khichuri would be perfect.', { need: 35 }), say('needs', 'dhansiri', 12, 'Soft food is best for our elders. Dal is always welcome.', { need: 18 }),
    say('safety', 'tania', 48, 'Can I keep khichuri for tomorrow morning?'), say('safety', 'megh', 45, 'Put it in the fridge soon in a closed box. Heat it until it steams before you eat.'),
    say('safety', 'farhana', 40, 'If food smells or looks wrong, do not serve it. Report it and I will check.'),
    say('rides', 'sadia', 30, 'I have a rickshaw van tonight, so big pots are fine.'), say('rides', 'imran', 18, 'I am near Farmgate and free for one more trip.'),
  ];
}

export function seed(now: number): DB {
  const foods = sampleFoods(now), posts = samplePosts(foods, now), find = (k: string) => foods.find(f => f.id.startsWith(k + '-'))!;
  const old: Food = { ...find('biryani'), id: 'old-tehari', donorId: 'shondhya', name: 'Beef tehari', about: 'Rice cooked with small pieces of beef in mustard oil.', has: ['beef'], mode: 'give', price: 0, was: 0, total: 20, safeAt: now - 3 * HOUR, cookedAt: now - 7 * HOUR, saleEnds: 0 };
  const c = (food: Food, userId: string, qty: number, status: Claim['status'], volunteerId: string | null = null, feedback: Claim['feedback'] = null): Claim => {
    const kind = status === 'reserved' || status === 'collected' ? 'sale' : 'gift';
    return { id: newId(), foodId: food.id, userId, kind, qty, price: kind === 'sale' ? food.price : 0, status, volunteerId, pickupCode: newCode(), dropCode: newCode(), at: now - 20 * MIN, feedback };
  };
  const talk = (key: string, a: string, b: string, first: string, reply: string): Talk => ({ id: newId(), postId: posts.find(p => p.foodId === find(key).id)!.id, people: [a, b], reportedBy: [], closed: false, lines: [{ userId: a, text: first, at: now - 8 * MIN }, { userId: b, text: reply, at: now - 6 * MIN }] });
  return {
    users: structuredClone(USERS), foods: [...foods, old], posts, talks: [talk('sabji', 'imran', 'megh', 'I can be there in 15 minutes. Which gate should I use?', 'The side gate, next to the kitchen. The pot is ready.'), talk('dal', 'pathshala', 'alo', 'Do you have a big pot with a lid?', 'Yes, we will send one with the volunteer.')], settings: structuredClone(SETTINGS),
    claims: [
      c(find('dal'), 'alo', 10, 'requested'), c(find('sabji'), 'asha', 8, 'assigned', 'imran'),
      c(find('roast'), 'shapla', 9, 'delivered', 'sadia', { good: true, note: '', solved: true }), c(find('khichuri'), 'rafi', 12, 'collected'),
      c(find('paratha'), 'tania', 4, 'reserved'), c(find('biryani'), 'rafi', 14, 'collected'), c(find('polao'), 'tania', 9, 'collected'), c(find('sweets'), 'rafi', 16, 'collected'),
      c(old, 'alo', 20, 'delivered', 'sadia', { good: false, note: 'It arrived cold and one lid was open.', solved: false }),
    ],
  };
}
