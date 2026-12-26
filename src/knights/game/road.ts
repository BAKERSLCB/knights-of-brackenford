// The standings before the other towns send their scores. Viewing them never plays an event for the user.
import { ordinal } from '../../utils/ordinal';
import { atHome } from '../house';
import { pointsFrom, pointsShort, racePay, score, TOURNEY_TUNING, uninvited, type Competition, type Offer, type RaceRow } from '../tourney';
import { raceIn } from './competitions';
import type { Game } from './systems';

const { circuit: T, season: { weeks } } = TOURNEY_TUNING;

export function currentRace(game: Game): RaceRow[] {
  return raceIn({ ...game, circuit: game.competitions.ridden.reduce(score, game.circuit) });
}

export function stakes(offer: Offer): string | undefined {
  if (offer.week >= weeks || (offer.season === 1 && offer.week < T.newsFrom)) return;
  const p = racePay(offer);
  if (!p) return;
  const title = 'Grand points · ';
  if (p.silver) return p.bronze ? title + `${p.best}, ${p.silver}, ${p.bronze} for the top three · ${p.ride} otherwise`
    : title + `${p.silver} to lose · ${p.best} to win`;
  return title + `${p.ride} to ride · ` + (p.first === p.best ? `${p.best} to win` : `${p.first} for one win · ${p.best} for all`);
}

/** When a tie goes across the cut, our household gets first refusal. */
export function throughOnTie(table: readonly RaceRow[], row: RaceRow): boolean {
  return row.through && table[T.places]?.points === row.points;
}

export function raceNote(g: Game, offer: Offer, table: readonly RaceRow[], id: string): string | undefined {
  const row = table.find(r => r.id === id);
  if (!row) return;
  const here = `${ordinal(row.place)} · ${row.points} pts`;
  if (offer.competition === 'grand') {
    if (row.through) return here + (throughOnTie(table, row) ? ' · in on a tie' : ' · qualified');
    const free = atHome(g.house).map(k => k.id);
    return free.includes(id) && !uninvited(table, [id], free) ? 'Local hero’s place' : here;
  }
  if (!stakes(offer)) return;
  return here + (row.through ? ' · in for now' : ` · ${pointsShort(table,id)} short now`);
}

export function resultNote(g: Game, c: Competition, id: string): string | undefined {
  if (!stakes(c.offer)) return;
  const earned = pointsFrom(c)[id];
  if (!earned) return;
  const row = currentRace(g).find(r => r.id === id);
  return row ? `Grand +${earned} · ${row.points} so far. Others still riding.` : undefined;
}
