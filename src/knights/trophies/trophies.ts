// src/knights/trophies/trophies.ts — who has each of the seven silly trophies, and what a stage does to that. Pure, and no dice: a
// trophy goes by the stage's own table and nothing else, and changes nothing but itself. The game's side is src/knights/game/trophies.ts.
import { TROPHY_IDS, WEAR, type TrophyId } from './content';
import { TROPHY_NUMBERS } from './tuning';

export interface TrophyRecord {
  /** It is on your shelf. Otherwise it is with the house it belongs to: no other house can win it. */
  yours: boolean;
  won: number; lost: number;
  /** Times it has changed hands. */
  moves: number;
}
export interface TrophiesState {
  /** Only the ones you have fought over. Any other is with its own house. */
  at: Readonly<Partial<Record<TrophyId, TrophyRecord>>>;
  /** The turn of the last stage that was settled, or 0. No stage from then or before is settled again. */
  settled: number;
  /** What changed hands at that stage, if anything did. */
  last: { stage: string; won?: TrophyId; lost?: TrophyId; /** Whoever went, if they won one. */ party?: readonly string[] } | null;
  /** The first turn all seven were yours. Missing until they have been. */
  all?: number;
}
export const newTrophies = (): TrophiesState => ({ at: {}, settled: 0, last: null });

const NEVER: TrophyRecord = { yours: false, won: 0, lost: 0, moves: 0 };
export const trophyRecord = ({ at }: Pick<TrophiesState, 'at'>, id: TrophyId): TrophyRecord => at[id] ?? NEVER;
/** The ones you have, always in the same order. */
export const heldOf = (s: Pick<TrophiesState, 'at'>): TrophyId[] => TROPHY_IDS.filter((id) => trophyRecord(s, id).yours);
export const hasAll = (s: Pick<TrophiesState, 'at'>): boolean => heldOf(s).length === TROPHY_IDS.length;
/** "Dented" */
export const wearOf = ({ moves }: Pick<TrophyRecord, 'moves'>): string => WEAR[TROPHY_NUMBERS.wear.filter((from) => moves >= from).length - 1]!;

/** A finished stage, as far as a trophy cares. */
export interface StageForTrophies {
  id: string; turn: number;
  /** Whose place it was: a rival's, by their trophy, or yours, or nobody's. */
  host: TrophyId | 'you' | null;
  /** Everybody who was in at least one event, best first, as the stage's table has them. */
  places: readonly (TrophyId | 'you')[];
  party?: readonly string[];
}

/**
 * Settle a stage, once.
 * - At a rival's: finish above them and it is a win, and their trophy is yours if it wasn't. Finish below and it is a loss, and they have it back if it was. If either of you wasn't in anything it is neither, and stays where it is.
 * - At yours: the best rival there takes its own trophy back, if it finished above you and you have it. Not turning up to your own stage doesn't save it.
 * A tie is however the table broke it.
 */
export function settleStage(s: TrophiesState, { id, turn, host, places, party }: StageForTrophies): TrophiesState {
  if (turn <= s.settled) return s;
  const now: TrophiesState = { ...s, settled: turn, last: null }, you = places.indexOf('you');
  const put = (trophy: TrophyId, by: Partial<TrophyRecord>): TrophiesState['at'] => ({ ...s.at, [trophy]: { ...trophyRecord(s, trophy), ...by } });
  const goesBack = (trophy: TrophyId, r: TrophyRecord): TrophiesState => ({ ...now, at: put(trophy, { yours: false, lost: r.lost + 1, moves: r.moves + 1 }), last: { stage: id, lost: trophy } });
  if (host === 'you') {
    const best = places.find((p): p is TrophyId => p !== 'you'), r = best && trophyRecord(s, best);
    if (!best || !r?.yours || (you >= 0 && you < places.indexOf(best))) return now;
    return goesBack(best, r);
  }
  const them = host ? places.indexOf(host) : -1;
  if (!host || you < 0 || them < 0) return now;
  const r = trophyRecord(s, host);
  if (you > them) return r.yours ? goesBack(host, r) : { ...now, at: put(host, { lost: r.lost + 1 }) };
  if (r.yours) return { ...now, at: put(host, { won: r.won + 1 }) };
  const after: TrophiesState = { ...now, at: put(host, { yours: true, won: r.won + 1, moves: r.moves + 1 }), last: { stage: id, won: host, ...(party ? { party } : {}) } };
  return hasAll(after) && after.all === undefined ? { ...after, all: turn } : after;
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0, isTrophy = (v: unknown): boolean => v === undefined || TROPHY_IDS.some((id) => id === v);
/** What is wrong with a saved one, or null. */
export function checkTrophies(v: unknown): string | null {
  if (!isRecord(v) || !isRecord(v.at)) return 'nobody knows where the trophies are';
  if (!Object.entries(v.at).every(([id, r]) => isTrophy(id) && isRecord(r) && typeof r.yours === 'boolean' && [r.won, r.lost, r.moves].every(isCount))) return 'a trophy makes no sense';
  if (!isCount(v.settled) || (v.all !== undefined && !isCount(v.all))) return 'nobody knows when the trophies were last fought over';
  const { last } = v;
  return last === null || (isRecord(last) && typeof last.stage === 'string' && isTrophy(last.won) && isTrophy(last.lost) && (last.party === undefined || (Array.isArray(last.party) && last.party.every((id) => typeof id === 'string')))) ? null : 'nobody knows who took what home';
}
