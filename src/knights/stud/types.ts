// A horse keeps a single page, even after leaving the stable. Parents point at pages, never names.
import type { LessonReport } from '../tourney/lastPass';
import type { CupFilm, LessonFilm } from './cup';
import type { HouseId } from '../../art/knights/palette';
import type { Coat } from '../../art/knights/roster';
import type { HabitId } from '../armoury/horseWords';

export const TRACKS = ['pace', 'balance', 'nerve'] as const;
export type Track = (typeof TRACKS)[number];
export type Sex = 'mare' | 'stallion';
export type Scores = Readonly<Record<Track, number>>;
export interface Aim { rider: string; track: Track }
export interface Schooling { track: Track; turn: number; rider: string; name: string }
export interface Invitation {
  house: HouseId;
  /** An id in their armoury, never ours. */
  horse: string;
  turn: number;
  title: string;
  rider: string;
  beat: string;
}
export const visitingId=(v:Invitation)=>`visiting/${v.house}/${v.horse}`;
/** One competitive outing. Only the bouts on this horse count, with the score from our side. */
export interface Run {
  turn: number;
  title: string;
  knight: string;
  rider: string;
  cup: boolean;
  track?: Track;
  from?: string;
  to?: string;
  bouts: readonly {
    label: string; foe: string; won: boolean; us: number; them: number;
    lesson?: LessonReport;
    fallen?: 'us' | 'them'; fed?: true;
  }[];
}
/** The other house has its own id space. The page here stays under the old id for the entire family. */
export interface Sale {
  house: HouseId;
  horse: string;
  turn: number;
  price: number;
  knight: string;
  rider: string;
  /** The first time the horse came back to ride against the house that raised it. */
  return?: { turn: number; title: string; rider: string; against: string; won: boolean };
}
export interface Page {
  sale?: Sale;
  film?: CupFilm;
  /** Most recent competitive pass where this horse's own lesson changed the finished strike. */
  proof?: LessonFilm;
  /** How this animal came to stand for us. Kept long after the invitation closes. */
  invitation?: Invitation;
  id: string;
  name: string;
  coat: Coat;
  habit: HabitId;
  sex: Sex;
  /** Born with these, never changed by a lesson. */
  ability: Scores;
  gift: Track;
  /** Parents are always dam first. */
  parents?: readonly [string, string];
  giftFrom?: string;
  born?: number;
  foaledAs?: string;
  /** Early handling and one season of work before the saddle. */
  /** The idea at booking. Never a duty, an equipment promise or an earned lesson. */
  aim?: Aim & { name: string };
  foster?: { id: string; name: string; trait?: string };
  ground?: Track;
  pad?: {id:string; name:string; maker:string; turn:number};
  lessons: readonly Schooling[];
  /** Riders who have already earned one step from a fitted set of reins. */
  reins?: readonly string[];
  focus?: Track;
  /** Absolute turn of the first competitive start. */
  debut?: number;
  starts: number;
  cups: number;
  /** Rider and event are kept as they were on the day. */
  best?: { turn: number; rider: string; knight?: string; title: string };
  /** Last few events. Totals and first victory are never shortened. */
  runs?: readonly Run[];
}
export interface Booking {
  due: number;
  fee: number;
  foal: Page;
}
export interface Stud {
  pages: readonly Page[];
  plan: Booking | null;
  search?: {turn:number;title:string;rider:string};
  visits?: readonly Invitation[];
}
