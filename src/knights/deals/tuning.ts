// src/knights/deals/tuning.ts — every number in buying, selling and tempting knights. Prices start from `worthOf()` in
// src/knights/houses/week.ts, and what each lord or lady pays and asks is MANNERS in tuning.ts there. First guesses, checked with bots.
import type { Feeling } from '../neighbours';

export const DEALS = {
  /** What a house thinks of you does to what it asks for a rider. */
  asks: { feud: 4 / 3, frosty: 1.15, civil: 1, friendly: 0.9, friend: 0.8 } as Readonly<Record<Feeling, number>>,
  /** The most anybody pays you, as a share of what somebody is worth. Below what they'd ask, so that nobody lives by it. */
  pays: 0.9,
  /** Asking for more: how much more, the chance they pay it, and the chance they walk off. Otherwise they pay what they said. */
  more: { by: 0.2, pays: 0.45, walks: 0.25 },
  /** How many are for sale in one evening. */
  forSale: 2,
  /** Somebody else's rider, talked round: the share of the usual price, the chance, and what their lord thinks of you either way. */
  tempt: { price: 0.5, works: 0.35, feeling: -3 },
  /** Somebody is unhappy if they are paid less than this share of what they'd ask today. */
  underpaid: 0.85,
  /** Seasons somebody has to have been yours before anybody will buy them. */
  settled: 1,
} as const;
