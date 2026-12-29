// src/knights/camp/camp.ts — what every house has brought to a stage, and what each thing you can do with the evening before it does. Pure,
// and nothing here changes a house: src/knights/game/camp.ts does that.
import type { HouseId } from '../../art/knights/palette';
import { BONDS } from '../bonds/tuning';
import { branch } from '../people/roll';
import { isStruck } from '../deals/deals';
import type { StyleId } from '../rivals/styles';
import { STAGES } from '../stages/tuning';
import { numbersOf, type CargoId, type Stop } from '../tourney';
import { CAMP_WORDS as SAY, CHOICES, isChoice, type ChoiceId } from './content';
import { CAMP as T } from './tuning';
import { isTrick } from './underhand';
import type { Choice, Does, Plan } from './types';

// ── What they brought ──────────────────────────────────────────────────────

const room = (cargo: readonly CargoId[]): number => STAGES.wagon - cargo.reduce((n, c) => n + STAGES.spaces[c], 0);
/**
 * What a rival house has on its wagon at this stage: the kit for everything it means to enter, and then whatever its lord or lady would think
 * of, while there is room. It is decided once, and the house is held to it: `sends` in src/knights/tourney/stage.ts asks.
 */
export function broughtBy(seed: number, stop: Pick<Stop, 'id' | 'host' | 'events'>, house: HouseId, style: StyleId): CargoId[] {
  const dice = branch(seed, `brings ${stop.id} ${house}`), shy = stop.host && stop.host !== house ? T.leaves[style] : undefined, forgot = shy && dice.next() < shy[1] ? shy[0] : null;
  const kits = new Set(stop.events.filter((o) => !o.stage?.secret).flatMap((o) => STAGES.needs[numbersOf(o).sport ?? 'joust'] ?? []));
  // Nobody knows what a secret will want, so everybody brings the small one just in case.
  if (stop.events.some((o) => o.stage?.secret)) kits.add('bows');
  const out: CargoId[] = [...kits].filter((c) => c === 'joust' || c !== forgot);
  for (const c of T.likes[style]) if (STAGES.spaces[c] <= room(out)) out.push(c);
  return out;
}

// ── What each thing does ───────────────────────────────────────────────────

export const choice = (id: ChoiceId): Choice => CHOICES[id];
/** What this comes to, with a pair or with somebody on their own. */
export const planFor = (id: ChoiceId, alone = false): Plan => { const c = choice(id); return (alone && c.alone) || c.plan; };
export interface Names { house?: string | undefined; /** The horses that came, if there are any. */ horses?: string | undefined; /** Nobody's horse can go lame anyway. */ safe?: boolean | undefined }
/** Everything this does, in plain words, and nothing else. */
export function whatOf(d: Does, { house = SAY.does.them, horses, safe }: Names = {}): string {
  const { does } = SAY, out: string[] = [];
  if (d.feeling) out.push(d.feeling > 1 ? does.likesLot(house) : d.feeling > 0 ? does.likes(house) : does.dislikes(house));
  if (d.hint) out.push(does.hint);
  if (d.tires) out.push(does.tires);
  if (d.tiresThem) out.push(does.tiresThem);
  if (d.mends) out.push(does.mends);
  if (d.worse) out.push(does.worse(BONDS.weeks.notSpeaking));
  if (d.piety) out.push(does.piety(d.piety));
  if (d.watches) out.push(does.watches);
  if (d.acts) out.push(does.acts);
  if (d.rests && horses) out.push(does.rests(horses));
  if (d.sound && !safe) out.push(does.sound);
  return out.join(' ');
}
const share = (p: number): string => `${Math.round(p * 100)}%`;
export interface PlanText { /** What happens whatever comes of it. */ first: string; maybe: readonly { good: boolean; text: string }[] }
/** All of it, before you choose. */
export function doesText({ always, maybe }: Plan, names: Names = {}): PlanText {
  const { does } = SAY, rest = 1 - maybe.reduce((n, m) => n + m.chance, 0), first = whatOf(always, names);
  return { first: first || (maybe.length ? '' : does.nothing), maybe: [...maybe.map((m) => ({ good: !(m.does.tires || m.does.worse || m.does.acts), text: `${does.chance(share(m.chance))} ${lower(whatOf(m.does, names))}` })), ...(!first && maybe.length ? [{ good: true, text: does.else(share(rest)) }] : [])] };
}
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/** Which of `maybe` comes of it, on this roll from 0 to 1. */
export function comesOf({ maybe }: Plan, roll: number): number | undefined {
  let upTo = 0;
  const at = maybe.findIndex((m) => roll < (upTo += m.chance));
  return at < 0 ? undefined : at;
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Whether a saved evening makes sense. */
export const isEvening = (v: unknown): boolean => isRecord(v) && isChoice(v.did) && ['who', 'other', 'house', 'them'].every((k) => v[k] === undefined || typeof v[k] === 'string') && (v.came === undefined || Number.isInteger(v.came)) && (v.hint === undefined || (isRecord(v.hint) && typeof v.hint.what === 'string')) && (v.deal === undefined || isStruck(v.deal)) && [v.trick, v.toYou].every((t) => t === undefined || isTrick(t));
