// src/knights/game/troubled.ts — what a raid or an uprising means for everybody else's sums. Only questions, and nothing imported that
// could ask one back, so the estate, the road and the undone list can all use them.
import { homeOf } from './families';
import { seasonAt, dayOf, turnOf } from '../house';
import type { FamilyId } from '../families';
import type { PlotId } from '../land';
import type { Past, Raid, Ruin } from '../trouble';
import type { Game } from './systems';

type Has = Pick<Game, 'house' | 'trouble'>;
/** A raid on its way that you can still do something about, this week or next. */
export const raidComing = ({ trouble: { raid } }: Has): Raid | null => (raid && !raid.done ? raid : null);
/** One that comes this week and hasn't yet. */
export const raidToday = (game: Has): Raid | null => { const raid = raidComing(game); return raid?.turn === turnOf(game.house) ? raid : null; };
/** What raiders left of a plot, until the season ends. */
export const ruinOn = ({ trouble: { ruins } }: Has, plot: PlotId): Ruin | null => ruins[plot] ?? null;
/** Whether what was growing there is gone for this year. */
export const cropLost = (game: Has, plot: PlotId): boolean => ruinOn(game, plot)?.loot === 'crop';
/** Weeks until anybody pays again, or 0. */
export const strikeLeft = ({ trouble: { strike }, house }: Has): number => Math.max(0, strike - turnOf(house));
/** Why this family has nothing to pay you with, whatever they think of you, or null. */
export function cantPay(game: Pick<Game, 'house' | 'trouble' | 'families'>, id: FamilyId): 'strike' | 'ruined' | null {
  const home = homeOf(game, id), ruin = home && ruinOn(game, home);
  return strikeLeft(game) ? 'strike' : ruin && !ruin.mended ? 'ruined' : null;
}
/** What went wrong on your land in a season: plots raiders got to, and uprisings. */
export function troubleIn(game: Has, season: number): { raids: number; uprisings: number } {
  const bad = game.trouble.past.filter((p) => seasonAt({ ...dayOf(game.house), turn: p.turn }) === season && (p.what === 'uprising' || !p.good)), of = (what: Past['what']): number => bad.filter((p) => p.what === what).length;
  return { raids: of('raid'), uprisings: of('uprising') };
}
