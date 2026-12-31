import { ARMOURY_TUNING } from '../../../knights/armoury/tuning';

export const YARD = {
  seed: 12, crowns: 215, nameLength: 16,
  stalls: ARMOURY_TUNING.room.withStables, small: ARMOURY_TUNING.room.horses,
  pair: { horse: 52 }, worth: { horse: 65 }, perGift: 4,
  bonus: 2, weeksToBirth: 1, weeksToTeach: 1, rest: 1,
  /** Tenths of a second over one practice length. */
  ride: { base: 105, perPoint: 5 },
} as const;
