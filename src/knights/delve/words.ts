// src/knights/delve/words.ts — what is written on the doors, what it turned out to mean, and how the trip gets told.
// Knights are they/them throughout. Clues are always true. The joke is never that somebody got hurt.
import type { PairArmour, PairWeapon } from '../pairs';
import type { DelveWhy, FloorLog, Foe, Loot, Thing, Trip } from './types';

export interface Tell { id: string; text: string; /** What it could be. Never more than two. */ of: readonly Foe[] }
const tells = (foe: Foe, ...all: string[]): Tell[] => all.map((text, i) => ({ id: `${foe}.${i + 1}`, text, of: [foe] }));
export const TELLS: readonly Tell[] = [
  ...tells('boar', 'Snorting, and a run-up.', 'This door has been charged. From the inside.', 'Acorns. Somebody is saving them.'),
  ...tells('wolves', 'Howling. In three parts.', 'A sheep’s bell, and no sheep.', 'Several people are sniffing under the door.'),
  ...tells('bear', 'Snoring. The floor is joining in.', 'Honey on the handle.', '“Do not wake until spring.”'),
  ...tells('skeletons', 'Drumming. Not good drumming.', 'A rattle. It stops when you stop.', 'Somebody has lost a hand. It’s holding the door.'),
  ...tells('troll', '“Toll: one goat.”', 'One very large sock, drying.', 'Something is asking who’s on its bridge.'),
  ...tells('dragon', 'It smells of toast.', 'The handle is too hot to hold.', 'Soot, up to about knee height.'),
  ...tells('basilisk', 'A very lifelike statue. It looks surprised.', 'Somebody has turned all the mirrors round.', 'A statue of a man running for this door.'),
  ...tells('ghost', 'A wedding march, very slowly.', 'You can see your breath. And somebody else’s.', 'The door is locked. Somebody walks out through it.'),
  ...tells('goose', 'The skeletons won’t go past this one.', 'Stale crumbs, in a neat line.', 'It’s very clean, and nobody is laughing.'),
  // Two of a kind.
  { id: 'warm', text: 'It’s warm in there.', of: ['bear', 'dragon'] },
  { id: 'feathers', text: 'One white feather.', of: ['basilisk', 'goose'] },
  { id: 'chain', text: 'A chain, dragging.', of: ['skeletons', 'ghost'] },
  { id: 'grunt', text: 'Grunting.', of: ['boar', 'troll'] },
  { id: 'bones', text: 'Bones, licked clean.', of: ['wolves', 'dragon'] },
];
const byId = new Map(TELLS.map((t) => [t.id, t]));
export const tellOf = (id: string): Tell => { const t = byId.get(id); if (!t) throw new Error(`Nobody wrote ${id} on a door`); return t; };

export interface FoeInfo {
  /** On its own: “Dragon”. */
  name: string;
  /** When the door opens. */
  shows: string;
  /** What to know about it, for next time. */
  weapon: string; armour: string;
  /** What is called out: it gets hold of somebody, it knocks them down, it is hurt, and it's done for. */
  hard: string; down: (name: string) => string; deep: string; done: (name: string) => string;
  /** How it goes when the right thing or the wrong thing did it. */
  good: string; bad: string; safe: string; caught: string;
}
export const FOE_INFO: Readonly<Record<Foe, FoeInfo>> = {
  boar: {
    name: 'Boar', shows: 'A boar. It has been waiting.', weapon: 'It runs on to a spear.', armour: 'Wear something you can jump in.',
    hard: 'Tusk.', down: (n) => `${n} goes up. ${n} comes down.`, deep: 'Bacon.', done: () => 'Over it goes.',
    good: 'Straight on to the spear', bad: 'The sword doesn’t reach', safe: 'Out of the way', caught: 'Can’t jump in mail',
  },
  wolves: {
    name: 'Wolves', shows: 'Three wolves. They’ve laid a place.', weapon: 'A sword is quick enough.', armour: 'Teeth don’t like mail.',
    hard: 'It won’t let go.', down: (n) => `${n} is somewhere underneath.`, deep: 'Yelp.', done: () => 'The last one has remembered something at home.',
    good: 'Quick enough', bad: 'The axe is still going up', safe: 'Teeth, meet mail', caught: 'Straight through the padding',
  },
  bear: {
    name: 'Bear', shows: 'A bear. You’ve woken it.', weapon: 'It takes an axe.', armour: 'Best not to be there. Wear a padded coat.',
    hard: 'Claws.', down: (n) => `One swipe. That was ${n}.`, deep: 'Now it’s properly awake.', done: () => 'It’s gone back to sleep. For good.',
    good: 'That’s an axe’s job', bad: 'The mace tickles it', safe: 'Under the paw', caught: 'Claws, through the rings',
  },
  skeletons: {
    name: 'Skeletons', shows: 'Three skeletons. Away supporters.', weapon: 'Bones want a mace.', armour: 'Old blunt swords. Mail will do.',
    hard: 'Right in the ribs. Somebody’s ribs.', down: (n) => `${n} is down. Polite applause.`, deep: 'Something important fell off.', done: () => 'That’s all of the bits.',
    good: 'Crunch', bad: 'Straight through the ribs. Nothing there', safe: 'Blunt', caught: 'It’s only a coat',
  },
  troll: {
    name: 'Troll', shows: 'A troll. Guild member.', weapon: 'Chop it. With an axe.', armour: 'It hugs. Wear plate.',
    hard: 'A hug.', down: (n) => `${n} has been put down. Hard.`, deep: 'It felt that. In a moment.', done: () => 'Timber.',
    good: 'Chopped', bad: 'It likes the mace', safe: 'It can’t squeeze plate', caught: 'Squeezed',
  },
  dragon: {
    name: 'Dragon', shows: 'A dragon. Small, and knows it.', weapon: 'A spear, from over there.', armour: 'Mail. Padding burns, and plate’s an oven.',
    hard: 'Well done. Both sides.', down: (n) => `${n} is lightly smoked.`, deep: 'It’s going to tell its mother.', done: () => 'It’s crying. It has gone to get somebody.',
    good: 'From a safe distance', bad: 'A sword’s too short for this', safe: 'Only singed', caught: 'Plate is an oven',
  },
  basilisk: {
    name: 'Basilisk', shows: 'A basilisk. Don’t look.', weapon: 'You can swing a mace with your eyes shut.', armour: 'Turn round fast. Nothing heavy.',
    hard: 'Peck.', down: (n) => `${n} looked.`, deep: 'It didn’t see that coming.', done: () => 'It’s seen itself in a puddle. Lovely statue.',
    good: 'Eyes shut, and swing', bad: 'You have to look, to aim', safe: 'Didn’t look', caught: 'Too slow to look away',
  },
  ghost: {
    name: 'Ghost', shows: 'A ghost. It’s late for a wedding.', weapon: 'A sword, upside down. It’s a cross now.', armour: 'Iron’s freezing. Wrap up warm.',
    hard: 'Cold hands.', down: (n) => `${n} has seen the seating plan.`, deep: 'It felt that. It’s been years.', done: () => 'It’s gone. It left a present.',
    good: 'Upside down, it’s a cross', bad: 'Straight through', safe: 'Warm as toast', caught: 'The cold gets into the rings',
  },
  goose: {
    name: 'The goose', shows: 'Oh no.', weapon: 'Keep it at the far end of a spear.', armour: 'Plate. It goes for the ankles.',
    hard: 'It has them by the ankle.', down: (n) => `${n} has met the goose.`, deep: 'It’s only made it angry.', done: () => 'It’s leaving. It won.',
    good: 'At arm’s length', bad: 'Nobody gets that close twice', safe: 'Bent its beak', caught: 'It has hold of a ring',
  },
};

export const LOOT_INFO: Readonly<Record<Loot, { name: string; about: string }>> = {
  coins: { name: 'Crowns', about: 'Just lying there.' },
  chest: { name: 'A chest', about: 'Better guarded.' },
  supper: { name: 'Supper', about: 'Still hot. Puts everybody right.' },
};
export const THING_INFO: Readonly<Record<Thing, { name: string; /** On a button, beside its picture. */ short: string; about: string; use: string; fails: string }>> = {
  net: { name: 'Net', short: 'Net', about: 'Holds boars, bears and anything with a beak.', use: 'Throw the net', fails: 'It went straight through the net.' },
  meat: { name: 'Raw meat', short: 'Meat', about: 'Some things would rather.', use: 'Throw the meat', fails: 'It isn’t hungry.' },
  torch: { name: 'Spare torch', short: 'Torch', about: 'Some things mind.', use: 'Light the torch', fails: 'It doesn’t mind fire at all.' },
  bread: { name: 'Stale bread', short: 'Bread', about: 'You never know.', use: 'Throw the bread', fails: 'It looked at the bread. It looked at them.' },
  bandages: { name: 'Bandages', short: 'Bandage', about: 'One lot. For the stairs.', use: 'Bandage', fails: '' },
};

/** What a choice did, in a few words. Null when it was only luck. */
export function whyText(foe: Foe, why: DelveWhy | null, hit: boolean, on: 'bite' | 'blow'): { text: string; good: boolean } | null {
  const f = FOE_INFO[foe];
  if (!why) return null;
  if (why === 'wind') return { text: 'Out of breath', good: false };
  if (on === 'blow') return hit ? { text: f.good, good: true } : { text: f.bad, good: false };
  return hit ? { text: f.caught, good: false } : { text: f.safe, good: true };
}

/** Short, because three of them have to fit along the bottom of a phone. */
export const ARM_NAME: Readonly<Record<PairWeapon, string>> = { sword: 'Sword', axe: 'Axe', spear: 'Spear', mace: 'Mace' }, COAT_NAME: Readonly<Record<PairArmour, string>> = { light: 'Coat', mail: 'Mail', plate: 'Plate' };

// ── Afterwards ───────────────────────────────────────────────────────────────
const HELD: Readonly<Record<PairWeapon, string>> = { sword: 'a sword', axe: 'an axe', spear: 'a spear', mace: 'a mace' }, COAT: Readonly<Record<PairArmour, string>> = { light: 'a padded coat', mail: 'mail', plate: 'plate' };
export const carried = (weapon: PairWeapon, armour: PairArmour): string => `${HELD[weapon]} and ${COAT[armour]}`;
/** One floor, in a line. */
export function floorLine(l: FloorLog, name: (id: string) => string): string {
  const it = FOE_INFO[l.door.foe].name.toLowerCase(), who = name(l.front), last = name(l.last);
  if (l.end === 'lost') return `${who} met the ${it.replace('the ', '')}. So did everybody else.`;
  if (l.end === 'bored') return l.down.length ? `${l.down.map(name).join(' and ')} went down. Then the ${it.replace('the ', '')} got bored.` : `The ${it.replace('the ', '')} got bored of ${who}.`;
  if (l.door.foe === 'goose' && l.answer?.is === 'use' && l.answer.thing === 'bread') return `${who} had bread.`;
  if (l.down.length) return `${l.down.map(name).join(' and ')} went down. ${last} finished it.`;
  if (l.last !== l.front) return `${who} started it. ${last} finished it.`;
  return l.hurt ? `${who} did it. It hurt.` : `${who} didn’t get a scratch, and has mentioned it.`;
}
/** Everybody's line at the end. */
export const ENDS = {
  home: 'Home', carried: 'Carried out',
  carriedAbout: 'By skeletons, quite gently. They kept the crowns.', carriedEmpty: 'By skeletons, quite gently. There were no crowns to keep.',
  black: 'Behind here the clapping stops.',
} as const;
export function story(t: Trip): string {
  const deep = t.log.length, down = t.party.filter((d) => d.health <= 0), up = t.party.filter((d) => d.health > 0);
  if (t.out === 'carried') return t.log.some((l) => l.crowns) ? ENDS.carriedAbout : ENDS.carriedEmpty;
  if (down.length === 2) return `${up[0]!.who.name} carried one of them. A skeleton did the other, and won’t hear of being paid.`;
  if (down.length === 1) return `${up[0]!.who.name} carried ${down[0]!.who.name}, and says ${down[0]!.who.name} is heavier than they look.`;
  if (deep === 1) return 'One floor. The skeletons had only just sat down.';
  return up.every((d) => d.health >= 10) ? 'All three walked out. Nobody will believe them.' : 'All three walked out. More or less.';
}
