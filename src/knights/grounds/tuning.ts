// src/knights/grounds/tuning.ts — what each part of a showground costs, and what it needs. All drafts.
import type { BuildingId } from '../../art/knights/village/catalogue';
import type { SiteId } from './content';

export interface SiteNumbers {
  crowns: number;
  /** A building in the town that already does the same job, and so halves the price. */
  half?: BuildingId;
  /** It takes up a whole grazing plot of yours with nobody living on it. */
  plot?: true;
  /** What has to be up first. */
  after?: SiteId;
}
export const SITES: Readonly<Record<SiteId, SiteNumbers>> = {
  field: { crowns: 40, plot: true },
  lists: { crowns: 120, half: 'tiltyard' },
  ring: { crowns: 80, half: 'sparringRing' },
  butts: { crowns: 60, half: 'archeryButts' },
  castle: { crowns: 160 },
  track: { crowns: 180, plot: true },
  stands: { crowns: 150 },
  grandstand: { crowns: 300, after: 'stands' },
  kitchens: { crowns: 140 },
};
export const GROUNDS = {
  /** Weeks anything takes to go up. */
  weeks: 1,
  /** Crowns to put the castle back up once it has been stormed. That takes as long as anything else. */
  again: 30,
} as const;
