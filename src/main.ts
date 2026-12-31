// src/main.ts — the entry point. Every address opens the house game, except a knights lab's
// in a testing build. Each is its own chunk, so the first load is only what it opens.
import './ui/fonts';
import { bootNativeMirror } from './core/storage/native';
import { IOS_CODE } from './core/storage/platform';
import {
  fairLabRequested, wagonLabRequested,
  yardLabRequested, chariotLabRequested, chariotStudyRequested, contestLabRequested, delveLabRequested, joustLabRequested, knightsLabRequested, letterLabRequested, liegeLabRequested,
  meleeLabRequested, beastLabRequested, pairsLabRequested, popinjayLabRequested, questLabRequested, ransomLabRequested, recruitLabRequested, siegeLabRequested, storyLabRequested,
} from './labs/knights/route';

/** Each lab: does this address ask for it, and how it opens. */
const LABS: readonly (readonly [requested: (hash: string) => boolean, open: () => Promise<unknown>])[] = [
  [knightsLabRequested, async () => (await import('./labs/knights/boot')).bootKnightsLab()],
  [joustLabRequested, async () => (await import('./labs/knights/joust/boot')).bootJoustLab()],
  [yardLabRequested, async () => (await import('./labs/knights/yard/boot')).bootYardLab()],
  [questLabRequested, async () => (await import('./labs/knights/quests/boot')).bootQuestLab()],
  [meleeLabRequested, async () => (await import('./labs/knights/melee/boot')).bootMeleeLab()],
  [ransomLabRequested, async () => (await import('./labs/knights/ransom/boot')).bootRansomLab()],
  [storyLabRequested, async () => (await import('./labs/knights/story/boot')).bootStoryLab()],
  [fairLabRequested, async () => (await import('./labs/knights/fair/boot')).bootFairLab()],
  [wagonLabRequested, async () => (await import('./labs/knights/wagon/boot')).bootWagonLab()],
  [pairsLabRequested, async () => (await import('./labs/knights/pairs/boot')).bootPairsLab()],
  [beastLabRequested, async () => (await import('./labs/knights/beasts/boot')).bootBeastLab()],
  [delveLabRequested, async () => (await import('./labs/knights/delve/boot')).bootDelveLab()],
  [siegeLabRequested, async () => (await import('./labs/knights/siege/boot')).bootSiegeLab()],
  [chariotLabRequested, async () => (await import('./labs/knights/chariots/boot')).bootChariotLab()],
  [chariotStudyRequested, async () => (await import('./labs/knights/chariotStudy/boot')).bootChariotStudy()],
  [recruitLabRequested, async () => (await import('./labs/knights/recruits/boot')).bootRecruitLab()],
  [contestLabRequested, async () => (await import('./labs/knights/contests/boot')).bootContestLab()],
  [popinjayLabRequested, async () => (await import('./labs/knights/popinjay/boot')).bootPopinjayLab()],
  [liegeLabRequested, async () => (await import('./labs/knights/liege/boot')).bootLiegeLab()],
  [letterLabRequested, async () => (await import('./labs/knights/letters/boot')).bootLetterLab()],
];

async function boot(): Promise<void> {
  const lab = LABS.find(([requested]) => requested(location.hash));
  if (lab) { await lab[1](); return; }
  // The plain address, and any old or unknown one, is the house. replace(), so Back leaves the game rather
  // than coming here again, and never history.pushState (see back() in knights/ui/boot.ts).
  if (!/^#house(\?|$)/.test(location.hash)) location.replace('#house');
  // The iOS app: put back any save the web view lost from its native copy, and mirror every
  // write from here on, before a save is read. Not awaited on the web or Android.
  if (IOS_CODE) await bootNativeMirror();
  (await import('./knights/ui/boot')).bootHouse();
}

void boot();
