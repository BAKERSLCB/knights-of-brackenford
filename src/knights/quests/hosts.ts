// src/knights/quests/hosts.ts — the quests nobody at home ever hears about: two in the country round each of the seven neighbours, for
// whoever is in tents there between two stages. Written to the rules in content.ts, with their numbers in tuning.ts beside the rest.
import type { NeighbourId } from '../neighbours';
import type { QuestText } from './content';

export const HOST_QUESTS = {
  // ── Lady Ottoline Marrowfat ──────────────────────────────────────────────
  soupLadle: {
    kind: 'search', source: 'villager', title: 'The great ladle',
    pitch: 'The great ladle has gone from the great kitchen, and there is soup for four hundred with no way out of the pot.',
    why: { speed: 'It is six feet long, and whoever has it is running.', piety: 'Cooks only tell the truth to a face they trust.' },
    success: '{party} followed the drips across three fields and found the ladle in use as a sledge. The children gave it back. Lady Marrowfat made a speech, and then everybody a bowl.',
    failure: '{party} followed the drips across three fields and into a beehive. The ladle turned up by itself, behind the door. There was soup for the swelling.',
  },
  soupLeeks: {
    kind: 'monster', source: 'villager', title: 'Something in the leeks',
    pitch: 'Something is eating the prize leeks from underneath. It leaves the tops standing, so that nobody will notice.',
    why: { strength: 'You pull at one end and it pulls at the other.', defense: 'It comes up without knocking.' },
    success: '{party} pulled up the last leek with a badger the size of a pony on the end of it. It has been given a field of its own, and a bib.',
    failure: '{party} pulled up the last leek, and the badger pulled harder. They came back out of a different hole, and not as clean.',
  },
  // ── Lord Hubert Grubb ────────────────────────────────────────────────────
  hedgeMaze: {
    kind: 'search', source: 'event', title: 'Lost in the hedge',
    pitch: 'Lord Grubb has grown a maze so good that eleven guests and a cellist are still in it. You can hear the cello at night.',
    why: { speed: 'It grows. Quite quickly, in places.', archery: 'An arrow with string on it finds its own way back.' },
    success: '{party} went in with a ball of string and came out with ten guests, a cellist, and somebody who had been in there since the last party. Lord Grubb counted the hedge afterwards.',
    failure: '{party} went in with a ball of string, and the hedge kept the string. They were pulled out backwards by the ankles. The cellist plays on.',
  },
  hedgeWar: {
    kind: 'monster', source: 'villager', title: 'The topiary is moving',
    pitch: 'The clipped bear on the east lawn used to face north. It doesn’t now, and it is nearer the house.',
    why: { melee: 'You will want shears, and to keep hold of them.', archery: 'It is easier to be brave from here.' },
    success: '{party} sat up all night with shears and found three gardeners inside it, moving it for a bet. It is a very small bear now. The gardeners paid the bet over, to be left alone.',
    failure: '{party} sat up all night with shears. Whatever was inside the bear had bigger ones. They came back scratched, with very neat hair.',
  },
  // ── Lady Prudence Catchpole ──────────────────────────────────────────────
  cowsBess: {
    kind: 'search', source: 'villager', title: 'Bess has gone up a tower',
    pitch: 'Lady Catchpole’s best cow has climbed ninety steps to the top of the old tower. Cows go up. Cows do not go down.',
    why: { strength: 'She has to come down one way or the other.', piety: 'She is upset, and she can tell if you are.' },
    success: '{party} walked her down backwards, one hoof at a time, singing. Lady Catchpole wept on everybody. No horse, she says, would have thought of going up.',
    failure: '{party} got her as far as the forty-first step, where she sat down on them. She came down by herself at milking time.',
  },
  cowsRace: {
    kind: 'court', source: 'event', title: 'The hundred yards, for cows',
    pitch: 'Lady Catchpole wants to prove cows are faster than horses, and she needs a rider. There is a saddle. The cow hasn’t seen it yet.',
    why: { speed: 'Somebody has to be, and it won’t be the cow.', defense: 'She stops without telling anybody.' },
    success: '{party} won by a nose, and it was a big wet one. The horse’s owner has asked to see the rules. There are no rules. Lady Catchpole is having it painted.',
    failure: '{party} led for ninety yards, and then the cow saw a buttercup. They carried on for a while without her.',
  },
  // ── Lord Fabian Lull ─────────────────────────────────────────────────────
  noonCockerel: {
    kind: 'search', source: 'event', title: 'The cockerel at dawn',
    pitch: 'There is a new cockerel somewhere near Lord Lull’s window. He would like it found, thanked, and moved to the next county.',
    why: { speed: 'It is a small bird with a great deal of energy.', archery: 'A net, please. He is not a monster.' },
    success: '{party} caught it in the weathercock’s own seat, a yard above the bed. It has a new home with some monks who were up already. Lord Lull sent his thanks at half past two.',
    failure: '{party} chased it along the roof at dawn, in armour, and through the roof soon after. Lord Lull met them on the way down. He hadn’t had breakfast.',
  },
  noonBed: {
    kind: 'court', source: 'event', title: 'Somebody to guard a nap',
    pitch: 'Lord Lull means to sleep through the whole of market day for a bet. He needs a knight on the door, and quiet shoes.',
    why: { defense: 'They will all want to come in and see.', piety: 'You have to say “shh” to a bishop.' },
    success: '{party} kept out two fiddlers, a bishop and a goose, without raising their voice once. He slept until Thursday. He says it was some of his best work.',
    failure: '{party} kept out two fiddlers and a bishop. The goose came through the window. There was a scene, most of it on the stairs.',
  },
  // ── Lady Wilhelmina Strake ───────────────────────────────────────────────
  billsLedger: {
    kind: 'search', source: 'event', title: 'A missing page',
    pitch: 'Page 212 has gone from Lady Strake’s ledger. Without it there is a duck nobody has paid for, and she isn’t sleeping.',
    why: { piety: 'You have to read the other nine hundred, and stay kind.', speed: 'There is a wind, and it was seen going east.' },
    success: '{party} ran it down on a washing line two villages east, between a sheet and a vest. The duck has been paid for. Lady Strake shook hands, and made a note of it.',
    failure: '{party} chased a page across a weir, and it turned out to be about cheese. They came back soaked, and with a bill for the cheese.',
  },
  billsBridge: {
    kind: 'monster', source: 'villager', title: 'The troll who gives receipts',
    pitch: 'The troll under Strake bridge has always charged a penny. Now it wants it in writing, three times over, and the queue reaches the church.',
    why: { melee: 'It has a stamp, and it uses it on people.', strength: 'The queue is behind you, and it is leaning.' },
    success: '{party} filled in all three forms wrong, on purpose, until the troll sat down and cried. It works for Lady Strake now. They are very happy.',
    failure: '{party} got as far as the second form. The troll stamped it, and then them. You can still read it, if they turn round.',
  },
  // ── Lord Barnaby Oddwick ─────────────────────────────────────────────────
  moonFog: {
    kind: 'monster', source: 'villager', title: 'Something in the fog',
    pitch: 'The fog comes down off Oddwick moor every night, and there is something in it that hums. Lord Oddwick thinks it is the moon’s cousin.',
    why: { defense: 'It bumps into people. It might not mean to.', archery: 'Aim at the hum.' },
    success: '{party} walked towards the hum and found a lost bagpiper, eight feet tall in the hat, who had been trying to ask the way. Lord Oddwick is delighted, and a little let down.',
    failure: '{party} walked towards the hum. So did a bog. They never saw what it was, but it hummed all the way back behind them, and it knew the second verse.',
  },
  moonLadder: {
    kind: 'court', source: 'event', title: 'A very long ladder',
    pitch: 'Lord Oddwick has a ladder with four hundred rungs, and he only wants somebody to go up and have a word with it.',
    why: { piety: 'You have to come down and tell him something kind.', strength: 'It is a real ladder, and there is a lot of it.' },
    success: '{party} climbed until the ladder ran out and had a word. The moon said it was sorry, or so they told him. Lord Oddwick has framed the ladder.',
    failure: '{party} got to rung three hundred and six. Rung three hundred and seven had been painted on. There was a haystack, but not underneath.',
  },
  // ── Lady Euphemia Blunt ──────────────────────────────────────────────────
  bluntPoet: {
    kind: 'court', source: 'event', title: 'Tell the poet',
    pitch: 'There is a poet in Lady Blunt’s hall who won’t stop. She has told him he is bad. He took it as encouragement. She would like somebody else to try.',
    why: { piety: 'He has to believe that you are sorry about it.', melee: 'It has come to that before.' },
    success: '{party} listened to all of it, and then told him it was too good for this hall. He left for the city that night. Lady Blunt has called it the best lie she ever saw, and shaken their hand twice.',
    failure: '{party} said it was quite nice, really. He has written them a poem. It is long, he did the actions, and there was a chair involved.',
  },
  bluntBoar: {
    kind: 'monster', source: 'villager', title: 'A boar with no manners',
    pitch: 'A boar has moved into the chapel at Blunt and won’t be spoken to. Lady Blunt has tried. She says it was the first real talk she has had in years.',
    why: { strength: 'It won’t go round you. It doesn’t see why it should.', melee: 'It starts before you have finished asking.' },
    success: '{party} held the door, the pulpit and finally the boar. It lives in the kitchen yard now, and Lady Blunt goes out in the evenings to be insulted by it.',
    failure: '{party} asked it nicely. They came out through the window, which was a good one, with a saint in it.',
  },
} as const satisfies Record<string, QuestText>;
export type HostQuestId = keyof typeof HOST_QUESTS;

/** Whose country each of them is in. */
export const COUNTRY: Readonly<Record<NeighbourId, readonly [HostQuestId, HostQuestId]>> = {
  soup: ['soupLadle', 'soupLeeks'], hedge: ['hedgeMaze', 'hedgeWar'], cows: ['cowsBess', 'cowsRace'], noon: ['noonCockerel', 'noonBed'], bills: ['billsLedger', 'billsBridge'], moon: ['moonFog', 'moonLadder'], blunt: ['bluntPoet', 'bluntBoar'],
};
/** Whether this is one of them, which nobody at home is ever offered. */
export const isFarOff = (id: string): id is HostQuestId => Object.prototype.hasOwnProperty.call(HOST_QUESTS, id);
