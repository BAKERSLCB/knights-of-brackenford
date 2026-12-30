// src/knights/rivals/content.ts — every word in the feuds. No numbers: those are in tuning.ts.
//
// Writing one: `{rival}` is the rival's name, and they are "they". Any of the 21 rivals can say any line,
// so don't mention a class, a house, or how the last joust ended. Tone: docs/hub/tone.md, in armour.
import type { FeudLevel } from './types';

/** How the rival is doing against you, all career. */
export type Standing = 'ahead' | 'level' | 'behind';
type Feud = Exclude<FeudLevel, 0>;

export const FEUD_NAMES: Readonly<Record<FeudLevel, string>> = { 0: 'No hard feelings', 1: 'A bit of needle', 2: 'Bad blood', 3: 'Sworn enemies' };

/** Before a joust, when there is no feud. */
export const STRANGERS: readonly string[] = [
  '{rival} nods politely, like someone who has not thought about you at all.',
  '{rival} wishes you luck and nearly gets your name right.',
  '{rival} is busy with a pie and will be with you shortly.',
  '{rival} asks whether you are here to ride or to hold the horses.',
];

/** Before a joust, once a feud has been settled and nothing new has started. */
export const SETTLED: readonly string[] = [
  '{rival} shakes your hand. It goes on slightly too long.',
  '{rival} says it is all forgotten, and can describe it in detail.',
  '{rival} has brought you a small cake. Nobody is brave enough to try it.',
];

export const TAUNTS: Readonly<Record<Feud, Readonly<Record<Standing, readonly string[]>>>> = {
  1: {
    ahead: [
      '{rival} waves at you. It is the wrong sort of wave.',
      '{rival} asks if you would like the soft end of the lance this time.',
      '{rival} says you are improving. Nobody asked.',
    ],
    level: [
      '{rival} would like it known that they were not trying last time.',
      '{rival} looks you over like a horse they have decided not to buy.',
      '{rival} has told the crowd this one is the decider. So has your squire.',
    ],
    behind: [
      '{rival} says the sun was in their eyes. It was raining.',
      '{rival} has a new horse and an old excuse.',
      '{rival} has been practising. They mention it four times.',
    ],
  },
  2: {
    ahead: [
      '{rival} has named a pig after you. It is doing very well.',
      '{rival} has kept a space on the mantelpiece, and shows you a drawing of it.',
      '{rival} tells the herald to read your name out quickly, to save time.',
    ],
    level: [
      '{rival} has stopped using your name and now just points.',
      '{rival} sent your steward a letter. It was mostly drawings.',
      '{rival} spits on the grass. The groundsman asks them not to.',
    ],
    behind: [
      '{rival} has your likeness on their practice dummy. The nose is unkind.',
      '{rival} has not slept, and would like you to know whose fault that is.',
      '{rival} has written a speech for when they win. It is quite creased by now.',
    ],
  },
  3: {
    ahead: [
      '{rival} has commissioned a tapestry of you losing. It is nine yards long.',
      '{rival} has taught their village a song about you. The children know the harmonies.',
      '{rival} brought their whole family to watch. Their gran is making gestures.',
    ],
    level: [
      '{rival} has sworn an oath about you, in a church, during a wedding.',
      '{rival} and your knight have to be kept at opposite ends of the pie stall.',
      '{rival} has worn the same socks since you last met. For honour. Stand upwind.',
    ],
    behind: [
      '{rival} has shaved your name into their horse. The horse is embarrassed.',
      '{rival} turned down a castle to be here today. They would like you to feel bad about it.',
      '{rival} has forgiven the plague, the taxman and their brother. Not you.',
    ],
  },
};

/** What happened the last time they met in chariots, said after how the jousts have gone. `{when}` is "in week 6". */
export const CARTS: Readonly<Record<'thrown' | 'wrecked', Readonly<Record<'yours' | 'theirs', string>>>> = {
  thrown: { yours: 'They knocked {knight} out of a moving cart {when}.', theirs: '{knight} knocked them out of a moving cart {when}.' },
  wrecked: { yours: 'They wrecked your chariot {when}, with {knight} in it.', theirs: '{knight} wrecked their chariot {when}, with them in it.' },
};

/** After a competition, when a feud reaches a new level. */
export const grewLines: Readonly<Record<FeudLevel, readonly string[]>> = {
  0: [],
  1: [
    '{rival} has started asking people about you. Not nicely.',
    'You and {rival} have begun to notice each other across fields.',
  ],
  2: [
    '{rival} has stopped saying hello and started saying other things.',
    'The stewards now seat you and {rival} at different tables, in different tents.',
  ],
  3: [
    'It is official: you and {rival} are sworn enemies. The bakery has done a commemorative bun.',
    '{rival} has sworn revenge in front of witnesses, a priest and a confused goat.',
  ],
};

/** After winning a Matter of Honour, by how bad the feud had got. */
export const settledLines: Readonly<Record<FeudLevel, readonly string[]>> = {
  0: [],
  1: [
    '{rival} admits it was quite a good hat. That is that settled.',
    '{rival} says sorry to the ground, which is near enough.',
  ],
  2: [
    '{rival} has taken back what they said, including the drawings.',
    '{rival} shakes your hand and only squeezes a little. Honour is satisfied.',
  ],
  3: [
    '{rival} bows. Grown farmers weep. The song about you has had to be rewritten.',
    'The feud with {rival} is over. Three villages have the afternoon off and nobody knows what to talk about.',
  ],
};

// ── Grudges that travel ────────────────────────────────────────────────────

/** After being beaten badly at a stage, when somebody wants another go at the next. `{knight}` is yours. */
export const swornLines: Readonly<Record<'theirs' | 'yours', readonly string[]>> = {
  theirs: [
    '{rival} has asked where the next stage is, and whether {knight} will be there. They have asked twice.',
    '{rival} has written {knight} on the back of their hand, so as not to forget.',
  ],
  yours: [
    '{knight} would like to meet {rival} again, soon, and has started packing.',
    '{knight} says that was not a fair go, and that {rival} can expect them at the next stage.',
  ],
};
/** When a rival wins the meeting that settles it. */
export const lostLines: readonly string[] = [
  '{rival} has what they came for, and shakes your hand. It is over.',
  '{rival} calls it even, loudly, and goes off to find a pie. That is the end of it.',
];

export const GRUDGE_WORDS = {
  /** Before the joust, for somebody who has been looking for your knight, and then for somebody your knight has been looking for. */
  taunts: {
    theirs: ['{rival} has come a long way to have another word with {knight}. The word is not “hello”.', '{rival} has ridden here thinking about {knight} the whole way. They missed two turnings.'],
    yours: ['{knight} has been practising this in a mirror. {rival} has not been told.', '{knight} points at {rival} and says “you”. It is all they had prepared.'],
  },
  /** What it is about. */
  why: {
    grass: (winner: string, loser: string): string => `Last time ${winner} put ${loser} on the grass before anybody had sat down.`,
    points: (winner: string, loser: string): string => `Last time ${winner} beat ${loser} by so much that the scorer ran out of pegs.`,
    cart: (winner: string, loser: string): string => `Last time ${winner} put ${loser} out of a chariot, which hadn’t stopped.`,
  },
  /** The stage page, before and during. */
  page: {
    title: 'Somebody wants a word',
    theirs: (rival: string, house: string, yours: string, points: number): string => `${rival} of ${house} has asked which one is ${yours}. They go in for whatever ${yours} does, and in a joust or a fight they are ${points} better against ${yours} and ${points} worse against everybody else.`,
    yours: (yours: string, rival: string, house: string, points: number): string => `${yours} wants another go at ${rival} of ${house}, who goes in for whatever ${yours} does. In a joust or a fight, ${yours} is ${points} better against them and ${points} worse against everybody else, and minds a little if left out of everything.`,
    ends: (renown: number): string => `Whoever finishes ahead settles it, for ${renown} renown if that is you.`,
    last: 'If they don’t meet this time, it is forgotten.',
  },
  /** On the card of whoever could go. */
  pick: { theirs: (rival: string): string => `${rival} is looking for them`, yours: (rival: string): string => `Wants another go at ${rival}` },
  /** Under their name on the Rivals page. */
  rider: { theirs: (yours: string): string => `Wants another go at ${yours}, at the next stage.`, yours: (yours: string): string => `${yours} wants another go at them, at the next stage.` },
  /** In the week's news, when they never met. */
  kept: { theirs: '{rival} never got near {knight}, and will try again at the next stage.', yours: '{knight} never got near {rival}, and will try again at the next stage.' },
  gone: { theirs: '{rival} has forgotten what it was about with {knight}, and sends a jar of plums. That is that.', yours: '{knight} has decided that {rival} was probably having a bad day too. That is that.' },
  ended: 'A grudge settled',
  talk: 'Whoever wins, that is the end of it. Win, and there is',
} as const;
