// src/knights/beasts/day.ts — a day of it: one knight from each house, all against the same beast, and who did best.
// Nobody meets anybody, so each fight has its own dice, and adding a house never changes how another one's goes.
import { branch } from '../people/roll';
import { faceBeast } from './beasts';
import { BEASTS_TUNING as T } from './tuning';
import { BEAST_KINDS, BEAST_MOODS, HELPS, STANCES, type Beast, type BeastFight, type BeastPlan, type Hunter } from './types';

/** What is behind the gate. `fierce` is how good it is, on the same scale as a knight. */
export function beastFor(seed: number, fierce: number): Beast {
  const rng = branch(seed, 'which beast');
  return { kind: rng.pick(BEAST_KINDS), mood: rng.pick(BEAST_MOODS), fierce };
}

/** Every way somebody can be told to go about it. */
export const PLANS: readonly BeastPlan[] = STANCES.flatMap((stance) => HELPS.map((help): BeastPlan => ({ stance, help })));

/** The chance of beating it, from 0 to 1. Fought out with dice of its own, so it says nothing about how the day will go. */
export function huntChance(beast: Beast, who: Hunter, plan: BeastPlan, fights: number = T.day.guess): number {
  let won = 0;
  for (let seed = 1; seed <= fights; seed++) if (faceBeast({ seed: seed * 7919, beast, who, plan }).verdict!.won) won++;
  return won / fights;
}

/** How each plan does for anybody holding these against one like this. It is asked a great deal, so it is only ever worked out once. */
const known = new Map<string, readonly number[]>();
function usualChances(beast: Beast, { weapon, armour, ...who }: Hunter): readonly number[] {
  const { kind, mood, gerald } = beast;
  const key = `${kind} ${mood} ${weapon.kind} ${armour.kind} ${gerald ? gerald.learned?.trick ?? 'debut' : ''}`, had = known.get(key);
  if (had) return had;
  const n = T.day.usual, stats = { strength: n, speed: n, defense: n, melee: n, piety: n, archery: n };
  const all = PLANS.map((plan) => huntChance({ ...beast, fierce: n + (gerald ? T.gerald.fiercer : 0) }, { ...who, stats, weapon: { kind: weapon.kind }, armour: { kind: armour.kind } }, plan, T.day.look));
  known.set(key, all);
  return all;
}
/** How somebody goes about it with nobody to tell them: whatever looks best with what they're holding, and they don't always look closely. */
export function theirPlan(seed: number, beast: Beast, who: Hunter): BeastPlan {
  const rng = branch(seed, `beast plan ${who.id}`), looks = usualChances(beast, who).map((n) => n + (rng.next() * 2 - 1) * T.day.misjudge);
  return PLANS[looks.indexOf(Math.max(...looks))]!;
}

export interface Hunt { who: Hunter; plan: BeastPlan }
/** How one of them got on. Small enough to keep in a save: the fight itself can be had again from `huntOf`. */
export interface HuntPlace {
  id: string;
  /** 1 is best. Nobody shares one. */
  place: number;
  plan: BeastPlan;
  won: boolean;
  /** What they had left, and what they took off it, each from 0 to 1. */
  left: number; done: number;
  rounds: number;
  /** It had to be pulled off them. */
  mauled: boolean;
  /** A bad bite went into mail or plate. */
  dented: boolean;
}

/** One knight's own fight that day, ready to watch. */
export const huntOf = (seed: number, beast: Beast, { who, plan }: Hunt): BeastFight =>
  faceBeast({ seed: branch(seed, `beast fight ${who.id}`).int(1, 2 ** 31 - 1), beast, who, plan });

/** What has been taken off all of them together. One that ran is one nobody has to fight. */
export function doneTo({ pack }: Pick<BeastFight, 'pack'>): number {
  return pack.reduce((n, a) => n + (a.gone ? 1 : (a.full - a.health) / a.full), 0) / pack.length;
}

/** Everybody, best first. Whoever beat it comes before whoever didn't. Then it is who had most left, or among the rest who hurt it most, then whoever was quicker, then a coin. */
export function huntDay(seed: number, beast: Beast, hunts: readonly Hunt[]): HuntPlace[] {
  const all = hunts.map((h) => {
    const f = huntOf(seed, beast, h), won = f.verdict!.won;
    const mauled = f.verdict!.by === 'mauled', dented = h.who.armour.kind !== 'light' && f.rounds.some((r) => r.acts.some((a) => a.is === 'lunge' && a.hard && a.hurt > 0));
    return { id: h.who.id, plan: h.plan, won, mauled, dented, left: f.health / f.full, done: doneTo(f), rounds: f.rounds.length, coin: branch(seed, `beast coin ${h.who.id}`).next() };
  });
  all.sort((a, b) => Number(b.won) - Number(a.won) || (a.won ? b.left - a.left : b.done - a.done || b.left - a.left) || (a.won ? a.rounds - b.rounds : b.rounds - a.rounds) || a.coin - b.coin);
  return all.map(({ coin: _, ...p }, i) => ({ ...p, place: i + 1 }));
}
