// src/knights/tourney/lesson.ts — why one of yours lost a joust, if there was a reason worth hearing. Read off the passes as they were
// ridden, so it is never made up: it is written down with the bout, because the passes themselves aren't kept.
import { callEdge, JOUST_TUNING, other, type Call, type JoustMatch, type PassResult, type ReasonKind } from '../../match/joust';

export const LESSONS = ['they-repeat', 'you-repeat', 'shield', 'horse', 'called', 'luck'] as const;
/** `call` is theirs for `they-repeat`, and yours for the others that have one. */
export interface Lesson { what: (typeof LESSONS)[number]; call?: Call; times?: number }

/** What did it, or null if they were only better. The joust has to be over. */
export function lessonOf(m: JoustMatch): Lesson | null {
  if (!m.verdict) return null;
  const { winner } = m.verdict, loser = other(winner), { passes } = m, beaten = passes.filter((p) => callEdge(p.calls[loser], p.calls[winner]) < 0);
  // The same thing every time, for a whole joust, and it worked at least twice.
  const repeats = (side: typeof winner): Call | null => { const call = passes[0]!.calls[side]; return passes.length >= JOUST_TUNING.passes && passes.every((p) => p.calls[side] === call) && beaten.length > 1 ? call : null; };
  const theirs = repeats(winner), yours = repeats(loser);
  if (theirs) return { what: 'they-repeat', call: theirs, times: passes.length };
  if (yours) return { what: 'you-repeat', call: yours, times: passes.length };
  // Otherwise, the pass that did the most to settle it.
  const gap = (p: PassResult): number => p.strikes[winner].points - p.strikes[loser].points, worst = passes.filter((p) => p.edge === winner).reduce<PassResult | null>((a, b) => (b.fallen || !a || gap(b) > gap(a) ? b : a), null);
  if (!worst) return null;
  const why = (kind: ReasonKind): boolean => worst.reasons.some((r) => r.kind === kind && r.favours === winner);
  return why('shield') ? { what: 'shield' } : why('horse') ? { what: 'horse' } : why('call') ? { what: 'called', call: worst.calls[loser] } : why('luck') ? { what: 'luck' } : null;
}
