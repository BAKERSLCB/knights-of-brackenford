// src/knights/quests/road.ts — a letter from the road: halfway through a long quest there is one choice to
// make. Push on for more, play it safe for less, or call them home. Say nothing and they carry on as they were.
// The new chance and the new pay are always shown first, and what is shown is what is rolled and paid.
import { questDef, rewardFor } from './catalogue';
import type { QuestId } from './content';
import { FARM } from '../farm';
import { WORK } from '../workshop';
import type { RoadCraft, RoadFood } from './types';
import { LETTER, type Letter } from './letters';
import { QUEST_TUNING } from './tuning';
import type { Expedition, QuestState, RewardItem, RoadAnswer } from './types';

/** The week, counted from the one they left in, when a letter comes. Null for a quest too short for one. */
export const letterAfter = (questId: QuestId): number | null => (questDef(questId).weeks >= QUEST_TUNING.letters.from ? Math.floor(questDef(questId).weeks / 2) : null);

/** The letter waiting for an answer, if there is one. It waits until they are home. */
export function letterFrom(state: QuestState, trip: Expedition): Letter | null {
  const after = letterAfter(trip.offer.questId);
  return after === null || trip.answer || trip.called || state.week < trip.leftWeek + after ? null : LETTER[trip.offer.questId] ?? null;
}

/** What a trip pays, after whatever you told them. Only crowns and renown change: there is no such thing as half a patron. */
export function payFor(questId: QuestId, answer?: RoadAnswer, extraCoins = 0, food?: RoadFood, craft?: RoadCraft): RewardItem[] {
  const kind=questDef(questId).kind;
  const reward=rewardFor(questId,extraCoins).filter(r=>!(craft==='pack' && kind==='search' && r.kind==='coins'));
  if (!answer) return reward;
  const pays=craft==='ram' && questId==='siege' ? WORK.ram.pays : QUEST_TUNING.letters[kind][answer].pays;
  const save = answer==='safe' && food && ((food==='loaves' && kind==='war') || (food==='cheese' && kind==='search')) ? FARM.road[food] : 0;
  const coins = (n: number) => {
    const ordinary = Math.round(n * pays / 5) * 5;
    return save ? Math.min(n,ordinary+save) : ordinary;
  };
  return reward.map((r) => (r.kind === 'coins' ? { ...r, amount: coins(r.amount) } : r.kind === 'renown' ? { ...r, amount: Math.max(1, Math.round(r.amount * pays)) } : r));
}

/** The chance once they have been told. */
export function chanceAfter(trip: Expedition, answer: RoadAnswer): number {
  const { min, max } = QUEST_TUNING.odds, { chance } = QUEST_TUNING.letters[questDef(trip.offer.questId).kind][answer];
  return Math.round(Math.min(max, Math.max(min, trip.chance + chance)) * 100) / 100;
}

type Told = { ok: true; state: QuestState } | { ok: false; message: string };
const GONE = 'There is no letter to answer.';

export function answerLetter(state: QuestState, offerId: string, answer: RoadAnswer): Told {
  const trip = state.out.find((e) => e.offer.id === offerId);
  if (!trip || !letterFrom(state, trip)) return { ok: false, message: GONE };
  return { ok: true, state: { ...state, out: state.out.map((e) => (e === trip ? { ...trip, answer, chance: chanceAfter(trip, answer) } : e)) } };
}

/** Call them home. They are back as the week turns, with nothing, and nobody is hurt. */
export function callHome(state: QuestState, offerId: string): Told {
  const trip = state.out.find((e) => e.offer.id === offerId);
  if (!trip || !letterFrom(state, trip)) return { ok: false, message: GONE };
  return { ok: true, state: { ...state, out: state.out.map((e) => (e === trip ? { ...trip, called: true, backWeek: state.week + 1 } : e)) } };
}
