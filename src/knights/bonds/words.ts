// src/knights/bonds/words.ts — everything said about friends and quarrels. {a} and {b} are the two of them.
import type { Cause, Feeling } from './types';

export const FEELING_NAMES: Readonly<Record<Feeling, string>> = { friends: 'Friends', rivals: 'Rivals', notSpeaking: 'Not Speaking' };

/** For the diary, as it happens. Where it matters who did what, {a} did it to {b}. */
export const NEWS: Readonly<Record<Cause | 'thawed' | 'cooled', readonly string[]>> = {
  questWon: [
    '{a} and {b} came home friends. They have a song about it. It has eleven verses.',
    '{a} and {b} are friends now, and keep saying "you had to be there".',
    '{a} and {b} shared a tent and still like each other. They are friends for good.',
  ],
  questLost: [
    '{a} and {b} are Not Speaking. Each has drawn a map of whose fault it was.',
    '{a} and {b} are Not Speaking, and are lying in beds at opposite ends of the infirmary.',
    '{a} says it was {b}. {b} says it was {a}. They are Not Speaking, apart from that.',
  ],
  beaten: [
    '{a} did better than {b}, and mentioned it. They are rivals now.',
    '{a} and {b} are rivals. {b} has asked for the scores to be counted again, more slowly.',
    '{b} says {a} had the sun behind them. It was raining. They are rivals now.',
  ],
  bothLost: [
    '{a} and {b} both lost, and agree that the judges were blind. They are friends now.',
    '{a} and {b} compared bruises all the way home, and came back friends.',
  ],
  raceWon: [
    '{a} and {b} won a chariot race and have stopped finishing their own sentences. They are friends now.',
    '{a} and {b} came home friends. They still lean the same way on corners, including indoors.',
  ],
  crashed: [
    '{a} says left. {b} says the other left. The cart agreed with neither. They are Not Speaking.',
    '{a} and {b} are Not Speaking. Each has kept a wheel, as evidence.',
  ],
  pairWon: [
    '{a} and {b} won the pairs and are friends now. They still sit back to back, which makes supper awkward.',
    '{a} and {b} came home friends, and share a black eye. {a} has it on weekdays.',
  ],
  fetched: [
    'One of them went back for the other. Neither {a} nor {b} will say which, but they are friends now.',
    '{a} and {b} are friends now. Being dragged across a field by the collar will do that.',
  ],
  left: [
    '{a} and {b} are Not Speaking. One of them was on the floor at the time, and noticed.',
    '{a} and {b} are Not Speaking. It is about a boot, and who could have stopped it.',
  ],
  pie: [
    '{a} ate {b}\'s pie. It had a name on it. They are Not Speaking.',
    '{a} says the pie was already open. {b} says pies do not open. They are Not Speaking.',
    '{b}\'s pie has gone and {a} has gravy on both sleeves. They are Not Speaking.',
  ],
  oath: [
    '{a} and {b} are Not Speaking. {a} has it in writing that {b} should not be here.',
    '{a} has shown {b} the small print. {b} has shown {a} the door. They are Not Speaking.',
  ],
  madeUp: [
    '{a} and {b} have made up. Neither can remember who started it, and both are sure it was the other.',
    '{a} and {b} are friends again. It took danger, and an apology nobody else was allowed to hear.',
  ],
  feast: ['{a} and {b} sat together at the feast, and nobody could get them to go to bed. They are friends now.'],
  bun: ['{a} and {b} are Not Speaking. It was the feast, and there was a bun.'],
  pudding: ['{a} and {b} made it up over the pudding, and are friends.'],
  thawed: [
    '{a} and {b} are speaking again. So far it is mostly "pass the salt".',
    '{a} asked {b} to shut the door, which counts. They are speaking again.',
  ],
  cooled: ['{a} and {b} have stopped keeping score. They say it was a draw.'],
};

/** On a knight's card: "Not Speaking to Bram, over a pie." */
export const OVER: Readonly<Record<Cause, string>> = {
  questWon: 'since a quest that went well', questLost: 'over a quest that went badly', beaten: 'over who rides better',
  bothLost: 'since they both lost', raceWon: 'since they won a chariot race', crashed: 'over a crash', pairWon: 'since they won the pairs', fetched: 'since one went back for the other', left: 'over who was left on the floor', pie: 'over a pie', madeUp: 'since they made up',
  feast: 'since the feast', bun: 'over a bun at the feast', pudding: 'since they shared a pudding',
  oath: 'over an oath',
};
export const TOWARDS: Readonly<Record<Feeling, string>> = { friends: 'Friends with', rivals: 'Rivals with', notSpeaking: 'Not Speaking to' };

/** After it on the card, for deciding who goes with whom. */
export const TOGETHER: Readonly<Record<Feeling, string>> = {
  friends: 'They do better on a quest together.', rivals: 'Together, they do better in a fight and worse on a search.', notSpeaking: 'They do much worse on a quest together.',
};

/** Beside the odds, when both of them are picked. */
export const ON_QUEST: Readonly<Record<Feeling, { helps: string; hinders: string }>> = {
  friends: { helps: '{a} and {b} are friends, and look out for each other.', hinders: '{a} and {b} are friends, and will talk the whole way.' },
  rivals: { helps: '{a} and {b} are rivals. Each wants to hit it first.', hinders: '{a} and {b} are rivals. Each has brought their own map.' },
  notSpeaking: { helps: '{a} and {b} are Not Speaking, which keeps it quiet.', hinders: '{a} and {b} are Not Speaking. All messages go through the horse.' },
};
