// src/knights/melee/screen/sounds.ts — which of the Knights sounds each moment of a melee makes, a beat at a time.
//
// Worked out from the film before it plays, so a replay sounds the same. The crowd gets louder the looser a banner is.
import { CROWD_HUSH, CROWD_WAITING, Score, type Says, type Soundtrack } from '../../sound';
import { dislodges, FIELD, FLIGHT, looseAt, manAt, type Film, type Hit } from './film';
import type { woundFor } from './wound';

const SAYS = {
  horn: [['horn', 0.9, 1]], swing: [['miss', 0.3, 1.25]], miss: [['miss', 0.45, 0.95]], loose: [['bowstring', 0.7, 1]],
  strike: [['clankLow', 0.7, 1.1], ['thud', 0.3, 1.5]], bash: [['clankMid', 0.8, 0.75], ['thud', 0.5, 1.3]], block: [['crack', 0.35, 1.3], ['clankLow', 0.6, 1]], parry: [['clankHigh', 0.8, 1], ['glance', 0.4, 1.2]],
  arrow: [['thud', 0.4, 1.7], ['clankHigh', 0.35, 0.9]], floor: [['unhorse', 0.65, 1], ['ooh', 0.55, 1]], helm: [['helmet', 0.7, 1], ['roll', 0.5, 1]],
  up: [['clankMid', 0.4, 0.85]], raagh: [['roar', 0.6, 1.5]], drum: [['drum', 1, 1]], heave: [['roll', 0.5, 0.5]],
  arm: [['crack', 1, 0.8], ['unhorse', 0.5, 1.2]], lands: [['thud', 0.5, 1.6]], grip: [['clankMid', 0.7, 1]], whoop: [['whoop', 1, 1]],
  cheer: [['cheer', 1, 1]], groan: [['ooh', 0.7, 0.8], ['cheer', 0.4, 1]],
} as const satisfies Record<string, Says>;
export type MeleeNoise = keyof typeof SAYS;

const noiseOf = ({ blow: { kind, landed, floored }, clash }: Hit): MeleeNoise =>
  floored ? 'floor' : kind === 'arrow' ? (landed ? 'arrow' : 'miss') : clash?.move === 'block' || clash?.move === 'parry' || clash?.move === 'bash' ? clash.move : landed ? 'strike' : 'miss';

export function meleeSoundtrack(f: Film, wound: ReturnType<typeof woundFor>): Soundtrack {
  const score = new Score(SAYS), where = (id: string, t: number): number => (manAt(f, f.mid.findIndex((k) => k.who.id === id), t).x / FIELD.half) * 0.7;
  const add = (at: number, noise: MeleeNoise, pan = 0): void => score.add(at, noise, pan);
  const level = (pull: Film['before']['pull']): number => CROWD_WAITING + 0.5 * Math.max(pull.left, pull.right), before = level(f.before.pull), after = level(f.after.pull);
  score.din(0, before, 500); score.din(f.swingFrom, after, 700);

  if (f.beat.number === 1) add(0, 'horn');
  if (f.beat.rises.length) add(250, 'up');
  for (const h of f.hits) {
    const { by, on, kind } = h.blow, arm = h.at === wound?.at;
    if (kind === 'arrow') add(h.at - FLIGHT, 'loose', where(by, h.at - FLIGHT)); else add(h.at - 130, 'swing', where(by, h.at));
    if (h.late) continue;
    const pan = where(on, h.at);
    add(h.at, arm ? 'arm' : noiseOf(h), pan);
    if (dislodges(h)) add(h.at + 330, 'helm', pan);
  }
  for (const r of f.beat.winds) add(f.windsAt, 'up', where(r.id, f.windsAt));
  if (f.beat.wild.length) add(f.windsAt, 'raagh');
  if (f.after.pull.left > f.before.pull.left || f.after.pull.right > f.before.pull.right) add(f.swingFrom, 'heave');
  const loose = looseAt(f);
  if (loose !== null) for (const n of [0, 170, 340]) add(loose + n, 'drum');
  // Nobody says anything. Then one person does.
  if (wound && wound.at >= 0) {
    // Reduced motion has moved on by the time the haft would be found.
    const grip = Math.min(wound.grip, f.length - 60);
    score.din(wound.at, CROWD_HUSH, 90); add(wound.at + 330, 'lands'); add(grip, 'grip'); add(grip + 40, 'whoop');
  }
  if (f.after.verdict) {
    const at = f.thief?.at ?? f.toldAt;
    add(at, f.after.verdict.winner === 'left' ? 'cheer' : 'groan'); score.din(at, 1, 200); score.din(f.length - 200, 0.5, 1500);
  }
  return score.done();
}
