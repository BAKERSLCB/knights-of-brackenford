// One optional strip and one yard. Every harvest has a single destination and a receipt.
export const CROPS = ['wheat','barley','oats','turnips','peas','hay'] as const;
export const STOCK = ['ducks','cattle','hens','bees','sheep'] as const;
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
export interface Farm {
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
