// src/knights/pairs — two against two on foot. You choose who, what they carry and what they've been told, then you watch.
// No drawing and no saving. One against one is on the tour, and pairs are not yet: see docs/knights/pairs.md.
export { fightExchange, fightPairs, guarding, hitting, startPairs, stillHurt } from './pairs';
export { ANSWER, anyFoot, comesIn, FOOT_HABITS, fightFoot, OLD_FOOT, SOLO_CALLS, soloCall, told, type FootDay, type FootEntrant, type SoloCall } from './foot';
export { isSolo } from './solo';
export { FOOT_TUNING, PAIRS_TUNING, SOLO_TUNING } from './tuning';
export * from './types';
export { ARMOUR_INFO, blowAtWork, bootAtWork, choicesAtWork, DOWN_INFO, fetchAtWork, HABIT_SAYS, NEARLY_INFO, SOLO_WEAPON_INFO, STANCE_INFO, verdictText, WAY_INFO, WEAPON_INFO, type AtWork, type Choice, type Tallied } from './words';
