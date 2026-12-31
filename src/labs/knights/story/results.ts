// The little house in the Crier's table. No score, standing, fee or headline supplied.
import * as G from '../../../knights/game';

function must(result: { ok: true; game: G.Game } | { ok: false; message: string }): G.Game {
  if (!result.ok) throw new Error(result.message);
  return result.game;
}

/** End week six without going to the lists. Grubb passes Briarwood while the house is away. */
export function pigeonWeek(): G.Game {
  const house = G.newGame({ seed: 141, name: 'Briarwood', colours: 'lastlight-teal' });
  const weekFour = G.nextWeek(G.nextWeek(G.nextWeek(house)));
  const alone = must(G.setOffWith(weekFour, 'alone', [], ['pip']));
  const lists = G.toMine(must(G.enterCompetition(alone, G.nextUp(alone)!.id, ['pip'])));
  let game = G.rideCall(lists, 'high').game;
  while (!G.isOver(game.competitions.running!)) game = G.leaveThemToIt(game);
  return G.nextWeek(G.nextWeek(G.finish(game).game));
}
