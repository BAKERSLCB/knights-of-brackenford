// src/knights/delve/words.ts — what is written on the doors, what it turned out to mean, and how the trip gets told.
// Knights are they/them throughout. Clues are always true. The joke is never that somebody got hurt.
import { FITTING as F } from '../people/tuning';
import type { PairArmour, PairWeapon } from '../pairs';
import { DELVE_TUNING as T } from './tuning';
import type { Bell, BiteHow, BlowHow, DelveWhy, FloorLog, Foe, Loot, Thing, Trip } from './types';

/** The public board outside the hole. The shovel stays in the village until next winter. */
export const SHOVEL = {
  title: 'Golden shovel',
  table: 'Barrow Hill depth table',
  chalk: (house: string, floor: number) => `The goatherd chalks up a hill record. ${house}, floor ${floor}. All three home.`,
  won: (floor: number, tied: boolean) => `Floor ${floor}. We ${tied ? 'share' : 'won'} the golden shovel. The gardener has plans.`,
  rules: 'One trip a season. Bring all three home, carrying if need be. Deepest floor cleared wins.',
  home: 'All down, one left below or back from the doors? No score. Rescues never count.',
  skip: 'Ties share the shovel for a year. No season points. Skip for free. No scores? Back in the shed.',
  opens: (week: number) => `Your first chance is week ${week}.`,
  empty: 'No scores yet',
  shed: 'In the shed',
  nobody: 'Nobody went down',
  lost: 'No party scored',
  noTrip: 'Stayed home',
  pending: 'No trip yet',
  under: 'Down the hole',
  yours: 'Yours',
  wonLast: 'Last winter',
  lead: (floor: number, tied: boolean) => tied ? `Tied on floor ${floor}` : `Floor ${floor} leads`,
  first: 'Awarded in winter',
  blank: 'No entry',
  from: (week: number) => `The book starts in week ${week}. Earlier trips are blank.`,
  floor: (floor: number) => `Floor ${floor}`,
  book: (season: number) => `Season ${season}`,
  week: (week: number) => `Week ${week}`,
  best: (name: string, floor: number, season: number) => `Hill record · ${name}, floor ${floor} in season ${season}.`,
  clock: (week: number) => `Until the end of week ${week}`,
  holds: (names: string, floor: number, shared: boolean) => `${names} ${shared ? 'share' : 'holds'} it · floor ${floor}`,
  noScore: { carried: 'All down', back: 'Turned back', left: 'One left below' },
  noMark: (floor: number) => `Floor ${floor} · No score`,
  result: (floor: number, what: 'record' | 'lead' | 'tie' | 'home') => `Floor ${floor} · ${{ record: 'New hill record!', lead: 'In front!', tie: 'Joint lead!', home: 'On the board' }[what]}`,
  return: 'Back to packing',
  ending: 'Back to the party',
} as const;

export interface Tell { id: string; text: string; /** What it could be. Never more than two. */ of: readonly Foe[] }
const tells = (foe: Foe, ...all: string[]): Tell[] => all.map((text, i) => ({ id: `${foe}.${i + 1}`, text, of: [foe] }));
export const TELLS: readonly Tell[] = [
  ...tells('boar', 'Snorting, and a run-up.', 'Tusks through the door.', 'Acorns. A private stash.'),
  ...tells('wolves', 'Howling. In three parts.', 'A fleece. No sheep.', 'Three noses. Sniffing.'),
  ...tells('bear', 'The floor snores too.', 'Honey on the handle.', '“Do not wake until spring.”'),
  ...tells('skeletons', 'Terrible drumming.', 'A rattle in step with you.', 'A loose hand holds it shut.'),
  ...tells('troll', '“Toll: one goat.”', 'One very large sock, drying.', '“Who’s on my bridge?”'),
  ...tells('dragon', 'It smells of toast.', 'A red-hot handle.', 'Soot up to your knees.'),
  ...tells('basilisk', 'A startled statue.', 'Mirrors face the wall.', 'A statue. Mid-sprint.'),
  ...tells('ghost', 'A wedding march, very slowly.', 'Cold breath. No mouth.', 'Feet through a shut door.'),
  ...tells('goose', 'Even the troll turns back.', 'Stale crumbs, in a neat line.', 'Spotless. No laughing.'),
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
  /** How it goes when the right thing or the wrong thing did it: what they swung, and then what they had on. Two of each, so that nothing is said twice in a row. */
  good: Two; bad: Two; safe: Two; caught: Two;
  /** It missed, and then they did. Rare, and never the same. */
  miss: Two; whiff: Two;
  /** It goes through its own furniture, and something comes off it. */
  crash: string; off: string;
}
type Two = readonly [string, string];
export const FOE_INFO: Readonly<Record<Foe, FoeInfo>> = {
  boar: {
    name: 'Boar', shows: 'A boar. It has been waiting.', weapon: 'It runs on to a spear.', armour: 'Wear something you can jump in.',
    hard: 'Tusk.', down: (n) => `${n} goes up. ${n} comes down.`, deep: 'Bacon.', done: () => 'Over it goes.',
    good: ['Straight on to the spear', 'It did that itself'], bad: ['The sword doesn’t reach', 'Still doesn’t reach'],
    safe: ['Not there any more', 'Hopped it'], caught: ['Can’t jump in mail', 'Too heavy to hop'],
    miss: ['Straight past', 'It has bitten the floor'], whiff: ['Hit an acorn. Good shot', 'It had moved'],
    crash: 'There go the acorns.', off: 'That’s a tusk.',
  },
  wolves: {
    name: 'Wolves', shows: 'Three wolves. They’ve laid a place.', weapon: 'A sword is quick enough. A spear isn’t.', armour: 'Teeth don’t like mail.',
    hard: 'It won’t let go.', down: (n) => `${n} is somewhere underneath.`, deep: 'Yelp.', done: () => 'The last one has remembered something at home.',
    good: ['Quick enough', 'Quicker than that one'], bad: ['It’s inside the spear', 'Too much spear'],
    safe: ['Teeth, meet mail', 'That was a tooth'], caught: ['Straight through the padding', 'It has the stuffing'],
    miss: ['It bit the other wolf', 'It bit its own tail'], whiff: ['Cut the tablecloth', 'Wrong wolf'],
    crash: 'There goes the good china.', off: 'An ear. Not one of ours.',
  },
  bear: {
    name: 'Bear', shows: 'A bear. You’ve woken it.', weapon: 'It takes an axe. A sword only tickles.', armour: 'Best not to be there. Wear a padded coat.',
    hard: 'Claws.', down: (n) => `One swipe. That was ${n}.`, deep: 'Now it’s properly awake.', done: () => 'It’s gone back to sleep. For good.',
    good: ['That’s an axe’s job', 'Like chopping wood'], bad: ['The sword tickles it', 'It’s scratching the place'],
    safe: ['Under the paw', 'Not where it swiped'], caught: ['Claws, through the rings', 'Claws like mail'],
    miss: ['It has swatted a moth', 'It hit the wall. Poor wall'], whiff: ['Chopped the rug', 'It sat down, just in time'],
    crash: 'That was the honey.', off: 'It’s an ear short.',
  },
  skeletons: {
    name: 'Skeletons', shows: 'Three skeletons. Away supporters.', weapon: 'Bones want a mace.', armour: 'Old blunt swords. Mail will do.',
    hard: 'Right in the ribs. Somebody’s ribs.', down: (n) => `${n} is down. Polite applause.`, deep: 'Something important fell off.', done: () => 'That’s all of the bits.',
    good: ['Crunch', 'It’s a jigsaw now'], bad: ['Straight through the ribs', 'Nothing in there to stab'],
    safe: ['Blunt', 'It has bent its sword'], caught: ['It’s only a coat', 'Rust, through the padding'],
    miss: ['It hit the other skeleton', 'It hit its own foot'], whiff: ['It came apart first', 'Through the gap'],
    crash: 'That was somebody’s coffin.', off: 'It’s put its arm down somewhere.',
  },
  troll: {
    name: 'Troll', shows: 'A troll. Guild member.', weapon: 'Chop it. With an axe.', armour: 'It hugs. Wear plate.',
    hard: 'A hug.', down: (n) => `${n} has been put down. Hard.`, deep: 'It felt that. In a moment.', done: () => 'Timber.',
    good: ['Chopped', 'Same place again'], bad: ['It likes the mace', 'It thinks that’s a massage'],
    safe: ['It can’t squeeze plate', 'That hurt its hands'], caught: ['Squeezed', 'Hugged'],
    miss: ['It has hugged itself', 'It forgot what it was doing'], whiff: ['Hit the toll sign', 'Missed. A whole troll'],
    crash: 'There goes the sock.', off: 'The arm’s off. It’ll grow another.',
  },
  dragon: {
    name: 'Dragon', shows: 'A dragon. Small, and knows it.', weapon: 'A spear, from over there.', armour: 'Mail. Padding burns, and plate’s an oven.',
    hard: 'Well done. Both sides.', down: (n) => `${n} is lightly smoked.`, deep: 'It’s going to tell its mother.', done: () => 'It’s crying. It has gone to get somebody.',
    good: ['From a safe distance', 'Long spear. Short dragon'], bad: ['A mace is too short for this', 'Too close. Too warm'],
    safe: ['Only singed', 'Warm. That’s all'], caught: ['Plate is an oven', 'Hot in there'],
    miss: ['It sneezed', 'It has lit a candle'], whiff: ['Hit the gold. Worth it', 'It was shorter than that'],
    crash: 'Loose change everywhere.', off: 'That’s the end of its tail.',
  },
  basilisk: {
    name: 'Basilisk', shows: 'A basilisk. Don’t look.', weapon: 'You can swing a mace with your eyes shut.', armour: 'Turn round fast. Nothing heavy.',
    hard: 'Peck.', down: (n) => `${n} looked.`, deep: 'It didn’t see that coming.', done: () => 'It’s seen itself in a puddle. Lovely statue.',
    good: ['Eyes shut, and swing', 'Didn’t look. Didn’t miss'], bad: ['You have to look, to aim', 'Can’t aim at the floor'],
    safe: ['Didn’t look', 'Looked at the ceiling'], caught: ['Too slow to look away', 'Plate doesn’t turn round'],
    miss: ['It’s staring at a statue', 'It pecked a statue'], whiff: ['Hit a statue. Sorry, sir', 'Eyes a bit too shut'],
    crash: 'That was somebody’s uncle.', off: 'There goes its comb.',
  },
  ghost: {
    name: 'Ghost', shows: 'A ghost. It’s late for a wedding.', weapon: 'A sword, upside down. It’s a cross now.', armour: 'Iron’s freezing. Wrap up warm.',
    hard: 'Cold hands.', down: (n) => `${n} has seen the seating plan.`, deep: 'It felt that. It’s been years.', done: () => 'It’s gone. It left a present.',
    good: ['Upside down, it’s a cross', 'It minds that'], bad: ['Straight through', 'Through it. Twice'],
    safe: ['Warm as toast', 'Good thick coat'], caught: ['The cold gets into the rings', 'Mail’s freezing'],
    miss: ['It had the wrong person', 'It went through the wall'], whiff: ['Hit the seating plan', 'It isn’t all there'],
    crash: 'There goes the cake.', off: 'Its hat’s off. It’s bald.',
  },
  goose: {
    name: 'The goose', shows: 'Oh no.', weapon: 'Keep it at the far end of a spear.', armour: 'Plate. It goes for the ankles.',
    hard: 'It has them by the ankle.', down: (n) => `${n} has met the goose.`, deep: 'It’s only made it angry.', done: () => 'It’s leaving. It won.',
    good: ['At arm’s length', 'Kept it over there'], bad: ['It’s inside the axe', 'It’s behind them now'],
    safe: ['Bent its beak', 'That made it crosser'], caught: ['It has hold of a ring', 'It won’t let go of the ring'],
    miss: ['It was only warning them', 'It bit the air. The air lost'], whiff: ['Nobody’s that quick', 'It just looked at them'],
    crash: 'It’s cross about the cushion.', off: 'One feather. It noticed.',
  },
};

/** The goatherd, at the top of the hole. They have lost a few. */
export const TIPS: Readonly<Partial<Record<Foe, { weapon: string; armour: string }>>> = {
  skeletons: { weapon: 'Skeletons. Nothing in there to stab. Take a mace.', armour: 'Skeletons. All their swords are blunt. Mail will do.' },
  troll: { weapon: 'That’s a troll. It had my goat. Take an axe.', armour: 'That’s a troll. It hugs. Wear plate.' },
  dragon: { weapon: 'A dragon. Only a small one. Take a spear.', armour: 'A dragon. Plate’s an oven. Wear mail.' },
  basilisk: { weapon: 'That’s the basilisk. Shut your eyes and swing a mace.', armour: 'That’s the basilisk. Look away fast. Padded coat.' },
  ghost: { weapon: 'A ghost. Hold a sword upside down. It’s a cross.', armour: 'A ghost. Iron freezes. Wear the padded coat.' },
  goose: { weapon: 'We don’t talk about that one. Take a spear.', armour: 'It goes for the ankles. Wear plate.' },
};

export const LOOT_INFO: Readonly<Record<Loot, { name: string; about: string }>> = {
  coins: { name: 'Crowns', about: 'Just lying there.' },
  chest: { name: 'A chest', about: 'Better guarded.' },
  supper: { name: 'Supper', about: 'Still hot. Puts everybody right.' },
};
export const THING_INFO: Readonly<Record<Thing, { name: string; /** On a button, beside its picture. */ short: string; about: string; use: string; /** The wrong one still has to be looked at. */ fails: string }>> = {
  net: { name: 'Net', short: 'Net', about: 'Holds boars, and anything with a beak.', use: 'Throw the net', fails: 'It’s wearing the net. It doesn’t mind.' },
  meat: { name: 'Raw meat', short: 'Meat', about: 'Bears stop for it. So do bigger things.', use: 'Throw the meat', fails: 'It sniffed the meat. It isn’t hungry.' },
  torch: { name: 'Spare torch', short: 'Torch', about: 'Wolves hate it. So do ghosts.', use: 'Light the torch', fails: 'It looked at the torch. It’s seen one.' },
  bread: { name: 'Stale bread', short: 'Bread', about: 'You never know.', use: 'Throw the bread', fails: 'It looked at the bread. It looked at them.' },
  bandages: { name: 'Bandages', short: 'Bandage', about: 'One lot. For the stairs.', use: 'Bandage', fails: '' },
};
/** The bell is visible even when the room is a mystery. A tool quiets it without being spent. */
export const DOOR_WORDS = {
  quiet: 'Quiet',
  alarm: 'Fiercer',
  rings: 'Rings!',
  rang: 'They heard the bell!',
  heavy: `${T.bell.lift}+ ♥ or fiercer`,
  lift: `The leader needs ${T.bell.lift} health to lift the bell. Otherwise the fight is harder.`,
  tool: (bell: Exclude<Bell, 'lift'>, loud: boolean): string => loud ? `No ${bell} · Fiercer` : `${bell === 'spear' ? ARM_NAME.spear : THING_INFO[bell].short + ' kept'} · Easier`,
  muffled: (bell: Exclude<Bell, 'lift'>): string => bell === 'spear' ? 'A spear reaches the bell. An easier fight.' : bell === 'net' ? 'Muffle the bell for an easier fight. Keep the net.' : 'Dodge the wire for an easier fight. Keep the torch.',
  noTool: (bell: Exclude<Bell, 'lift'>): string => `No ${bell}. The bell makes the fight harder.`,
  missing: (name: string): string => `No ${name.toLowerCase()}`,
  supper: `Supper +${T.supper.health}`,
  guarded: 'Guarded',
} as const;
/** What each thing you can say costs, on its button. */
export const PRICES = {
  finish: { name: 'Finish it', price: (n: string): string => `Or ${n}’s down` },
  hold: { name: 'Hold', price: 'Blow for blow' },
  swap: { name: (n: string): string => `${n} in`, price: 'Bitten first' },
  use: { price: 'The only one' },
} as const;

/** What happened, over whoever it happened to, in a few words, and whether that is good news. A choice that decided it comes first. `n` is
 *  how many times that has been said already. */
export function sayBite(foe: Foe, { how, because }: { how: BiteHow; because: DelveWhy | null }, n: (key: string) => number): { text: string; good: boolean | null } {
  const f = FOE_INFO[foe], pick = (key: string, all: readonly string[]): string => all[n(key) % all.length]!;
  if (how === 'miss') return { text: pick('miss', f.miss), good: true };
  if (because === 'shield') return { text: pick('shield', ['Off the shield', 'It bit the shield']), good: true };
  const caught = how === 'maul' || how === 'bite', key = caught ? 'caught' : 'safe';
  // Twice is enough to have learnt it.
  if (because === 'armour' && n(key) < 2) return { text: pick(key, f[key]), good: !caught };
  if (because === 'wind') return { text: pick('puffed', ['Out of breath', 'Too tired to duck']), good: false };
  return { maul: { text: pick('maul', ['That went in', 'Got them properly']), good: false }, bite: { text: pick('bite', ['Got them', 'Got them again', 'And again']), good: false }, scrape: { text: pick('scrape', ['Only a scratch', 'Just the sleeve', 'Grazed']), good: null }, shove: { text: pick('shoved', ['Winded', 'Flattened. Nearly']), good: false }, clang: { text: pick('clang', ['Clang', 'Clonk', 'Dong']), good: true }, dodge: { text: pick('dodge', ['Not there', 'Nor there']), good: true } }[how];
}
export function sayBlow(foe: Foe, { how, because }: { how: BlowHow; because: DelveWhy | null }, n: (key: string) => number): { text: string; good: boolean | null } {
  const f = FOE_INFO[foe], pick = (key: string, all: readonly string[]): string => all[n(key) % all.length]!, lands = how === 'deep' || how === 'cut';
  if (how === 'miss') return { text: pick('whiff', f.whiff), good: false };
  if (because === 'weapon' && n(lands ? 'good' : 'bad') < 2) return lands ? { text: pick('good', f.good), good: true } : { text: pick('bad', f.bad), good: false };
  if (because === 'run') return { text: 'At a run', good: true };
  if (because === 'held' && lands) return { text: pick('held', ['While it’s busy', 'And a free one', 'It’s still busy']), good: true };
  if (because === 'wind') return { text: pick('puffed', ['Out of breath', 'Arms like string']), good: false };
  return { deep: { text: pick('deep', ['Right in it', 'That told']), good: true }, cut: { text: pick('cut', ['Good one', 'It felt that', 'And another']), good: true }, glance: { text: pick('glance', ['Only nicked it', 'The flat of it', 'Off the edge']), good: null }, shove: { text: pick('shove', ['Shouldered it', 'Boot']), good: true } }[how];
}
export const RUSH = { last: 'That’s long enough. Everything, once.', goes: (n: string): string => `${n} goes for it.` } as const;

/** Short, because three of them have to fit along the bottom of a phone. */
export const ARM_NAME: Readonly<Record<PairWeapon, string>> = { sword: 'Sword', axe: 'Axe', spear: 'Spear', mace: 'Mace' }, COAT_NAME: Readonly<Record<PairArmour, string>> = { light: 'Coat', mail: 'Mail', plate: 'Plate' };

// ── Afterwards ───────────────────────────────────────────────────────────────
const HELD: Readonly<Record<PairWeapon, string>> = { sword: 'a sword', axe: 'an axe', spear: 'a spear', mace: 'a mace' }, COAT: Readonly<Record<PairArmour, string>> = { light: 'a padded coat', mail: 'mail', plate: 'plate' };
export const carried = (weapon: PairWeapon, armour: PairArmour): string => `${HELD[weapon]} and ${COAT[armour]}`;
/** One floor, in a line. */
export function floorLine(l: FloorLog, name: (id: string) => string): string {
  const it = FOE_INFO[l.door.foe].name.toLowerCase(), who = name(l.front), last = name(l.last);
  if (l.end === 'lost') return `${who} met the ${it.replace('the ', '')}. So did everybody else.`;
  if (l.door.foe === 'goose' && l.answer?.is === 'use' && l.answer.thing === 'bread') return `${who} had bread.`;
  if (l.rushed) return l.down.length ? `${l.down.map(name).join(' and ')} went down. ${last} won the last rush.` : `Flat out, once. ${last} got up.`;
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
/** Somebody left down there, or being carried home instead. The only words in the game that come before somebody could die, so they are plain. */
export const LEAVE = {
  /** On the way past the Black Door, every time: what is carried home from below it is halved (DELVE_TUNING.carry). */
  costs: 'Carrying costs half of it',
  crowns: (n: number): string => (n ? `${n} crown${n === 1 ? '' : 's'}` : 'No crowns'),
  home: (n: string): string => `Home, carrying ${n}`, two: 'two',
  leave: (n: string): string => `Leave ${n}`, carry: (n: string): string => `Carry ${n}`, ask: (n: string): string => `Leave ${n} down here?`,
  blocked: 'The way is blocked until ', week: (n: number): string => `week ${n}`, after: '. Fetch them that week, or they die.', last: 'They’ll miss the Grand Tourney.',
  fetch: (week: number): string => `Fetch them in week ${week}`, where: (floor: number, foe: Foe): string => `Floor ${floor}, with the ${FOE_INFO[foe].name.toLowerCase().replace('the ', '')}`,
} as const;
/** Going back for them. Whoever it is does most of the talking, because they have had nobody to talk to. */
export const FETCH = {
  still: (foe: Foe): string => `It’s still the ${FOE_INFO[foe].name.toLowerCase().replace('the ', '')}!`, here: (foe: Foe): string => `${FOE_INFO[foe].name}!`,
  go: (n: string): string => `Go and get ${n}`, when: 'This week only', way: (floor: number): string => `Straight down to floor ${floor}. No crowns.`, nobody: 'Nobody',
  behind: (n: string): string => `${n} is behind both`, near: (n: string): string => `${n} is on the next floor`, far: (n: string, floors: number): string => `${floors} floors to ${n}`, hands: 'Two to carry. No further',
  up: (n: string): string => `${n} gets up`, upPrice: 'It forgot them', upLine: (n: string): string => `${n} gets up.`, home: (n: string): string => `Home, with ${n}`, without: (n: string): string => `Home, without ${n}`, kept: '“What kept you?”', down: (n: string): string => `${n} is still down there.`, again: 'Go again',
  stands: 'Nobody can stand. The skeletons will bring them.',
} as const;
export function story(t: Trip): string {
  if (t.fetch) return fetchStory(t, t.fetch.who.name);
  const deep = t.log.length, down = t.party.filter((d) => d.health <= 0), up = t.party.filter((d) => d.health > 0);
  if (t.left) return t.out === 'carried' ? 'The skeletons carried the other two out.' : down.length ? `${up[0]!.who.name} carried ${down[0]!.who.name} home.` : `${up.map((d) => d.who.name).join(' and ')} walked out.`;
  if (t.out === 'carried') return t.log.some((l) => l.crowns) ? ENDS.carriedAbout : ENDS.carriedEmpty;
  if (down.length === 2) return `${up[0]!.who.name} carried one of them. A skeleton did the other, and won’t hear of being paid.`;
  if (down.length === 1) return `${up[0]!.who.name} carried ${down[0]!.who.name}, and says ${down[0]!.who.name} is heavier than they look.`;
  if (deep === 1) return 'One floor. The skeletons had only just sat down.';
  return up.every((d) => d.health >= 10) ? 'All three walked out. Nobody will believe them.' : 'All three walked out. More or less.';
}

/** How going back for somebody went. If it didn't work it is said flat, because they are still down there. */
function fetchStory(t: Trip, name: string): string {
  const got = t.out === 'home' && t.party.some((d) => d.who.id === t.fetch!.who.id), down = t.party.filter((d) => d.health <= 0).map((d) => d.who.name);
  if (!got) return t.out === 'carried' ? `The skeletons carried everybody else out. ${FETCH.down(name)}` : FETCH.down(name);
  if (t.log[t.log.length - 1]?.last === t.fetch!.who.id) return `${name} finished it, and has mentioned it twice.`;
  return down.length ? `${down.length > 2 ? `${down.slice(0, -1).join(', ')} and ${down[down.length - 1]}` : down.join(' and ')} had to be carried.` : `${name} says it was quite quiet, mostly.`;
}

// ── In the house ─────────────────────────────────────────────────────────────
/** Why the hole is shut to you, first that is true. */
export const WHY_NOT = {
  season: 'Shut until next season. They’re tidying up.', /** The same, in a season somebody didn't come back up. */ quiet: 'Shut until next season.', barn: 'Not while somebody else has the keep.', away: 'Open on a week at home.', running: 'Finish the joust first.', few: 'It takes three who can stand.',
  early: 'Nobody has found it yet.', under: 'Three of yours are down there already.', somebody: (n: string): string => `Not with ${n} down there.`, down: (n: string): string => `Not with ${n} down the hole.`, blocked: (week: number): string => `Blocked until week ${week}.`, alone: 'It takes somebody who can stand.', gear: 'Somebody has moved that. Pack again.',
} as const;
/** What the books say, and why anybody got better or was hurt. */
export const BOOKS = {
  open: 'Barrow Hill is open', under: 'Three of yours are down the hole', errand: 'Down the hole', at: 'Barrow Hill', training: 'Barrow Hill', hurt: 'under Barrow Hill',
  home: (floor: number): string => `Barrow Hill: home from floor ${floor}`, carried: 'Barrow Hill: carried out', back: 'Barrow Hill: home without the crowns',
  left: (n: string, week: number): string => `${n} was left under Barrow Hill. The way opens in week ${week}.`,
  fetched: (n: string): string => `${n} is back from under Barrow Hill`, notYet: (n: string): string => `Barrow Hill: home without ${n}`,
  broughtUp: (n: string): string => `Nobody could stand, so the skeletons brought ${n} up`, lost: (n: string): string => `${n} did not come back up`,
  still: (n: string): string => `${n} is still down the hole`,
} as const;
const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'] as const;
/** For somebody who didn't come back up. Told plainly: who they were, never how it went, and nothing that is a joke about it. */
export const REMEMBERED = {
  won: { 'won:grand': 'Won the Grand Tourney.', 'won:quarterday': 'Won at Quarter-Day.', 'won:lists': 'Won a stage of the tour.' },
  jousts: (n: number): string => (n === 1 ? 'Won a joust.' : `Won ${n} jousts.`),
  anybody: 'Never once left a gate open.',
  /** By trait: something they did, any week, that somebody would smile at. Left out where the only true line is about falling, sleep, luck running out, getting lost or what lives down there. */
  traits: {
    'iron-seat': 'Taught half the village to ride.', 'loose-stirrups': 'Always thanked the horse, even from the mud.', 'takes-notes': 'Wrote everything down, and lent out the notes.', perfectionist: 'Folded the flags properly. Nobody else does.',
    'crowd-darling': 'Waved at everybody, and knew most of their names.', 'show-off': 'Bowed to the cook every single night.', 'no-fuss': 'Used the kitchen door, so as to thank the cook.', 'carrot-pockets': 'The horses always knew which pocket.', 'hay-fever': 'Sneezed all spring, and still picked the flowers.',
    'cool-head': 'Hummed while everybody else was shouting.', 'thick-skull': 'Never once ducked for the kitchen beam.', 'team-player': 'Always cheered loudest for somebody else.', 'lone-wolf': 'Ate lunch alone, and saved half of it for the dog.', 'mother-hen': 'Saw to it that everybody had a scarf.',
    'eagle-eye': 'Always saw who took the last pie. Never said.', 'barn-door': 'Aimed at the barn every day, and never once hit it.', 'giant-killer': 'Kept a box to stand on, and lent it to the children.', 'flat-track': 'Knew every squire by name.', hothead: 'First to shout, and first to say sorry.', 'poor-loser': 'Hated losing at chess, and always asked for another game.',
    sunny: 'Whistled one tune every morning, and meant it.', 'dragon-manners': 'Said good morning to everything, dragons included.', 'silver-tongue': 'Spoke at every wedding in the village.', 'foot-in-mouth': 'Said what everybody else was only thinking.', 'works-for-pie': 'Always cut the pie, and always took the small piece.', 'expensive-tastes': 'Lent out the velvet cloak, and never asked for it back.',
    'fast-starter': 'First to breakfast every day, and put the kettle on.', 'slow-burner': 'Always the last to leave the table, and did the plates.', 'old-campaigner': 'Knew a song for every road, and most of the words.', homebody: 'Kept a chair by the fire, and gave it to anybody who asked.', polishes: 'Polished everybody’s boots, not only their own.', rusty: 'Never once shut a gate.',
    'healing-hands': 'Sat up with anybody who was ill.',
  } as Readonly<Record<string, string>>,
  seasons: (n: number): string => (n === 1 ? 'One season with the house.' : `${COUNT[n] ?? n} seasons with the house.`),
  /** The one fact there is. */
  nobody: 'Nobody went back for them.', tried: 'The house went back for them, and could not get to them.', on: 'Go on', heading: 'Not forgotten',
} as const;
/** The page a house plays it from. */
export const PAGE = {
  title: 'Barrow Hill', down: 'Down we go', once: 'Once a season', lastChance: 'The Grand Tourney is next week', empty: 'Nobody would be at home',
  won: (n: number): string => (n ? `Home, with ${n} crowns` : 'Home, with nothing'), back: 'Home, without the crowns', deepest: 'Deepest yet', renown: (n: number): string => `${n} renown`,
  record: (floor: number, names: string, season: number): string => `Deepest: floor ${floor}. ${names}, season ${season}.`, nobody: 'Nobody from here has walked out of it yet.', notes: 'What you know',
} as const;

/** Nothing about the cost is left to the picture. */
export const HAND = {
  glint: 'Look in the wall', back: 'Back to the stairs',
  certain: (what: string) => `${what}. Yours even if they’re carried out.`,
  ask: { crown: 'There is a crown in the wall.', rings: 'There are eleven rings in the wall.', cat: 'There is a cat in the wall. It has opinions.' },
  prize: { crown: 'a crown', rings: 'eleven rings', cat: 'a cat' },
  treasure: { crown: 'The Barrow King’s crown', rings: 'The Barrow King’s rings', cat: 'The Barrow King’s cat' },
  book: (name: string, what: 'crown' | 'rings' | 'cat') => `${name} brought home the Barrow King’s ${what}.`,
  pays: ({ crowns, renown }: { crowns: number; renown: number }) => `${crowns ? `${crowns} crowns · ` : ''}${renown} renown`,
  leave: 'Leave it', reach: 'Reach in. It will cost the hand, for good.',
  cost: (name: string, hp: number, left: number) => `${name} · −${hp} health · ${left} left`,
  after: (name: string) => `“Worth it,” says ${name}. They sit down.`,
  needs: (name: string) => `${name} needs something on the end`, fallback: 'The smith will fit a hook for good.',
  smith: 'What goes on the end?', keep: 'For good.', training: 'Nothing frightens them now.',
  choice: { hook: 'A hook', iron: 'An iron hand', ladle: 'A ladle' },
  choose: 'Try one on', fit: { hook: 'Fit the hook', iron: 'Fit the iron hand', ladle: 'Fit the ladle' },
  soon: 'Next week it’ll be a hook.',
  changes: (loyalty: number, xp: number) => `Defence −${-F.defense} · Piety +${F.piety} · Loyalty +${loyalty}${xp ? ` · +${xp}\u00a0XP` : ''}`,
  good: {
    hook: 'One fall a joust becomes a shield crack.',
    iron: `+${F.iron.strength} strength on foot and down the hole.`,
    ladle: `Soup. +${F.ladle.soup} rest every week for all at home.`,
  },
  bad: {
    hook: `−${-F.hook.speed} joust speed · −${-F.hook.archery} archery`,
    iron: `−${-F.iron.speed} speed in both.`,
    ladle: `−${-F.ladle.strength} strength everywhere.`,
  },
  fitted: (name: string) => `${name} is ready.`,
} as const;
