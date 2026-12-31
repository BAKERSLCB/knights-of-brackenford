// src/knights/house/types.ts — a house and its knights as plain data, so a save can hold all of it.
//
// A "turn" is a week counted from the start of the game and never goes back to 1. Anything that lasts
// (being hurt, being away) is kept as the first turn it is over, so a new season can't confuse it.
import type { LandState } from '../land';
import type { HouseId } from '../../art/knights/palette';
import type { Figure, StatId } from '../../art/knights/roster';
import type { Bond } from '../bonds';
import type { Captaincy, Hero } from '../captain';
import type { Contract } from '../contracts/contracts';
import type { Loyalty } from '../loyalty/types';
import type { Deeds, EarnedNameId, Order, Recruit, Stats, Sworn, Ways } from '../people';
import type { GivenWord } from '../promises/types';
import type { GearFind } from '../quests';
import type { CompetitionId } from '../tourney/content';
import type { TrainingStat } from '../village';

export interface JoustRecord { ridden: number; won: number; unhorsings: number }

/**
 * Someone who lives here, named or hired. `look` and `mount` draw them. A horse's stats will go on `mount`.
 * A change of class only has to change `order`: stats and ceilings are kept for all six.
 */
export interface HouseKnight extends Figure {
  id: string;
  /** What you'd shout across a yard: "Torra". */
  name: string;
  /** In full: "Dame Torra Flint". */
  title: string;
  order: Order;
  stats: Stats;
  ceilings: Stats;
  /** Ids into people/traits.ts, one or two. */
  traits: readonly string[];
  /** Crowns, every week. It only changes with a new contract. */
  wage: number;
  /** How long they are yours for (src/knights/contracts/). */
  contract: Contract;
  /** Experience towards the next point. */
  xp: number;
  /** An optional instruction for the yards. Only actual points from that yard go on the card. */
  priority?: TrainingStat;
  /** Kept even if their next instruction changes before they ride. */
  lesson?: { stat: TrainingStat; turn: number; points: number };
  record: JoustRecord;
  /** How they have won their jousts, counted from the first one won here, and the signature move it has earned them (people/moves.ts). */
  ways?: Ways;
  move?: string;
  /** What they have done here that people might name them after. Jousts are on `record`. Nothing yet, for somebody new or from an older save. */
  deeds?: Deeds;
  /** Earned names the player has said yes or no to, so nobody is asked twice. */
  namesAnswered?: readonly EarnedNameId[];
  /** The turn they joined. */
  joined: number;
  /** How loyal they are to you, and what they want most. Only facts in the long memory move it (game/memory.ts). */
  loyalty: Loyalty;
  /** The one other knight they feel strongly about, if there is one. */
  bond?: Bond;
  /** The one other knight they look up to, if there is one. */
  hero?: Hero;
  /** Only on the one who leads the house. */
  captain?: Captaincy;
  /** The one condition they joined on, if you agreed to it. */
  oath?: Sworn;
  /** What you have promised them, until you keep it or break it (game/promises.ts). */
  promise?: GivenWord;
  /** What they found on quests and kept, before finds went in the armoury. What it did for them is already in their stats. Missing means nothing. */
  finds?: readonly Pick<GearFind, 'name' | 'like'>[];
  /** The hired ones turn up with one. Anyone can earn a new one: see naming.ts. */
  byname?: string;
  age?: number;
  /** Only the hired ones have one. */
  background?: string;
}

/** What a knight is doing with their week. One thing only. A `duty` is something the liege wants done, `court` is something you settled at the morning court, and `delve` is down the hole. */
export interface Errand { kind: 'competition' | 'quest' | 'duty' | 'court' | 'delve' | 'below'; id: string; title: string }

/** One thing that happened this week, and why. Lines that move crowns or renown say by how much, and add up to the change. */
export interface Line {
  /** From `champions` on they are stories for the Crier, and an ordinary line in the books. */
  what: 'crowns' | 'renown' | 'wages' | 'stat' | 'hurt' | 'fit' | 'joined' | 'left' | 'retiring' | 'retired' | 'raise' | 'result' | 'news' | 'name' | 'feast' | 'horse' | 'scandal' | 'fell' | 'feud'
    | 'champions' | 'season' | 'stageWon' | 'stage' | 'plumeWon' | 'plume' | 'knighted' | 'land' | 'friends' | 'delved' | 'delve' | 'hand' | 'leftBelow' | 'fetched' | 'lostBelow';
  text: string;
  crowns?: number;
  renown?: number;
  knightId?: string;
  stat?: StatId;
  points?: number;
  /** The id of the event it happened at, for the Crier: on the `horse` line of a horse who died. */
  at?: string;
  /** Names and numbers the Crier needs that aren't on the line any other way, ready to print. */
  told?: Readonly<Record<string, string>>;
  /** The whole weeks a hurt knight misses, traits and all. On the `hurt` line, and on any later line that changes it. */
  weeks?: number;
}

interface Change { from: number; to: number }
export interface WeekSummary { season: number; week: number; crowns: Change; renown: Change; lines: readonly Line[] }

/** What a season came to. Kept for every season played. */
export interface SeasonTally extends JoustRecord { season: number; earned: number; spent: number; renown: number }

export interface HouseState {
  seed: number;
  name: string;
  colours: HouseId;
  crowns: number;
  renown: number;
  /** From 1. */
  season: number;
  /** From 1, within the season. How many there are is in time.ts. */
  week: number;
  /** How many of its seasons were short ones, from the first. One, unless it was founded before there was a tour. */
  short: number;
  knights: readonly HouseKnight[];
  /** Hurt knights, and the first turn each is fit again. */
  hurt: Readonly<Record<string, number>>;
  /** Knights with something on, and the first turn each is free again. */
  busy: Readonly<Record<string, Errand & { freeFrom: number }>>;
  /** Wages not paid yet. While there are any, nobody trains and nobody new will join. */
  owed: number;
  /** Another house has your keep and your land, and you are in a barn. See src/knights/seat/. */
  turnedOut?: true;
  /** Experience each knight has had from the village's yards this week. It comes out of their week's training, so nobody is trained twice. */
  taught?: Readonly<Record<string, number>>;
  /** Who holds the land round the village. Only `movePlot` changes it. */
  land: LandState;
  /** Who backs the house, and the crowns each sends at a season's end. */
  patrons: Readonly<Record<string, number>>;
  /** Promised knights with no bed yet, first come first. They cost nothing until they move in. */
  waiting: readonly Recruit[];
  /** Every competition already paid out, so none is paid twice. */
  applied: readonly string[];
  /** This week so far: what the house opened with, and everything since. */
  diary: { crowns: number; renown: number; lines: readonly Line[] };
  /** The week just gone, or null in the first. */
  lastWeek: WeekSummary | null;
  /** This season so far. */
  tally: SeasonTally;
  /** Finished seasons, oldest first. */
  seasons: readonly SeasonTally[];
}

/** What a finished competition hands the house. src/knights/tourney/ makes these; more fields on it do no harm. */
export interface CompetitionResult {
  /** The same competition always has the same id, and no two share one, in any season. */
  id: string;
  week: number;
  crowns: number;
  renown: number;
  xp: Readonly<Record<string, number>>;
  hurts: readonly { knightId: string; weeks: number }[];
  record: Readonly<Record<string, JoustRecord>>;
  /** How each rider won, yours or not. */
  ways?: Readonly<Record<string, Ways>>;
  /** Which competition it was and where your knights came, for the names they earn. */
  competition?: CompetitionId;
  finishes?: readonly { knightId: string; place: number }[];
  /** Two who shared a chariot, or fought as a pair, and what came of it. */
  shared?: { ids: readonly string[]; how: 'won' | 'crashed' | 'fetched' | 'left' | 'pairWon' };
}

/** A change to the house, or a plain reason why not. */
export type Outcome = { ok: true; house: HouseState } | { ok: false; message: string };
