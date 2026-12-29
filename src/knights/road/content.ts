// src/knights/road/content.ts — everything you can meet on the road, and everything that can go on at home while you are on it.
//
// Writing one: every way out has to be the right one some day, and has to cost something. `whatText` tells the player exactly what each
// one does, so `says` is only the story. {who}, {house} and {thing} are filled in, and anybody is "they". Tone: docs/hub/tone.md, in armour.
import type { Concern, Far, Fight, Trouble } from './types';

export const TROUBLES = {
  wheel: {
    title: 'A wheel comes off', pitch: 'It rolls down the hill, through a hedge and into a duck pond. The ducks have it now. The wagon is sitting in the road like a dog.',
    ways: [
      { id: 'smith', label: 'Let the smith see to it', with: 'smith', good: { says: 'The smith mends it before anybody has finished swearing, and hums the whole time.' } },
      { id: 'lift', label: 'Lift it back on', takes: 'strength', good: { tiresOne: 10, says: '{who} lifts the wagon with one shoulder and asks somebody to hurry up. Nobody will ever stop hearing about it.' }, bad: { tiresOne: 10, tires: 12, says: '{who} lifts it nearly high enough, four times. In the end everybody carries a corner.' } },
      { id: 'lighten', label: 'Leave something behind', picks: true, good: { loses: 'chosen', says: 'It goes on three wheels if you leave {thing} in the ditch. By the time you look back, the ducks have that too.' } },
      { id: 'push', label: 'Everybody pushes', good: { tires: 14, says: 'You push it the whole way. The horses walk alongside, looking sympathetic.' } },
    ],
  },
  river: {
    title: 'The river is up', pitch: 'There used to be a ford here. Now there is a lot of brown water, and a cow going past at a fair speed.',
    ways: [
      { id: 'ford', label: 'Go straight through', takes: 'speed', good: { says: '{who} finds the way across at a gallop, and everybody else follows with their feet up.' }, bad: { loses: 'any', tires: 6, says: '{who} finds the deep bit. Everybody gets out, but {thing} was last seen following the cow.' } },
      { id: 'ferry', label: 'Pay the ferryman', costs: 45, good: { says: 'He takes you over on a barn door. He has named it after his wife, who is not flattered.' } },
      { id: 'round', label: 'Go round by the old bridge', good: { tires: 12, says: 'It is a long way round, and the last hour is uphill in a way that feels personal.' } },
    ],
  },
  ditch: {
    title: 'Somebody’s in the ditch', pitch: 'The wagon of {house} is upside down in a ditch, with a pair of boots sticking out. The boots are asking for help.', house: 'another',
    ways: [
      { id: 'help', label: 'Pull them out', good: { tires: 8, feeling: 2, renown: 3, says: 'It takes everybody and a rope. {house} say thank you as if it hurts, but they say it.' } },
      { id: 'pass', label: 'Wave, and keep going', good: { feeling: -1, says: 'You wave. The boots stop asking.' } },
      { id: 'rob', label: 'See what fell out', takes: 'speed', good: { crowns: 85, says: '{who} is in and out before the dust settles, with a very good set of silver spoons.' }, bad: { feeling: -3, renown: -5, says: '{who} is found with both arms in the trunk, and says they were looking for survivors. {house} will be telling people.' } },
    ],
  },
  rain: {
    title: 'Rain, sideways', pitch: 'It has rained since breakfast. The road is a stream, the stream is a lake, and the bowstrings are turning to soup.', only: 'bows',
    ways: [
      { id: 'on', label: 'Push on', good: { loses: 'bows', tires: 6, says: 'You get there. The bows get there too, but nobody could shoot soup with them.' } },
      { id: 'barn', label: 'Pay for a dry barn', costs: 35, good: { says: 'The barn is dry, and so are the bows. You share it with a goat, who charges extra.' } },
      { id: 'wait', label: 'Wait for it to stop', waits: true, good: { late: true, says: 'It stops at noon, all at once, as if it had only been waiting for you to give in.' } },
      { id: 'coat', label: 'Give the bows your cloaks', good: { tires: 13, says: 'The bows arrive warm and dry. Everybody else arrives wet to the bone and sneezing in tune.' } },
    ],
  },
  robbers: {
    title: 'Four men and a goat', pitch: 'They step out of the trees with clubs and explain that this is a robbery. The goat has a club as well.',
    ways: [
      { id: 'fight', label: 'Send somebody to talk to them', takes: 'melee', good: { crowns: 60, renown: 4, tiresOne: 10, says: '{who} talks to them with the flat of a sword. It is a short talk. They leave three teeth and a purse.' }, bad: { crowns: -45, hurts: 1, says: '{who} takes down the four men, turns round, and meets the goat.' } },
      { id: 'pay', label: 'Pay them', costs: 45, good: { says: 'They count it twice, say you have been lovely, and give you a receipt.' } },
      { id: 'goods', label: 'Hand over the turnips', with: 'goods', good: { loses: 'goods', says: 'They look at the turnips, and the eggs, and the ugly rug. One of them has tears in his eyes. He has always wanted a rug.' } },
    ],
  },
  wedding: {
    title: 'A wedding needs guests', pitch: 'The bride is standing in the road with a jug. Half the groom’s family has the flux, there is a whole ox, and you look hungry.',
    ways: [
      { id: 'dance', label: 'Stay and dance', good: { tires: 12, renown: 9, says: 'You dance until the barn has to be propped up. Every one of these people will tell their grandchildren about you.' } },
      { id: 'supper', label: 'Give them your supper', with: 'feast', good: { loses: 'feast', renown: 15, says: 'You leave them supper for eight houses and go. They cheer until you are over the hill, and name a pig after you.' } },
      { id: 'cup', label: 'One cup, then go', luck: 0.6, good: { renown: 4, says: 'One cup, one kiss for the bride’s grandmother, and away. Perfectly done.' }, bad: { late: true, renown: 4, says: 'It was not one cup. Somebody wakes you at noon, in a hayloft, wearing the groom’s hat.' } },
      { id: 'on', label: 'Congratulate them and go', good: { says: 'You say something nice about the ox and keep moving.' } },
    ],
  },
  signpost: {
    title: 'A signpost that points at itself', pitch: 'All four arms say the same thing, and what they say is HERE. The mist is coming down.',
    ways: [
      { id: 'climb', label: 'Send somebody up a tree', takes: 'archery', good: { says: '{who} has good eyes and spots a church, a gibbet and the right road, in that order.' }, bad: { hurts: 1, says: '{who} sees the way perfectly, points at it with both hands, and comes down faster than they went up.' } },
      { id: 'guess', label: 'Follow the horse', luck: 0.5, good: { says: 'The horse knows the way. The horse has known all along, and thinks less of you.' }, bad: { tires: 14, says: 'The horse was going home. It takes until dark to talk it round.' } },
      { id: 'guide', label: 'Pay a shepherd', costs: 25, good: { says: 'He walks ahead the whole way and never says a word, except to the sheep, about you.' } },
    ],
  },
  granny: {
    title: 'An old woman wants a lift', pitch: 'She is about a hundred, she has eleven bags, and she is going exactly where you are going. There is no room.', house: 'host',
    ways: [
      { id: 'room', label: 'Make room for her', picks: true, good: { loses: 'chosen', feeling: 2, renown: 5, says: 'You leave {thing} by the road, and she complains all the way. When you arrive, the host runs out and calls her Mother.' } },
      { id: 'carry', label: 'Carry her bags', good: { tires: 9, feeling: 1, says: 'One bag each, and nobody asks why hers clank. She is the host’s mother, and puts in a word for you.' } },
      { id: 'no', label: 'Say there’s no room', luck: 0.5, good: { says: 'She says she quite understands, and you never see her again.' }, bad: { feeling: -2, says: 'She gets there before you, on foot, and she is the host’s mother. She remembers all your names.' } },
    ],
  },
  cage: {
    title: 'A man in a cage', pitch: 'He is hanging over the crossroads, in the rain, and he says it was all a misunderstanding about a pig. A crow is waiting for how this turns out.',
    ways: [
      { id: 'out', label: 'Let him out', luck: 0.5, good: { crowns: 90, says: 'He kisses everybody, digs up a pot from under the gallows, and gives you half. There was a pig in it as well.' }, bad: { crowns: -40, renown: -3, says: 'He kisses everybody. An hour later you notice he was thorough: the purse is lighter, and so is the horse.' } },
      { id: 'feed', label: 'Pass him some lunch', costs: 8, good: { renown: 4, says: 'He eats it upside down, so the crow doesn’t get any. People in the next village have heard before you arrive.' } },
      { id: 'pass', label: 'Look the other way', good: { says: 'Everybody studies the hedge until he is out of sight. The crow says goodbye.' } },
    ],
  },
  straw: {
    title: 'Straw on every door', pitch: 'That means fever. There are forty houses, no smoke, and a bell that somebody is ringing very slowly. The road goes right through the middle.',
    ways: [
      { id: 'through', label: 'Straight through, fast', luck: 0.65, good: { says: 'You go through at a gallop with your sleeves over your faces, and nobody breathes until the last house.' }, bad: { hurts: 2, says: 'By evening {who} is the colour of candle wax, and talking to somebody who isn’t there.' } },
      { id: 'round', label: 'Go round by the fields', good: { tires: 14, says: 'It is all plough and ditches, and you can hear the bell the whole way.' } },
      { id: 'healer', label: 'Leave your healer with them', with: 'healer', good: { loses: 'healer', renown: 16, says: 'The healer rolls up both sleeves and tells you to go away. By next week the bell has stopped, for the good reason.' } },
    ],
  },
} as const satisfies Record<string, Trouble>;

export const FIGHTS = {
  bridge: {
    title: 'Somebody has to hold the bridge', competition: 'bridge', pitch: 'The bridge keeper has broken his leg, and five knights are coming who would rather not pay the toll. He will share the takings with anybody who stops them.',
    ride: 'Hold the bridge', about: 'One of yours jousts them one after another, each better than the last, until somebody knocks them off. You are paid for every one they stop.',
    rode: { good: 'The keeper counts out your share into {who}’s helmet, and waves the wagon across.', bad: '{who} went into the river at the first go. The keeper lets you cross for nothing, out of pity.' },
    leave: { label: 'Pay the toll and cross', crowns: 15, says: 'You pay, and cross. Behind you the first of the five arrives, and you hear the keeper trying to be brave.' },
  },
  ogre: {
    title: 'The ogre is going on holiday', competition: 'ogre', pitch: 'He has packed a small bag. He needs somebody to mind his toll bridge until supper, and six knights have already objected to the toll.',
    ride: 'Mind it for him', about: 'One of yours jousts six of them one after another, each better than the last, until somebody knocks them off. He pays very well for every one they stop.',
    rode: { good: 'The ogre comes back pink, with a shell for everybody and a purse for {who}.', bad: '{who} was in the river before the ogre had reached the hill. He says it’s the thought that counts.' },
    leave: { label: 'Wish him a nice time', crowns: 25, says: 'He charges you for crossing, but he does it kindly, and shows you a drawing of the sea.' },
  },
  stranger: {
    title: 'Somebody is waiting in the road', competition: 'stranger', pitch: 'One rider in black, on a black horse, right in the middle of it. No banner and no name. They tap the visor of their helmet, and then point at you.',
    ride: 'Ride against them', about: 'One joust. Very few people beat the Masked Stranger, but every meeting gives something away about who is under there, even if you lose.',
    rode: { good: 'The road is yours, and there is a black glove lying in it. {who} is keeping that.', bad: 'The Stranger helps {who} up, brushes off the worst of it, and is gone before anybody thinks to follow.' },
    leave: { label: 'Shake your head', crowns: 0, says: 'The Stranger bows, moves the horse out of the way, and waves until you are out of sight. You learn nothing at all.' },
  },
} as const satisfies Record<string, Fight>;

export type TroubleId = keyof typeof TROUBLES;
export type FightId = keyof typeof FIGHTS;
export type MeetId = TroubleId | FightId | 'quiet';
export const TROUBLE_IDS = Object.keys(TROUBLES) as TroubleId[];
export const FIGHT_IDS = Object.keys(FIGHTS) as FightId[];
export const isTrouble = (id: unknown): id is TroubleId => (TROUBLE_IDS as readonly unknown[]).includes(id);
export const isFight = (id: unknown): id is FightId => (FIGHT_IDS as readonly unknown[]).includes(id);

/** Trips with nothing on them. */
export const QUIET: readonly string[] = [
  'Nothing happens. A dog walks with you for a while, and then thinks better of it.',
  'Nobody robs you, nothing falls off, and it doesn’t rain. Everybody is a little suspicious.',
  'You sing the whole way. The horses ask you to stop, in their own way.',
  'You pass a man carrying a door. He nods. You nod. Nobody ever finds out.',
  'Somebody tells the one about the bishop and the eel, and you are there before it ends.',
  'A quiet road, a good breakfast, and only one argument about the map.',
];

export const CONCERNS = {
  fox: { title: 'A fox in the henhouse', pitch: 'It has been twice this week, and it has started leaving notes.', takes: 'archery', good: { crowns: 35, says: '{who} waited up with a bow. There is no fox now, there is a hat, and there are eggs to sell.' }, bad: { crowns: -45, says: 'The fox came back with friends. You own one hen, and she won’t talk about it.' } },
  bank: { title: 'The river bank is giving way', pitch: 'If it goes, it goes into the grain store.', takes: 'strength', good: { sacks: 5, says: '{who} stood in the river with a fence on their back until it was mended. The miller sent flour.' }, bad: { sacks: -8, says: 'The bank went, and the grain store got its feet wet. Some of it is soup now.' } },
  hedge: { title: 'Two families and one hedge', pitch: 'It has got as far as pitchforks. Somebody calm needs to stand in the middle.', takes: 'piety', good: { family: 1, says: '{who} listened to both sides until they were too tired to be angry. {family} are calling it a miracle.' }, bad: { family: -1, says: 'Nobody stopped it. The hedge is gone, so is an ear, and {family} want to know where you were.' } },
  thieves: { title: 'Lanterns in the lane', pitch: 'Somebody has been counting your windows after dark.', takes: 'defense', good: { renown: 5, says: '{who} was behind the door when it opened. The thieves have been very sorry, at length, in the stocks.' }, bad: { crowns: -65, says: 'They came on the second night and took the silver, the good cheese and a door.' } },
  bull: { title: 'The bull is loose', pitch: 'He is in a mood, and he has found out about the washing.', takes: 'speed', good: { renown: 5, says: '{who} ran in front of him the whole way back to his field, wearing somebody’s petticoat. People brought chairs.' }, bad: { crowns: -50, says: 'He has been through four fences, the washing and the chapel. All of it needs paying for.' } },
  wolves: { title: 'Wolves on the hill', pitch: 'The sheep have stopped sleeping, and so have the shepherds.', takes: 'melee', good: { crowns: 40, says: '{who} went up the hill at dusk and came down at dawn with four pelts and a new way of looking at people.' }, bad: { crowns: -55, says: 'There were thirty sheep. There are nineteen, and they all stand very close together.' } },
  preacher: { title: 'A preacher who won’t stop', pitch: 'He says the world ends on Thursday, and people have stopped working to get ready.', takes: 'piety', good: { crowns: 30, says: '{who} out-preached him by an hour and a half, and passed a hat round. The world has been put off.' }, bad: { crowns: -40, says: 'Nobody did a stroke of work until Friday, when they all felt silly. That still has to be paid for.' } },
  mill: { title: 'The mill wheel is stuck', pitch: 'Something is under it, and the miller says it moved.', takes: 'strength', good: { crowns: 35, says: '{who} pulled out half a boat and a very old pike, and the mill has never run better.' }, bad: { crowns: -45, says: 'It went on being stuck, and everybody bought their flour from next door at next door’s prices.' } },
  taxman: { title: 'The king’s tax man is about', pitch: 'You pay by the cow, and he can count.', takes: 'speed', good: { crowns: 25, says: '{who} moved nine cows round the back of the same barn all afternoon. He gave you something for your trouble.' }, bad: { crowns: -60, says: 'He counted everything twice, and the cat. Your cat is a cow now, for tax.' } },
} as const satisfies Record<string, Concern>;
export type ConcernId = keyof typeof CONCERNS;
export const CONCERN_IDS = Object.keys(CONCERNS) as ConcernId[];
export const isConcern = (id: unknown): id is ConcernId => (CONCERN_IDS as readonly unknown[]).includes(id);

export const ROAD_WORDS = {
  far: { near: 'Half a day away', day: 'A day away', far: 'Two days away' } satisfies Record<Far, string>,
  legs: { near: 'Nobody gets tired getting there.', day: 'The road is a day long, and a little tiring for whoever goes.', far: 'It is a long road, and it tires everybody who goes.' } satisfies Record<Far, string>,
  title: { quiet: 'A quiet road' }, onTheWay: (place: string) => `On the way to ${place}`, arrive: 'Carry on to the stage', then: 'What happened', back: 'Back', toIt: 'See what it is', choose: 'What do you do?',
  who: 'Who does it?', whoFor: (stat: string) => `It takes ${stat}. Tap somebody.`, which: 'What do you leave?', whichFor: 'It is gone for good, and you do without it at this stage.', doIt: 'Do it', pickOne: 'Choose something to do', pickWho: 'Choose who does it', chance: (p: string) => `${p} chance`, joust: 'It tires whoever rides, as any joust does, and the stage is still to come.', pickThing: 'Choose something first',
  no: { with: (thing: string) => `You didn’t bring ${thing}`, picks: 'There is nothing on the wagon', late: 'There is only one event, and you would miss it', poor: (n: number) => `That costs ${n} crowns`, none: 'You aren’t on the road', arrived: 'That is behind you now', who: 'They didn’t come', behind: 'Stayed at home', kit: 'The jousting kit is at home', stuck: 'You aren’t there yet', ride: 'Nobody here can ride', nobody: 'Nobody is going', stays: 'Nobody can go twice', gone: 'They can’t go anywhere this week', one: 'Only one can go like this' },
  does: {
    pays: (n: number) => `Costs ${n} crowns.`, crowns: (n: number) => (n > 0 ? `${n} crowns for you.` : `You lose ${-n} crowns.`), renown: (n: number) => (n > 0 ? `${n} renown.` : `You lose ${-n} renown.`),
    tires: ['Tires everybody a little.', 'Tires everybody.', 'Tires everybody a lot.'] as readonly string[], tiresOne: 'Tires whoever does it.', becomes: (who: string, word: string) => `${who} will be ${word.toLowerCase()} at the stage.`,
    chosen: 'You lose one thing off the wagon, and you choose which.', any: 'You lose something off the wagon, but not the jousting kit.', loses: (thing: string) => `You lose ${thing}.`,
    late: 'You miss the first event.', likes: (house: string) => `${house} will like you more.`, dislikes: (house: string) => `${house} will like you less.`, hurts: (n: number) => (n ? `Whoever does it is hurt, and misses this stage and ${n === 1 ? 'the week' : `${n} weeks`} after it.` : 'Whoever does it is hurt, but your healer sees to it.'), hurtsAny: (n: number) => (n ? `Somebody falls ill, and misses this stage and ${n === 1 ? 'the week' : `${n} weeks`} after it.` : 'Somebody falls ill, but your healer sees to it.'),
    nothing: 'Costs nothing.', well: (chance: string) => `${chance} of the time:`, luck: 'If it goes well:', badly: 'If not:', takes: (stat: string) => `Needs ${stat}. You choose who.`, fine: 'No harm done.', goOn: 'You go straight on to the stage.',
  },
  never: (place: string) => `The wagon never got to ${place}. They held it without you.`,
  /** For the house's books. */
  paid: 'On the road', earned: 'Found on the road', known: 'What they say about you on the road', hurt: 'on the road',
  home: {
    title: 'While you are away', nobody: 'Nobody', minds: (who: string, chance: string) => `${who} will see to it, with a ${chance} chance of managing.`, empty: (chance: string) => `Nobody is staying who could see to it. It has a ${chance} chance of sorting itself out.`,
    if: 'If they manage:', else: 'If not:', sacks: (n: number) => (n > 0 ? `You gain ${n} sacks of grain.` : `You lose ${-n} sacks of grain.`), family: ['One of your families will be pleased.', 'One of your families will be cross.'] as readonly string[],
    itself: (what: string) => `${what}: it had all stopped by itself before anybody noticed. Nobody says it twice.`, was: 'While you were away', word: 'Minding the land', takes: (stat: string) => `It takes ${stat}.`,
  },
  people: {
    title: 'Who goes?', titleOne: 'Which one goes?', hurt: 'Hurt', pitch: 'Whoever goes can enter things, but gets no rest this week, even if they only watch. Whoever stays rests, trains, and minds the land.', pitchOne: 'One of them goes, and everybody else has the week at home.',
    goes: 'Goes', stays: 'Stays', go: 'Who goes?', needs: (n: number, what: string) => `${what} takes up to ${n}.`, count: (go: number, stay: number) => `${go === 1 ? '1 goes' : `${go} go`}, ${stay === 1 ? '1 stays' : `${stay} stay`}.`, there: (word: string) => `${word} when they get there`,
  },
} as const;
