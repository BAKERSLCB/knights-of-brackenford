// src/knights/siege/screen/sounds.ts — which of the Knights sounds each moment at the Wooden Castle makes, a beat at a time.
//
// The crowd gets louder as the gate goes, and louder again as the flag comes down.
import { CROWD_WAITING, Score, type Says, type Soundtrack } from '../../sound';
import { SIEGE_TUNING } from '../tuning';
import { FIELD, flagAt, manAt, releasedAt, type Film, type Hit } from './film';

const SAYS = {
  horn: [['horn', 0.9, 1]], ram: [['ram', 1, 1]], broke: [['ram', 1.2, 0.8], ['crack', 1, 0.7], ['cheer', 0.7, 1]],
  loose: [['bowstring', 0.7, 1]], arrow: [['thud', 0.4, 1.7], ['clankHigh', 0.35, 0.9]], throw: [['miss', 0.35, 1.1]], splat: [['splat', 0.8, 1]], turnip: [['turnip', 0.9, 1]], boot: [['thud', 0.5, 1.7]], miss: [['miss', 0.4, 0.95]],
  swing: [['miss', 0.3, 1.25]], blow: [['clankLow', 0.7, 1.1], ['thud', 0.3, 1.5]], timber: [['crack', 0.7, 0.75], ['ooh', 0.8, 1]], lands: [['thud', 0.9, 0.9]], slip: [['ooh', 0.6, 1.1]],
  out: [['thud', 0.8, 1], ['ooh', 0.45, 1]], sponge: [['splat', 0.35, 1.7]], heave: [['roll', 0.5, 0.5]], drum: [['drum', 1, 1]],
  cheer: [['cheer', 1, 1]], groan: [['ooh', 0.7, 0.8], ['cheer', 0.4, 1]],
} as const satisfies Record<string, Says>;
export type SiegeNoise = keyof typeof SAYS;

const noiseOf = ({ blow: { kind, landed }, missile }: Hit): SiegeNoise => (kind === 'shove' ? 'timber' : !landed ? 'miss' : kind === 'thrown' ? (missile === 'turnip' || missile === 'boot' ? missile : 'splat') : kind);

export function siegeSoundtrack(f: Film): Soundtrack {
  const score = new Score<SiegeNoise>(SAYS), where = (id: string, t: number): number => (manAt(f, f.mid.findIndex((k) => k.who.id === id), t).x / FIELD.half) * 0.7;
  const level = ({ gate, flag }: { gate: number; flag: number }): number => CROWD_WAITING + 0.15 * gate + 0.35 * flag, { drum } = SIEGE_TUNING.show;
  score.din(0, level(f.before), 500); score.din(f.swingFrom, level(f.after), 700);

  if (f.beat.number === 1) score.add(0, 'horn');
  if (f.beat.mends.length) score.add(400, 'sponge', -0.5);
  f.knocks.forEach((at, i) => score.add(at, f.beat.broke && i === f.knocks.length - 1 ? 'broke' : 'ram'));
  for (const h of f.hits) {
    const { by, on, kind, floored } = h.blow, gone = releasedAt(h);
    if (kind === 'arrow' || kind === 'thrown') score.add(gone, kind === 'arrow' ? 'loose' : 'throw', where(by, gone)); else if (kind === 'blow') score.add(h.at - 130, 'swing', where(by, h.at));
    if (h.late) continue;
    const pan = where(on, h.at);
    score.add(h.at, noiseOf(h), pan);
    // Off a ladder it is a while before there is any ground.
    if (kind === 'shove') score.add(h.at + 540, 'lands', pan); else if (floored) score.add(h.at + 40, 'out', pan);
  }
  if (f.beat.slips.length) { score.add((f.runFrom + f.swingFrom) / 2, 'slip'); score.add((f.runFrom + f.swingFrom) / 2 + 540, 'lands'); }
  if (f.after.flag > f.before.flag) {
    score.add(f.swingFrom, 'heave', 0.6);
    if (f.before.flag < drum && f.after.flag >= drum && f.after.flag < 1) { let t = f.swingFrom; while (flagAt(f, t) < drum && t < f.length) t += 20; for (const n of [0, 170, 340]) score.add(t + n, 'drum'); }
  }
  if (f.after.verdict) { score.add(f.toldAt, f.after.verdict.winner === 'storm' ? 'cheer' : 'groan'); score.din(f.toldAt, 1, 200); score.din(f.length - 200, 0.5, 1500); }
  return score.done();
}
