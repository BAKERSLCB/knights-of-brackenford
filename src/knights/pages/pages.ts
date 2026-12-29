// src/knights/pages/pages.ts — who asks to be a page, what a week does for them, and what they are on the day they can ride. Pure.
import type { HairColour, Skin } from '../../art/knights/people/face';
import { STAT_IDS, type StatId } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import type { HouseKnight } from '../house';
import { learn, overallOf, raiseStat } from '../house/knight';
import { confusable, makeUnlike, overallAs, suitsThem, trait, weeklyWage, type Recruit, type Stats } from '../people';
import { between } from '../people/roll';
import { STAT_LIMITS } from '../people/tuning';
import { COACH, PAGES } from './tuning';
import type { Coach, Lessons, Page } from './types';
import { CHILD_TALES } from './words';

const perStat = (of: (s: StatId) => number): Stats => Object.fromEntries(STAT_IDS.map((s) => [s, of(s)])) as Record<StatId, number>;
const within = (n: number): number => Math.max(STAT_LIMITS[0], Math.min(STAT_LIMITS[1], Math.round(n)));

/** Somebody already about, for a child not to be mistaken for. The eight named knights have no surname. */
export type Known = Pick<HouseKnight, 'name' | 'look' | 'mount'> & { surname?: string; byname?: string };

/** Beards and bald heads are for later. */
const looksGrown = ({ look: { face } }: Recruit): boolean => face.beard !== 'none' || face.hair === 'bald' || face.lined === true;

/** A child off your own land, who had a name and a face before they asked. */
export interface Local { id: string; name: string; surname: string; age: number; skin: Skin; hair: HairColour; /** Hair as well as gown. */ long: boolean; background: string }
function asThemselves(r: Recruit, l: Local): Recruit {
  const { face } = r.look, style = l.long ? 'braids' : ['braids', 'bun', 'long'].includes(face.hair) ? 'shaggy' : face.hair;
  return { ...r, id: l.id, name: l.name, surname: l.surname, title: `${l.name} ${l.surname}`, byname: '', age: l.age, background: l.background, look: { ...r.look, face: { ...face, skin: l.skin, hairColour: l.hair, hair: style } } };
}

/** A child nobody would mix up with these people, or this one off your own land. */
export function makeChild(dice: Rng, others: readonly Known[], pages: readonly Recruit[] = [], local?: Local): Recruit {
  const known = others.map((o) => ({ surname: '', byname: '', ...o }));
  const r = makeUnlike(dice, [...known, ...pages], (a, b) => looksGrown(b) || confusable(a, b), { tier: 'prospect' });
  const target = between(dice, PAGES.overall), stats = perStat((s) => within(r.stats[s] + target - r.overall)), room = between(dice, PAGES.room);
  const ceilings = perStat((s) => within(stats[s] + room + between(dice, [-PAGES.wobble, PAGES.wobble]))), traits = r.traits.slice(0, 1);
  const child = settled({ ...r, age: between(dice, PAGES.age), stats, ceilings, traits, fee: 0, background: dice.pick(CHILD_TALES) });
  return local ? asThemselves(child, local) : child;
}
/** Their overall and their wage, worked out again after a change. */
const settled = (r: Recruit): Recruit => { const overall = overallAs(r.stats, r.order); return { ...r, overall, potential: overallAs(r.ceilings, r.order), wage: weeklyWage(overall, r.traits) }; };

/** Whoever can teach a page: one of your knights, or the coach. */
export interface Teacher { id: string; name: string; traits: readonly string[]; stat: StatId; best: number }
/** What somebody is best at, and so what they teach. */
export const bestStat = (stats: Stats): StatId => [...STAT_IDS].sort((a, b) => stats[b] - stats[a])[0]!;
export const teacherOf = (k: HouseKnight): Teacher => { const stat = bestStat(k.stats); return { id: k.id, name: k.name, traits: k.traits, stat, best: k.stats[stat] }; };
export const coachOf = (k: HouseKnight, turn: number): Coach => ({ ...teacherOf(k), title: k.title, figure: { look: k.look, mount: k.mount }, pay: Math.max(1, Math.round(k.wage * COACH.pay)), since: turn, paid: true });

/** A week older and a little better, more so with somebody to show them how. */
export function weekWith(p: Page, by: Teacher | null, dice: Rng): Page {
  let who = p.who, xp = p.xp;
  const learnt = learn({ ...who, xp }, by ? PAGES.taught : PAGES.alone, dice).knight;
  ({ xp } = learnt);
  who = { ...who, stats: learnt.stats };
  if (by) who = { ...who, stats: raiseStat(who, by.stat, Math.max(0, Math.min(PAGES.lesson, by.best - who.stats[by.stat]))).knight.stats };
  const { id, name, traits } = by ?? {}, before = p.lessons.find((l) => l.id === id), others = p.lessons.filter((l) => l !== before);
  return { ...p, who: settled(who), xp, lessons: by ? [...others, { id: id!, name: name!, weeks: (before?.weeks ?? 0) + 1, traits: traits! }] : p.lessons };
}
/** Whoever has taught them longest, and the latest of those if it is a tie. It is their habits that rub off. */
export const mostly = (p: Page): Lessons | null => p.lessons.reduce<Lessons | null>((most, l) => (!most || l.weeks >= most.weeks ? l : most), null);

/** The day they can ride: as they are, with a habit of their teacher's if it took. */
export function grown(p: Page, dice: Rng): { who: Recruit; by: Lessons | null; trait: string | null } {
  const by = mostly(p), took = dice.next() < PAGES.trait, had = p.who.traits;
  const could = (by?.traits ?? []).filter((t) => !had.includes(t) && suitsThem(t, p.who)), got = could.length && took ? dice.pick(could) : null;
  // Two traits about the same thing never land on one knight, so the new one takes over.
  const traits = got ? [...had.filter((t) => trait(t).about !== trait(got).about), got] : had;
  return { who: settled({ ...p.who, traits }), by, trait: got };
}

/** Whether there is anything left for this coach to show them. */
export const canCoach = (c: Pick<Coach, 'stat' | 'best'>, k: HouseKnight): boolean => k.stats[c.stat] < Math.min(k.ceilings[c.stat], c.best);
export const isGood = (k: HouseKnight): boolean => overallOf(k) >= PAGES.good;
