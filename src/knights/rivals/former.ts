// src/knights/rivals/former.ts — riding against somebody who used to be yours. They know the call you lean on and have an answer ready,
// and you know them too, so what they give away is true more often. Neither adds to a stat. Who counts, and how they left, is worked out
// in src/knights/game/former.ts as you enter, and stays the same all day.
import { counterTo } from '../../match/joust/calls';
import type { Effect } from '../../match/joust/effects';
import { CALLS, type Call } from '../../match/joust/types';
import { RIVALS_TUNING } from './tuning';

const T = RIVALS_TUNING.former;

/**
 * How somebody came to leave: their contract ran out, a rival talked them round, you had broken your word to them, you sold them, you sent
 * them away, or you parted as friends.
 */
export type Parting = 'walked' | 'poached' | 'wronged' | 'sold' | 'letGo' | 'friends';
/** A call you make more than half the time: how many of your last few it was. */
export interface YourHabit { call: Call; times: number; of: number }
export interface Former {
  how: Parting;
  /** You haven't met since they left. They have asked to be drawn against you. */
  first?: true;
  /** What beating them pays in extra renown, once, if they walked out on you. */
  renown?: number;
  /** What they know about you. Nothing, if you mix your calls. */
  knows?: YourHabit;
}

/** The calls you have made lately, with this one on the end. */
export const withCall = (calls: readonly Call[] = [], call: Call): readonly Call[] => [...calls, call].slice(-T.calls);
/** The call you make more than half the time, or null if there isn't one, or you haven't made enough to tell. */
export function habitIn(calls: readonly Call[] = []): YourHabit | null {
  if (calls.length < T.fewest) return null;
  const call = CALLS.find((c) => calls.filter((o) => o === c).length * 2 > calls.length), times = calls.filter((o) => o === call).length;
  return call ? { call, times, of: calls.length } : null;
}

/** How they ride against one of yours. `watched` is somebody you have already spied on, which tells you more than this does. */
export function formerEffects({ knows }: Former, watched = false): Effect[] {
  return [
    ...(watched ? [] : [{ id: 'former-tell', name: 'Used to be yours', line: '{name} always did do that.', rules: [{ kind: 'watched' as const, more: T.tells }] }]),
    ...(knows ? [{ id: 'former-knows', name: 'Knows you', line: '{name} saw that coming.', rules: [{ kind: 'lean' as const, to: counterTo(knows.call), times: T.lean }] }] : []),
  ];
}
