// src/knights/tourney/types.ts — the shapes the competitions work in. Plain data only, so a save can hold it.
import type { Former } from '../rivals/former';
import type { StyleId } from '../rivals/styles';
import type { Feeling } from '../bonds/types';
import type { Beast } from '../beasts/types';
import type { Build, Cart, Orders as RaceOrders } from '../chariots/types';
import type { JoustMatch, Kit, Piece, Slot } from '../../match/joust';
import type { Aid } from '../pairs/day';
import type { FootKit } from '../pairs/types';
import type { HouseId } from '../../art/knights/palette';
import type { Fitting, StatId } from '../../art/knights/roster';
import type { Order, Way, Ways } from '../people';
import type { CompetitionId } from './content';
import type { GroundId, QuirkId } from './ground';
import type { Legs } from './legs';
import type { Lesson } from './lesson';
import type { TiltId } from './tilt';
import type { TwistId } from './twists';

/** What a wagon can carry. */
export const CARGO_IDS = ['joust', 'armour', 'bows', 'smith', 'healer', 'horse', 'feast', 'goods', 'chariot'] as const;
export type CargoId = (typeof CARGO_IDS)[number];

/** How a competition is run: who meets whom. All but `contest` are bouts of two, a few lines each in shapes.ts. A `contest` is one bout with everybody in it. */
export const SHAPES = ['knockout', 'duel', 'house', 'table', 'bridge', 'contest'] as const;
export type Shape = (typeof SHAPES)[number];
export type PairShape = Exclude<Shape, 'contest'>;

/** All a competition needs to know about a rider, yours or anyone's. */
export interface Entrant {
  id: string;
  name: string;
  house: HouseId;
  order: Order;
  stats: Readonly<Record<StatId, number>>;
  /** A fitting, with the changes to today's stats already counted. */
  fitted?: Fitting;
  /** Ids into people/traits.ts. The joust reads the ones in people/joustTraits.ts. */
  traits?: readonly string[];
  /** The id of their signature move in people/moves.ts, if they have earned one. */
  move?: string;
  /** How they lean when they choose their own calls. Only the riders of the seven rival houses have one. */
  style?: StyleId;
  /** How tired they turned up, if they were tired enough to matter. It is already off their stats: see legs.ts. */
  legs?: Legs;
  /** What they ride with. Only the joust reads it, and only when both riders have some. See src/knights/armoury/. */
  kit?: Kit;
  /** What they fight with on foot. Only a fight on foot reads it. */
  foot?: FootKit;
  /** How they get on with whoever is beside them. Only pairs read it. */
  beside?: Feeling;
  /** Whoever holds the reins has the whole chariot: what it is made of, and how they get on with the knight behind them. */
  chariot?: { build: Build; bond?: Feeling };
  /** The one rider here they have come for: better against them, and worse against everybody else. See `facing` in stage.ts. */
  after?: string;
  /** They used to be yours. Only against one of your knights does it change how they ride. See src/knights/rivals/former.ts. */
  former?: Former;
  /** The one other thing they packed, to swap in between two jousts. */
  spare?: Spare;
}
/** One thing out of a kit, on its own. */
export interface Spare { slot: Slot; piece: Piece }

export interface Prize {
  /** Paid to anyone who finishes here or better, unless a better prize got there first. */
  place: number;
  /** What it was for: "Won it", "Held off three". */
  for: string;
  crowns: number;
  renown: number;
}

/** What a joust takes out of a rider's kit. */
export interface Wear {
  /** Cracks in the shield. */
  cracks: number;
  /** Times the horse has been spurred since it was last rested. */
  spurs: number;
}
/** What one joust did to what a rider brought. A tent can put a shield right for the day; this is what the house pays for. */
export interface Toll {
  /** Lances broken on somebody. */
  lances: number;
  /** The shield was in two pieces by the end. */
  split?: true;
  /** The saddle stopped a fall. */
  held?: true;
  /** The armour took a bad hit, or the ground. */
  dented?: true;
}
/** The jobs there is time for between two jousts: one of them. `swap` is for a rider who packed a spare. See tent.ts. */
export type TentJob = 'mend' | 'rest' | 'calm' | 'spy' | 'swap';

/** One competition on the season's calendar. Its field and its dice are fixed the day it is announced. */
export interface Offer {
  id: string;
  competition: CompetitionId;
  season: number;
  week: number;
  seed: number;
  /** The twist of the day, if it has one. See twists.ts. */
  twist?: TwistId;
  /** What is behind the gate, for a fight with beasts. How good it is goes by the season: see beasts.ts. */
  beast?: Pick<Beast, 'kind' | 'mood' | 'gerald'>;
  /** What it is ridden on. Firm, if it doesn't say. See ground.ts. */
  ground?: GroundId;
  /** Held at your own place: what it is called there, and what it pays. Read it through offer.ts. */
  hosted?: HostedTerms;
  /** One event of a stage of the tour. See stage.ts. */
  stage?: StageTerms;
  /** Met on the way to a stage, and this is which. It is on no calendar until it has been ridden. See src/knights/road/. */
  road?: string;
  /** The morning cup of a stage, and this is which. It is on no calendar and pays no points. See `cupOffer` in src/knights/game/tour.ts. */
  cup?: string;
  /** For a plot of land, between two houses. It is on no calendar either. See src/knights/claims/. */
  claim?: ClaimTerms;
}
/** What is ridden for, and against whom. */
export interface ClaimTerms { /** The other house, whose best rested jouster comes. */ house: HouseId; /** Whose claim it is. */ by: 'you' | 'them'; /** It is for your own keep, not for a plot. See src/knights/seat/. */ seat?: true; title: string; pitch: string; fee: number; prizes: readonly Prize[] }
/** Where an event stands in the season's tour. */
export interface StageTerms {
  /** The stage's own id, which all its events share: "s2-w4". */
  id: string;
  /** Whose place it is at. Nobody's, for the Grand Tourney. */
  host: HouseId | null;
  /** When it is that day, from 1, and how many there are. The joust is always last. */
  no: number;
  of: number;
  /** Nobody is told what this one is until they get there. */
  secret?: true;
  /** Whatever is odd about the host's place, all day. See ground.ts. */
  quirk?: QuirkId;
}
export interface HostedTerms { title: string; pitch: string; level: number; prizes: readonly Prize[]; /** What the host has done to help their own. See tilt.ts. */ tilts?: readonly TiltId[] }

export interface Bout {
  /** "Semi-final", "Third challenger". */
  label: string;
  left: string;
  right: string;
  winner: string;
  /** How it was won, in the sport's own words. */
  by: string;
  score: Readonly<{ left: number; right: number }>;
  /** Who came off worst, if anyone did. In a joust, off their horse. */
  fallen: string | null;
  /** How the winner did it, which is what earns a signature move. */
  way?: Way;
  /** What each rider has spent so far today of anything that only works so often, by rider: "the first fall of the day". */
  used?: Readonly<Record<string, readonly string[]>>;
  /** The state each rider left in, by rider. Anyone not here left as good as new. */
  worn?: Readonly<Record<string, Wear>>;
  /** What it did to their things, by rider. Only for jousts ridden with some. */
  toll?: Readonly<Record<string, Toll>>;
  /** Who swapped their spare in just before it. They keep it on until they swap again. */
  swapped?: string;
  /** On foot: what each of them still has to get over, by rider. */
  sore?: Readonly<Record<string, number>>;
  /** On foot: whose armour needs the smith. */
  dented?: readonly string[];
  /** Whoever fell did it in the first pass. */
  early?: true;
  /** Why one of yours lost it, if there was a reason: lesson.ts. */
  lesson?: Lesson;
  /** Whose horse went lame as they rode off. They won this one, and with no other horse they can't ride the next. */
  lame?: string;
}
/** What one of yours did in a fight between houses. */
export interface Feat { turns: number; mishaps: number; floored: number; tended: number; up: boolean }
/** One fight in a knockout between houses: a whole melee, a whole castle, or two against two. */
export interface Tie {
  label: string;
  left: HouseId;
  right: HouseId;
  winner: HouseId;
  /** How many were still on their feet. */
  score: Readonly<{ left: number; right: number }>;
  /** What yours did, if it was yours. */
  did?: Readonly<Record<string, Feat>>;
  /** In pairs: how it was won, what each of the four still has to get over, whose armour needs the smith, and who ended up on the floor. */
  by?: string;
  sore?: Readonly<Record<string, number>>;
  dented?: readonly string[];
  floored?: readonly string[];
  /** In pairs: what one of yours did for the other, if anything. */
  aid?: Aid;
}

/** One chariot as a race left it. Who was in it is in the entrants, where the driver comes before the knight behind. */
export interface RanCart extends Omit<Cart, 'who'> { house: HouseId; /** What its crew were told. */ orders: RaceOrders }
/** Somebody knocked out of a cart, or a cart that came to bits. By their places on the grid. `by` is missing if they managed it on their own. */
export interface RaceHit { what: 'thrown' | 'wrecked'; on: number; by?: number }
/** One race of a day of chariots: a heat, or the final. */
export interface RaceDone { label: string; /** By their places on the grid. */ carts: readonly RanCart[]; /** Grid places, best first. */ places: readonly number[]; /** The worst of what happened, in order. Missing if nothing was that bad. */ hits?: readonly RaceHit[] }

/** A competition being ridden. Saving this, before each pass plays, is all it takes to pick it up again. */
export interface Competition {
  offer: Offer;
  /** Everyone riding, in the order of the draw. */
  entrants: readonly Entrant[];
  /** Which of them are yours. */
  mine: readonly string[];
  /** Finished bouts, in order. Always empty in a `contest`, which is played again from its calls. */
  bouts: readonly Bout[];
  /** The best fall of yours in a stretch ridden in one go. The house takes the film before the hats change hands. */
  fall?: { at: number; match: JoustMatch };
  /** The fights so far, in a knockout between houses. */
  ties?: readonly Tie[];
  /** The races so far, on a day of chariots: two heats and a final. */
  races?: readonly RaceDone[];
  /** What came on the wagon, away from home. Missing when everything is to hand. See stage.ts. */
  camp?: readonly CargoId[];
  /** A rival somebody of yours watched practising last night, so they give more away. See src/knights/camp/. */
  watched?: string;
  /** The same, for whoever one of yours saw practise in the week before it. */
  scouted?: string;
  /** Riders whose girth was loosened last night. They start their first joust of the day with one crack in the shield. */
  loosened?: readonly string[];
  /** What this day was entered under, for the numbers that aren't in anybody's stats. A day from before there were any goes by the old ones. See `termsFor` in stage.ts. */
  terms?: Readonly<{ /** Points better the other houses' pairs fight. */ drilled?: number; /** The chance that one horse dies if its cart is wrecked. */ wreck?: number }>;
  /** Your calls so far in the bout being played now. Which ones there are is up to the sport; in a joust, one can carry the move spent on it: `high+long-goodbye`. */
  calls: readonly string[];
  /** The job you chose for your knight before the joust being ridden now. Without one, their squire chooses. */
  tent?: Readonly<{ knight: string; job: TentJob }>;
}

export interface Standing { id: string; place: number }
/** Jousts only: other sports leave it at nought. */
export interface JoustRecord { ridden: number; won: number; unhorsings: number }

/** What a finished competition hands the house, to be applied once. The entry fee was paid on the way in. */
export interface CompetitionResult {
  /** The offer's id: the same competition always has the same one. */
  id: string;
  competition: CompetitionId;
  week: number;
  crowns: number;
  renown: number;
  xp: Readonly<Record<string, number>>;
  hurts: readonly { knightId: string; weeks: number }[];
  record: Readonly<Record<string, JoustRecord>>;
  /** How each of your knights and the named rivals won their jousts here. Add it up for each with `addWays`. */
  ways: Readonly<Record<string, Ways>>;
  /** Your knights only, best first. */
  finishes: readonly { knightId: string; place: number; for: string }[];
  /** Two of yours who shared a chariot, if they won in it or were in it when it came to bits. Or who fought as a pair, and won, went back for each other or didn't. */
  shared?: { ids: readonly string[]; how: 'won' | 'crashed' | 'fetched' | 'left' | 'pairWon' };
}
