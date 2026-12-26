export const TRADES=['tack','iron','ash'] as const;
export type Trade=typeof TRADES[number];
export interface Order {
  trade:Trade;
  maker:string;
  fee:number;
  placed:number;
  due:number;
  /** A receipt stays on the bench until the next commission. */
  used?:string;
}
export interface Works {
  order:Order|null;
  /** Reins are earned at the end of an actual week in the yard. */
  fitting?:{ horse:string; rider:string };
  /** The first named find carried back on a pack saddle. */
  pattern?:{ rider:string; title:string; turn:number };
}
