// src/knights/contest/screen/sounds.ts — which of the Knights sounds each turn in an odd contest makes: what they do, then how it goes.
import { CROWD_HUSH, CROWD_WAITING, Score, type Says, type Soundtrack } from '../../sound';
import type { ContestId } from '../content';
import type { Move } from '../types';
import type { Beat, Cue, Film } from './film';

const SAYS = {
  munch: [['munch', 0.7, 1]], gulp: [['munch', 0.9, 0.7], ['burp', 0.9, 1]], burp: [['burp', 0.7, 1.15]], splat: [['splat', 1, 0.9], ['ooh', 0.6, 1]],
  flap: [['miss', 0.7, 0.45]], spur: [['whip', 0.8, 1], ['growl', 0.7, 0.9]], purr: [['growl', 0.45, 0.7]], roar: [['roar', 0.8, 1.1]], away: [['growl', 0.6, 1.1], ['ooh', 0.6, 1]], bump: [['thud', 0.9, 0.9], ['ooh', 0.6, 1]], pond: [['splat', 1, 0.7], ['quack', 0.9, 1]],
  ahem: [['ooh', 0.12, 1.5]], sigh: [['ooh', 0.6, 1.15]], laugh: [['cheer', 0.6, 1.25]], goose: [['honk', 0.9, 1], ['cheer', 0.5, 1.25]], groan: [['ooh', 0.8, 0.75]], turnip: [['turnip', 1, 1], ['ooh', 0.6, 1]],
  loose: [['bowstring', 0.9, 1]], hat: [['miss', 0.4, 1.5], ['cheer', 0.55, 1.1]], hats: [['miss', 0.5, 1.3], ['cheer', 0.8, 1]], wide: [['miss', 0.5, 0.9], ['ooh', 0.6, 1]], stuck: [['crack', 0.4, 1.5], ['ooh', 0.5, 1]], glass: [['shatter', 1, 1.35], ['ooh', 0.7, 1]],
  won: [['cheer', 1, 1]],
} as const satisfies Record<string, Says>;
type Noise = keyof typeof SAYS;

/** While they are at it, and then either way. */
const TABLE: Readonly<Record<ContestId, Readonly<Record<Move, readonly [doing: Noise, went: Noise, wrong: Noise]>>>> = {
  pies: { safe: ['munch', 'sigh', 'splat'], solid: ['munch', 'burp', 'splat'], bold: ['munch', 'gulp', 'splat'] },
  dragons: { safe: ['flap', 'purr', 'bump'], solid: ['flap', 'flap', 'bump'], bold: ['spur', 'roar', 'bump'] },
  poetry: { safe: ['ahem', 'sigh', 'groan'], solid: ['ahem', 'laugh', 'groan'], bold: ['ahem', 'laugh', 'groan'] },
  hats: { safe: ['loose', 'hat', 'wide'], solid: ['loose', 'hat', 'wide'], bold: ['loose', 'hats', 'glass'] },
};
/** Where the joke has a noise of its own. */
const GAG: Partial<Record<NonNullable<Cue>, Noise>> = { pond: 'pond', cloud: 'away', carrot: 'away', goose: 'goose', turnip: 'turnip', root: 'turnip', fence: 'stuck', judge: 'wide' };

export function contestSoundtrack(id: ContestId, f: Film): Soundtrack {
  const score = new Score<Noise>(SAYS), turn = (b: Beat): void => {
    const [doing, went, wrong] = TABLE[id][b.turn.move], before = b.lands - b.from;
    score.add(b.from + before * (id === 'hats' ? 0.62 : 0.2), doing);
    if (id === 'pies') score.add(b.from + before * 0.62, 'munch');
    // A poem gets a hush. Pies do not.
    if (id === 'poetry' || id === 'hats') score.din(b.from, CROWD_HUSH + 0.04, 200);
    score.add(b.lands, (b.cue && GAG[b.cue]) || (b.turn.mishap ? wrong : went));
    score.din(b.lands + 60, b.turn.mishap ? 0.4 : 0.65, 200);
  };
  f.beats.forEach(turn);
  score.din(f.length - 50, CROWD_WAITING, 900);
  return score.done();
}
/** Somebody has won, whether or not you skipped to it. */
export function winSoundtrack(): Soundtrack { const score = new Score<Noise>(SAYS); score.add(0, 'won'); score.din(0, 0.9, 200); score.din(90, 0.5, 2500); return score.done(); }
