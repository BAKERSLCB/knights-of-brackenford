// src/labs/knights/route.ts — all the game's entry point needs from the knights labs.
// Kept apart from their boot files so main.ts never pulls either lab into the first load.
import { releaseBuild } from '../flags';

export const KNIGHTS_LAB_HASH = '#knightslab';
export const JOUST_LAB_HASH = '#joustlab';
export const YARD_LAB_HASH = '#yardlab';
export const QUEST_LAB_HASH = '#questlab';
export const RECRUIT_LAB_HASH = '#recruitlab';
export const CONTEST_LAB_HASH = '#contestlab';
export const POPINJAY_LAB_HASH = '#popinjaylab';
export const LIEGE_LAB_HASH = '#liegelab';
export const MELEE_LAB_HASH = '#meleelab';
export const RANSOM_LAB_HASH = '#ransomlab';
export const STORY_LAB_HASH = '#storylab';
export const WAGON_LAB_HASH = '#wagonlab';
export const PAIRS_LAB_HASH = '#pairslab';
export const BEAST_LAB_HASH = '#beastlab';
export const SIEGE_LAB_HASH = '#siegelab';
export const CHARIOT_LAB_HASH = '#chariotlab';
export const CHARIOT_STUDY_HASH = '#chariotstudylab';
export const LETTER_LAB_HASH = '#letterlab';
export const DELVE_LAB_HASH = '#delvelab';
export const FAIR_LAB_HASH = '#fairlab';

const requested = (hash: string, lab: string): boolean => !releaseBuild() && (hash === lab || hash.startsWith(`${lab}?`));

/** `#knightslab`, with or without options (`#knightslab?knight=iri`). Never in a release build. */
export function knightsLabRequested(hash: string): boolean {
  return requested(hash, KNIGHTS_LAB_HASH);
}

/** `#joustlab`, with or without options (`#joustlab?left=torra&right=bram&seed=12`). Never in a release build. */
export function joustLabRequested(hash: string): boolean {
  return requested(hash, JOUST_LAB_HASH);
}

/** A practice household with its own purse. Never opens a house. */
export function yardLabRequested(hash: string): boolean {
  return requested(hash, YARD_LAB_HASH);
}

/** `#questlab`, with or without a seed (`#questlab?seed=12`). Never in a release build. */
export function questLabRequested(hash: string): boolean {
  return requested(hash, QUEST_LAB_HASH);
}

/** `#recruitlab`, with or without options (`#recruitlab?view=gallery&seed=12`). Never in a release build. */
export function recruitLabRequested(hash: string): boolean {
  return requested(hash, RECRUIT_LAB_HASH);
}

/** `#contestlab`, with or without options (`#contestlab?contest=dragons&knight=iri&seed=12`). Never in a release build. */
export function contestLabRequested(hash: string): boolean {
  return requested(hash, CONTEST_LAB_HASH);
}

/** `#popinjaylab`, with or without options (`#popinjaylab?knight=cael&seed=12`). Never in a release build. */
export function popinjayLabRequested(hash: string): boolean {
  return requested(hash, POPINJAY_LAB_HASH);
}

/** `#liegelab`, with or without a seed (`#liegelab?seed=12`). Never in a release build. */
export function liegeLabRequested(hash: string): boolean {
  return requested(hash, LIEGE_LAB_HASH);
}

/** `#meleelab`, with or without options (`#meleelab?place=ffsb&seed=12`). Never in a release build. */
export function meleeLabRequested(hash: string): boolean {
  return requested(hash, MELEE_LAB_HASH);
}

/** A supper after the melee. Testing builds only. */
export function ransomLabRequested(hash: string): boolean {
  return requested(hash, RANSOM_LAB_HASH);
}

/** One career in practice, without a slot. Testing builds only. */
export function storyLabRequested(hash: string): boolean {
  return requested(hash, STORY_LAB_HASH);
}

/** Compare loads or try the departure with `#wagonlab?week=6`. No house slot. */
export function wagonLabRequested(hash: string): boolean {
  return requested(hash, WAGON_LAB_HASH);
}

/** `#pairslab`, with or without options (`#pairslab?seed=12`). Never in a release build. */
export function pairsLabRequested(hash: string): boolean {
  return requested(hash, PAIRS_LAB_HASH);
}

/** `#beastlab`, with or without options (`#beastlab?beast=bear.hungry.55&seed=12`). Never in a release build. */
export function beastLabRequested(hash: string): boolean {
  return requested(hash, BEAST_LAB_HASH);
}

/** `#siegelab`, with or without options (`#siegelab?jobs=rrbaf&seed=12`). Never in a release build. */
export function siegeLabRequested(hash: string): boolean {
  return requested(hash, SIEGE_LAB_HASH);
}

/** `#chariotlab`, with or without options (`#chariotlab?me=racer.fast.ram.pole.hunt&seed=12`). Never in a release build. */
export function chariotLabRequested(hash: string): boolean {
  return requested(hash, CHARIOT_LAB_HASH);
}

/** `#chariotstudylab`, with or without a moment to stop at (`#chariotstudylab?t=4.05&speed=0.25`). Never in a release build. */
export function chariotStudyRequested(hash: string): boolean {
  return requested(hash, CHARIOT_STUDY_HASH);
}

/** `#letterlab`, with or without a seed (`#letterlab?seed=12`). Never in a release build. */
export function letterLabRequested(hash: string): boolean {
  return requested(hash, LETTER_LAB_HASH);
}

/** `#delvelab`, with or without options (`#delvelab?bag=net.bread&seed=12`). Never in a release build. */
export function delveLabRequested(hash: string): boolean {
  return requested(hash, DELVE_LAB_HASH);
}

/** Six practice events, all outside the season. */
export function fairLabRequested(hash: string): boolean {
  return requested(hash, FAIR_LAB_HASH);
}
