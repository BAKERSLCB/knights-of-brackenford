// src/knights/pairs — two against two on foot. You choose who, what they carry and what they've been told, then you watch.
// No drawing and no saving. Both are on the tour: one against one in foot.ts, and pairs in day.ts. See docs/knights/pairs.md.
export { fightExchange, fightPairs, guarding, hitting, startPairs, stillHurt } from './pairs';
export { ANSWER, anyFoot, comesIn, FOOT_HABITS, fightFoot, OLD_FOOT, SOLO_CALLS, soloCall, told, type FootDay, type FootEntrant, type SoloCall } from './foot';
export { aidIn, ANSWER_TO, fightDay, lessonsIn, PAIR_CALLS, PAIR_HABITS, pairCall, pairsComeIn, pairTold, theirCall, type Aid, type PairCall, type PairsDay, type PairSide } from './day';
export { isSolo } from './solo';
export { FOOT_TUNING, PAIRS_DAY, PAIRS_TUNING, SOLO_TUNING } from './tuning';
export * from './types';
export { ARMOUR_INFO, blowAtWork, bootAtWork, choicesAtWork, DOWN_AFTER, DOWN_INFO, fetchAtWork, HABIT_SAYS, NEARLY_INFO, PAIR_FEELING, PRACTISED, SOLO_WEAPON_INFO, STANCE_INFO, verdictText, WAY_INFO, WAY_SAYS, WEAPON_INFO, type AtWork, type Choice, type Tallied } from './words';
