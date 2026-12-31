// src/knights/ui/barrow.ts — Barrow Hill in the village: the mound behind the keep, and its lanterns, which light one after another for
// whoever has just come home from it. One more burns in the doorway while somebody is still down there, and once anybody has been lost to it
// there is a stone beside it, for good.
import { BARROW_AT, barrowHillArt, knightStoneArt, seasonOf, STONE_AT } from '../../art/knights';
import type { Guest } from '../../labs/knights/villageStage';
import { holdsShovel, isOpen, remembered, type Game } from '../game';
import { timeOfYear, turnOf } from '../house';
import { toCanvas } from '../joust/canvas';
import { isCalm } from './motion';
import { houseAudio } from './settings';

/** What the guests are called when they are tapped. */
export const BARROW = 'barrow', STONE = 'stone';
/** Long enough for the view to get there, and then between one lantern and the next. */
const WAIT = 900, EACH = 320;
/** The lantern in the doorway burns for most of this, and is low for the rest of it. */
const BLINK = { every: 2200, low: 420 } as const;
const painted = new Map<string, HTMLCanvasElement>();
const once = (key: string, paint: () => Parameters<typeof toCanvas>[0]): HTMLCanvasElement => { let c = painted.get(key); if (!c) painted.set(key, c = toCanvas(paint())); return c; };
const lately = ({ delve: { last }, house }: Pick<Game, 'delve' | 'house'>): number => (last && last.turn === turnOf(house) ? last.turn : 0);

export interface Barrow { about(): Guest[]; /** Whoever is looking at the village: whether to show them the hill, because somebody is just home from it. */ look(): boolean }
/** `game` is asked for afresh every time. A trip that was over before the house was opened isn't news. */
export function barrowIn(game: () => Game): Barrow {
  let shown = lately(game()), from: number | null = null, lit = 0, soon = false;
  return {
    look() {
      const now = lately(game());
      if (!now || now === shown) return false;
      shown = now; from = null; lit = 0; soon = !isCalm() && !!game().delve.deepest;
      return true;
    },
    // By the clock and not the village's own time, which can be stopped.
    about() {
      const ms = performance.now(), g = game(), deep = g.delve.deepest?.floor ?? 0, season = seasonOf(timeOfYear(g.house));
      if (!isOpen(g, 'delve')) return [];
      let on = deep;
      if (soon) {
        from ??= ms; on = Math.min(deep, Math.max(0, Math.floor((ms - from - WAIT) / EACH) + 1));
        if (on > lit) { lit = on; const best = on === deep && !!g.delve.last?.record; houseAudio().playSfx(best ? 'helmet' : 'settle', { gain: best ? 0.8 : 0.5, pitch: best ? 1.8 : 1 + on * 0.08 }); }
        if (on === deep) soon = false;
      }
      const door = !g.delve.below ? undefined : !isCalm() && ms % BLINK.every > BLINK.every - BLINK.low ? 'low' : 'burning';
      const cat = !!g.delve.hand?.taken.includes('cat') && !g.delve.trip?.now.wall?.taken;
      const shovel = !door && holdsShovel(g);
      // The stone is first, because it is in front.
      return [...(remembered(g).length ? [{ id: STONE, ...STONE_AT, right: true, image: once(`stone/${g.house.colours}/${season}`, () => knightStoneArt(g.house.colours, season)), shadow: 13, whole: true }] : []),
        { id: BARROW, ...BARROW_AT, right: true, image: once(`${on}/${season}/${door ?? ''}/${cat}/${shovel}`, () => barrowHillArt(on, season, door, cat, shovel)), shadow: 38, whole: true }];
    },
  };
}
