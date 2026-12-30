// src/knights/pairs/tuning.ts — every number in a pairs fight, and what moving it does.
//
// Chances are added together, so 0.1 is ten hits in a hundred. Most of these were found by the survey
// (tests/knights/pairsBots.ts): they lean on each other, so move one and run it again.
import type { Feeling } from '../bonds';

export const PAIRS_TUNING = {
  /** The judges step in after this many exchanges. */
  exchanges: 14,
  /** What everybody can take. */
  health: 12,
  /** The chance a swing lands before anything else is counted, and the least and most it can ever be. */
  hit: { base: 0.594, min: 0.05, max: 0.97 },
  /** This many points of hitting over their not getting hit is worth a whole extra hit in every swing. Lower makes better knights win more. */
  stat: 160,
  /** Points of hitting that each step of a weapon is worth, and of not being hit for each step of armour. */
  step: 2.5,
  /** What a hit takes off, before the weapon and the armour. */
  hurt: { low: 2, high: 4, /** From here it's a hard one, for whoever is drawing it. */ hard: 4 },

  /** The chance they do as they were told. Otherwise it's one of the other two ways. */
  obey: 0.62,
  /** Two on one: easier to land and lands harder. Whoever is being ganged up on hardly gets a swing in, but their friend is left alone. */
  both: { hit: 0.161, force: 1.15, swamped: 0.218, free: 0.068 },
  /** Back to back: turns two on one into a mistake, and hits softly at anything else. */
  backs: { blunts: 0.264, counter: 0.165, force: 0.56, rest: 4 },
  /** One each: gets round people who won't leave each other's side. */
  each: { chase: 0.115 },

  /** Going back for somebody: the chance it works, and how they are when they're up. Being hit while you do it is `open`. */
  fetch: { chance: 0.592, piety: 0.008, health: 5, wind: 60, open: 0.2, min: 0.05, max: 0.95 },
  /** Leaving them: hits much harder alone, a little easier to hit, and there's a chance somebody has a kick at the one on the floor. */
  leave: { force: 1.7, open: 0.06, boot: 0.4 },

  /** The sword comes with a shield, which stops this much of everything. */
  shield: 0.108,
  axe: { hit: -0.068, force: 1.58, wind: 1.927, /** The chance a hit is a terrible one, and how much worse. */ hew: 0.135, hewForce: 1.7 },
  spear: { hit: 0.099, force: 1.143, /** With two of them poking at one person. */ both: 0.125, /** Lost against a shield, and with somebody at your back. */ shield: 0.169, close: 0.047 },
  /** `dent` is the share of their armour it ignores. */
  mace: { force: 1.131, dent: 0.856 },
  /** Who swings first: a roll from 0 to 1, with these added. Lowest goes first, and somebody floored doesn't swing. */
  first: { spear: -0.6, axe: 0.3, plate: 0.15 },

  /** What comes off every hit, how much harder it is to swing in, and how often somebody in a padded coat isn't there. */
  mail: { soak: 0.83 },
  plate: { soak: 1.231, wind: 1.389 },
  light: { dodge: 0.121, /** The share of that left with no breath. */ puffed: 0.3, wind: 0.767 },

  /** Breath: what a swing costs, what comes back each exchange, and what running out does. Piety is more of it back. */
  wind: { full: 100, swing: 7.642, back: 4.079, piety: 0.08, low: 30, /** Off your own swing. */ aim: 0.266, /** On to theirs. */ open: 0.186 },

  /** Points of hitting and of not being hit, and the chance of a fetch, for how the two get on. */
  feeling: {
    friends: { hits: 2, guard: 0, fetch: 0.12 },
    // Showing off.
    rivals: { hits: 2, guard: 0, fetch: 0 },
    notSpeaking: { hits: -3, guard: -3, fetch: -0.2 },
  } satisfies Record<Feeling, { hits: number; guard: number; fetch: number }>,

  /** Between rounds: the share of the hurt that stays, and the most that stays with a healer on the wagon. Breath all comes back. */
  between: { stays: 0.5, healed: 1 },
} as const;

/**
 * One against one, where both have been told how to fight (solo.ts). It has numbers of its own because nothing about two on one carries over.
 * Found by the survey in tests/knights/soloBots.ts, which is what to run after moving any of them.
 */
export const SOLO_TUNING = {
  exchanges: 16, health: 14, hit: 0.622, stat: 150,
  hurt: { low: 2, high: 4.788 },
  /** Told to give up: they do with this much left. */
  yields: 3,
  /** Who swings: each has a share of the chance. Out of breath, it is this much smaller. */
  first: { rush: 1.471, wait: 0.729, wear: 1, spear: 2.036, axe: 1.146, puffed: 0.7 },
  /** The chance that somebody who has just been missed hits straight back, and what moves it. */
  counter: { chance: 0.356, wait: 0.514, rushed: 0.224, wear: -0.328, spear: -0.089, axe: 0.042, hit: 0.048, /** Too tired to. */ spent: 12 },
  rush: { hit: 0.038, force: 1.174, wind: 1.613 },
  wait: { /** How hard they hit back. */ force: 1.578, rest: 1.067 },
  wear: { force: 0.95, /** Breath it takes out of the other one, whether they swing or are swung at. */ drain: 8.069 },
  /** What each way of fighting lands more of against the one it beats, on top of everything else it does. */
  beats: { rush: 0.11, wait: 0.066, wear: 0.01 },
  puffed: 0.135,
  shield: 0.109,
  axe: { hit: -0.109, force: 1.769, wind: 1.393 },
  spear: { hit: 0.031, force: 1.086, shield: 0.156 },
  mace: { force: 1.31, wind: 1.6, dent: 1 },
  mail: { soak: 0.882 },
  plate: { soak: 1.526, wind: 1.512 },
  light: { dodge: 0.081, puffed: 0.346, wind: 1.017 },
  wind: { full: 100, swing: 12.056, back: 3.102, piety: 0.04, low: 30 },
} as const;

/** A day of pairs (day.ts). */
export const PAIRS_DAY = {
  /** The other houses' pairs practise together all year: this much better at everything for the day. The page says so. Raise it and yours win less. */
  drilled: 5,
  /** What it was on a day that was entered before it went up. */
  before: 3,
  /** How many exchanges a knight learns as much from as one turn of anything else. */
  perTurn: 3,
  /** The chance that each time they went down, or were kicked there, means a week in the infirmary. */
  hurt: 0.12,
} as const;

/** A day on foot (foot.ts). */
export const FOOT_TUNING = {
  /** How often a rival fights the way their house is known for, and how often they carry what it likes. Raise it and looking first is worth more. */
  loyal: 0.7,
  /** Hits as hard as this on somebody in mail or plate leave a dent for the smith. */
  dents: 5,
} as const;
