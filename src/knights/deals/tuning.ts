// src/knights/deals/tuning.ts — every number in buying, selling and tempting knights. Prices start from `worthOf()` in
// src/knights/houses/week.ts, and what each lord or lady pays and asks is MANNERS in tuning.ts there. First guesses, checked with bots.
import type { Feeling } from '../neighbours';

export const DEALS = {
  /** What a house thinks of you does to what it asks for a rider. */
  asks: { feud: 4 / 3, frosty: 1.15, civil: 1, friendly: 0.9, friend: 0.8 } as Readonly<Record<Feeling, number>>,
  /** The most anybody pays you, as a share of what somebody is worth. Below what they'd ask, so that nobody lives by it. */
  pays: 0.9,
  /** And what it thinks of you does to that. Nobody in a feud with you makes an offer at all. */
  offers: { feud: 0, frosty: 0.9, civil: 1, friendly: 1, friend: 1.05 } as Readonly<Record<Feeling, number>>,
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
  /** Bids that come to the morning court, in the weeks of a fair (HOUSES_TUNING.fairs). */
  bids: {
    /** The chance of one in a morning, and of a second beside it. */
    comes: 0.2, another: 0.25,
    /** The most waiting for an answer at once, letters that offer for somebody included. */
    most: 2,
  },
  /** Asking a house about one of its riders. */
  ask: {
    /** What a house wants, over the usual, for somebody it wasn't thinking of selling. */
    settled: 1.2,
    /** The chance that it means to keep somebody like that whatever you pay. It is the same all season. */
    keeps: 0.35,
    /** What the page says somebody would cost is rounded to this. */
    roughly: 25,
    /** A pie, to show there are no hard feelings, and what it does. */
    pie: { crowns: 30, feeling: 1 },
  },
  /** A house talking to one of yours behind your back. Only ever somebody Restless in the last season of their contract, and once a season. */
  poach: {
    /** The chance in a week for each house that would have them, times what it thinks of you, and the most it can be. */
    each: 0.04, most: 0.35, feels: { feud: 3, frosty: 1.5, civil: 1, friendly: 0.5, friend: 0 } as Readonly<Record<Feeling, number>>,
    /** And times this for a lord whose rider you ever went to in the dark. */
    crossed: 3,
    /** Once you know: what it takes to keep them, over what they'd usually ask, the chance that asking them in front of everybody ends it, and what the house pays to have them today. */
    more: 1.15, stops: 0.5, pays: 0.5,
  },
  /** Whether somebody would come to you: they do if it adds up to `least` or more. */
  comes: { least: 1, paid: 2, wants: 2, not: -1, captain: 1, sour: -1, feud: -2, sold: -4, owing: -3 },
} as const;
