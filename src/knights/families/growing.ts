// src/knights/families/growing.ts — the children on your land growing up, and what is said about it. The rules are src/knights/game/souls.ts.
import type { FamilyId } from './content';
import type { Family, Soul } from './types';

export const GROWING = {
  /** How old they are when they come and ask to be a page, and when they stop asking and do a grown day's work instead. */
  page: 14, grown: 16,
} as const;

/** Somebody in a family, for good: "tull:2". It is in saves, so nobody in FAMILIES ever changes places. */
export type SoulId = `${FamilyId}:${number}`;

export interface SoulsState {
  /** The season children began to grow up here: the first, or the one an older save was opened in. */
  from: number;
  /** The season each family with children first came. They go on growing wherever they are. */
  met: Readonly<Partial<Record<FamilyId, number>>>;
  /** Children who have asked to be a page, whatever you said. Nobody asks twice. */
  asked: readonly SoulId[];
  /** Whoever a famine took, and the turn it did. */
  lost: readonly { id: SoulId; turn: number; /** Riding for you, under Barrow Hill. Left out, it was the winter. */ below?: true }[];
}

const NUMBERS = ['Nobody knows how old', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const years = (n: number): string => NUMBERS[n] ?? 'Quite grown up';

export const GROWING_WORDS = {
  /** What a child does, and then what they do once they are grown. */
  child: (age: number, s: Soul): string => `${years(age)}. ${s.job}`,
  grown: (age: number): string => `${years(age)}. Does a grown day\u2019s work`,
  says: 'I\u2019m taller than the scarecrow now. He\u2019s taking it badly.',
  of: (f: Family): string => `One of ${f.one ? `${f.name}\u2019s` : f.name}, from your own land.`,
  cameOfAge: (name: string): string => `${name} is sixteen, and does a grown day\u2019s work at harvest now. Everybody has been told.`,
  isPage: (name: string): string => `${name} is a page in your keep.`,
  rides: (name: string): string => `${name} grew up here, and rides for you.`,
  rode: (name: string): string => `${name} grew up here, and rode for you once.`,
  lost: (name: string, season: number): string => `${name} died in the hard winter of season ${season}.`,
  lostBelow: (name: string, season: number): string => `${name} rode for you, and did not come back up from Barrow Hill in season ${season}.`,
  wouldAsk: (name: string): string => `${name} is old enough to be a page, and there is no bed.`,
} as const;
