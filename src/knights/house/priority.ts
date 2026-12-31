// An instruction on a knight's own page. It changes where a lesson happens (village/life.ts).
// Nothing here awards experience or alters the amount to settle at the end of the week.
import { STAT_NAMES } from '../../art/knights/roster';
import { learns } from '../people';
import { costOf, DAY, nameOf, offerOf, planOf, YARD_FOR, type Placed, type TrainingStat } from '../village';
import { downTheHole, knightIn, whereabouts } from './house';
import { trainingRate } from './habits';
import { turnOf } from './time';
import { TRAINING } from './tuning';
import type { HouseKnight, HouseState } from './types';
import type { HasTown } from './villaging';
import { WORDS } from './words';

export const TRAINING_STATS = Object.keys(YARD_FOR) as TrainingStat[];
export const isPriority = (stat: unknown): stat is TrainingStat => TRAINING_STATS.includes(stat as TrainingStat);

export function isLesson(last: unknown): boolean {
  return !!last && typeof last === 'object' && 'stat' in last && isPriority(last.stat)
    && 'turn' in last && Number.isSafeInteger(last.turn) && Number(last.turn) >= TRAINING.priorityFrom
    && 'points' in last && Number.isSafeInteger(last.points) && Number(last.points) > 0;
}

export const canPrioritise = (h: HouseState, k: HouseKnight): boolean =>
  turnOf(h) >= TRAINING.priorityFrom && !downTheHole(h, k.id) && learns(k.age)
    && TRAINING_STATS.some((s) => k.stats[s] < k.ceilings[s]);

/** A full yard can have room by the time the knight is ready. A missing or shut one can't. */
export function whyNotPriority({ house, village }: HasTown, k: HouseKnight, stat: TrainingStat): string | null {
  const say = WORDS.practice, id = YARD_FOR[stat];
  if (!learns(k.age)) return say.old;
  if (k.stats[stat] >= k.ceilings[stat]) return say.limit(STAT_NAMES[stat]);
  if (!canPrioritise(house, k)) return say.wait;
  const yards = village.buildings.filter((b) => b.id === id);
  if (!yards.length) return say.missing(nameOf(id), costOf(village, id));
  return yards.some((b) => offerOf(village, b.uid).places > 0 && planOf(village).doors.has(b.uid)) ? null : say.closed(nameOf(id));
}

/** A knight may be given instructions on the road or in bed. They only take effect at home. */
export function waitingToTrain({ house, village }: HasTown, k: HouseKnight, stat?: TrainingStat): string | null {
  const at = whereabouts(house, k.id), say = WORDS.practice;
  if (at.at !== 'home') return at.at === 'hurt' ? say.hurt : say.away;
  if (house.owed) return say.unpaid;
  if (!trainingRate(house, k.id)) return say.missed;
  if (house.taught?.[k.id]) return say.tomorrow;
  if (village.tick % DAY === DAY - 1) return say.finished;
  // A visit that has started keeps its destination. Even the door may already be reserved.
  const doing = village.residents.find((r) => r.id === k.id)?.doing;
  const uid = doing?.kind === 'walk' ? doing.to : doing?.kind === 'use' ? doing.at : null;
  const to = village.buildings.find((p) => p.uid === uid);
  return stat && to && to.id !== YARD_FOR[stat] && offerOf(village, to.uid).gives.lessons ? say.onWay(nameOf(to.id)) : null;
}

/** A change of mind neither restarts a visit nor clears the lessons already counted this week. */
export function setPriority<G extends HasTown>(game: G, id: string, stat: TrainingStat | null): G {
  const { house } = game, k = knightIn(house, id);
  if (!k || (k.priority ?? null) === stat || (stat !== null && (!isPriority(stat) || whyNotPriority(game, k, stat)))) return game;
  const { priority: _, ...rest } = k, changed = stat === null ? rest : { ...rest, priority: stat };
  return { ...game, house: { ...house, knights: house.knights.map((o) => o === k ? changed : o) } };
}

/** A receipt for the rider card, taken from the actual change in the house. A competition,
 * a coach or even another yard teaching the same stat can't claim a place on it. */
export function afterLesson(house: HouseState, before: HouseKnight, yard: Placed): HouseState {
  const { priority: stat, lesson } = before;
  if (!stat || YARD_FOR[stat] !== yard.id) return house;
  const k = knightIn(house, before.id)!, gain = k.stats[stat] - before.stats[stat];
  if (gain <= 0) return house;
  const turn = turnOf(house), points = (lesson?.turn === turn && lesson.stat === stat ? lesson.points : 0) + gain;
  const changed = { ...k, lesson: { stat, turn, points } };
  return { ...house, knights: house.knights.map((o) => o === k ? changed : o) };
}
