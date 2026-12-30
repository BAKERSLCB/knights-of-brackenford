// src/knights/popinjay/sounds.ts — which of the Knights sounds each moment of one arrow at the Popinjay makes.
import { CROWD_HUSH, CROWD_WAITING, Score, type Says, type Soundtrack } from '../sound';
import type { Film } from './film';

const SAYS = {
  loose: [['bowstring', 0.9, 1]], hit: [['crack', 0.55, 1.5], ['clankHigh', 0.3, 0.7]], cheer: [['cheer', 0.7, 1.05]], miss: [['miss', 0.6, 0.9]], ooh: [['ooh', 0.7, 1]],
  // It has been up there all afternoon.
  down: [['thud', 0.9, 1], ['settle', 0.5, 0.8]], won: [['cheer', 1, 1]],
} as const satisfies Record<string, Says>;

/** `last` is what became of the parrot, when this is the arrow that settled it. */
export function arrowSoundtrack(f: Film, last: 'parrot' | 'dusk' | null): Soundtrack {
  const score = new Score<keyof typeof SAYS>(SAYS), { hit, feathers } = f.shot;
  score.din(0, CROWD_WAITING, 400); score.din(Math.max(0, f.loose - 350), CROWD_HUSH + 0.05, 250);
  score.add(f.loose, 'loose', -0.4);
  score.add(f.strike, hit ? 'hit' : 'miss', 0.1); score.add(f.strike + 90, hit ? 'cheer' : 'ooh');
  score.din(f.strike + 60, hit ? Math.min(1, 0.5 + 0.12 * feathers) : 0.45, 200); score.din(f.strike + 1100, CROWD_WAITING, 900);
  if (last === 'parrot') score.add(f.strike + 420, 'down', 0.15);
  if (last) { score.add(f.strike + 700, 'won'); score.din(f.strike + 700, 0.9, 200); score.din(f.length - 100, 0.5, 1500); }
  return score.done();
}
