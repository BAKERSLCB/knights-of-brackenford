// A friendly at the moment of retirement. This never goes through the competition system.
// In particular, there is no event id a clerk could add to an official record.
import type { Figure } from '../../art/knights';
import { startJoust, type JoustMatch } from '../../match/joust';
import { knightIn, turnOf, whereabouts } from '../house';
import { asFitted } from '../people';
import { branch } from '../people/roll';
import type { Entrant } from '../tourney';
import { asJouster } from '../tourney/sports';
import { asSeen } from './hats';
import type { Game } from './systems';

export interface Guest {
  who: Entrant;
  figure: Figure;
  as: 'pupil' | 'rival';
}
interface Ride { joust: JoustMatch; figures: { left: Figure; right: Figure } }

/** The lesson is on file. The opponent must still be around to take the other end of the lists. */
export function guestsFor(game: Game, id: string): Guest[] {
  const { hall, house, pages } = game, entry = hall.book[id], was = entry?.departed;
  if (!hall.rides?.[id] || !was?.figure || was.how !== 'retired' || was.turn + 1 !== turnOf(house) || knightIn(house, id)) return [];
  if (house.lastWeek?.lines.some((l) => l.what === 'lostBelow') || game.competitions.running) return [];
  const pupils = pages.raised.filter((p) => p.by?.id === id).map((p) => p.id);
  const riders = game.houses.houses.flatMap((h) => h.riders);
  return [...new Set([...pupils, ...entry.rivals ?? []])].flatMap((other): Guest[] => {
    if (id === other || game.delve.graves?.some((g) => g.id === other)) return [];
    const pupil = pupils.includes(other), local = knightIn(house, other);
    if (local && (!pupil || whereabouts(house, other).at !== 'home')) return [];
    const k = local ?? riders.find((r) => r.id === other);
    if (!k || k.look.bandaged) return [];
    const { name, order, stats, traits, move } = k;
    const who: Entrant = { id: other, name, order, stats, traits, ...(move && { move }),
      ...('house' in k ? { house: k.house, style: k.style } : { house: house.colours }) };
    return [{ who, figure: asSeen(game, k), as: pupil ? 'pupil' : 'rival' }];
  });
}

/** The farewell has its own draw. An interrupted one can be offered again on this same morning. */
export function farewellRide(game: Game, id: string, other: string): Ride | null {
  const guest = guestsFor(game, id).find((g) => g.who.id === other);
  const entry = game.hall.book[id]?.departed, riding = game.hall.rides?.[id];
  if (!guest || !entry?.figure || !riding) return null;
  const seed = branch(game.house.seed, `farewell ${entry.turn} ${id} ${other}`).int(0, 0x7fffffff);
  const mount = (rider: Entrant, { look }: Figure) => asJouster({
    ...rider, stats: asFitted('joust', rider.stats, look), ...(look.fitted && { fitted: look.fitted }),
  });
  const left = mount({ ...riding, id, name: entry.name, house: entry.colours, ...(entry.figure.traits && { traits: entry.figure.traits }) }, entry.figure);
  const joust = startJoust({ seed, left, right: mount(guest.who, guest.figure) });
  return { joust, figures: { left: entry.figure, right: guest.figure } };
}
