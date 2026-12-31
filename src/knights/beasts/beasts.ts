// src/knights/beasts/beasts.ts — one knight against a beast, from the gate going up to the verdict.
//
// Everything is chosen before it starts. It is plain data and every round returns a new one. Each round
// has its own dice, made from the seed and its number, and always throws the same number of them: a
// different weapon changes what the dice mean, never which dice come next.
import { guarding, hitting, PAIR_ARMOURS, PAIR_WEAPONS } from '../pairs';
import { branch } from '../people/roll';
import { parry, takes } from './gerald';
import { BEASTS_TUNING as T } from './tuning';
import {
  BEAST_KINDS, BEAST_MOODS, HELPS, STANCES,
  type Animal, type BeastAct, type BeastFight, type BeastSetup, type BeastVerdict, type BeastWhy,
} from './types';

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
const isUp = (a: Animal): boolean => a.health > 0 && !a.gone;
/** Which of them are still coming. */
export function prowling({ pack }: Pick<BeastFight, 'pack'>): number[] { const up: number[] = []; for (let i = 0; i < pack.length; i++) if (isUp(pack[i]!)) up.push(i); return up; }

export function startBeast({ seed, beast, who, plan }: BeastSetup): BeastFight {
  if (!Number.isInteger(seed)) throw new Error('A beast fight needs a whole-number seed');
  if (!BEAST_KINDS.includes(beast.kind) || !BEAST_MOODS.includes(beast.mood)) throw new Error('No such beast');
  if (!PAIR_WEAPONS.includes(who.weapon.kind) || !PAIR_ARMOURS.includes(who.armour.kind)) throw new Error(`${who.name} can’t fight on foot with that`);
  if (!STANCES.includes(plan.stance) || !HELPS.includes(plan.help)) throw new Error('Not something you can tell them to do');
  const { pack, health } = T.kinds[beast.kind], full = Math.round(health * (T.moods[beast.mood].health ?? 1));
  return {
    seed: seed >>> 0, beast, who, plan, health: clamp(T.health - (who.hurt ?? 0), 1, T.health), full: T.health, wind: T.wind.full,
    pack: Array.from({ length: pack }, () => ({ health: full, full, held: 0, gone: false })), rounds: [], verdict: null,
  };
}

/** Something that made a blow or a bite likelier (or less), and which choice it was. */
interface Push { by: number; why: BeastWhy | null }
const total = (all: readonly Push[]): number => all.reduce((n, p) => n + p.by, 0);
const most = (all: readonly Push[]): BeastWhy | null => all.reduce<Push | null>((a, b) => (!a || Math.abs(b.by) > Math.abs(a.by) ? b : a), null)?.why ?? null;

/** You can only not be there once: whatever helps most counts in full, and the rest for a share. */
function once(all: readonly Push[]): Push[] {
  const top = all.reduce<Push | null>((a, p) => (p.by < 0 && (!a || p.by < a.by) ? p : a), null);
  return all.map((p) => (p.by < 0 && p !== top ? { ...p, by: p.by * T.dodges } : p));
}
/** How likely a bite is to land, and everything that went into it. */
function biteOf(f: BeastFight, wind: number): { odds: number; pushes: readonly Push[] } {
  const { who, plan, beast } = f, k = T.kinds[beast.kind], mood = T.moods[beast.mood];
  const pushes = once([
    { by: k.guard[plan.stance], why: 'stance' }, { by: k.caught[who.armour.kind], why: 'armour' },
    { by: who.weapon.kind === 'sword' ? -T.shield : 0, why: 'shield' },
    { by: plan.help === 'torch' ? -(k.shy + (mood.shy ?? 0)) : 0, why: 'help' }, { by: wind < T.wind.low ? T.wind.open : 0, why: 'wind' },
  ]);
  const skill = (beast.fierce - guarding(who) - (who.armour.step ?? 0) * T.step) / T.stat;
  return { odds: clamp(k.bite + (mood.bite ?? 0) + total(pushes) + skill, T.hit.min, T.hit.max), pushes };
}
/** And a blow. */
function blowOf(f: BeastFight, wind: number, held: boolean): Odds {
  const { who, plan, beast } = f, k = T.kinds[beast.kind], mood = T.moods[beast.mood], arm = who.weapon.kind;
  const pushes: Push[] = [
    { by: k.fit[arm] + (mood.fit?.[arm] ?? 0), why: 'weapon' }, { by: plan.stance === 'at' ? T.at.hit : 0, why: 'stance' },
    { by: held ? T.held : 0, why: 'help' }, { by: wind < T.wind.low ? -T.wind.aim : 0, why: 'wind' },
  ];
  const skill = (hitting(who) + (who.weapon.step ?? 0) * T.step - beast.fierce) / T.stat;
  const unguarded = T.hit.base + total(pushes) + skill, guard = parry(beast, arm);
  return { odds: clamp(unguarded - guard, T.hit.min, T.hit.max), pushes, before: guard ? clamp(unguarded, T.hit.min, T.hit.max) : 0 };
}

type Odds = ReturnType<typeof biteOf> & { before?: number };
/** Neither chance changes in a fight except with their wind, and with whether it is held. So a whole fight works each of them out once. */
interface Known { bite: (wind: number) => Odds; blow: (wind: number, held: boolean) => Odds }
function knownIn(f: BeastFight): Known {
  const bites: Odds[] = [], blows: Odds[] = [], low = (wind: number): number => (wind < T.wind.low ? 1 : 0);
  return { bite: (wind) => (bites[low(wind)] ??= biteOf(f, wind)), blow: (wind, held) => (blows[low(wind) + (held ? 2 : 0)] ??= blowOf(f, wind, held)) };
}

/** One round. Throws if it is already decided. */
export const faceRound = (f: BeastFight): BeastFight => goRound(f, knownIn(f));
function goRound(f: BeastFight, known: Known): BeastFight {
  if (f.verdict) throw new Error('This fight is over');
  const number = f.rounds.length + 1, rng = branch(f.seed, `beast round ${number}`), { who, plan, beast } = f, k = T.kinds[beast.kind], mood = T.moods[beast.mood], arm = who.weapon.kind, coat = who.armour.kind;
  const works = rng.next(), swing = { hit: rng.next(), hurt: rng.next() }, dice = f.pack.map(() => ({ comes: rng.next(), hit: rng.next(), hurt: rng.next(), set: rng.next() }));
  const pack = f.pack.map((a) => ({ ...a })), acts: BeastAct[] = [];
  let { health, wind } = f;

  const strike = (on: number, set: boolean, d: { hit: number; hurt: number }): void => {
    const a = pack[on]!, held = a.held > 0, { odds, pushes, before } = known.blow(wind, held);
    if (!set) wind = Math.max(0, wind - T.wind.swing * (arm === 'axe' ? T.wind.axe : 1) * (coat === 'plate' ? T.wind.plate : coat === 'light' ? T.wind.light : 1) * (plan.stance === 'move' ? T.wind.move : 1));
    if (!set && d.hit >= odds) {
      const because = before && d.hit < before ? 'remembered' : most(pushes.filter((p) => p.by < 0 && d.hit < odds - p.by));
      acts.push({ is: 'strike', on, hurt: 0, left: a.health, hard: false, killed: false, set, because });
      return;
    }
    const hide = arm === 'sword' || arm === 'spear' ? mood.hide ?? 0 : 0;
    const raw = (T.hurt.low + d.hurt * (T.hurt.high - T.hurt.low)) * T.force[arm] * (plan.stance === 'at' ? T.at.force : 1) * (set ? T.set.force : 1), hurt = Math.max(1, Math.round(raw - hide));
    a.health = Math.max(0, a.health - hurt);
    // What it would have missed without. Failing that, a weapon that took a point more off than a sword would.
    const because = set ? 'weapon' : most(pushes.filter((p) => p.by > 0 && d.hit >= odds - p.by)) ?? (raw * (1 - 1 / T.force[arm]) >= 1 ? 'weapon' : null);
    acts.push({ is: 'strike', on, hurt, left: a.health, hard: hurt >= T.hurt.hard, killed: !a.health && !beast.gerald, set, because });
  };

  if (number === T.helps && plan.help !== 'torch') {
    const on = prowling({ pack })[0]!, holds = works < takes(beast, plan.help) ? k.holds[plan.help] + (plan.help === 'meat' ? mood.eats ?? 0 : 0) : 0;
    const dodged = !holds && beast.gerald && works < k.takes[plan.help] + (mood[plan.help] ?? 0);
    pack[on]!.held = holds; acts.push({ is: 'help', on, holds, ...(dodged ? { dodged: true } : {}) });
  }

  // A pack doesn't all come at once, and one of them always does.
  const free = prowling({ pack }).filter((i) => !pack[i]!.held), comes = T.comes[plan.stance] + (plan.help === 'torch' ? T.comes.torch : 0);
  const coming = free.filter((i, n) => n === (number % free.length) || dice[i]!.comes < comes);
  for (const by of coming) {
    if (!health) break;
    const d = dice[by]!;
    if (beast.kind === 'boar' && arm === 'spear' && plan.stance === 'stand' && d.set < T.set.chance) { strike(by, true, d); continue; }
    const { odds, pushes } = known.bite(wind), base = { is: 'lunge', by } as const;
    if (d.hit >= odds) { acts.push({ ...base, hurt: 0, left: health, hard: false, floored: false, turned: false, because: most(pushes.filter((p) => p.by < 0 && d.hit < odds - p.by)) }); continue; }
    const soak = k.soak[coat], hurt = Math.max(1, Math.round(k.hurt.low + d.hurt * (k.hurt.high - k.hurt.low) - soak)), turned = soak > 0.75 && hurt <= 2;
    health = Math.max(0, health - hurt);
    acts.push({ ...base, hurt, left: health, hard: hurt >= T.hurt.hard, floored: !health, turned, because: turned ? 'armour' : most(pushes.filter((p) => p.by > 0 && d.hit >= odds - p.by)) });
  }

  const up = prowling({ pack });
  if (health && up.length) strike(up.find((i) => pack[i]!.held) ?? up.reduce((a, b) => (pack[b]!.health < pack[a]!.health ? b : a)), false, swing);
  for (const a of pack) if (a.held) a.held--;
  wind = Math.min(T.wind.full, wind + T.wind.back + (who.stats.piety - 50) * T.wind.piety + (plan.stance === 'stand' ? T.wind.rest : 0));

  const left = prowling({ pack });
  let verdict: BeastVerdict | null = null;
  if (!health) verdict = { won: false, by: 'mauled' };
  else if (!left.length) verdict = { won: true, by: beast.gerald ? 'bowed' : 'killed' };
  // Nobody is brave alone.
  else if (pack.length > 1 && left.length === 1) { pack[left[0]!]!.gone = true; acts.push({ is: 'flee', by: left[0]! }); verdict = { won: true, by: 'fled' }; }
  else if (number >= (beast.gerald ? T.gerald.rounds : T.rounds)) verdict = { won: false, by: 'time' };
  return { ...f, health, wind, pack, rounds: [...f.rounds, { number, acts, wind }], verdict };
}

/** The whole fight. */
export function faceBeast(setup: BeastSetup): BeastFight {
  let f = startBeast(setup);
  const known = knownIn(f);
  while (!f.verdict) f = goRound(f, known);
  return f;
}
