// src/knights/ui/boast.ts — the same chalk in the square, in the calendar and in a rival's mouth.
import { inTown } from '../../art/knights';
import { chalkArt } from '../../art/knights/boast';
import type { Guest } from '../../labs/knights/villageStage';
import { el } from '../../ui/dom';
import { bareWat, boastResult, forecastOf, mayBoast, quotedAt, sworn, type Desk, type Game } from '../game';
import { FrameCache } from '../joust/canvas';
import { houseName } from '../neighbours';
import { BOAST_WORDS as W } from '../stages';
import type { Stop } from '../tourney';
import { lordFace } from './lordFaces';
import { isCalm } from './motion';
import { button } from './parts';

export const CHALK = 'boast';
const art = new FrameCache(12), where = inTown({ gx: 8.2, gy: 5.75 });
export function chalkAbout(game: Game, ms: number): Guest[] {
  const forecast = forecastOf(game);
  if (!forecast) return [];
  const p = sworn(game), bare = bareWat(game), mark = p ? p.kind === 'rival' ? p.house : p.place : forecast.place, f = isCalm() ? 0 : Math.floor(ms / 900) % 2;
  const image = art.get([mark, !!p, bare, f].join('/'), () => chalkArt(mark, !!p, bare, f));
  return [{ id: CHALK, ...where, right: true, image, shadow: 25, whole: true, calls: mayBoast(game) }];
}

export function boastLinks(desk: Desk<Game>): HTMLElement[] {
  const game = desk.game(), forecast = forecastOf(game), p = sworn(game), last = boastResult(game, game.house.season - 1);
  if (!forecast) return [];
  const name = p ? W.theWall : mayBoast(game) ? W.first(forecast.place) : W.men;
  return [el('div', { class: 'kh-row kh-gap' },
    button(name, () => desk.go('boast'), { note: p ? W.scratched(p) : forecast.line }).node,
    ...(last ? [button(W.table(last.season), () => desk.go('boast', 'last'), { note: W.hat(last) }).node] : []))];
}

export function boastQuote(game: Game, stop: Stop): HTMLElement[] {
  const q = quotedAt(game, stop);
  if (!q) return [];
  const face = lordFace(game, q.house, 42);
  return [el('div', { class: 'kh-row kn-card kn-paper' }, ...(face ? [face] : []),
    el('p', {}, el('strong', { text: houseName(game, q.house) }), ' ', q.line))];
}
