// src/knights/stages/tuning.ts — every number in what a stage of the tour does to your house. What a stage is, and its points, are TOUR in
// src/knights/tourney/tuning.ts.
import type { CargoId, SportId } from '../tourney';

export const STAGES = {
  /** Spaces on the wagon. The whole lot takes twelve. */
  wagon: 8,
  /** What each thing takes up. */
  spaces: { joust: 2, armour: 2, bows: 1, smith: 2, healer: 1, horse: 1, feast: 2, goods: 1 } satisfies Record<CargoId, number>,
  /** What goes on after the kits, if nobody says otherwise. */
  next: ['healer', 'smith', 'horse', 'goods'] as readonly CargoId[],
  /** What you can't do without. Pies need nothing but courage. */
  needs: { joust: 'joust', melee: 'armour', castle: 'armour', popinjay: 'bows', hats: 'bows' } as Readonly<Partial<Record<SportId, CargoId>>>,
  /** What a stall sells away from home, and a supper laid for seven other houses. */
  goods: 55, feast: { crowns: 35, renown: 7 },
  /** Weeks a healer takes off anything that happens on the day. A week less than one is nothing at all. */
  healer: 1,
  /** Renown for being the best house at a stage. There are no crowns in it. */
  best: 12,
  /** What the first few houses of the season take home. */
  season: [{ crowns: 900, renown: 60 }, { crowns: 350, renown: 25 }, { crowns: 150, renown: 10 }] as readonly { crowns: number; renown: number }[],
  /** A week of hard training: experience on top of an ordinary week's, and what it takes out of them instead of a rest. */
  drill: { xp: 15, tires: 15 },
  /** Seasons whose tables are kept. */
  keeps: 40,
} as const;
