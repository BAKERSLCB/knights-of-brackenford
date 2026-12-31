// Meet Rohese twice. All four competitions, both building bills and every lesson come from
// the game. The house can afford its tiltyard before Pip goes out in week four.
import { inTown } from '../../../art/knights/village/layout';
import * as G from '../../../knights/game';
import { buildAt, sendTo, setPriority } from '../../../knights/house';

function must(r: { ok: true; game: G.Game } | { ok: false; message: string }): G.Game {
  if (!r.ok) throw new Error(r.message);
  return r.game;
}

function finish(game: G.Game): G.Game {
  while (!G.isOver(game.competitions.running!)) game = G.leaveThemToIt(game);
  return G.nextWeek(G.finish(game).game);
}

export function rematch(seed = 141) {
  const start = G.newGame({ seed, name: 'Briarwood', colours: 'lastlight-teal' });
  const ring = inTown({ gx: 13, gy: 5 }), made = buildAt(start, 'sparringRing', ring.gx, ring.gy);
  if (!made.ok) throw new Error(made.message);
  let game = sendTo(made.game, 'pip', made.uid);
  for (const id of ['torra', 'cael']) {
    const offer = game.competitions.calendar.find((o) => o.week === game.house.week)!;
    game = finish(G.toMine(must(G.enterCompetition(game, offer.id, [id]))));
  }
  const yard = inTown({ gx: 10, gy: 11 });
  game = must(buildAt(G.nextWeek(game), 'tiltyard', yard.gx, yard.gy));
  game = must(G.setOffWith(game, 'alone', [], ['pip']));
  const lists = G.toMine(must(G.enterCompetition(game, G.nextUp(game)!.id, ['pip'])));
  const home = finish(G.rideCall(lists, 'high').game);
  const training = setPriority(home, 'pip', 'defense');
  return { lists, home, training, returnMatch: G.nextWeek(training) };
}
