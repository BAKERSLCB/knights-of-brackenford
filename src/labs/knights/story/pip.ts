// Pip’s book starts in an ordinary house. The second year follows the Defense branch.
import * as G from '../../../knights/game';
import { turnOf } from '../../../knights/house';
import { rematch } from './rematch';

function must(r: { ok: true; game: G.Game } | { ok: false; message: string }): G.Game {
  if (!r.ok) throw new Error(r.message);
  return r.game;
}

function rideOut(start: G.Game): G.Game {
  const stage = must(G.setOffWith(start, 'alone', [], ['pip']));
  return G.toMine(must(G.enterCompetition(stage, G.nextUp(stage)!.id, ['pip'])));
}

/** Aim high on every pass and go straight through the tent. The horse decides whether we make the final. */
export function aimHigh(g: G.Game): G.Game {
  while (!G.isOver(g.competitions.running!)) {
    g = G.toMine(G.rideCall(g, 'high').game);
  }
  return G.finish(g).game;
}

export function* pipStory() {
  const { lists, home, returnMatch } = rematch();
  yield turnOf(returnMatch.house);
  const automatic = rideOut(G.nextWeek(home)), defense = rideOut(returnMatch);
  const paper = G.nextWeek(aimHigh(defense));
  let hill = paper;
  while (turnOf(hill.house) < 17) {
    if (G.atLongTable(hill)) hill = G.leaveTable(hill);
    hill = G.nextWeek(hill);
    yield turnOf(hill.house);
  }
  return { lists, home, automatic, defense, paper, hill };
}
