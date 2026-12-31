// Lady Blunt's champion. Each line belongs to a real bout. The book is in event order,
// so the first rider always won the Pen, even on a day nobody beat the bear.
import type { PairWeapon } from '../pairs';
import { BEASTS_TUNING as T } from './tuning';
import type { Beast, GeraldCard, Help, Stance, Trick } from './types';

export interface GeraldBout {
  /** No lasting identity for a passing local. Keep the name and colours they fought under either way. */
  id?: string; name: string; house: string; ours?: true;
  result: 'bowed' | 'mauled' | 'time';
  rounds: number; stance: Stance; weapon: PairWeapon; blows: number; help: Help; held: number;
}
export interface GeraldDay { season: number; week: number; field: readonly GeraldBout[] }
export interface GeraldBook { days: readonly GeraldDay[]; home?: true }

/** Wins, draws and losses from the bear's end of the pen. Time is always a draw. */
export function bellRecord(days: readonly GeraldDay[]) {
  let wins = 0, draws = 0, losses = 0;
  for (const day of days) for (const bout of day.field) {
    if (bout.result === 'mauled') wins++;
    else if (bout.result === 'time') draws++;
    else losses++;
  }
  return { wins, draws, losses };
}

/** He remembers one thing that worked, yours first, then in order of place. A missed net teaches him nothing. */
function trickOf(b: GeraldBout): Trick | null {
  if (b.held && b.help !== 'torch') return b.help;
  return b.blows ? b.weapon : null;
}
export function nextGerald(book?: GeraldBook): GeraldCard | null {
  const days = book?.days ?? [], last = days[days.length - 1], { wins, draws, losses } = bellRecord(days);
  if (losses) return null;
  const learned = last?.field.find((b) => b.ours && trickOf(b)) ?? last?.field.find(trickOf);
  return learned ? { wins, draws, learned: { season: last.season, name: learned.name, trick: trickOf(learned)! } } : { wins, draws };
}
export const keepsGerald = (day: GeraldDay): boolean => day.field.some((b) => b.ours && b.result === 'bowed');

/** The same figures for the bill, the choice, the rivals' guesses and every actual fight. */
export const parry = (beast: Beast, weapon: PairWeapon): number => beast.gerald?.learned?.trick === weapon ? T.gerald.parries : 0;
export const takes = ({ kind, mood, gerald }: Pick<Beast, 'kind' | 'mood' | 'gerald'>, help: 'net' | 'meat'): number =>
  T.kinds[kind].takes[help] + (T.moods[mood][help] ?? 0) - (gerald?.learned?.trick === help ? T.gerald.ducks : 0);
