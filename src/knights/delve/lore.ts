// src/knights/delve/lore.ts — what is known about what is down there, before and after somebody has met it. The rules never ask: it is for
// the page, so that a choice can be read before it is made.
import { heard } from './hole';
import { suits } from './delve';
import { branch } from '../people/roll';
import { DELVE_TUNING } from './tuning';
import { ARM_NAME, COAT_NAME, TELLS, tellOf, THING_INFO, TIPS } from './words';
import { THINGS, type Foe, type Trip } from './types';
import type { PairFighter } from '../pairs';

export type Fact = 'weapon' | 'armour' | 'thing' | `saw.${string}`;
/** `facts` are `troll.weapon` and so on, `tells` the clues whose owner is known, and `met` whatever they have been in a room with. */
export interface Lore { facts: Set<`${Foe}.${Fact}`>; tells: Set<string>; met: Set<Foe>; best: number; trips: number }
/** Everybody has met a boar. The Beast Pen has them, and they mind the same things down here. */
export const EVERYDAY: readonly Foe[] = ['boar', 'wolves', 'bear'];
const ownTells = (foe: Foe): string[] => TELLS.filter((t) => t.of.length === 1 && t.of[0] === foe).map((t) => t.id);
export function newLore(): Lore {
  const lore: Lore = { facts: new Set(), tells: new Set(EVERYDAY.flatMap(ownTells)), met: new Set(), best: 0, trips: 0 };
  for (const foe of EVERYDAY) learn(lore, foe);
  return lore;
}
export function learn(lore: Lore, foe: Foe, ...facts: readonly Fact[]): void { for (const x of facts.length ? facts : (['weapon', 'armour', 'thing'] as const)) lore.facts.add(`${foe}.${x}`); }
/** They have been in a room with it. */
export function meet(lore: Lore, foe: Foe, tell: string): void {
  lore.met.add(foe); lore.tells.add(tell); learn(lore, foe);
  // A feather seen on a basilisk's door isn't evidence of a goose. Keep the pair, even when the clue was familiar.
  learn(lore, foe, `saw.${tell}`);
}
export const knows = (lore: Lore, foe: Foe, fact: Fact): boolean => lore.facts.has(`${foe}.${fact}`);
/** Only clues actually followed, never guessed from a tip or from an older house's separate lists. */
export const sightings = (lore: Lore, foe: Foe): string[] => TELLS.filter((t) => knows(lore, foe, `saw.${t.id}`)).map((t) => t.text);
/** Anything at all about it. */
export const knownFoe = (lore: Lore, foe: Foe): boolean => knows(lore, foe, 'weapon') || knows(lore, foe, 'armour');
/** What a clue could be, as far as anybody knows. */
export const could = (lore: Lore, tell: string): readonly Foe[] => (lore.tells.has(tell) ? tellOf(tell).of.filter((f) => knownFoe(lore, f)) : []);
/** What a clue is, when it can only be one thing and that is known. */
export const surely = (lore: Lore, tell: string): Foe | null => { const all = could(lore, tell); return all.length === 1 && tellOf(tell).of.length === 1 ? all[0]! : null; };

/** One thing that helps, with what they still have to hand first. Never look behind the door. */
export function counter(lore: Lore, tell: string, { bag, party }: Pick<Trip, 'party' | 'bag'>): { name: string; ready: boolean } | null {
  const foe = surely(lore, tell);
  if (!foe) return null;
  const { weapon, armour, stops } = DELVE_TUNING.foes[foe], up = party.filter((p) => p.health > 0);
  const tool = knows(lore, foe, 'thing') && bag.find((t) => stops[t] || (t === 'bread' && foe === 'goose'));
  if (tool) return { name: THING_INFO[tool].short, ready: true };
  const arms = knows(lore, foe, 'weapon') && { name: ARM_NAME[weapon.good], ready: up.some((p) => p.who.weapon.kind === weapon.good) };
  const coat = knows(lore, foe, 'armour') && { name: COAT_NAME[armour.good], ready: up.some((p) => p.who.armour.kind === armour.good) };
  return arms && arms.ready ? arms : coat && coat.ready ? coat : arms || coat || null;
}
/** Whether what somebody has is right for it, as far as anybody knows. Nought is neither, or nobody has said. */
export const suitsKnown = (lore: Lore, foe: Foe, kit: Pick<PairFighter, 'weapon' | 'armour'>): ReturnType<typeof suits> => { const s = suits(foe, kit); return { weapon: knows(lore, foe, 'weapon') ? s.weapon : 0, armour: knows(lore, foe, 'armour') ? s.armour : 0 }; };

/** What is right for one of them, or wrong, in words, with “?” where nobody has said. */
export function fit(lore: Lore, foe: Foe, how: 'good' | 'bad'): string {
  const { weapon, armour, stops } = DELVE_TUNING.foes[foe], thing = THINGS.find((t) => stops[t]);
  return `${knows(lore, foe, 'weapon') ? ARM_NAME[weapon[how]] : '?'} · ${knows(lore, foe, 'armour') ? COAT_NAME[armour[how]] : '?'}${how === 'good' && thing && knows(lore, foe, 'thing') ? ` · ${THING_INFO[thing].short}` : ''}`;
}

export interface Tip { foe: Foe; fact: 'weapon' | 'armour'; tell: string; text: string }
/** The goatherd at the top knows one true thing about one of the two that can be heard. It is always the stranger one. */
export function tipOf(seed: number): Tip {
  const all = heard(seed), tell = all.find((t) => !EVERYDAY.includes(tellOf(t).of[0]!))!, foe = tellOf(tell).of[0]!, fact = branch(seed, 'goatherd').next() < 0.5 ? 'weapon' : 'armour';
  return { foe, fact, tell, text: TIPS[foe]![fact] };
}
/** Listen to them. After that anybody could tell what its clues are, as they can a boar's. */
export function listen(lore: Lore, seed: number): Tip { const tip = tipOf(seed); learn(lore, tip.foe, tip.fact); ownTells(tip.foe).forEach((t) => lore.tells.add(t)); return tip; }
