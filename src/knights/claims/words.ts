// src/knights/claims/words.ts — everything said about claiming land. Drafts.
import type { Ending, ReasonId } from './types';

const up = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const plots = (n: number): string => (n === 1 ? '1 plot' : `${n} plots`);
export const CLAIM_WORDS = {
  title: 'Claims on land',
  /** A plot is always given as it is in the middle of a sentence. */
  /** What the joust is called, and how it is put to whoever rides in it. */
  joust: (plot: string): string => `The Quarrel over ${plot}`,
  pitch: { you: (house: string, plot: string): string => `Your champion against theirs, once. Win, and ${plot} is yours. Lose, and ${house} will have it printed on a tea towel.`, them: (house: string, plot: string): string => `${house} say they own ${plot}. Unhorse their champion and they never did.` },
  prize: 'Won the argument',
  /** Your reason, and theirs. */
  why: {
    family: (house: string, who: string): string => `${who} went to ${house}, and you would like them back.`,
    beaten: (house: string): string => `You beat ${house} all year. It would be rude not to ask.`,
    weak: (house: string): string => `${house} is shaky, and in no state to argue. People will notice that you noticed.`,
    hedge: (house: string): string => `${house} have moved a hedge. It was a large hedge, and it went at night.`,
    back: (house: string): string => `It was theirs before you took it, and ${house} have noticed.`,
  } satisfies Record<ReasonId, (house: string, who: string) => string>,
  theirWhy: {
    family: (house: string): string => `${house} say that somebody on it used to be theirs.`,
    beaten: (house: string): string => `${house} beat you all year, and think that settles it.`,
    weak: (house: string): string => `${house} say that you can\u2019t look after it.`,
    hedge: (house: string): string => `${house} say that you moved a hedge. You have never knowingly lifted a hedge.`,
    back: (house: string): string => `${house} say that you took land from them, which is true, and that it was rude.`,
  } satisfies Record<ReasonId, (house: string) => string>,
  no: {
    early: (season: number): string => `Nobody claims land before season ${season}`, week: 'Claims are heard in the first week of a season', done: 'You have had your claim this season', least: (n: number): string => `Down to ${plots(n)}, so nobody can claim it`,
    reason: 'No reason to, and people would ask', full: 'There is no land left round here to win', running: 'Finish the one you are in first', gone: 'That has been settled',
  },
  holds: plots,
  yours: 'Claim land', yoursPitch: (cost: number): string => `Once a season, in its first week. Your champion rides against theirs, and the winner has the plot. It costs ${cost} crowns to ask.`,
  after: 'New land brings nothing for two seasons. If there is a family on it they come too, and they start out Grumbling: you beat their lord.',
  gets: (plot: string): string => `You would get ${plot}.`, brings: (who: string): string => `${who} would come with it.`,
  pick: 'Pick a house first', choose: 'Choose a champion', chosen: (house: string): string => `Claim from ${house}`,
  against: 'A claim on your land', send: 'Send a champion', last: (plot: string, house: string): string => `If nobody has ridden by the end of this week, ${house} take ${plot}.`,
  waits: (weeks: number): string => `It will be ridden in ${weeks === 1 ? 'a week' : `${weeks} weeks`}. Keep somebody rested for it.`,
  ended: {
    kept: (house: string, plot: string): string => `${house} went home without ${plot}.`, lost: (house: string, plot: string): string => `${house} have ${plot} now.`, paid: (house: string, plot: string): string => `You paid ${house} to forget about ${plot}.`,
    gave: (house: string, plot: string): string => `You let ${house} have ${plot}.`, lapsed: (house: string, plot: string): string => `Everybody you have was in bed, so ${house} went home. They said ${plot} would keep.`,
  } satisfies Record<Ending, (house: string, plot: string) => string>,
  mine: { won: (house: string, plot: string): string => `You won ${plot} from ${house} this season.`, lost: (house: string): string => `You claimed land from ${house} this season, and lost.` },
  wary: 'The other houses are wary', waryOf: (n: number, harder: number, season: number): string => `You have taken ${plots(n)} lately. Every rival rides ${harder === 1 ? 'a point' : `${harder} points`} better at everything against you, and claims your land more often, until season ${season}.`,
  calm: 'Nobody is wary of you. Take land from anybody and all seven will be, for four seasons.',
  notice: { yours: 'Claims are being heard', due: (house: string): string => `${house} are here about your land` },
  land: 'Claims', landPitch: 'Land can be won from other houses, and lost to them.', see: 'See the claims',
  news: {
    won: (house: string, plot: string): string => `Your champion won ${plot} from ${house}. The hedge is being moved back.`, lost: (house: string): string => `Your champion lost to ${house}, who kept the land and the high ground.`,
    kept: (house: string, plot: string): string => `Your champion saw off ${house}. ${up(plot)} is still yours.`, taken: (house: string, plot: string): string => `${house} won ${plot} from you, fair and square, and loudly.`,
    late: (house: string, plot: string): string => `Nobody rode for ${plot}, so it went to ${house}.`, renown: 'Claimed it and fell off', wonRenown: 'Settled it',
    heard: (house: string, plot: string, week: number): string => `${house} have claimed ${plot}. Champions meet in week ${week}.`,
  },
  raw: { short: 'Brings nothing until', plot: (season: number): string => `Newly won, and still full of somebody else\u2019s fences. It brings nothing until season ${season}.` },
  court: {
    says: (why: string, plot: string): string => `Oyez! ${why} They claim ${plot}, and their champion comes in two weeks. I only do the shouting.`,
    ride: 'We shall see them there.', rideMore: 'One joust, champion against champion, in week 3', rideThen: 'He shouts your answer at the goose, for practice, and goes.',
    pay: 'What would it take to go away?', payMore: 'They drop it', payThen: 'He counts it twice, then shouts how much it was. The whole village hears.',
    give: 'Let them have it.', giveMore: (plot: string): string => `They take ${plot} today`, giveThen: 'He looks almost disappointed. He had another verse.',
    warning: 'Their champion comes in week 3 whatever you say.', never: 'The herald waited all week, then shouted "SO BE IT" at an empty chair.', paid: 'Paid off a claim',
  },
} as const;
