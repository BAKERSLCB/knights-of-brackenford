// src/knights/grounds/content.ts — the parts of a showground: what each is called, what it allows, and what is said about it. Drafts.
export const SITE_IDS = ['field', 'lists', 'ring', 'butts', 'castle', 'track', 'stands', 'grandstand', 'kitchens'] as const;
export type SiteId = (typeof SITE_IDS)[number];
/** The two that take up a plot of land. Everything else stands on the field. */
export type PlotSite = 'field' | 'track';

export interface SiteText { name: string; /** What it is for. */ rule: string; about: string }
export const SITE_TEXT: Readonly<Record<SiteId, SiteText>> = {
  field: { name: 'Camping field', rule: 'Somewhere for seven houses to sleep. It takes up a grazing plot, so no family can live there.', about: 'Flat, green, and only a little bit cow.' },
  lists: { name: 'Lists', rule: 'For the joust, which ends every stage.', about: 'A long fence down the middle of a lawn. It took two days to agree on the middle.' },
  ring: { name: 'Melee ring', rule: 'For the melee, for one against one, and for beasts.', about: 'Sand, ropes, and a gate that only opens from the outside.' },
  butts: { name: 'Butts', rule: 'For the popinjay and the hat shoot.', about: 'Two straw targets and a very tall pole. Stand on this side of them.' },
  castle: { name: 'Mock castle', rule: 'For the wooden castle. Every storming knocks it down.', about: 'All the discomfort of a real one, and none of the plumbing.' },
  track: { name: 'Track', rule: 'For chariots. It takes up a second grazing plot.', about: 'Round and round, and then into the fence.' },
  stands: { name: 'Stands', rule: 'Benches, for a bigger crowd.', about: 'Everybody can see. Everybody can also be seen eating.' },
  grandstand: { name: 'Bigger stands', rule: 'A second row with a roof, for a bigger crowd still.', about: 'The roof is for the lords. The drips are for whoever is under the edge of it.' },
  kitchens: { name: 'Stables and kitchens', rule: 'Happier guests, and a proper supper for them.', about: 'Next door to each other, with a very firm sign about which is which.' },
};

/** What an event is held on, by its competition. Anything not here only needs somebody’s barn. The last one is still being built. */
export const SITE_FOR: Readonly<Record<string, SiteId | undefined>> = { lists: 'lists', melee: 'ring', popinjay: 'butts', hats: 'butts', castle: 'castle', chariots: 'track', foot: 'ring', beasts: 'ring', pairs: 'ring' };

export const GROUNDS_WORDS = {
  title: 'Your showground',
  intro: 'When the tour comes to you, this is where it goes. A field and lists are the least anybody can hold a stage with.',
  ahead: 'Whatever you build before there is a field waits in the barn.',
  land: 'Everything stands on the field. While the field is there, no family can be.',
  takes: 'Whatever you build is ready next week.', going: 'Going up. Ready next week.', up: 'Yours', stored: 'In the barn, until there is a field.',
  fallen: 'It was stormed, very thoroughly, and is a heap.', again: 'Put it back up',
  half: (building: string): string => `Half price: the town has ${building}.`,
  halfWith: (building: string): string => `Half price with ${building} in town.`,
  on: (plot: string): string => `On ${plot}.`, plot: (plot: string): string => `Put it on ${plot}`, move: (plot: string): string => `Move it to ${plot}`,
  moved: (site: string, plot: string): string => `The ${site} is on ${plot} now. Everybody carried something.`,
  paid: (site: string): string => `The showground: ${site}`, building: (site: string): string => `${site}: ready next week.`,
  lost: (site: string, plot: string): string => `The ${site} went with ${plot}. The rest of the showground is in the barn.`,
  taken: 'The tour camps here once a season. The rest of the year it is a very well-kept field.', racing: 'Your track goes round this one.',
  /** On anything that would give away the only plot a field could go on. */
  last: 'It is the only empty grazing you have, and your own stage needs a field to camp on',
  no: {
    early: 'Nobody has asked to come yet', built: 'You have one', going: 'Already going up', poor: (n: number): string => `You are ${n} crowns short`,
    after: (site: string): string => `Needs the ${site} first`, chariots: 'Nobody races chariots yet',
    noLand: 'You have no grazing land', lived: (who: string, plot: string): string => `${who} on ${plot}, and there is no other grazing`, kept: (plot: string): string => `${plot} is spoken for, and there is no other grazing`,
    plot: 'That plot won’t do', here: 'It is there already', stage: 'Not with seven houses camped on it', none: 'There is nothing to move',
  },
} as const;
