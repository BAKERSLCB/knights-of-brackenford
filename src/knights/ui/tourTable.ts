// src/knights/ui/tourTable.ts — how the tour is told on a screen: the houses' table, what each event was and how it went.
import { crestArt, type HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import { toCanvas } from '../joust/canvas';
import { bestJousters, eightHouses, heldToday, seasonTable, tableAt, titleSums, type Game } from '../game';
import { SPARE_HOUSE } from '../neighbours';
import { jousterRows, movedSince, SHORT, STAGE_WORDS as SAY, SUMS_WORDS, type EventResult, type StageResult } from '../stages';
import { isKnockout, numbersOf, placings, pointsAt, textOf, type Competition, type Offer, type Stop } from '../tourney';
import { dressed } from './faces';
import { plural } from './words';
import { houseNamed } from './houseNames';
import { lordFace } from './lordFaces';

/** How big a face is in a table, in CSS pixels. */
const FACE = 32;
/** The badge you ride under, where every other house has a face. */
export function yourCrest({ house: { colours, knights }, banner: { raised } }: Game): HTMLElement {
  const node = el('span', { class: 'kh-face is-crest', attrs: { 'aria-hidden': 'true' } }, toCanvas(crestArt(colours, raised?.badge ?? knights[0]?.look.emblem ?? 'cross', raised?.pattern)));
  node.style.width = node.style.height = `${FACE}px`;
  return node;
}
/** Some words with the part that a narrow table does without: "House" and "points" go unseen there, and are still read out. */
function inTwo(text: string, spare: RegExp): (Node | string)[] {
  const part = spare.exec(text)?.[0], word = part && el('span', { class: 'kh-spare', text: part });
  return !word ? [text] : text.startsWith(part) ? [word, text.slice(part.length)] : [text.slice(0, -part.length), word];
}
/** Which way a house has gone since the last stage. */
const moved = (by: number): HTMLElement[] => (by ? [el('i', { class: `kh-moved${by < 0 ? ' is-down' : ''}`, attrs: { 'aria-hidden': 'true' } }), el('span', { class: 'kn-spoken', text: `, ${SUMS_WORDS.moved(by)}` })] : []);
/** The houses in order, each with whoever runs it. `note` goes after a name, or under it if it is a longer story, and `out` strikes it off. */
export function houseTable(game: Game, rows: readonly { house: HouseId; points: number; note?: string; by?: number; out?: boolean }[], told = false): HTMLElement {
  const yours = game.house.colours;
  return el('ol', { class: `kh-race kh-tour kh-houses${told ? ' is-told' : ''}` }, ...rows.map((r, i) => dressed(el('li', { class: `kh-flag${r.house === yours ? ' is-mine' : ''}${r.out ? ' is-struck' : ''}` }, el('span', { text: rows[0]?.points ? ordinal(i + 1) : '–' }, ...moved(r.by ?? 0)), lordFace(game, r.house, FACE) ?? yourCrest(game),
    el('div', {}, el('strong', {}, ...inTwo(houseNamed(r.house), SPARE_HOUSE)), ...(r.out ? [el('span', { class: 'kn-spoken', text: `, ${SUMS_WORDS.struck}` })] : []), ...(r.house === yours ? [' ', el('small', { text: 'yours' })] : []), ...(r.note ? [' ', el('small', { text: r.note })] : [])), el('span', {}, ...inTwo(plural(r.points, 'point'), / .*$/))), r.house)));
}
/** The season so far: who has gone up or down since the last stage, and near the end, who can no longer win it. */
export function seasonHouses(game: Game): HTMLElement {
  const by = movedSince(eightHouses(game), game.stages.results), out = titleSums(game)?.out ?? [];
  return houseTable(game, seasonTable(game).map((r) => ({ ...r, by: by[r.house] ?? 0, out: out.includes(r.house), ...(r.stages ? { note: SAY.best_(r.stages) } : {}) })));
}

/** The best jousters so far, the first few and the best of yours, and how they are counted. */
export function jousters(game: Game): HTMLElement {
  const { colours } = game.house, rows = jousterRows(bestJousters(game), colours), { title, how, none, yours, record } = SAY.plume;
  return el('section', { class: 'kh-jousters' }, el('h2', { class: 'kh-gap', text: title }), el('p', { class: 'kn-soft', text: how }), ...(rows.length ? [el('ol', { class: 'kh-race kh-tour' }, ...rows.map((r) => dressed(el('li', { class: `kh-flag${r.house === colours ? ' is-mine' : ''}` }, el('span', { text: ordinal(r.place) }),
    el('div', {}, el('strong', { text: r.name }), ' ', el('small', { text: `${r.house === colours ? yours : houseNamed(r.house)}. ${record(`${plural(r.won, 'joust')} won`, r.falls)}` })), el('span', { text: plural(r.points, 'point') })), r.house)))] : [el('p', { text: none })]));
}

/** How far a house got in a knockout, from what it was paid. */
const howFar = (offer: Offer, points: number): string => { const { won, final, semi, first } = SAY.score.how; return points === pointsAt(offer, 1) ? won : points === pointsAt(offer, 2) ? final : points === pointsAt(offer, 3) ? semi : first; };
/** The houses at one stage, and what each of them did for its points: how far it got if there was only the joust, and otherwise what each event paid. */
export const stageHouses = (game: Game, stop: Stop, result: StageResult): HTMLElement => houseTable(game, tableAt(game, result).map((r) => {
  const only = stop.events.length === 1 ? stop.events[0]! : null, paid = result.events.flatMap((e) => (e.points[r.house] ? [`${SHORT[e.competition] ?? textOf(e).title} ${e.points[r.house]}`] : []));
  return { ...r, note: only ? (result.events[0]?.points[r.house] === undefined ? '' : howFar(only, r.points)) : paid.join(', ') };
}), true);
/** Halfway through a knockout: what this next one is for. */
export function aheadText({ offer, bouts, ties = [], mine, entrants }: Competition): string | null {
  const house = entrants.find((e) => mine.includes(e.id))?.house, won = bouts.filter((b) => mine.includes(b.winner)).length + ties.filter((t) => t.winner === house).length;
  return offer.stage && isKnockout(offer) ? SAY.score.ahead(won, plural(pointsAt(offer, [5, 3, 2][won]!), 'point'), plural(pointsAt(offer, 1), 'point')) : null;
}
/** What an event of the tour was worth to your house, once it is over. */
export function earnedText(c: Competition): string | null {
  if (!c.offer.stage || !c.mine.length) return null;
  const place = placings(c).find((p) => c.mine.includes(p.id))!.place, got = plural(pointsAt(c.offer, place), 'point');
  return !isKnockout(c.offer) ? SAY.score.ranked(got) : place === 1 ? SAY.score.earnedAll(got) : SAY.score.earned(got, plural(pointsAt(c.offer, 1), 'point'));
}
/** Why a knight who won didn't ride the next one, if it was the horse. */
export function lameText(c: Competition): string | null {
  const at = c.bouts.findIndex((b) => b.lame && c.mine.includes(b.lame)), won = c.bouts[at], next = won && c.bouts.slice(at + 1).find((b) => b.by === 'walkover' && (b.left === won.lame || b.right === won.lame));
  if (!won || !next) return null;
  const name = (id: string): string => c.entrants.find((e) => e.id === id)!.name;
  return SAY.score.lame(name(won.lame!), won.label.toLowerCase(), name(next.winner));
}

/** The last of it, for anybody who wasn't watching. */
export function finalText(c: Competition): string {
  const tie = c.ties?.[c.ties.length - 1], places = placings(c), at = (place: number): string => { const id = places.find((p) => p.place === place)?.id; return c.entrants.find((e) => e.id === id)?.name ?? ''; };
  if (tie) { const won = tie.winner === tie.left, lost = won ? tie.right : tie.left; return SAY.final.houses(houseNamed(tie.winner), houseNamed(lost), won ? tie.score.left : tie.score.right); }
  if (c.races) { const house = (place: number): string => houseNamed(c.entrants.find((e) => e.id === places.find((p) => p.place === place)!.id)!.house); return SAY.final.ranked(house(1), house(2)); }
  const bout = numbersOf(c.offer).shape === 'knockout' ? c.bouts[c.bouts.length - 1] : undefined;
  if (!bout) return SAY.final.ranked(at(1), at(2));
  const won = bout.winner === bout.left, { left, right } = bout.score;
  if (bout.by === 'floored' || bout.by === 'yield' || bout.by === 'judges') return SAY.final[({ floored: 'floored', yield: 'yielded', judges: 'judged' } as const)[bout.by]](at(1), at(2));
  return bout.by === 'walkover' ? SAY.final.walkover(at(1), at(2)) : bout.fallen === (won ? bout.right : bout.left) ? SAY.final.fell(at(1), at(2)) : SAY.final.joust(at(1), at(2), won ? left : right, won ? right : left);
}

/** Your own part in it, where the points don't say it by themselves. */
const told = (offer: Offer, points: number | undefined): HTMLElement[] => (points === undefined ? [el('small', { text: SAY.score.away })] : isKnockout(offer) ? [el('small', { class: 'kh-event-yours', text: SAY.score.yours(howFar(offer, points)) })] : []);

/** One line for each event of a stage. A secret stays one until you are there. */
export function eventRow(game: Game, offer: Offer, { result, next, there }: { result?: EventResult | undefined; next: boolean; there: boolean }): HTMLElement {
  const secret = offer.stage?.secret && !there && !result, held = heldToday(game).find((c) => c.offer.id === offer.id), text = secret ? SAY.secret : textOf(offer), mine = result?.points[game.house.colours] ?? 0;
  const row = el('li', { class: `kh-event${next ? ' is-next' : ''}${result ? ' is-over' : ''}` }, el('div', {}, el('b', { text: text.title }), el('small', { text: result ? (held ? finalText(held) : SAY.final.won(result.name ?? houseNamed(result.house))) : text.pitch }), ...(result ? told(offer, result.points[game.house.colours]) : [])),
    el('span', { class: 'kh-event-points', text: result ? plural(mine, 'point') : next ? SAY.next : '' }));
  return result ? dressed(row, result.house) : row;
}
