// src/knights/trouble/tuning.ts — every number about raids and uprisings. First guesses, for the bots to correct.
import type { MoodWord } from '../families';

export const RAIDS = {
  /** The first season they come, and whether a season has one. Never two. */
  from: 2, comes: 0.7,
  /** How many hands they bring: to start with, for every family on your land, for every season after the first with raids, and if you paid the last ones. */
  size: 6, perFamily: 1.7, perSeason: 0.5, paid: 4,
  /** Hands on your side. A knight at home counts for one for every this many points overall. */
  knight: 24,
  /** A family, by how they feel. The unhappy ones stay indoors. */
  family: { furious: 0, grumbling: 0, content: 1, settled: 2, devoted: 3 } as Readonly<Record<MoodWord, number>>,
  /** The Vanes have been waiting for this. */
  vanes: 2,
  /** A hired watch, and what it costs: to start with, and more each season. */
  watch: 4, watchCosts: [14, 4],
  /** Even sides are an even chance, and each hand more or less moves it by this. */
  even: 0.5, hand: 0.045, least: 0.08, most: 0.95,
  /** Seen off: what they drop as they run, what it does for your name, and what a house pays you not to say whose they were. */
  won: { crowns: 12, renown: 3, hush: 20, feeling: -1 },
  /** Not seen off. Whoever stood at the front may be hurt, for this many weeks. */
  lost: { renown: -2, hurts: 0.5, weeks: 1 },
  /** Everything hidden: they take whatever is left lying about. */
  hid: { crowns: -12, renown: -2 },
  /** Paid to go away: to start with, and more each season. */
  pay: [26, 6],
  /** Sacks they can carry, once the harvest is in. */
  sacks: 8,
  /** Putting a plot right. */
  mends: 24,
  /** A house this cool towards you might send them, and how often one does. */
  cold: -2, sent: 0.6,
} as const;

export const UNREST = {
  /** It takes this many families to make a crowd, and this share of them Grumbling or worse. Hobb never joins in. */
  families: 3, share: 0.5,
  /** A bad week adds one. A better one takes this off. */
  calms: 1,
  /** Where each step begins: muttering, meetings in the barn, and pitchforks being sharpened, when they come to court about it. */
  steps: [4, 8, 12] as readonly number[],
  /** Weeks between being told and the day. */
  notice: 4,
  /** A barrel and an apology: crowns for each family, what it takes off, and the weeks before another would only be insulting. */
  barrel: { crowns: 5, calms: 3, again: 4 },
  /** Meeting them halfway at court takes this off. */
  promised: 5,
  /** On the day. Giving in is light dues and a purse for each family. */
  giveIn: { crowns: -6, renown: -2 },
  /** Somebody goes out to talk. If they aren't listened to, everybody helps themselves to the barn. */
  talk: { good: { renown: 2 }, bad: { renown: -4, share: 0.34 } },
  /** The gates stay shut. Nobody pays for this many weeks, and nobody forgets. */
  shut: { renown: -5, strike: 4, anger: 4 },
  /** How many things are kept for looking back at. */
  keeps: 12,
} as const;
