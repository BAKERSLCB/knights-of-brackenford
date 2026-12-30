// src/knights/trophies/content.ts — the seven silly trophies, one between you and each rival house, and every word about them. The
// drawings are in src/art/knights/village/trophies.ts.
import type { NeighbourId } from '../neighbours';

/** In the order of the seven houses' first lords and ladies. */
export const TROPHY_IDS = ['ladle', 'hedge', 'cowbell', 'pillow', 'receipt', 'moon', 'brick'] as const;
export type TrophyId = (typeof TROPHY_IDS)[number];

/** `from` is whose it was to begin with. It stays with the seat, so a house that changes hands keeps its trophy, whatever the new one thinks of it. */
export const TROPHIES: Readonly<Record<TrophyId, { from: NeighbourId; name: string; what: string }>> = {
  ladle: { from: 'soup', name: 'The Ladle', what: 'Still warm. Nobody knows why.' },
  hedge: { from: 'hedge', name: 'The Hedge', what: 'A twig, in a glass case.' },
  cowbell: { from: 'cows', name: 'The Cowbell', what: 'First won by a cow.' },
  pillow: { from: 'noon', name: 'The Pillow', what: 'Dribbled on by champions.' },
  receipt: { from: 'bills', name: 'The Receipt', what: 'For one trophy, never delivered.' },
  moon: { from: 'moon', name: 'The Moon', what: 'Chained up, in case.' },
  brick: { from: 'blunt', name: 'The Brick', what: 'It’s a brick.' },
};

/** What state one is in, better first. When it gets to each is `wear` in tuning.ts. */
export const WEAR = ['Spotless', 'Scuffed', 'Dented', 'Mostly glue', 'Best not to ask'] as const;

const inside = (name: string): string => name.replace(/^The /, 'the ');
export const TROPHY_WORDS = {
  title: 'Silly trophies',
  /** On the stage page, before you decide. If you have it, going is the only way to lose it there: staying at home is safe. */
  theirs: (name: string): string => `${name} is theirs`, atStake: (name: string): string => `Going risks ${inside(name)}`,
  /** And once it is over. */
  won: (name: string): string => `${name} is yours!`, lost: (name: string, lord: string): string => `${lord} has ${inside(name)} back.`,
  atYours: 'The best house to beat you takes theirs back.',
  /** On the page of all seven. */
  you: 'Yours', record: (won: number, lost: number, wear: string): string => `Won ${won}, lost ${lost}. ${wear}.`, never: 'Not fought over yet.',
  how: 'Finish above a house at its own stage and its trophy is yours. Finish below and they have it back. At your stage, the best house to beat you takes theirs back.',
  all: 'Nobody has ever had all seven.', once: 'You have held all seven.',
  /** After the names of whoever brings it home, except for the last of the seven. */
  home: (name: string): string => `brought ${inside(name)} home.`, homeAll: 'All seven! There is no shelf for this.',
} as const;
