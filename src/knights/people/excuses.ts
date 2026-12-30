// src/knights/people/excuses.ts — what a beaten knight says at the prize-giving. One line, by who they are and how it ended, and then the
// real reason if there was one (src/knights/tourney/lesson.ts). The same knight on the same day always says the same thing.
//
// Writing one: it is theirs, so it is "I". It has to be fair however the day went, unless `how` says when it is for. Tone: docs/hub/tone.md.
import type { Lesson } from '../tourney/lesson';
import { branch } from './roll';

/** Off the horse, on points, after everybody else had gone home, for want of a horse, on foot, or anything else. */
export const ENDINGS = ['fell', 'points', 'late', 'lame', 'foot', 'other'] as const;
export type Ending = (typeof ENDINGS)[number];
/** How often somebody with a line of their own says it. Otherwise it is one anybody might. */
export const OWN_LINE = 0.7;

interface Excuse { say: string; how?: readonly Ending[] }
const JOUST: readonly Ending[] = ['fell', 'points', 'late'];
/** By trait. Whoever has none of these says something from `ANYBODY`. */
export const EXCUSES: Readonly<Record<string, readonly Excuse[]>> = {
  hothead: [{ say: 'I had them.' }, { say: 'I counted to two. It was plenty.' }],
  'poor-loser': [{ say: 'The sun. The horse. The grass. You.', how: JOUST }, { say: 'I’m not cross. This is my face.' }],
  'lucky-socks': [{ say: 'Somebody washed the socks.' }],
  'iron-seat': [{ say: 'I never left the saddle. It left with me.', how: ['fell'] }],
  'loose-stirrups': [{ say: 'That’s my patch of mud. Everybody knows that.', how: ['fell'] }],
  'takes-notes': [{ say: 'I’ve made a note. It says “ow”.', how: ['fell', 'foot'] }, { say: 'I’ve made a note. It’s mostly underlining.' }],
  'heavy-sleeper': [{ say: 'Has it started?' }],
  perfectionist: [{ say: 'I’m going to my room to think about my elbow.' }],
  'crowd-darling': [{ say: 'They cheered. I haven’t asked who for.' }],
  'show-off': [{ say: 'Did you see the wave, though?' }],
  'no-fuss': [{ say: 'Good. Nobody saw. Let’s go.' }],
  'cool-head': [{ say: 'Oh well.' }],
  'wobbly-knees': [{ say: 'You could hear that from there, couldn’t you.' }],
  'thick-skull': [{ say: 'It’s all right. I landed on my head.', how: ['fell'] }],
  'glass-jaw': [{ say: 'I pulled something. Getting on.', how: JOUST }],
  daredevil: [{ say: 'Again. Bigger horse.', how: JOUST }],
  'lone-wolf': [{ say: 'I blame the team. There wasn’t one.', how: JOUST }],
  'mother-hen': [{ say: 'Never mind me. Did they look thin to you?' }],
  'eagle-eye': [{ say: 'I saw it coming beautifully.' }],
  'barn-door': [{ say: 'I hit something. I think it was ours.' }],
  'giant-killer': [{ say: 'I forgot the box.' }],
  'flat-track': [{ say: 'They were supposed to be smaller.' }],
  sunny: [{ say: 'Lovely day for it, though.' }],
  geese: [{ say: 'There was a goose. It knew.' }],
  'works-for-pie': [{ say: 'Is there still pie?' }],
  'expensive-tastes': [{ say: 'This was velvet.', how: ['fell', 'foot'] }],
  'fast-starter': [{ say: 'I was very good at the trumpet part.' }],
  'slow-burner': [{ say: 'I was just getting going.' }],
  'old-campaigner': [{ say: 'I’ve lost to better. I’ve lost to worse. I’ve lost to a gate.' }],
  homebody: [{ say: 'Can we go home now?' }],
  polishes: [{ say: 'Look at the state of my knees.', how: ['fell', 'foot'] }],
  rusty: [{ say: 'It seized up. I may have left it out.' }],
  'no-direction': [{ say: 'Which way was I meant to be going?', how: JOUST }],
  'silver-tongue': [{ say: 'I congratulated them so nicely that they apologised.' }],
  'foot-in-mouth': [{ say: 'I told them they looked heavy. They were.', how: ['fell'] }, { say: 'I asked if that was their real nose.' }],
  'carrot-pockets': [{ say: 'The horse would like it known that this was me.', how: JOUST }],
  'hay-fever': [{ say: 'Grass. It’s always grass.', how: ['fell', 'foot'] }],
};
export const ANYBODY: Readonly<Record<Ending, readonly string[]>> = {
  fell: ['The ground was early.', 'I got off. They helped.', 'It’s softer than it looks. No, it isn’t.', 'I’m fine. Is that my boot?'],
  points: ['I was keeping a different score.', 'I stayed on. Write that down.', 'We both got home. I’d call that a draw.'],
  late: ['One more pass and I had them.', 'I’d like to see the judges’ sums.', 'So close. My mother will be told I won.'],
  lame: ['I won mine. The horse had other plans.', 'The horse has resigned.'],
  foot: ['I was having a rest.', 'They had more elbows than me.', 'I had them where they wanted me.'],
  other: ['I came to take part. I’ve taken part.', 'I thought it was going well. Nobody said.', 'Next year. Definitely next year.'],
};

const CALLED = { high: 'aimed high', brace: 'set the shield', spur: 'spurred on' } as const;
/** The real reason, in their own words. */
export function lessonText({ what, call = 'high', times = 3 }: Lesson): string {
  const n = ['', 'once', 'twice', 'three', 'four', 'five', 'six', 'seven', 'eight'][times] ?? String(times);
  switch (what) {
    case 'they-repeat': return `They ${CALLED[call]} ${n} times. I noticed after the ${['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'][times] ?? 'last'}.`;
    case 'you-repeat': return `I ${CALLED[call]} ${n} times. They noticed.`;
    case 'shield': return 'My shield was already cracked.';
    case 'horse': return 'The horse had nothing left by then.';
    case 'called': return { high: 'I aimed high. They were already there.', brace: 'I set the shield. They went over it.', spur: 'I spurred on, into a shield.' }[call];
    case 'luck': return 'They’ll never hit one like that again.';
  }
}

/** What they say about it, without the reason. */
export function excuseFor(seed: number, { id, traits = [] }: { id: string; traits?: readonly string[] }, how: Ending): string {
  const dice = branch(seed, `excuse ${id}`), own = traits.flatMap((t) => EXCUSES[t] ?? []).filter((e) => !e.how || e.how.includes(how)), mine = dice.next() < OWN_LINE;
  return own.length && mine ? dice.pick(own).say : dice.pick(ANYBODY[how]);
}
