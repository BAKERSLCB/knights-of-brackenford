// src/knights/camp/content.ts — every word about the evening before a stage, and everything there is to do with it.
//
// Adding one: a row in CHOICES with what it does. `doesText` writes the rest of the page from that, so `says` is only the story. Anybody is
// "they", and jokes are dry. Tone: docs/hub/tone.md, in armour.
import { CAMP as T } from './tuning';
import type { Choice } from './types';

export const CHOICES = {
  dine: {
    label: 'Dine with the host', pitch: 'A long table, a short bench, and somebody who can’t help telling you things.', picks: ['who'],
    plan: { always: { feeling: T.dine, hint: true }, says: '{who} ate everything, laughed in the right places, and was home by eleven.', maybe: [{ chance: T.sore.chance, does: { tires: T.sore.tires }, says: '{who} was the last to leave, and had to be shown which way up the tent goes.' }] },
  },
  table: {
    label: 'Lay your own table', pitch: 'It is all on the wagon already. One house gets the good chairs.', picks: ['house', 'who'],
    plan: { always: { feeling: T.table }, says: '{house} ate like people who had packed their own, and went home saying nice things.', maybe: [{ chance: T.sore.chance, does: { tires: T.sore.tires, tiresThem: T.sore.tires }, says: 'Somebody from {house} found the good barrel, and {who} kept them company. Both of them regret it.' }] },
  },
  watch: {
    label: 'Watch a rival practise', pitch: 'There is a field, and a hedge, and you are behind the hedge.', picks: ['house', 'event'],
    plan: { always: { watches: true }, says: 'Two hours behind a hedge, and you wrote it all down. {them} never looked up. Probably.', maybe: [{ chance: T.seen, does: { acts: true }, says: '{them} saw the hedge sneeze last night, and put on a show for it.' }] },
  },
  deal: {
    label: 'The deal tent', pitch: 'Eight houses, one candle, and nobody will say a number first.', picks: ['deal'],
    plan: { always: {}, maybe: [], says: 'Nobody would say a number first.' },
  },
  underhand: {
    label: 'Something underhand', pitch: 'It is dark, everybody is asleep, and nobody would ever know.', picks: ['trick', 'house', 'who'],
    plan: { always: {}, maybe: [], says: 'You thought about it, and went to bed.' },
  },
  own: {
    label: 'Sit with your own', pitch: 'No guests, one fire, and whatever nobody has been saying.', picks: ['own'],
    plan: { always: {}, says: '{who} and {other} sat at the same fire all evening and talked to everybody else.', maybe: [
      { chance: T.quarrel.mends, does: { mends: true }, says: '{who} passed {other} the bread without being asked. That was all it took.' },
      { chance: T.quarrel.worse, does: { worse: true }, says: '{who} said sorry. {other} asked what for, and then there was a list.' },
    ] },
    alone: { always: { piety: T.nervous.piety }, maybe: [], says: 'You told {who} about your first time, which was worse. They slept.' },
  },
  horses: {
    label: 'See to the horses', pitch: 'Brushes, buckets, and every hoof looked at twice. It is dull.', picks: [],
    plan: { always: { rests: T.horses, sound: true }, maybe: [], says: 'Every hoof was looked at, and one of them needed it. The horses said nothing, gratefully.' },
  },
  early: {
    label: 'An early night', pitch: 'Boots off, candle out.', picks: [],
    plan: { always: {}, maybe: [], says: 'Everybody was asleep before the singing started. It was not good singing.' },
  },
} as const satisfies Record<string, Choice>;
export type ChoiceId = keyof typeof CHOICES;
export const CHOICE_IDS = Object.keys(CHOICES) as ChoiceId[];
export const isChoice = (id: unknown): id is ChoiceId => (CHOICE_IDS as readonly unknown[]).includes(id);

export const CAMP_WORDS = {
  title: 'The night before', camps: 'Who has brought what', choose: 'One evening. What do you do with it?', yours: 'yours', host: 'the host', nothing: 'Nothing you can see',
  /** At your own place, dining is asking somebody to sit beside you. */
  beside: { label: 'Who sits beside you?', pitch: 'You are the host, so it is your table, and the chair next to yours means something.' },
  who: 'Who goes?', sits: 'Who sits up with them?', house: 'Which house?', event: 'Watch whom?', side: (n: number) => `And ${n} more`,  own: 'Who with?', pair: (a: string, b: string) => `${a} and ${b}`, notSpeaking: 'Not speaking', young: (age: number) => `${age}, and nervous`,
  pickWho: 'Choose who goes', pickHouse: 'Choose a house', pickEvent: 'Choose whom to watch', pickOwn: 'Choose who to sit with', pickOne: 'Choose something to do',
  door: 'The evening before', toStage: 'Morning', still: 'You still have the evening before. It is gone once the first event starts.', went: 'Last night',
  expected: (lady: string) => `${lady} has laid you a place, and nobody says no to her soup. If you do anything else, she will like you less.`,
  watched: 'You watched them last night', orders: (how: string) => `You watched them last night: ${how}.`,
  /** What each place in a side is called, and how many are there. */
  places: { front: 'at the front', flank: 'round the side', banner: 'minding the banner', wall: 'up on the wall', gate: 'on the gate', yard: 'by the flag' }, many: ['none', 'one', 'two', 'three', 'four', 'five'],
  had: { gear: (piece: string) => `The ${piece} was for your benefit.`, orders: 'The way they lined up was for your benefit.' },
  feels: (who: string, feeling: string) => `${who}: ${feeling}`,
  locals: (houses: string, kit: string) => `${houses} left their ${kit} at home, so some locals are filling in there.`,
  sure: (piece: string) => `${piece}, for certain. You heard it at supper.`,
  no: { none: 'There is no evening left', host: 'This one belongs to nobody, and nobody is cooking', supper: 'There is no supper on the wagon', own: 'Everybody is speaking, and nobody is nervous', horses: 'There isn’t a horse here that needs you', who: 'They aren’t here', house: 'They aren’t at this one', event: 'They aren’t sending anybody to that' },
  does: {
    nothing: 'Does nothing, and costs nothing.', likes: (house: string) => `${house} will like you more.`, likesLot: (house: string) => `${house} will like you a lot more.`, dislikes: (house: string) => `${house} will like you less.`, hint: 'You hear one thing about tomorrow.', tires: 'Whoever you took wakes up more tired.', tiresThem: 'So does one of theirs.',
    mends: 'They make it up, and are friends.', worse: (weeks: number) => `It gets worse, and they don’t speak for another ${weeks} weeks.`, piety: (n: number) => `${n} more Piety until the stage is over.`,
    watches: 'You see everything a jouster will wear, and they give more away against yours. Or how a side will line up in a fight.', acts: 'they see you, and one thing you are shown is wrong. You find out afterwards.',
    rests: (horses: string) => `${horses} a good rest, more than half of what a week at home gives.`, sound: 'No horse of yours goes lame between two jousts tomorrow.', chance: (p: string) => `${p} of the time:`, else: (p: string) => `${p} of the time nothing changes.`, them: 'They',
  },
  hint: {
    secret: (title: string) => `The host’s secret is out: it is ${title}.`,
    gear: (name: string, house: string, piece: string) => `${name} rides for ${house} in the joust, and will have ${piece}. That is certain.`,
    watched: (name: string, house: string, kit: string, habit: string) => `${name} of ${house} will bring: ${kit}.${habit ? ` ${habit}` : ''}`,
    side: (house: string, title: string) => `You know how ${house} will line up for ${title}. It is there in front of you if you meet them.`,
    champion: (name: string, house: string, legs: string) => `${house} is sending ${name} to the joust. Legs: ${legs.toLowerCase()}.`,
  },
} as const;
