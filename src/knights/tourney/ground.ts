// src/knights/tourney/ground.ts — what a stage is ridden on, and whatever else is odd about the host's place.
//
// Ground is rows for the hook in src/match/joust/effects.ts, as a twist is (twists.ts), given to every rider by the horse
// they are on. It is kept on the offer, so the odds before you enter already count it. `rule` is what the player is told, so if
// a number changes what is true, change `rule` to match. An offer with no ground is firm, which does nothing at all.
import { knobsOf, type Effect, type Kit } from '../../match/joust';
import { branch } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import { GROUND_NUMBERS as N, PLACE_NUMBERS as P } from './tuning';
import type { Offer, StageTerms } from './types';

export const GROUND_IDS = ['firm', 'fast', 'soft', 'mud'] as const;
export type GroundId = (typeof GROUND_IDS)[number];
type HorseKind = NonNullable<Kit['horse']>['kind'];
export interface GroundText {
  name: string;
  /** What it does, in plain words. */
  rule: string;
  /** Said when it decides a pass, by the kind of horse it decided it for or against. */
  lines: Partial<Record<HorseKind, string>>;
  /** Which horses it is kind to, and which it isn't. The rest don't mind. */
  good: readonly HorseKind[]; bad: readonly HorseKind[];
}
export const GROUNDS: Readonly<Record<GroundId, GroundText>> = {
  firm: { name: 'Firm ground', rule: 'It suits every horse the same.', lines: {}, good: [], bad: [] },
  fast: { name: 'Fast ground', rule: 'Fast horses are harder to hit. Spurring tires heavy ones twice as much.', good: ['fast'], bad: ['heavy'],
    lines: { fast: '{name}’s horse went by like a rumour.', heavy: '{name}’s horse is not built for this, and has said so.' } },
  soft: { name: 'Soft ground', rule: 'Fast horses are no harder to hit than any other. Heavy ones hit as hard as ever.', good: ['heavy'], bad: ['fast'],
    lines: { fast: '{name}’s horse went to dodge, and sank.' } },
  mud: { name: 'Deep mud', rule: 'Fast horses are no harder to hit than any other, and spurring tires them twice as much. Heavy ones hit as hard as ever.', good: ['heavy'], bad: ['fast'],
    lines: { fast: '{name}’s horse is looking for its other hoof.' } },
};
/** The ground of an offer. One an old save remembers and the game has dropped is firm. */
export const groundOf = ({ ground }: Pick<Offer, 'ground'>): GroundId => (ground && GROUND_IDS.includes(ground) ? ground : 'firm');

/** What this ground does to somebody on this horse, in the joust's own terms: how much harder they are to hit, and how much faster spurring tires it. */
export function groundOn(ground: GroundId, horse: Kit['horse']): { dodge: number; tire: number } {
  if (!horse || ground === 'firm') return { dodge: 0, tire: 1 };
  const fast = horse.kind === 'fast', tire = N.tires[ground]?.[horse.kind] ?? 1;
  return { tire, dodge: !fast ? 0 : ground === 'fast' ? N.dodge : -(knobsOf('horse', horse).dodge ?? 0) };
}
/** What it is to be on this horse here, for whoever has to choose one. */
export const suitsGround = (ground: GroundId, horse: string): 'good' | 'bad' | null => { const { good, bad } = GROUNDS[ground]; return (good as readonly string[]).includes(horse) ? 'good' : (bad as readonly string[]).includes(horse) ? 'bad' : null; };
/** The same, as rows for the joust. */
export function groundEffects(offer: Pick<Offer, 'ground'>, { kit }: { kit?: Kit }): Effect[] {
  const ground = groundOf(offer), { dodge, tire } = groundOn(ground, kit?.horse), { name, lines } = GROUNDS[ground];
  if (!dodge && tire === 1) return [];
  return [{ id: `ground-${ground}`, name, line: lines[kit!.horse!.kind]!, rules: [...(dodge ? [{ kind: 'dodge' as const, by: dodge }] : []), ...(tire !== 1 ? [{ kind: 'tire' as const, times: tire }] : [])] }];
}

// ── The host's place ───────────────────────────────────────────────────────

/** What can be odd about a place, besides the ground. `untold` is a host who won't say what the ground is until you are there. */
export const QUIRKS = {
  sun: { name: 'Low sun', rule: 'Nothing starts before noon, so the final joust is ridden into the sun, and nobody can read a tell.' },
  stabling: { name: 'Stabling is extra', rule: `${P.stabling} crowns for each horse you bring. There will be a receipt.` },
  rough: { name: 'A rough crowd', rule: `Anybody hurt here has a ${P.rough.chance * 100}% chance of being hurt for ${P.rough.weeks === 1 ? 'a week' : `${P.rough.weeks} weeks`} longer.` },
  untold: { name: 'Ground unknown', rule: 'The host won’t say what the ground is like until you are there. Nobody has told the host’s own riders, either.' },
} as const;
export type QuirkId = keyof typeof QUIRKS;
export interface HostPlace { ground?: GroundId; quirk?: QuirkId }
/** What each lord or lady has to offer. `copied` is whatever yours was last time, and `any` is a new one every year. */
const PLACES: Readonly<Record<StyleId, { ground: GroundId | 'copied' | 'any'; quirk?: QuirkId }>> = {
  soup: { ground: 'firm' }, hedge: { ground: 'copied' }, cows: { ground: 'mud' }, noon: { ground: 'firm', quirk: 'sun' }, bills: { ground: 'fast', quirk: 'stabling' }, moon: { ground: 'any', quirk: 'untold' }, blunt: { ground: 'fast', quirk: 'rough' },
};
/** One host's place this season. Firm ground is left out, as it is on an offer. */
export function placeOf(style: StyleId, dice: { seed: number; season: number; host: string }, copied: GroundId = 'firm'): HostPlace {
  const { ground, quirk } = PLACES[style], is = ground === 'copied' ? copied : ground === 'any' ? branch(dice.seed, `ground ${dice.season} ${dice.host}`).pick(GROUND_IDS) : ground;
  return { ...(is === 'firm' ? {} : { ground: is }), ...(quirk ? { quirk } : {}) };
}

/** How the field looks for it: the ground, or a low sun over it. Nothing for firm ground on an ordinary day. */
export type Underfoot = Exclude<GroundId, 'firm'> | 'sun';
export const underfoot = (offer: Pick<Offer, 'ground' | 'stage'>, final: boolean): Underfoot | undefined => { const ground = groundOf(offer); return final && offer.stage?.quirk === 'sun' ? 'sun' : ground === 'firm' ? undefined : ground; };

type Told = { name: string; rule: string };
/**
 * Everything there is to say about where an offer is held, the ground first. `there` is once you have arrived, and until then a host who
 * won't say hasn't said. Nothing at all for an offer that is no stage of the tour. For one event, leave out whatever doesn't touch it.
 */
export function placeNotes({ ground, stage }: { ground?: GroundId; stage?: StageTerms }, there: boolean, event?: 'joust' | 'other'): Told[] {
  if (!stage) return [];
  const { quirk } = stage, hidden = quirk === 'untold' && !there, out: Told[] = [];
  if (event !== 'other') out.push(hidden ? QUIRKS.untold : GROUNDS[groundOf({ ...(ground ? { ground } : {}) })]);
  if (quirk && quirk !== 'untold' && quirk in QUIRKS && (!event || quirk === 'rough' || (quirk === 'sun' && event === 'joust'))) out.push(QUIRKS[quirk]);
  return out.map(({ name, rule }) => ({ name, rule }));
}
/** The low sun, in the joust it matters in. */
const SUN: Effect = { id: 'place-sun', name: QUIRKS.sun.name, line: '{name} is a shape in front of the sun.', rules: [{ kind: 'guess' }] };
export const sunEffects = ({ stage }: { stage?: StageTerms }, final: boolean): Effect[] => (final && stage?.quirk === 'sun' ? [SUN] : []);
