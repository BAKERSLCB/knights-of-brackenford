// One optional strip and one yard. Every harvest has a single destination and a receipt.
export const CROPS = ['wheat','barley','oats','turnips','peas','hay','apples'] as const;
export const STOCK = ['ducks','cattle','hens','bees','sheep','pigs'] as const;
export type Crop = (typeof CROPS)[number];
export type Stock = (typeof STOCK)[number];
export type Produce = Crop | Stock;
export type Source = 'strip' | 'yard';

export interface Batch {
  kind: Produce;
  paid: number;
  maker: string;
  /** A one-off commission. Delivery was agreed when the miller took the order. */
  mill?: 7 | 8;
  /** Only one of these. Cooking, trade, or storing the same batch twice is impossible. */
  used?: string;
}
export interface PieReceipt {
  total:number;
  wins:number;
  rider?:string;
  /** The orchard horse or a direct descendant that took the field. */
  horse?:string;
}
export interface PieStall {
  season:number;
  week:number;
  title:string;
  event:string;
  receipt?:PieReceipt;
}
export interface Orchard {
  planted:number;
  /** The horse's identity and name on the day the trees went in. */
  horse?:string;
  name?:string;
  /** Only the current order or most recent sale is kept. */
  stall?:PieStall;
}
export interface Farm {
  orchard?:Orchard;
  /** One basket reserved until the pork is due. */
  fruit?:true;
  strip?: Batch;
  yard?: Batch;
  preserves: number;
  /** A cut meadow can feed a young animal or a horse, never a human. */
  hay?: 'ready' | 'young' | {horse:string; name:string};
  /** Last year's choices are suggestions only. */
  last?: { crop?: Crop; animal?: Stock };
  /** One animal kept back in place of this year's food. */
  replacement?: Stock;
  retained?: Stock;
  /** Packed for a single rider, horse and event. The meal belongs to that outing alone. */
  cakes?: { horse: string; rider: string; event: string };
  /** Oats held until winter for a youngster by ID. */
  foalOats?: string;
  pie?: string;
  dish?: { name: string; guest?: string };
}
export type FarmAction<G> = { ok: true; game: G } | { ok: false; message: string };
