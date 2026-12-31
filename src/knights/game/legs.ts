// src/knights/game/legs.ts — how tired everybody is, yours and the rivals', in the house game. A competition tires
// its riders the moment it is over, so the next page you open says so. The rules are in src/knights/tourney/legs.ts.
import { whereabouts, type HouseKnight, type HouseState } from '../house';
import { legsFor, restedBy, tireBy, tireFrom, tiringOf, TOURNEY_TUNING, type Competition, type Legs, type RivalHouse, type SportId, type Weariness } from '../tourney';
import { FITTING } from '../people';
import { STAGES } from '../stages';
import { isRecord, type System } from './system';
import type { Game } from './systems';

const { legs: T } = TOURNEY_TUNING;

export interface LegsState { /** By rider id, for life. */ tiredness: Weariness }

export const legsIn = (game: Pick<Game, 'legs'>, id: string): Legs => legsFor(game.legs.tiredness[id]);
/** How they would be the day after one of these, or after a share of one. */
export const legsAfter = (game: Pick<Game, 'legs'>, id: string, sport?: SportId, share = 1): Legs => legsFor(tireBy(game.legs.tiredness[id], tiringOf(sport) * share));

/** For the entry desk and the draw: the word, if it makes any difference. */
export function heavy(state: LegsState, id: string): { legs?: Legs } {
  const legs = legsFor(state.tiredness[id]);
  return T.off[legs] ? { legs } : {};
}
export const tiredRiders = (state: LegsState, houses: readonly RivalHouse[]): RivalHouse[] => houses.map((h) => ({ ...h, riders: h.riders.map((r) => ({ ...r, ...heavy(state, r.id) })) }));

/** One pot per house. A ladle away from the kitchen feeds nobody. */
export const soupAt = (house: HouseState, away?: (id: string) => boolean): number =>
  house.knights.some(({ id, look }) => look.fitted === 'ladle' && !away?.(id) && whereabouts(house, id).at === 'home') ? FITTING.ladle.soup : 0;

/**
 * The end of a week, once everything has been ridden. `ridden` has tired its riders already, and `others` are the ones ridden
 * without you. A quest tires whoever is on it, hard training whoever is `drilled`, the liege's errands neither tire nor rest, nor does the rest of the week for whoever has been down the hole, which has tired them already, whoever is `watching` the locals all week neither, whoever is in `tents` has slept in one, and everybody else has had a week at home.
 */
export function afterTheWeek({ tiredness }: LegsState, house: HouseState, rivals: readonly RivalHouse[], ridden: readonly Competition[], others: readonly Competition[], drilled: ReadonlySet<string> = new Set(), tents: ReadonlySet<string> = new Set(), watching: readonly string[] = []): LegsState {
  const now = others.reduce(tireFrom, tiredness), rode = new Set([...ridden, ...others].flatMap((c) => c.entrants.map((e) => e.id))), next: Record<string, number> = {};
  const put = (id: string, n: number): void => { if (n > 0) next[id] = n; };
  const soup = soupAt(house, (id) => rode.has(id) || tents.has(id) || watching.includes(id));
  const yours = ({ id, age }: HouseKnight): number => {
    const at = whereabouts(house, id), n = now[id] ?? 0;
    if (at.at === 'busy' && at.errand.kind === 'quest') return tireBy(n, T.quest);
    if (drilled.has(id)) return tireBy(n, STAGES.drill.tires);
    return rode.has(id) || watching.includes(id) || (at.at === 'busy' && (at.errand.kind === 'duty' || at.errand.kind === 'delve' || at.errand.kind === 'below')) ? n : restedBy(n, age, tents.has(id) ? STAGES.tents.less : at.at === 'home' ? -soup : 0);
  };
  for (const k of house.knights) put(k.id, yours(k));
  for (const { riders } of rivals) {
    const served = riders.some(({ id, look }) => look.fitted === 'ladle' && !rode.has(id));
    for (const { id, age } of riders) put(id, rode.has(id) ? now[id] ?? 0 : restedBy(now[id], age, served ? -FITTING.ladle.soup : 0));
  }
  return { tiredness: next };
}

export const legs: System<Game, 'legs'> = {
  id: 'legs',
  fresh: () => ({ tiredness: {} }),
  check: (v) => (isRecord(v) && isRecord(v.tiredness) && Object.values(v.tiredness).every((n) => Number.isFinite(n) && (n as number) >= 0) ? null : 'somebody is tired beyond counting'),
  // Nobody rides anywhere between two seasons, so everybody starts the next one rested.
  morning: (game) => (game.house.week === 1 ? { ...game, legs: { tiredness: {} } } : game),
};
