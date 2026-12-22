export type Role = 'donor' | 'buyer' | 'shelter' | 'volunteer' | 'moderator' | 'super';
export type Art = 'biryani' | 'khichuri' | 'polao' | 'dal' | 'roast' | 'paratha' | 'sweets' | 'sabji';
export type Storage = 'hot' | 'chilled' | 'counter';
/** give: free from the start. both: sold first, then free. sell: sold only. */
export type Mode = 'give' | 'both' | 'sell';
export type Stage = 'sale' | 'give' | 'gone' | 'over';

/** What people may need to avoid because of health or faith. */
export type Part = 'beef' | 'mutton' | 'chicken' | 'fish' | 'egg' | 'milk' | 'nuts';

export interface User {
  id: string; name: string; role: Role; area: string;
  /** Shelters must be checked by a moderator before they can ask for food. */
  verified: boolean; suspended: boolean;
  /** Meals recorded before this sample evening. */
  past: { given: number; sold: number };
}

export interface Food {
  id: string; donorId: string; name: string; about: string; has: Part[]; art: Art; total: number;
  cookedAt: number; safeAt: number; storage: Storage;
  mode: Mode; price: number; was: number; saleEnds: number; hidden: boolean;
}

export type ClaimStatus = 'reserved' | 'collected' | 'requested' | 'assigned' | 'picked' | 'delivered' | 'rejected' | 'cancelled';

export interface Claim {
  id: string; foodId: string; userId: string; kind: 'sale' | 'gift'; qty: number; price: number;
  status: ClaimStatus; volunteerId: string | null; pickupCode: string; dropCode: string; at: number;
  feedback: { good: boolean; note: string; solved: boolean } | null;
}

export type Topic = 'gifts' | 'needs' | 'safety' | 'rides';
/** One chat message. A gift points to its food. A need says how many meals a shelter is asking for. */
export interface Post {
  id: string; topic: Topic; userId: string; text: string; at: number;
  foodId: string | null; need: number;
  /** Set on a gift that answers one shelter's request. */
  forId: string | null;
  reports: string[]; removed: boolean;
}

/** A private talk between two people, started from one chat message. */
export interface Talk { id: string; postId: string; people: [string, string]; lines: { userId: string; text: string; at: number }[]; reportedBy: string[]; closed: boolean }

export interface Settings { hours: Record<Storage, number>; maxPricePercent: number }
export interface DB { users: User[]; foods: Food[]; claims: Claim[]; posts: Post[]; talks: Talk[]; settings: Settings }
