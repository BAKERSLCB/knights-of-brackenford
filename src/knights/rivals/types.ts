// src/knights/rivals/types.ts — what is remembered about each rival. Plain data only, so a save can hold it.
import type { HouseId } from '../../art/knights/palette';
import type { Call } from '../../match/joust/types';

/** 0 is strangers, and 3 is the sort of thing people write songs about. */
export type FeudLevel = 0 | 1 | 2 | 3;

/** Every joust between one rival and any of your knights. */
export interface RivalRecord {
  /** All career: how often you have met, and how many of those your knights won. */
  met: number;
  won: number;
  /** The same, this season. */
  metNow: number;
  wonNow: number;
  /** Bad blood. It decides the feud level, and cools between seasons. */
  heat: number;
  /** They have beaten you, and you haven't settled it. */
  owed: boolean;
  /** Feuds you have settled with them. */
  settled: number;
  /** One of yours has ridden against them at a morning cup, so you know how good they might become. */
  scouted?: true;
  /** They used to be yours, and you have jousted since they left. */
  faced?: true;
  /** They walked out on you, and you have been paid for beating them. It only happens once. */
  repaid?: true;
  /** They have hung up their lance, and this is the house they did it in. */
  retired?: HouseId;
  /** Jousts against them while they rode for somebody else, by house. They are part of `met` and `won`. */
  before?: Readonly<Partial<Record<HouseId, { met: number; won: number }>>>;
  /** The last time one of you put the other out of a chariot. `yours` if it was your cart. They needn't ever have jousted. */
  cart?: { season: number; week: number; what: 'thrown' | 'wrecked'; yours: boolean; /** Your knight in it: whoever was in the cart, or did it. */ knight: string };
  /** When you last met, whether your knight won it, and whether the rival ended it in the mud. */
  last: { season: number; week: number; won?: boolean; fell?: boolean };
}

/** Somebody beaten badly at a stage of the tour, and whoever did it. See grudges.ts. */
export interface Grudge {
  /** Who is sore about it, and who about: one of them is yours, and the other is a rival. */
  by: string;
  on: string;
  /** The rival's house. It has one of these at a time. */
  house: HouseId;
  /** It is your knight who is sore. */
  mine?: true;
  /** On the grass in the first pass, a long way behind on points, or out of a moving chariot. */
  why: 'grass' | 'points' | 'cart';
  /** The stage it began at. */
  from: string;
  /** Stages left to meet at before everybody forgets. */
  left: number;
}

/** The house's memory. Save it with the house. */
export interface RivalLedger {
  season: number;
  /** By rival id. Nobody is in here until you have met them. */
  rivals: Readonly<Record<string, RivalRecord>>;
  /** This season's competitions already written down, so none counts twice. */
  noted: readonly string[];
  /** Who is looking for whom on the tour. Missing in a save from before anybody was. */
  grudges?: readonly Grudge[];
  /** How many of those have begun this season. */
  sworn?: number;
  /** The calls you have made yourself, the latest last: what somebody who used to be yours knows about you. */
  calls?: readonly Call[];
}

/** Something worth telling the player after a competition. */
export interface RivalNews {
  /** `sworn` is a grudge that comes along to the next stage. `former` is the first joust since somebody left you. The last two are about the Masked Stranger, whose `rivalId` is `stranger`. */
  kind: 'grew' | 'settled' | 'sworn' | 'former' | 'clue' | 'unmasked';
  rivalId: string;
  /** The feud's new level or, if it was settled, the level it had reached. */
  feud: FeudLevel;
  line: string;
  /** Extra renown for settling it, on top of the prize. None if they were the one who did. */
  renown: number;
}
