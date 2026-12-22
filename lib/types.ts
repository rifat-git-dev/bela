export type Role = 'donor' | 'buyer' | 'shelter' | 'volunteer' | 'moderator' | 'super';
export type Art = 'biryani' | 'khichuri' | 'polao' | 'dal' | 'roast' | 'paratha' | 'sweets' | 'sabji';
export type Storage = 'hot' | 'chilled' | 'counter';
/** give: free from the start. both: sold first, then free. sell: sold only. */
export type Mode = 'give' | 'both' | 'sell';
export type Stage = 'sale' | 'give' | 'gone' | 'over';

export interface User {
  id: string; name: string; role: Role; area: string;
  /** Shelters must be checked by a moderator before they can ask for food. */
  verified: boolean; suspended: boolean;
  /** Meals recorded before this sample evening. */
  past: { given: number; sold: number };
}

export interface Food {
  id: string; donorId: string; name: string; art: Art; total: number;
  cookedAt: number; safeAt: number; storage: Storage;
  mode: Mode; price: number; was: number; saleEnds: number; hidden: boolean;
}

export type ClaimStatus = 'reserved' | 'collected' | 'requested' | 'assigned' | 'picked' | 'delivered' | 'rejected' | 'cancelled';

export interface Claim {
  id: string; foodId: string; userId: string; kind: 'sale' | 'gift'; qty: number; price: number;
  status: ClaimStatus; volunteerId: string | null; pickupCode: string; dropCode: string; at: number;
  feedback: { good: boolean; note: string; solved: boolean } | null;
}

export interface Settings { hours: Record<Storage, number>; maxPricePercent: number }
export interface DB { users: User[]; foods: Food[]; claims: Claim[]; settings: Settings }
