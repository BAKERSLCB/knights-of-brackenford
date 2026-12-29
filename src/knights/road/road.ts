// src/knights/road/road.ts — how far it is, what is on the road, and what each way out of it does. Pure, and nothing here changes a
// house: src/knights/game/road.ts does that. The same house always finds the same things on the same roads.
import type { HouseId } from '../../art/knights/palette';
import { STAT_NAMES, type StatId } from '../../art/knights/roster';
import { branch } from '../people/roll';
import { CARGO } from '../stages/content';
import { STAGES } from '../stages/tuning';
import { TOUR, type CargoId, type Offer, type Stop } from '../tourney';
import { CONCERN_IDS, FIGHTS, isFight, isTrouble, QUIET, ROAD_WORDS as SAY, TROUBLE_IDS, TROUBLES, type ConcernId, type FightId, type MeetId, type TroubleId } from './content';
import { ROAD as T } from './tuning';
import type { Far, HomeOutcome, Trouble, Way, What } from './types';

// ── How far ────────────────────────────────────────────────────────────────

/** From your place to somebody else's. It never changes. */
export function farTo(seed: number, rivals: readonly HouseId[], host: HouseId | null): Far {
  if (!host) return T.grand;
  return T.spread[branch(seed, 'how far').shuffle([...rivals].sort()).indexOf(host)] ?? T.grand;
}
/** Between any two houses. */
export function farBetween(seed: number, rivals: readonly HouseId[], a: HouseId, b: HouseId | null): Far {
  if (!b) return T.grand;
  if (!rivals.includes(a) || !rivals.includes(b)) return farTo(seed, rivals, rivals.includes(a) ? a : b);
  return branch(seed, `road ${[a, b].sort().join(' ')}`).pick(T.spread);
}
export const tiringRoad = (far: Far): number => T.tires[far];

// ── What is on it ──────────────────────────────────────────────────────────

/** What is waiting on the way to each of these stages, which are a season's, in order. Your own needs no road. Nothing turns up twice until everything has. */
export function meetings(seed: number, season: number, stops: readonly Pick<Stop, 'id' | 'week' | 'host'>[], yours: HouseId): Readonly<Record<string, 'trouble' | 'fight' | 'stranger'>> {
  const away = stops.filter((s) => s.host !== yours);
  if (season === 1) return Object.fromEntries(away.flatMap((s) => { const kind = T.first[s.week]; return kind ? [[s.id, kind]] : []; }));
  const { troubles, fights, stranger } = T.meets, kinds = [...Array<'stranger'>(stranger).fill('stranger'), ...Array<'fight'>(fights).fill('fight'), ...Array<'trouble'>(troubles).fill('trouble')];
  return Object.fromEntries(branch(seed, `road ${season}`).shuffle(away).slice(0, kinds.length).map((s, i) => [s.id, kinds[i]!]));
}
/** The `n`th trouble of a whole career. The first of all is always the wheel, which is the easiest to understand. */
function troubleNo(seed: number, n: number): TroubleId {
  const all = TROUBLE_IDS.length, deck = branch(seed, `troubles ${Math.floor(n / all)}`).shuffle(TROUBLE_IDS);
  return (n < all ? ['wheel' as const, ...deck.filter((t) => t !== 'wheel')] : deck)[n % all]!;
}
export interface Journey { seed: number; season: number; stops: readonly Pick<Stop, 'id' | 'week' | 'host'>[]; yours: HouseId; renown: number; cargo: readonly CargoId[] }
/** What you meet on the way to this stage. */
export function meetOn({ seed, season, stops, yours, renown, cargo }: Journey, stop: string): MeetId {
  const all = meetings(seed, season, stops, yours), kind = all[stop];
  if (!kind) return 'quiet';
  if (kind === 'stranger') return 'stranger';
  if (kind === 'fight') return season >= T.ogre.season && season % 2 === 1 && renown >= T.ogre.renown ? 'ogre' : 'bridge';
  // Which of the season's it is, in the order you come to them, after everybody else's.
  const { troubles } = T.meets, firsts = Object.values(T.first).filter((k) => k === 'trouble').length;
  const nth = stops.filter((s) => all[s.id] === 'trouble').findIndex((s) => s.id === stop), from = (season === 1 ? 0 : firsts + (season - 2) * troubles) + nth;
  // Rain is no trouble to a wagon with no bows on it.
  const fits = (id: TroubleId): boolean => { const { only } = TROUBLES[id] as Trouble; return !only || cargo.includes(only); };
  const id = troubleNo(seed, from);
  return fits(id) ? id : 'river';
}
/** What is said when nothing is. */
export const quietText = (seed: number, stop: string): string => branch(seed, `quiet ${stop}`).pick(QUIET);

/** The joust in the way, as a competition. It is on nobody's calendar. */
export function fightOffer(seed: number, season: number, stop: Pick<Stop, 'id' | 'week'>, id: FightId): Offer {
  const { competition } = FIGHTS[id];
  return { id: `${stop.id}-road-${competition}`, competition, season, week: stop.week, seed: branch(seed, `${stop.id} road`).int(0, 0x7fffffff), road: stop.id };
}

/** Whose wagon it is, or whose mother. */
export function houseIn(seed: number, id: MeetId, stop: Pick<Stop, 'id' | 'host'>, yours: HouseId, rivals: readonly HouseId[]): HouseId | null {
  const whose = isTrouble(id) ? (TROUBLES[id] as Trouble).house : undefined, others = rivals.filter((h) => h !== stop.host && h !== yours);
  return !whose || !others.length ? null : whose === 'host' && stop.host ? stop.host : branch(seed, `ditch ${stop.id}`).pick(others);
}

// ── What each way out does ─────────────────────────────────────────────────

/** What really happens with this on the wagon: a healer takes a week off anything, and a week less than one is nothing at all. */
export const withCare = (w: What, cargo: readonly CargoId[]): What => (w.hurts && cargo.includes('healer') ? { ...w, hurts: Math.max(0, w.hurts - STAGES.healer) } : w);
/** The chance somebody this good at it manages. */
export const chanceAt = (stat: number): number => Math.min(T.chance.most, Math.max(T.chance.least, stat * T.chance.each));
export const waysOut = (id: MeetId): readonly Way[] => (isTrouble(id) ? TROUBLES[id].ways : []);

const thing = (id: CargoId): string => { const { name } = CARGO[id]; return name.charAt(0).toLowerCase() + name.slice(1); };
export const thingName = thing;
export const statWord = (s: StatId): string => STAT_NAMES[s];

/** Everything this does, in plain words. Nothing is left out: whatever the player reads here is all there is. */
export function whatText(w: What, house = 'They'): string {
  const { does } = SAY, { little, lot } = T.words, out: string[] = [];
  if (w.crowns) out.push(does.crowns(w.crowns));
  if (w.renown) out.push(does.renown(w.renown));
  if (w.loses) out.push(w.loses === 'chosen' ? does.chosen : w.loses === 'any' ? does.any : does.loses(thing(w.loses)));
  if (w.late) out.push(does.late);
  if (w.tires) out.push(does.tires[w.tires <= little ? 0 : w.tires < lot ? 1 : 2]!);
  if (w.tiresOne && !w.tires) out.push(does.tiresOne);
  if (w.hurts !== undefined) out.push(does.hurts(w.hurts));
  if (w.feeling) out.push(w.feeling > 0 ? does.likes(house) : does.dislikes(house));
  return out.join(' ');
}
/** The two halves of a way out: how likely it is to go well, and what happens then or if it doesn't. */
export interface Told { /** What it costs whatever happens, or what it needs. */ first: string; good: string; bad: string | null }
export function wayText(way: Way, cargo: readonly CargoId[], house?: string, chance = way.luck): Told {
  const { does } = SAY, ill = (o: What): string => { const w = withCare(o, cargo), t = whatText(w, house); return way.takes || w.hurts === undefined ? t : t.replace(does.hurts(w.hurts), does.hurtsAny(w.hurts)); };
  const first = [...(way.costs ? [does.pays(way.costs)] : []), ...(way.takes ? [does.takes(statWord(way.takes))] : [])].join(' ');
  if (!way.bad) return { first: [first, whatText(way.good, house)].filter(Boolean).join(' ') || does.nothing, good: '', bad: null };
  return { first, good: `${chance === undefined ? does.luck : does.well(`${Math.round(chance * 100)}%`)} ${ill(way.good) || does.fine}`, bad: `${does.badly} ${ill(way.bad) || does.fine}` };
}

// ── At home ────────────────────────────────────────────────────────────────

/** What wants watching this time. Null while the house is too new to have anything worth stealing. Nothing comes twice until everything has. */
export function concernFor(seed: number, season: number, week: number): ConcernId | null {
  if (season === 1 && week < T.mindFrom) return null;
  const all = CONCERN_IDS.length, n = (season - 1) * TOUR.weeks.length + Math.floor(week / 2);
  return branch(seed, `at home ${Math.floor(n / all)}`).shuffle(CONCERN_IDS)[n % all]!;
}

/** What a bad or a good week there comes to. */
export function homeText({ crowns, renown, sacks, family }: HomeOutcome): string {
  const { home, does } = SAY;
  return [...(crowns ? [does.crowns(crowns)] : []), ...(renown ? [does.renown(renown)] : []), ...(sacks ? [home.sacks(sacks)] : []), ...(family ? [home.family[family > 0 ? 0 : 1]!] : [])].join(' ');
}

export { isFight, isTrouble };
