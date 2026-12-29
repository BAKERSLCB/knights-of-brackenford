// src/knights/seat/words.ts — everything said about losing your own house, the barn, and getting it back. Drafts.
import type { StepId } from '../falls/types';
import type { SlipId } from './types';

const times = (n: number, one: string, many = `${one}s`): string => (n === 1 ? `1 ${one}` : `${n} ${many}`);
export const SEAT_WORDS = {
  title: { home: 'How you stand', away: 'The borrowed barn' },
  step: {
    steady: { name: 'Steady', about: 'Nobody is measuring your windows.' },
    stretched: { name: 'Stretched', about: 'One bad season behind you. Two more running, and you could lose the keep.' },
    shaky: { name: 'Shaky', about: 'Two bad seasons behind you. One more, and you lose the keep.' },
  } satisfies Record<StepId, { name: string; about: string }>,
  slip: { owed: 'you owed wages for weeks', last: 'you came last of the eight', land: 'you lost land to a claim', raided: 'raiders got what they came for', risen: 'your own people came to the gate' } satisfies Record<SlipId, string>,
  /** The list on the page: whether each has happened this season. */
  check: {
    owed: (weeks: number, most: number): string => `Owing wages for ${most} weeks or more. ${weeks ? `${times(weeks, 'week')} so far. Fewer knights means less to pay` : 'None so far'}.`,
    last: (place: string): string => `Coming last of the eight. You are ${place}.`, land: 'Losing land to a claim.', raided: 'Raiders getting what they came for.', risen: 'Your own people coming to the gate.',
  },
  rule: (bad: number): string => `A bad season has ${bad} of these in it, and one of them is wages or your own people. The rest can be bad luck. Any other season clears your name.`,
  why: (list: string): string => `Last season ${list}.`,
  safe: (season: number): string => `Nobody can take the keep before the end of season ${season}.`,
  so: (n: number): string => (n ? `${n} so far this season.` : 'None so far this season.'),
  now: 'What makes a bad season',
  news: {
    stretched: (list: string): string => `Your house is stretched: ${list} this season. Your liege has asked how you are, in writing.`,
    shaky: (list: string): string => `Your house is shaky: ${list} this season. Somebody has been seen in the lane with a tape measure. One more bad season and you lose the keep.`,
    holds: (list: string): string => `Your house is still shaky: ${list} this season. Your liege has decided to be patient, and has told everybody so.`,
    up: 'Your house has found its feet again. The man with the tape measure has gone home.',
    out: (house: string, list: string): string => `You have lost the keep. ${list.charAt(0).toUpperCase()}${list.slice(1)}, for the third bad season running, so your liege has lent it to ${house} until somebody can be trusted with it. You are in the barn, with your bag.`,
    came: (names: string): string => `${names} came with you. Nobody asked them to.`,
    family: (name: string): string => `${name} came too, with a cart, a kettle and no explanation.`,
    won: (house: string): string => `You have won your keep back. ${house} left by the kitchen door and took the good spoons.`,
    lost: (house: string): string => `${house} kept your keep. Their champion waved from your window.`,
    given: (house: string): string => `Your liege has given you your keep back. He says ${house} kept complaining about the damp, and that you never did.`,
  },
  /** For everybody who doesn't come, a different one each while they last. */
  walked: [
    (title: string): string => `${title} came as far as the gate, and then went to look for a house with a roof.`,
    (title: string): string => `${title} is allergic to straw, and has gone.`,
    (title: string): string => `${title} shook your hand for a long time, and then left quickly.`,
    (title: string): string => `${title} has left a note. It says \u201cgood luck\u201d, and it is addressed to the horses.`,
    (title: string): string => `${title} went to ask about a bed somewhere else, and took a pillow in case.`,
  ],
  away: {
    says: (house: string): string => `${house} have your keep, your land and your bath. You have a barn, a lamp and a very good view of it all.`,
    stopped: 'The rent, the dues and the harvest go to them until you are back. Everybody on your land is waiting for you, and so are your rooms.',
    beds: (most: number): string => `There is straw for ${most} knights. You can still ride, hire, go on quests and answer the post.`,
    came: 'Who came with you', none: 'Nobody but the mice.',
    win: 'Win it back', pitch: 'Once a season, your champion against theirs, in one joust. Lose, and you can try again next season.',
    softer: (n: number): string => `Their champion has been sleeping in your bed. ${n} points worse at everything than they were, and worse again next season.`,
    gives: (season: number): string => `If nobody has won it by the end of season ${season}, your liege will give it back.`,
    ride: 'Ride for your keep', choose: 'Choose a champion',
    no: { season: (season: number, week: number): string => `Your liege says to wait until week ${week} of season ${season}`, week: (week: number): string => `Not until week ${week}`, done: 'You have had your joust this season', running: 'Finish the one you are in first', fit: 'Nobody is fit to ride' },
  },
  back: { won: 'You won your keep back.', given: 'Your liege gave you your keep back.', rest: (season: number): string => `Nobody will try for it again before the end of season ${season}.` },
  joust: { title: 'The Matter of the Keep', prize: 'Home again', pitch: (house: string): string => `Your champion against theirs, once. Win, and you sleep in your own bed. Lose, and ${house} will have the chairs moved.` },
  ended: { won: (house: string): string => `${house} have gone, and the keep is yours again.`, lost: (house: string): string => `${house} still have your keep. You can ride for it again next season.` },
  /** Whatever you can't do from a barn. */
  no: { build: 'It isn\u2019t your village until you win the keep back', keep: 'Somebody else is in the keep', feast: 'Somebody else is using the hall', full: (most: number): string => `The barn is full. There is straw for ${most}.` },
  notice: { shaky: 'Your house is shaky', away: 'You are in the barn', ride: 'Ride for your keep' },
  land: { title: 'How you stand', see: 'See what counts', barn: 'Go to the barn' },
  undone: { what: 'Nobody has ridden for your keep this season', cost: 'You wait until next season to try.' },
} as const;
