// src/knights/game/crier.ts — the week's paper, printed each new week and kept until the next few push it out.
import { isHouseId, telltalesOf, type Figure } from '../../art/knights';
import { CRIER, printCrier, sporting, type Column, type Edition, type Sitter, type SportsDesk, type Story } from '../crier';
import { knightIn, turnOf } from '../house';
import { countsForPlume } from '../stages';
import { isOver, isPassing, type Bout } from '../tourney';
import { forecastOf } from './boast';
import { houseThen } from './falls';
import { asSeen } from './hats';
import { elsewhere, rivalsOf } from './houses';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';
import { eightHouses, heldToday } from './tour';

export interface CrierState { /** The last few editions, oldest first. */ back: readonly Edition[] }

/** This week's paper, or null before there has been one. */
export const latest = (game: Game): Edition | null => game.crier.back[game.crier.back.length - 1] ?? null;

/** Keep the face on this page even if the knight changes hands. No copy of their record or their wishes. */
function portrait(game: Game, id: string): Figure | undefined {
  const knight = knightIn(game.house, id) ?? rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === id);
  const who = knight ? asSeen(game, knight) : game.longTable.night?.nominees.find((n) => n.knight.id === id)?.knight;
  if (!who) return undefined;
  const visible = telltalesOf(who);
  return { look: who.look, mount: who.mount, ...(visible.length ? { traits: visible } : {}) };
}

/** Before the stage is cleared away. Nobody behind a mask, no walkovers, no guess at a missing face.
 * The draw tells us which house they rode for, even on a Monday when their name is on a bill of sale. */
function pressFor(game: Game): Column | null {
  const { house, stages, crier: { back } } = game, gone = house.lastWeek;
  if (!gone || stages.season !== gone.season) return null;
  const { season, week } = gone, stage = stages.results.find((s) => s.week === week && s.done);
  if (!stage) return null;
  const turn = turnOf(house) - 1, houses = eightHouses(game).map((id) => ({ house: id, name: houseThen(game, id, turn) }));
  const moved = game.houses.moves.flatMap((m) => m.turn === turn && m.who ? [m.who.id] : []);
  const desk: SportsDesk = { season, week, houses, results: stages.results, forecast: forecastOf(game, season), moved };
  const lists = heldToday(game).find((c) => c.offer.season === season && c.offer.week === week && c.offer.stage?.id === stage.id
    && stage.events.some((e) => e.id === c.offer.id) && countsForPlume(c) && isOver(c));
  if (lists) {
    const sitter = (id: string): Sitter | null => {
      const e = lists.entrants.find((r) => r.id === id);
      if (!e || isPassing(e) || !houses.some((h) => h.house === e.house)) return null;
      const figure = portrait(game, id);
      return figure ? { id, name: e.name, house: e.house, figure } : null;
    };
    const other = (b: Bout): string => b.winner === b.left ? b.right : b.left;
    const last = lists.bouts[lists.bouts.length - 1];
    if (last && last.by !== 'walkover') {
      const won = sitter(last.winner), next = sitter(other(last));
      if (won && next && won.house !== next.house) desk.final = [won, next];
    }
    const mine = (id: string): boolean => lists.mine.includes(id);
    const bout = [...lists.bouts].reverse().find((b) => b.by !== 'walkover' && mine(b.left) !== mine(b.right));
    if (bout) {
      const won = !mine(bout.winner), rival = sitter(won ? bout.winner : other(bout)), ours = sitter(won ? other(bout) : bout.winner);
      if (rival && ours) desk.meeting = { rival, ours: ours.name, won, fall: bout.fallen !== other(bout) ? null : bout.early ? 'early' : 'late' };
    }
  }
  return sporting(desk, back);
}

/** Hand it the week's competitions before they are cleared away. Who came home from a quest is still in its news. */
export function printed(game: Game): Game {
  const { back } = game.crier, sport = pressFor(game);
  const edition = printCrier({ house: game.house, competitions: game.competitions.ridden, quests: game.quests.news, back, elsewhere: elsewhere(game), sport });
  if (!edition) return game;
  const seen = (s: Story): Story => {
    const picture = s.knightId && s.kind !== 'lostBelow' && portrait(game, s.knightId);
    return picture ? { ...s, portrait: picture } : s;
  };
  const paper = { ...edition, lead: seen(edition.lead), others: edition.others.map(seen) };
  return { ...game, crier: { back: [...back, paper].slice(-CRIER.memory) } };
}

const picture = (f: unknown): boolean => isRecord(f) && isRecord(f.look) && isRecord(f.mount)
  && (f.traits === undefined || (Array.isArray(f.traits) && f.traits.every((id) => typeof id === 'string')));
const story = (s: unknown): boolean => isRecord(s) && (s.portrait === undefined || picture(s.portrait));
const column = (p: unknown): boolean => p === undefined || (isRecord(p) && typeof p.kind === 'string' && typeof p.title === 'string' && typeof p.text === 'string'
  && typeof p.source === 'string' && Array.isArray(p.faces) && p.faces.every((f) => isRecord(f) && typeof f.id === 'string' && typeof f.name === 'string'
    && typeof f.house === 'string' && isHouseId(f.house) && picture(f.figure)));

export const crier: System<Game, 'crier'> = {
  id: 'crier',
  fresh: () => ({ back: [] }),
  check: (v) => (isRecord(v) ? firstProblem([Array.isArray(v.back) && v.back.every((e) => isRecord(e) && story(e.lead) && Array.isArray(e.others)
    && e.others.every(story) && Array.isArray(e.ads) && column(e.sport)), 'a page is missing']) : 'not an object'),
  morning: printed,
  // It comes to you every week. To read it again, it is in the menu and on the calendar.
  screens: [{ id: 'crier', label: 'The Crier', when: (game) => latest(game) !== null, load: () => import('../ui/screens/crier') }],
};
