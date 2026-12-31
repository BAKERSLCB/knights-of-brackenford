import { firstDraw, nextDraw } from './book';
import type { Trial } from './trial';
import type { EventId } from './words';

// Limit the amount of work a tap can ask of a phone.
export const SEARCH_LIMIT = 8;

/** Only when asking for another practice contest. No dice are changed. The address,
 * Same draw and the balance bots still play the exact seed they were given. */
export function freshDraw<S>(event: EventId, trial: Pick<Trial<S>, 'start' | 'card' | 'play'>, seed: number): number {
  // Every contest ends after at most eight calls. Stop as soon as both finishes are possible.
  function canTurn(draw: number): boolean {
    let win = false, miss = false;
    function visit(s: S): void {
      const { calls, result } = trial.card(s);
      if (result) {
        if (result.won) win = true;
        else miss = true;
        return;
      }
      for (let i = 0; i < calls.length && !(win && miss); i++) {
        if (!calls[i]!.blocked) visit(trial.play(s, i));
      }
    }
    visit(trial.start(draw));
    return win && miss;
  }

  // Bound the work on a phone. Each sport has two tested opening draws as a fallback.
  let candidate = seed;
  for (let i = 0; i < SEARCH_LIMIT; i++) {
    candidate = nextDraw(candidate);
    if (canTurn(candidate)) return candidate;
  }
  const opening = firstDraw(event);
  return seed === opening ? nextDraw(opening) : opening;
}
