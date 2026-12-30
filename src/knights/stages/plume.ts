// src/knights/stages/plume.ts — the best jouster of the season: what every champion has won, and who wears the gold plume for it. Pure.
// It has nothing to do with the houses' points, and it takes the place of the race to the Grand Tourney (src/knights/tourney/circuit.ts),
// which a season from before the tour still finishes with.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { isPassing, numbersOf, type Competition } from '../tourney';
import { STAGES } from './tuning';

const T = STAGES.plume;

/** One rider's season in the lists. The name and the house are as they were the last time they rode. */
export interface Jouster { name: string; house: HouseId; points: number; won: number; /** Times they put somebody on the grass, and won by it. */ falls: number; /** Times they ended up there. */ fell: number }
export type Jousters = Readonly<Record<string, Jouster>>;
/** `season` is the one it was won in. */
export interface Plume { season: number; id: string; name: string; house: HouseId; points: number }

/** Whether a joust here counts: only one between the champions of a stage. A fight on foot is a knockout too, and nobody gets a plume for that. */
export const countsForPlume = ({ offer }: Pick<Competition, 'offer'>): boolean => !!offer.stage && numbersOf(offer).shape === 'knockout' && (numbersOf(offer).sport ?? 'joust') === 'joust';

/** Add up a finished knockout. Somebody passing through isn't in it, but beating them counts. A joust nobody rode, for want of a horse, does not. */
export function withJousts(all: Jousters, c: Pick<Competition, 'offer' | 'entrants' | 'mine' | 'bouts'>): Jousters {
  if (!countsForPlume(c)) return all;
  const out: Record<string, Jouster> = { ...all }, each = c.offer.stage!.host ? T.won : T.grand;
  for (const e of c.entrants) {
    const jousts = c.bouts.filter((b) => b.by !== 'walkover' && (b.left === e.id || b.right === e.id));
    if (!jousts.length || (isPassing(e) && !c.mine.includes(e.id))) continue;
    const was = all[e.id], won = jousts.filter((b) => b.winner === e.id), falls = won.filter((b) => b.fallen !== null && b.fallen !== e.id).length;
    out[e.id] = { name: e.name, house: e.house, points: (was?.points ?? 0) + won.length * each + falls * T.fall, won: (was?.won ?? 0) + won.length, falls: (was?.falls ?? 0) + falls, fell: (was?.fell ?? 0) + jousts.filter((b) => b.fallen === e.id).length };
  }
  return out;
}

export interface JousterRow extends Jouster { id: string; /** From 1. No two share one. */ place: number }
/** Everybody with a point, best first. A tie goes to whoever fell less, then to yours: the clerk drinks at your tavern. */
export function jousterTable(all: Jousters, yours: HouseId): JousterRow[] {
  return Object.entries(all).filter(([, j]) => j.points > 0).map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => b.points - a.points || a.fell - b.fell || Number(b.house === yours) - Number(a.house === yours) || (a.id < b.id ? -1 : 1)).map((j, i) => ({ ...j, place: i + 1 }));
}
/** The first few, and the best of yours if none of them is. */
export function jousterRows(table: readonly JousterRow[], yours: HouseId): JousterRow[] {
  const top = table.slice(0, T.shown), mine = table.find((j) => j.house === yours);
  return mine && !top.includes(mine) ? [...top, mine] : top;
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const isSomebody = (v: unknown): v is Record<string, unknown> => isRecord(v) && typeof v.name === 'string' && typeof v.house === 'string' && isHouseId(v.house);
const COUNTS = ['points', 'won', 'falls', 'fell'] as const;
/** What is wrong with the saved ones, or null. A save from before there were any has neither. */
export function checkPlume(jousters: unknown, plume: unknown): string | null {
  if (jousters !== undefined && !(isRecord(jousters) && Object.values(jousters).every((j) => isSomebody(j) && COUNTS.every((k) => Number.isInteger(j[k]) && (j[k] as number) >= 0)))) return 'the jousters make no sense';
  return plume === undefined || (isSomebody(plume) && typeof plume.id === 'string' && Number.isInteger(plume.season) && Number.isInteger(plume.points)) ? null : 'nobody knows who has the plume';
}
