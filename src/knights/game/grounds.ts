// src/knights/game/grounds.ts — your showground in the house game: building it, moving it, which plots it keeps families off, and what
// a house from before there was one is given. The rules are in src/knights/grounds/.
import { building } from '../../art/knights/village/catalogue';
import { FAMILIES, FAMILY_WORDS } from '../families';
import {
  checkGrounds, GROUNDS_WORDS as W, isBuilt, isPlotSite, isReady, loseSite, moveSite, newGrounds, SITE_FOR, SITE_TEXT, siteNeeded, sitePrice, SITES, startSite, type GroundsState, type PlotSite, type SiteId,
} from '../grounds';
import { note, spend, turnOf } from '../house';
import { groundOf, plotsOf, PLOT_NAMES, type PlotId } from '../land';
import { COMPETITION_NUMBERS, type CompetitionId } from '../tourney';
import { playable } from './competitions';
import { familyOn, freePlots } from './families';
import { isOpen } from './opening';
import { hasSaid } from './steward';
import type { System } from './system';
import { SEAT_WORDS } from '../seat';
import type { Game } from './systems';
import { stageNow, yourStage } from './tour';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const has = (game: Game) => (id: string): boolean => game.village.buildings.some((b) => b.id === id);
const lower = (id: SiteId): string => SITE_TEXT[id].name.toLowerCase();

// ── What there is ──────────────────────────────────────────────────────────

/** Whether this can be used this week, or in the week `on`. */
export const siteReady = (game: Pick<Game, 'grounds' | 'house'>, id: SiteId, on = turnOf(game.house)): boolean => isReady(game.grounds, id, on);
/** Whether you have what this event is held on. */
export const canHold = (game: Pick<Game, 'grounds' | 'house'>, event: CompetitionId, on = turnOf(game.house)): boolean => siteNeeded(game.grounds, event, on) === null;
/** The least there has to be before anybody can come, less what there is. */
export const stillNeeds = (game: Pick<Game, 'grounds' | 'house'>, on = turnOf(game.house)): SiteId[] => (['field', 'lists'] as const).filter((id) => !isReady(game.grounds, id, on));
/** What it costs you today. */
export const groundsPrice = (game: Game, id: SiteId): number => sitePrice(game.grounds, id, has(game));
/** What makes it half price, and whether the town has that. */
export function halfFor(game: Game, id: SiteId): { name: string; has: boolean } | null { 
  const { half } = SITES[id], name = half && building(half).name.toLowerCase();
  return half && name ? { name: name.endsWith('s') ? name : `a ${name}`, has: has(game)(half) } : null;
}

/** Grazing of yours with nobody on it, nor anybody it is being kept for. */
export const openGrazing = (game: Game): PlotId[] => freePlots(game).filter((p) => groundOf(p) === 'grazing');
/** Whether giving this plot away would leave nowhere for a field. */
export const isLastField = (game: Game, plot: PlotId): boolean => !isBuilt(game.grounds, 'field') && groundOf(plot) === 'grazing' && openGrazing(game).every((p) => p === plot);
const races = (): boolean => 'chariots' in COMPETITION_NUMBERS && playable('chariots' as CompetitionId);
/** Everything there is to build. The track waits until somebody races on one. */
export const sitesToBuild = (): SiteId[] => (Object.keys(SITES) as SiteId[]).filter((id) => id !== 'track' || races());

/** Why there is no plot for it. */
function noPlot(game: Game): string {
  const grass = plotsOf(game.house.land, 'you').filter((p) => groundOf(p) === 'grazing' && !Object.values(game.grounds.at).includes(p)), [plot] = grass;
  if (!plot) return W.no.noLand;
  const who = familyOn(game, plot);
  return who ? W.no.lived(FAMILY_WORDS.up(`${FAMILIES[who].name} ${FAMILIES[who].one ? 'lives' : 'live'}`), PLOT_NAMES[plot]) : W.no.kept(PLOT_NAMES[plot]);
}
/** Why it can't be built now, or null. */
export function whyNotBuild(game: Game, id: SiteId, plot?: PlotId): string | null {
  const { grounds } = game, { after } = SITES[id], price = groundsPrice(game, id);
  if (!isOpen(game, 'hosting')) return W.no.early;
  if (game.house.turnedOut) return SEAT_WORDS.no.keep;
  if (!sitesToBuild().includes(id)) return W.no.chariots;
  if (isBuilt(grounds, id) && !(id === 'castle' && grounds.fallen)) return siteReady(game, id) ? W.no.built : W.no.going;
  if (after && !isBuilt(grounds, after)) return W.no.after(lower(after));
  if (isPlotSite(id)) { const open = openGrazing(game); if (!open.length) return noPlot(game); if (plot && !open.includes(plot)) return W.no.plot; }
  return price > game.house.crowns ? W.no.poor(price - game.house.crowns) : null;
}
/** Pay for it. It is ready next week. The field and the track go on `plot`, or on the first that will do. */
export function buildSite(game: Game, id: SiteId, plot?: PlotId): Done {
  const message = whyNotBuild(game, id, plot);
  if (message) return { ok: false, message };
  const paid = spend(game.house, groundsPrice(game, id), W.paid(lower(id)));
  return paid.ok ? { ok: true, game: { ...game, house: paid.house, grounds: startSite(game.grounds, id, turnOf(game.house), isPlotSite(id) ? plot ?? openGrazing(game)[0] : undefined) } } : paid;
}

/** Why the field or the track can't go to this plot, or null. It costs nothing, and nobody has to wait. */
export function whyNotMoveSite(game: Game, id: PlotSite, plot: PlotId): string | null {
  const { at } = game.grounds;
  if (!at[id]) return W.no.none;
  if (at[id] === plot) return W.no.here;
  if (stageNow(game)?.host === game.house.colours) return W.no.stage;
  return openGrazing(game).includes(plot) ? null : W.no.plot;
}
export function moveField(game: Game, id: PlotSite, plot: PlotId): Done {
  const message = whyNotMoveSite(game, id, plot);
  return message ? { ok: false, message } : { ok: true, game: { ...game, grounds: moveSite(game.grounds, id, plot), house: note(game.house, { what: 'news', text: W.moved(lower(id), PLOT_NAMES[plot]) }) } };
}

// ── The week ───────────────────────────────────────────────────────────────

/** Whatever stood on land you have lost goes with it, and the castle comes down if it was stormed this week. */
function weekOver(start: Game): Game {
  const stop = stageNow(start), stormed = stop?.host === start.house.colours && siteReady(start, 'castle') && stop.events.some((o) => SITE_FOR[o.competition] === 'castle');
  const game = stormed ? { ...start, grounds: { ...start.grounds, fallen: true as const } } : start;
  return (Object.entries(game.grounds.at) as [PlotSite, PlotId][]).filter(([, plot]) => game.house.land.plots[plot].owner !== 'you')
    .reduce((g, [id, plot]) => ({ ...g, grounds: loseSite(g.grounds, id), house: note(g.house, { what: 'news', text: W.lost(lower(id), PLOT_NAMES[plot]) }) }), game);
}

/** A house that was holding stages before there was anything to build: it has lists, whatever its last two events were held on, and a field if there is a plot for one. */
export function groundsFromBefore(game: Game): Game {
  if (!isOpen(game, 'hosting')) return game;
  const { booked, held } = game.hosting, now = turnOf(game.house), last = booked?.events ?? [...held].reverse().find((h) => h.events)?.events ?? yourStage(game)?.events.map((o) => o.competition) ?? [];
  const sites = new Set<SiteId>(['lists', ...last.flatMap((e) => SITE_FOR[e] ?? [])]), [plot] = openGrazing(game);
  return { ...game, grounds: { built: Object.fromEntries([...(plot ? ['field' as const] : []), ...sites].map((id) => [id, now])), at: plot ? { field: plot } : {} } };
}

export const grounds: System<Game, 'grounds'> = {
  id: 'grounds',
  fresh: (): GroundsState => newGrounds(),
  check: checkGrounds,
  steps: [{ id: 'grounds', when: 'season', run: weekOver }],
  screens: [{ id: 'grounds', label: 'Your showground', at: 'keep', when: (game) => isOpen(game, 'hosting'), hello: 'grounds',
    notice: (game) => (isOpen(game, 'hosting') && !hasSaid(game, 'grounds') ? 'Build a showground' : null), load: () => import('../ui/screens/grounds') }],
};
