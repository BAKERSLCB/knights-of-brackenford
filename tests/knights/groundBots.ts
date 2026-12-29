// What the ground is worth to somebody on each kind of horse: random Plain sets, equal knights, the same dice on firm ground and on this.
// Run it by hand with: GROUND_RIDES=20000 npx vite-node tests/knights/groundBots.ts (GROUND=mud for one of them)
import { GEAR, simulateJoust, type Jouster, type Kit, type Step } from '../../src/match/joust';
import { GROUND_IDS, groundEffects, type GroundId } from '../../src/knights/tourney/ground';
import { makeRng } from '../../src/utils/rng';
import { ALL_KITS, atStep } from './gearBots';

type Horse = (typeof GEAR.horse)[number];
const flat = { strength: 55, speed: 55, defense: 55, melee: 55, nerve: 55 };
const rider = (id: string, kit: Kit, ground: GroundId): Jouster => ({ id, name: id, house: id === 'left' ? 'emerald' : 'dragon', stats: flat, kit, effects: groundEffects({ ground }, { kit }) });

/** How often this horse wins on this ground, in percent, against any horse or against one kind, and how much of that is the ground. */
export function worthOn(ground: GroundId, horse: Horse, rides: number, against?: Horse, step: Step = 0): { won: number; more: number } {
  const { next } = makeRng(77), any = (): Kit => atStep(ALL_KITS[Math.floor(next() * ALL_KITS.length)]!, step), sum = { firm: 0, here: 0 };
  for (let i = 0; i < rides; i++) {
    const mine: Kit = { ...any(), horse: { kind: horse, step } }, other = any(), theirs: Kit = against ? { ...other, horse: { kind: against, step } } : other, seed = i * 7919 + 1;
    const wins = (g: GroundId): number => (simulateJoust({ seed, left: rider('left', mine, g), right: rider('right', theirs, g) }).verdict!.winner === 'left' ? 1 : 0);
    sum.firm += wins('firm'); sum.here += wins(ground);
  }
  return { won: (100 * sum.here) / rides, more: (100 * (sum.here - sum.firm)) / rides };
}

const rides = Number(process.env['GROUND_RIDES'] ?? 0);
if (rides) {
  const only = process.env['GROUND']?.split(','), say = ({ won, more }: { won: number; more: number }): string => `${won.toFixed(1)} (${more >= 0 ? '+' : ''}${more.toFixed(1)})`;
  for (const step of [0, 2] as const) for (const g of GROUND_IDS.filter((id) => id !== 'firm' && (only?.includes(id) ?? true))) for (const h of GEAR.horse) console.log(step ? 'Master' : 'Plain', g, h, 'any', say(worthOn(g, h, rides, undefined, step)), ...GEAR.horse.filter((o) => o !== h).map((o) => `v ${o} ${say(worthOn(g, h, rides, o, step))}`));
}
