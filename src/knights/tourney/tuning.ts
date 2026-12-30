// src/knights/tourney/tuning.ts — every number in the competitions, and what moving it does.
//
// A competition is one row in COMPETITION_NUMBERS and one in content.ts. To add another, add both: the
// calendar, the entry rules, the draw and the prizes all read the row.
import type { Order, Tier } from '../people';
import type { CompetitionId } from './content';
import type { SportId } from './sports';
import type { Prize, Shape } from './types';

export interface CompetitionNumbers {
  shape: Shape;
  /** What is played (see sports.ts). A joust unless it says otherwise. */
  sport?: SportId;
  /** Riders in all, yours included. For `bridge`, your knight and their challengers. */
  riders: number;
  /** Fewest and most knights you can enter. */
  enter: readonly [fewest: number, most: number];
  /** The rating (see `suitability` in sports.ts) the other riders gather around. Higher is harder. */
  level: number;
  /** Crowns for each knight you enter. */
  fee: number;
  /** Best first. Places with no prize pay nothing. */
  prizes: readonly Prize[];
  /** The house needs this much renown to be asked. */
  renown?: number;
  /** House against house: the rivals all come from one other house, and yours is paid once however many went. */
  asHouse?: true;
  /** Every house against every house, in a knockout: each fight is a whole one of these. */
  teams?: true;
  /** Every house's chariot at once: two heats and a final. A driver and a knight behind from each. */
  races?: true;
  /** Never on more than once in a season: somebody has to build it. */
  yearly?: true;
  /** Only these classes. */
  orders?: readonly Order[];
  /** Only riders rated this or lower. */
  noBetterThan?: number;
  /** Only riders younger than this. */
  under?: number;
  /** Everybody lands on something soft, so a fall hurts nobody. */
  padded?: true;
}

const prize = (place: number, what: string, crowns: number, renown: number): Prize => ({ place, for: what, crowns, renown });

export const COMPETITION_NUMBERS: Readonly<Record<CompetitionId, CompetitionNumbers>> = {
  // The backbone: weeks 4 and 8, and the end of the season.
  quarterday: { shape: 'knockout', riders: 8, enter: [1, 3], level: 50, fee: 15, prizes: [prize(1, 'Won it', 420, 16), prize(2, 'Lost the final', 190, 8), prize(4, 'Reached the semi-finals', 80, 3)] },
  grand: { shape: 'knockout', riders: 8, enter: [1, 3], level: 62, fee: 60, prizes: [prize(1, 'Won it', 1000, 40), prize(2, 'Lost the final', 450, 18), prize(4, 'Reached the semi-finals', 190, 8)] },
  // The joust that ends every stage of the tour: one champion from each house.
  lists: { shape: 'knockout', riders: 8, enter: [1, 1], level: 56, fee: 0, prizes: [prize(1, 'Won it', 300, 14), prize(2, 'Lost the final', 140, 7), prize(4, 'Reached the semi-finals', 60, 3)] },
  // Knockouts for some.
  novices: { shape: 'knockout', riders: 8, enter: [1, 3], level: 36, fee: 5, noBetterThan: 42, prizes: [prize(1, 'Won it', 130, 7), prize(2, 'Lost the final', 65, 3), prize(4, 'Reached the semi-finals', 30, 1)] },
  heavies: { shape: 'knockout', riders: 8, enter: [1, 2], level: 52, fee: 15, orders: ['Crusader', 'Templar', 'Berserker'], prizes: [prize(1, 'Won it', 330, 12), prize(2, 'Lost the final', 150, 6), prize(4, 'Reached the semi-finals', 65, 2)] },
  pigfair: { shape: 'knockout', riders: 4, enter: [1, 2], level: 41, fee: 5, prizes: [prize(1, 'Won it', 105, 3), prize(2, 'Lost the final', 45, 1)] },
  // One joust, no waiting about.
  grudge: { shape: 'duel', riders: 2, enter: [1, 1], level: 48, fee: 0, prizes: [prize(1, 'Had the last word', 0, 14)] },
  stranger: { shape: 'duel', riders: 2, enter: [1, 1], level: 74, fee: 0, prizes: [prize(1, 'Beat the stranger', 90, 26), prize(2, 'Turned up, which counts', 0, 2)] },
  goose: { shape: 'duel', riders: 2, enter: [1, 1], level: 43, fee: 0, prizes: [prize(1, 'Won the case', 70, 1), prize(2, 'Lost the goose', 15, 0)] },
  // House against house. The house is paid once, however many rode.
  neighbours: { shape: 'house', asHouse: true, riders: 6, enter: [3, 3], level: 50, fee: 5, prizes: [prize(1, 'Beat them', 210, 14), prize(2, 'Lost to them', 30, 2)] },
  banners: { shape: 'house', asHouse: true, riders: 6, enter: [3, 3], level: 60, fee: 15, renown: 40, prizes: [prize(1, 'Beat them', 480, 30), prize(2, 'Lost to them', 70, 4)] },
  // Everyone rides everyone: steadier than a knockout, and more riding for the fee.
  cheese: { shape: 'table', riders: 4, enter: [1, 2], level: 46, fee: 10, prizes: [prize(1, 'Won it', 150, 5), prize(2, 'Came second', 85, 3), prize(3, 'Came third', 35, 1)] },
  garden: { shape: 'table', riders: 4, enter: [1, 1], level: 52, fee: 0, renown: 20, orders: ['Paladin', 'Cleric', 'Commander'], prizes: [prize(1, 'Charmed the Duke', 100, 16), prize(2, 'Impressed the Duchess', 50, 9), prize(3, 'Was asked back', 20, 4)] },
  // Hold the bridge: the challengers get better, and it ends at the first defeat.
  bridge: { shape: 'bridge', riders: 6, enter: [1, 1], level: 46, fee: 0, prizes: [prize(1, 'Held off all five', 320, 24), prize(2, 'Held off four', 210, 15), prize(3, 'Held off three', 130, 9), prize(4, 'Held off two', 70, 5), prize(5, 'Held off one', 30, 2)] },
  ogre: { shape: 'bridge', riders: 7, enter: [1, 1], level: 55, fee: 0, renown: 30, prizes: [prize(1, 'Held off all six', 800, 40), prize(2, 'Held off five', 520, 26), prize(3, 'Held off four', 330, 16), prize(4, 'Held off three', 200, 10), prize(5, 'Held off two', 105, 5), prize(6, 'Held off one', 45, 2)] },
  // The odd ones: no lances. They use the stats the joust forgets, so everybody has something to win.
  pies: { shape: 'contest', sport: 'pies', riders: 5, enter: [1, 1], level: 46, fee: 5, prizes: [prize(1, 'Ate the lot', 140, 5), prize(2, 'Came second, slowly', 65, 2), prize(3, 'Came third, greenly', 25, 1)] },
  dragons: { shape: 'contest', sport: 'dragons', riders: 5, enter: [1, 1], level: 50, fee: 15, prizes: [prize(1, 'First over the line', 190, 14), prize(2, 'Second over the line', 90, 7), prize(3, 'Third over the line', 40, 3)] },
  poetry: { shape: 'contest', sport: 'poetry', riders: 5, enter: [1, 1], level: 48, fee: 0, prizes: [prize(1, 'Brought the tent down', 40, 25), prize(2, 'Got an encore', 20, 13), prize(3, 'Was politely clapped', 0, 5)] },
  hats: { shape: 'contest', sport: 'hats', riders: 5, enter: [1, 1], level: 46, fee: 5, prizes: [prize(1, 'Took the most hats', 170, 7), prize(2, 'Took plenty of hats', 80, 3), prize(3, 'Took some hats', 30, 1)] },
  // Archery: everybody shoots at the same parrot, so it is safe, quick and close.
  popinjay: { shape: 'contest', sport: 'popinjay', riders: 6, enter: [1, 1], level: 48, fee: 5, prizes: [prize(1, 'Brought the parrot down', 170, 10), prize(2, 'Took the most feathers after that', 75, 5), prize(3, 'Took a few feathers', 30, 2)] },
  // Four against four on foot. The house is paid once here too.
  melee: { shape: 'contest', sport: 'melee', asHouse: true, riders: 8, enter: [4, 4], level: 53, fee: 5, prizes: [prize(1, 'Won the field', 320, 20), prize(2, 'Lost the field, kept the mud', 40, 3)] },
  // A crew of two, and everything they could bolt on. The house is paid once.
  chariots: { shape: 'contest', sport: 'chariots', asHouse: true, races: true, riders: 16, enter: [2, 2], level: 50, fee: 5, prizes: [prize(1, 'First over the line', 300, 18), prize(2, 'Second over the line', 150, 9)] },
  // One against one on foot. What they carry, what they wear and how they are told to fight, and then it is up to them.
  foot: { shape: 'knockout', sport: 'foot', riders: 8, enter: [1, 1], level: 52, fee: 0, prizes: [prize(1, 'Was the last one standing', 300, 16), prize(2, 'Lost the final', 180, 8), prize(4, 'Reached the semi-finals', 110, 4), prize(8, 'Lay down early', 55, 1)] },
  // Two against two on foot, three times if you keep winning, and new orders before each. The house is paid once.
  pairs: { shape: 'contest', sport: 'pairs', asHouse: true, teams: true, riders: 16, enter: [2, 2], level: 52, fee: 0, prizes: [prize(1, 'Won every fight', 320, 17), prize(2, 'Lost the final', 200, 9), prize(4, 'Reached the semi-finals', 120, 4), prize(8, 'Held each other up on the way home', 60, 1)] },
  // One knight and something with teeth. Everybody faces the same one, so nobody meets anybody.
  beasts: { shape: 'contest', sport: 'beasts', riders: 8, enter: [1, 1], level: 52, fee: 0, prizes: [prize(1, 'Came out best', 200, 10), prize(2, 'Came out second best', 130, 6), prize(3, 'Came out third', 95, 4)] },
  // Five against five, over a wall. A set piece: the biggest team, the biggest side prize, and only once a season.
  castle: { shape: 'contest', sport: 'castle', asHouse: true, yearly: true, riders: 10, enter: [5, 5], level: 52, fee: 5, prizes: [prize(1, 'Took the castle', 420, 28), prize(2, 'Left it standing', 50, 4)] },
};

/** What is different about an event when it is part of a stage: every house is there, and nobody pays to come in. */
const ONE: readonly (readonly [place: number, crowns: number, renown: number])[] = [[1, 200, 10], [2, 130, 6], [3, 95, 4], [4, 70, 2], [6, 50, 1], [8, 35, 0]];
const ranked = (...said: readonly string[]): Prize[] => ONE.map(([place, crowns, renown], i) => prize(place, said[i]!, crowns, renown));
/** What is different about an event when it is part of a stage: every house is there, nobody pays to come in, and nobody goes home with nothing. */
export const STAGE_NUMBERS: Readonly<Partial<Record<CompetitionId, Partial<CompetitionNumbers>>>> = {
  lists: { prizes: [prize(1, 'Won it', 360, 16), prize(2, 'Lost the final', 220, 9), prize(4, 'Reached the semi-finals', 130, 4), prize(8, 'Rode once, and fell well', 60, 1)] },
  grand: { enter: [1, 1], prizes: [prize(1, 'Won it', 900, 40), prize(2, 'Lost the final', 450, 18), prize(4, 'Reached the semi-finals', 220, 8), prize(8, 'Was there', 90, 2)] },
  melee: { teams: true, riders: 32, enter: [2, 4], prizes: [prize(1, 'Won the field', 320, 16), prize(2, 'Lost the final', 200, 9), prize(4, 'Reached the semi-finals', 120, 4), prize(8, 'Lost the field, kept the mud', 60, 1)] },
  castle: { teams: true, riders: 40, enter: [3, 5], prizes: [prize(1, 'Took every castle', 340, 18), prize(2, 'Lost the final', 210, 10), prize(4, 'Reached the semi-finals', 130, 4), prize(8, 'Left it standing', 60, 1)] },
  popinjay: { riders: 8, prizes: ranked('Brought the parrot down', 'Took the most feathers after that', 'Took a good few feathers', 'Took a few feathers', 'Took a feather', 'Frightened the parrot') },
  chariots: { prizes: ranked('First over the line', 'Second over the line', 'Third in the final', 'Got as far as the final', 'Third in the heat', 'Brought most of it home') },
  beasts: { prizes: ranked('Came out best', 'Came out second best', 'Came out third', 'Came out fourth', 'Came out eventually', 'Was helped out') },
  pies: { riders: 8, prizes: ranked('Ate the lot', 'Came second, slowly', 'Came third, greenly', 'Asked for custard', 'Left the crust', 'Left the pie') },
  dragons: { riders: 8, prizes: ranked('First over the line', 'Second over the line', 'Third over the line', 'Fourth, still on board', 'Finished', 'Walked back') },
  poetry: { riders: 8, prizes: ranked('Brought the tent down', 'Got an encore', 'Was warmly clapped', 'Was politely clapped', 'Was heard out', 'Met the vegetables') },
  hats: { riders: 8, prizes: ranked('Took the most hats', 'Took plenty of hats', 'Took some hats', 'Took a hat or two', 'Took somebody’s hat', 'Took fright') },
};

/** The Squeaky Boots Cup as it is held on the morning of a stage: four riders, and anybody young enough however good they are. */
const { noBetterThan: _any, ...boots } = COMPETITION_NUMBERS.novices;
export const CUP_NUMBERS: CompetitionNumbers = { ...boots, riders: 4, enter: [1, 1], level: 40, fee: 0, under: 20, padded: true, prizes: [prize(1, 'Won it', 0, 3)] };

/** The tour: which weeks have a stage, what is on, and what it is worth. */
export const TOUR = {
  /** Weeks with a stage, in a full season, and the last of them, which belongs to nobody. Every other week is at home. */
  weeks: [2, 4, 6, 8, 10, 12, 14, 16] as readonly number[], grand: 18,
  /** What is on at the Grand Tourney. */
  grandEvents: ['melee', 'castle', 'grand'] as readonly CompetitionId[],
  /** A new house's first season is short, and every stage adds something: these are what comes before the joust. `null` is whatever the host likes. */
  first: { weeks: { 4: [], 6: ['popinjay'], 8: ['melee'], 10: ['popinjay', 'foot'] } as Readonly<Record<number, readonly CompetitionId[] | null>>, grand: 12, opening: { 1: 'goose', 2: 'pigfair' } as Readonly<Record<number, CompetitionId>> },
  /** Your own stage is never one of the first this many. */
  yoursAfter: 1,
  /** Points for a house by where it finished, and the same for a knockout, where four go out at once. */
  ranked: [10, 7, 5, 3, 2, 1, 1, 0] as readonly number[],
  knockout: [10, 7, 4, 4, 1, 1, 1, 1] as readonly number[],
  /** Times this much at the Grand Tourney. */
  double: 2,
  /** Events one knight can do in a day. The second is done Tired at best. */
  most: 2,
  /** How good somebody lent to a house short of hands is, and somebody local who makes up the numbers when you stay out. */
  lent: 40, local: 42,
  /** How much better at everything the other houses are at the wooden castle, since holding one is easier than storming it. The page says so. Raise it and yours take fewer. */
  holds: 5,
  /** The same for one against one on foot, which the other houses practise all year. The page says so. Raise it and yours win fewer. */
  practised: 7,
  /** The same for the Hat Shoot. Pairs have their own, `PAIRS_DAY.drilled`. */
  shoots: 5,
  /** How much worse at everything the other houses are at what they never practise. The page says so. Raise one and yours win more of it. */
  worse: { pies: 5, poetry: 3, dragons: 3, chariots: 3 } satisfies Partial<Record<SportId, number>>,
  /** How far, in rating points, a rival house's choice of champion wanders. */
  whim: 5,
  /** The same, for each place in a chariot. High, because most lords think anybody can drive: it is what gives a house that chooses its crew with care a chance. */
  reins: 40,
  /** The chance a horse goes lame after a joust your knight has won. It only matters if there is no other to ride. */
  lame: 0.12,
  /** The morning cup: for riders younger than this, and what share of a joust's tiredness it costs. There is none in the first season. */
  cup: { under: 20, tires: 1 / 3 },
  /** How much better somebody with a grudge is at everything against whoever it is with, and worse against everybody else. */
  spite: 3,
} as const;

/** What a host's own thumb on the scales weighs. See tilt.ts. `wet` is how much easier to hit it makes whoever sets off from the wrong end. */
export const TILT_NUMBERS = { wet: 0.06 } as const;

/** What the ground does to a joust (ground.ts). A horse on the right ground should be worth 2 to 4 wins in a hundred, and never more than 6. */
export const GROUND_NUMBERS = {
  /** On fast ground: this much harder to hit a fast horse. Raise it and they win more there. */
  dodge: 0.035,
  /** Times as much for each spur. */
  tires: { fast: { heavy: 2 }, mud: { fast: 2 } } as Readonly<Partial<Record<string, Readonly<Partial<Record<string, number>>>>>>,
} as const;
/** What is odd about some hosts' places. */
export const PLACE_NUMBERS = {
  /** Crowns for each horse you bring, where there is a bill for it. */
  stabling: 4,
  /** Where the crowd is rough: the chance a hurt lasts longer, and by how many weeks. */
  rough: { chance: 0.25, weeks: 1 },
} as const;

export const TOURNEY_TUNING = {
  /** Weeks in a season, and the weeks the backbone falls on. */
  season: {
    weeks: 12,
    backbone: { 4: 'quarterday', 8: 'quarterday', 12: 'grand' } as Readonly<Record<number, CompetitionId>>,
    /** A new house's first weeks always open with these: one joust for a goose, then a small bracket (first-ten-minutes.md). */
    opening: { 1: 'goose', 2: 'pigfair' } as Readonly<Record<number, CompetitionId>>,
  },
  /** Other competitions in an ordinary week, beside a Quarter-Day, and beside the Grand Tourney. */
  offers: { ordinary: 2, beside: 1, grandWeek: 1 },
  /** A new house has nothing but the goose in week 1. In week 2 the other one is a joust as well, and never the Masked Stranger, who is far too good. */
  gentle: { alone: 1, jousts: 2, never: 'stranger' as CompetitionId },
  /** The same one doesn't come round again within this many weeks. */
  rest: 3,
  /** The share of a season's jousts with a twist of the day, and the first weeks of season 1, which have none while you learn. */
  twists: { share: 1 / 3, quiet: 2 },
  /**
   * Your knights get better, so the competitions do too: every level goes up this much each season after the first, until it
   * is `most` higher. Not `never`, which is for beginners whatever the year, or a tourney you hold yourself. Measured in balance.md.
   */
  harder: { each: 0.5, most: 9, never: 'novices' as CompetitionId },
  field: {
    /** How far, in rating points, a rider's place in the queue can wander. Higher mixes the fields up more. */
    wander: 7,
    /** A wandering knight, hired to make up the numbers, is within this many points of the level. */
    near: 5,
  },
  rivals: {
    /** Seven rival houses, weakest first: the three best known in each. Which house gets which row is up to the dice. */
    houses: [
      ['prospect', 'prospect', 'solid'], ['prospect', 'prospect', 'solid'],
      ['prospect', 'solid', 'solid'], ['prospect', 'solid', 'solid'],
      ['solid', 'solid', 'solid'], ['solid', 'solid', 'star'], ['solid', 'solid', 'star'],
    ] as readonly (readonly Tier[])[],
    /** And three more in every house, for all the other things there are to win. */
    more: ['prospect', 'prospect', 'solid'] as readonly Tier[],
    /** Rival houses learn from the tour as well. Every season everybody in them gets this many points better at everything, whatever their ceiling was, and so does whoever they send for, until it is `most` in all. */
    lift: { each: 0.8, most: 6 },
    /** Points a rival who is still learning (AGEING in src/knights/people/tuning.ts) gains in each stat every season, up to their own ceiling. A knight of yours at home learns about four. */
    learns: 4,
    /** The oldest somebody new can be, when they take a retired rider's place. */
    youngest: { prospect: 22, solid: 26, star: 27 } as Readonly<Record<Tier, number>>,
    /** What everybody gained each season before rivals had birthdays. Only for finding the rivals of a save from then. */
    growth: 2,
  },
  /** The race to the Grand Tourney (circuit.ts). */
  circuit: {
    /** For turning up, whatever it is. */
    rode: 1,
    /** By jousts won in one competition, none first. Times its stars. */
    wins: [0, 2, 5, 9, 12, 15, 18] as readonly number[],
    /** By place in an odd contest, times its stars. */
    contest: [9, 5, 2, 0] as readonly number[],
    /** A competition has a star, and another for each of these levels it reaches. Harder ones are worth more. */
    stars: [45, 55] as readonly number[],
    /** The Quarter-Day has as many as there are. */
    most: ['quarterday'] as readonly CompetitionId[],
    /** Each week, the best rivals who aren't at anything on your calendar ride a knockout in the next county. Without it the best riders are too good for most of what you see, and never score. */
    elsewhere: { /** Run like one of these: the first there are enough rested riders for. */ sizes: ['quarterday', 'pigfair'] as readonly CompetitionId[], stars: 2 },
    /** Riders who earn a place in the Grand Tourney. The eighth place is the local hero's. */
    places: 7,
    /** Before this week the table jumps about too much to be news. */
    newsFrom: 4,
  },
  /** Experience for each bout of two: for riding it, for winning it, and for putting them on the ground. */
  xp: { ridden: 10, won: 10, unhorsing: 5 },
  /** Experience for a `contest`: for each turn, and for winning it. */
  contestXp: { round: 5, won: 10 },
  /** The chance that a fall leaves a knight hurt, and for how many weeks. */
  hurt: { chance: 0.3, weeks: [1, 2] as const },
  /** Tired legs (legs.ts), for your knights and the rivals alike. Tiredness is a number from 0 that nobody is shown. */
  legs: {
    /** Where each word starts. Riding every other week stays Fine, two weeks running is Tired and three is Spent. */
    from: { fine: 15, tired: 55, spent: 85 },
    /** What a joust or a fight adds, and which sports those are. Anything else is an odd contest. */
    ride: 30, hard: ['joust', 'melee', 'castle', 'chariots', 'foot', 'pairs', 'beasts'] as readonly SportId[], odd: 10,
    /** What each week away on a quest adds. */
    quest: 15,
    /** What a week at home takes away, and what it takes away from anybody older than this. */
    rest: 25, older: { than: 35, rest: 20 },
    /** Nobody gets more tired than this, so four weeks at home mend anybody. */
    most: 100,
    /** Points off every stat in a competition. */
    off: { fresh: 0, fine: 0, tired: 5, spent: 15 },
    /** How many times likelier a Spent rider is to be hurt. */
    spentHurt: 2,
    /** How many points further from the company a Tired rival counts as, so somebody rested usually goes instead. A Spent one stays at home if there is any choice. */
    rivalStays: { tired: 10, spent: 20 },
  },
} as const;

/** The tent between rounds (tent.ts). A mend and a rest put right all the wear of their kind. */
export const TENT_TUNING = {
  /** For a calmed knight: how many times in the next joust, and the share of being out-called that still counts then. */
  calm: { uses: 1, lost: 0.4 },
  /** For a rested horse: how many times in the next joust a scrape on a spur breaks the lance. */
  rest: { uses: 1 },
  /** For a rival Pip has watched: how often their tell is true in the first pass. */
  spy: { honest: 1 },
  /** For a rival you watched the night before: how much more often their tell is true, in every pass against yours. */
  watched: { more: 1 / 3 },
} as const;
