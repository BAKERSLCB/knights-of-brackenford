// src/knights/game/steward.ts — Odwin Grudge, who ran the keep before you came and expects to be running it
// after. One line the first time something new turns up, and each is said once to a house.
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** 90 characters at most. Every screen must still make sense with the line missed. */
export const LINES = {
  village: 'Four knights, one field, and a keep that only leaks when it rains.',
  building: "Put it by the pell yard. They work harder when somebody's watching.",
  notice: 'A joust over a goose. The glamour never stops.',
  rider: "Torra's the sensible choice. Pip has asked eleven times.",
  tell: 'Watch the other one. They mostly give it away. Mostly.',
  bluff: 'I said mostly.',
  gooseWon: "Hm. Good. Don't let it go to your head, it's a goose.",
  gooseLost: "Fifteen crowns and all your teeth. I've seen worse Tuesdays.",
  week: "That's a week. We get twelve this year, and the big one is the last.",
  wages: "Wages. They want them every week. I've asked.",
  calendar: 'The whole season on one sheet. Somebody has already spilt soup on ours.',
  knockout: "Win and you go again. That's the catch.",
  melee: 'Everybody in, on foot. Guard the flag, mind your toes.',
  chariots: 'You can’t help them once it starts. I have always found that relaxing.',
  pairs: 'Two people who would go back for each other. Failing that, two people with axes.',
  foot: 'One of theirs, one of ours, no horse to blame. Look at what they’re holding first.',
  beasts: 'It was quite happy in the forest. I did say.',
  castle: 'It took a month to build. Try to leave some of it.',
  knights: 'They get better if you leave them at home. So would I.',
  tired: 'Riding every week wears them to a nub. There are others, you know.',
  ready: 'You choose what they wear now. I only choose what they complain about.',
  odd: 'No horses, no lances, and somehow we still need the bandages.',
  stage: 'Eight spaces on that wagon, and everybody has packed for nine.',
  road: 'We were making good time. I should have known.',
  camp: 'Eight fires, eight suppers, one of them on fire. Ours is the quiet one.',
  tents: 'A week in a field. I have sent the good blanket. I want it back.',
  empty: 'Four weeks. I have been talking to the hens. They voted.',
  minding: 'Everybody wants to go. Somebody has to stay and count the hens.',
  bigDay: 'Eight riders, one cup. Wear something clean.',
  hurt: 'Bed rest. Try not to look jealous.',
  quests: 'People with problems. They have heard we are cheap.',
  hiring: 'Five strangers at the gate, all free to start today. Ask yourself why.',
  oaths: 'Some of them want it in writing now. Read the small print. It is about geese.',
  poor: 'Steady. Knights get funny when the purse is empty.',
  host: 'Strangers. On the lawn. They need a field and some lists first. And more fence.',
  grounds: 'A field to sleep in, a fence to hit. Then we can ask people. Not before.',
  hostDay: "Our own do. If one of ours wins, look surprised.",
  pip: 'Your funeral. Not Pip\u2019s, Pip bounces.',
  post: 'Letters. The neighbours have learnt our address. I blame the goose.',
  court: 'There are people to see you. I have told them to form a queue. The goose is first.',
  land: 'Your land. The families are the ones waving. Some of them mean it.',
  raid: 'Raiders. They wiped their feet on the way in last time. It didn\u2019t help.',
  uprising: 'I\u2019ve seen this before. Last time we lost a door and a very good cheese.',
  claims: 'We want their field, they want ours. Whoever falls off is wrong.',
  liege: 'His lordship has had an idea. Sit down before you read it.',
  rooms: 'Four empty rooms. I kept them empty on purpose. It took years.',
  pages: 'Children, my lord. They want to know everything. I have told them where the door is.',
  banner: "Paint's cheap. It's the laughing you pay for.",
  lodger: 'There\u2019s something at the gate. It says it was invited. It wasn\u2019t.',
  feast: 'Eight chairs. Sit the wrong two together and I\u2019ll need the big mop.',
  contract: 'Contracts. They end. People do too, but with less paperwork.',
  retiring: 'They all go home in the end. Some of them even take their boots.',
  armoury: 'All of it is ours. Nobody is to lick the lances. They know who they are.',
  dealer: 'Check the teeth, check your purse, then check he isn’t selling us our own horse.',
  hand: 'In the melee we find them again. That thing swallowed.',
  delve: 'There’s a hole. Nobody knows how deep. I have ordered more bandages.',
  below: 'They have half a blanket and the end of a loaf. Go and get them.',
  season: 'A whole year, and the keep is still standing. I had money on it.',
} as const;
export type LineId = keyof typeof LINES;

export interface StewardState { said: readonly string[] }

export const hasSaid = (game: Pick<Game, 'steward'>, id: LineId): boolean => game.steward.said.includes(id);
/** The line, if it hasn't been said in this house, and the game with it said. */
export function hear(game: Game, id: LineId): { game: Game; text: string } | null {
  const { said } = game.steward;
  return hasSaid(game, id) ? null : { text: LINES[id], game: { ...game, steward: { said: [...said, id] } } };
}

export const steward: System<Game, 'steward'> = {
  id: 'steward',
  fresh: () => ({ said: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.said) && v.said.every((s) => typeof s === 'string'), 'said is not a list']) : 'not an object'),
};
