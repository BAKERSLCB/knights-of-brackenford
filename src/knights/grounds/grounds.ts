// src/knights/grounds/grounds.ts — what you have built to hold your own stage of the tour on, and which plots it takes up. Pure.
// src/knights/game/grounds.ts joins it to the purse, the land and the calendar.
import type { BuildingId } from '../../art/knights/village/catalogue';
import { isPlotId, type PlotId } from '../../art/knights/village/plots';
import type { CompetitionId } from '../tourney/content';
import { SITE_FOR, SITE_IDS, type PlotSite, type SiteId } from './content';
import { GROUNDS, SITES } from './tuning';

export interface GroundsState {
  /** Everything there is, and the first turn each can be used. */
  built: Readonly<Partial<Record<SiteId, number>>>;
  /** The plots the field and the track are on. */
  at: Readonly<Partial<Record<PlotSite, PlotId>>>;
  /** The castle has been stormed, and nobody has put it back up. */
  fallen?: true;
}
export const newGrounds = (): GroundsState => ({ built: {}, at: {} });
export const isPlotSite = (id: SiteId): id is PlotSite => SITES[id].plot === true;

export const isBuilt = (g: GroundsState, id: SiteId): boolean => g.built[id] !== undefined;
/** Whether it can be used on this turn. */
export const isReady = (g: GroundsState, id: SiteId, turn: number): boolean => (g.built[id] ?? Infinity) <= turn && !(id === 'castle' && g.fallen);
/** What an event still needs, or null for nothing. */
export const siteNeeded = (g: GroundsState, event: CompetitionId, turn: number): SiteId | null => { const id = SITE_FOR[event]; return id && !isReady(g, id, turn) ? id : null; };
/** The plots nobody can live on. */
export const plotsTaken = ({ at }: GroundsState): PlotId[] => Object.values(at);
/** What is on a plot, if anything is. */
export const siteOn = ({ at }: GroundsState, plot: PlotId): PlotSite | null => (at.field === plot ? 'field' : at.track === plot ? 'track' : null);

/** What it costs today. A castle that has only fallen over is cheap to stand up again. */
export function sitePrice(g: GroundsState, id: SiteId, has: (b: BuildingId) => boolean): number {
  const { crowns, half } = SITES[id];
  return id === 'castle' && g.fallen ? GROUNDS.again : half && has(half) ? crowns / 2 : crowns;
}
/** Start on it. It is ready `GROUNDS.weeks` from now. */
export function startSite(g: GroundsState, id: SiteId, turn: number, plot?: PlotId): GroundsState {
  const { fallen, ...rest } = g;
  return { ...rest, ...(fallen && id !== 'castle' ? { fallen } : {}), built: { ...g.built, [id]: turn + GROUNDS.weeks }, at: isPlotSite(id) && plot ? { ...g.at, [id]: plot } : g.at };
}
export const moveSite = (g: GroundsState, id: PlotSite, plot: PlotId): GroundsState => ({ ...g, at: { ...g.at, [id]: plot } });
/** The plot has gone, and whatever was on it. */
export function loseSite(g: GroundsState, id: PlotSite): GroundsState {
  const { [id]: _, ...built } = g.built, { [id]: __, ...at } = g.at;
  return { ...g, built, at };
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
/** What is wrong with a saved one, or null. */
export function checkGrounds(v: unknown): string | null {
  if (!isRecord(v) || !isRecord(v.built) || !isRecord(v.at)) return 'not a showground';
  const { built, at } = v;
  if (!Object.entries(built).every(([id, turn]) => (SITE_IDS as readonly string[]).includes(id) && Number.isInteger(turn))) return 'nobody knows what has been built';
  if (!Object.entries(at).every(([id, plot]) => (id === 'field' || id === 'track') && isPlotId(plot))) return 'the field is nowhere';
  return (['field', 'track'] as const).every((id) => (built[id] === undefined) === (at[id] === undefined)) && (at.field === undefined || at.field !== at.track) && (v.fallen === undefined || v.fallen === true) ? null : 'the field is nowhere';
}
