import { ARMOURY_TUNING } from '../../../knights/armoury/tuning';

export const YARD = {
  seed: 12, crowns: 215, nameLength: 16,
  pens: 7, stalls: ARMOURY_TUNING.room.withStables, small: ARMOURY_TUNING.room.horses,
  pair: { horse: 52, hound: 26, falcon: 29 }, worth: { horse: 65, hound: 10, falcon: 14 }, perGift: 4,
  companion: { homeGround: 8, perGift: 2, fear: 6 },
  bonus: 2, weeksToBirth: 1, weeksToTeach: 1, rest: 1,
  /** Tenths of a second over one practice length. */
  ride: { base: 105, perPoint: 5 },
} as const;
