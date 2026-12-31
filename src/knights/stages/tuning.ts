// src/knights/stages/tuning.ts — every number in what a stage of the tour does to your house. What a stage is, and its points, are TOUR in
// src/knights/tourney/tuning.ts.
import type { CargoId, SportId } from '../tourney';

export const STAGES = {
  /** Spaces on the wagon. The whole lot takes fifteen. */
  wagon: 8,
  /** What each thing takes up. */
  spaces: { joust: 2, armour: 2, bows: 1, smith: 2, healer: 1, horse: 1, feast: 2, goods: 1, chariot: 3 } satisfies Record<CargoId, number>,
  /** What goes on after the kits, if nobody says otherwise. */
  next: ['healer', 'smith', 'horse', 'goods'] as readonly CargoId[],
  /** What you can't do without. Pies need nothing but courage. */
  needs: { joust: 'joust', melee: 'armour', castle: 'armour', popinjay: 'bows', hats: 'bows', chariots: 'chariot', foot: 'armour', pairs: 'armour', beasts: 'armour' } as Readonly<Partial<Record<SportId, CargoId>>>,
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
  /**
   * The best jouster of the season. `won` is for each joust ridden and won, `grand` is the same at the Grand Tourney, and `fall` is on top for
   * putting them on the grass. `shown` rows are on the page. Whoever comes first wears the gold plume for a season, and brings `renown` if they are
   * yours. What it does to a price is `plume` in src/knights/houses/tuning.ts.
   */
  /** Morning cups in one season that make a name for somebody. */
  cup: { known: 2 },
  plume: { won: 1, grand: 2, fall: 1, shown: 5, renown: 20 },
  /**
   * Going straight on, and a week in tents by the next host. It is offered `from` this week of the first season. A tent gives back `less` of a week's
   * rest than a bed does, supper is `supper` crowns a head, whoever stays in camp all week is paid `jobs` crowns for odd jobs, which is about what the village at home would have paid them, a day lost on the way tires everybody by `late`, and without a healer on the wagon
   * whoever is hurt takes `slower` weeks more. A host thinks `heard` better or worse of you for how one of their quests went. A house that has stood empty for `empty` weeks in a row notices.
   */
  tents: { from: 12, less: 5, supper: 2, jobs: 14, late: 5, slower: 1, empty: 4, heard: 1 },
  /** The steward does the title sums from this many stages before the end of a season, counting the Grand Tourney. */
  sums: 3,
  /** Seasons whose tables are kept. */
  keeps: 40,
} as const;

/** Milliseconds at the Long Table. One call per house, one farewell per retirement. The vote and the map wait for a tap. */
export const TABLE_TIME = {
  bite: 1800, hat: 6200,
  call: 2050, cup: 6500, drop: 4800, plume: 5000, honour: 5200, slight: 1250, farewell: 4700, afterFall: 1800, map: 3800,
} as const;

/** Weigh last year's place against this year's best four knights. A miss costs only a hat made for the occasion. */
export const BOAST = {
  riders: 4, form: 2,
  safe: { last: 7, back: 1, renown: 3 },
  bold: { last: 5, ahead: 2, renown: 7 },
  rival: { renown: 4 },
} as const;
