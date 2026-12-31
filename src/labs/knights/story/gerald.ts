// Honeyhill sits out the rest of the tour. Only the four starting contracts are extended.
// The roads, the eight bouts, the trick he learns and the result all come from the game.
import * as G from '../../../knights/game';
import { atHome, turnOf } from '../../../knights/house';
import { packFor } from '../../../knights/stages';
import type { CargoId } from '../../../knights/tourney';

function must(r: { ok: true; game: G.Game } | { ok: false; message: string }): G.Game {
  if (!r.ok) throw new Error(r.message);
  return r.game;
}

/** Stop before picking a knight or committing any kit. */
function* toGerald(start: G.Game, season: number): Generator<number, G.Game> {
  let g = start;
  while (g.house.season <= season) {
    if (g.longTable.night) g = G.leaveTable(g);
    const stop = G.stageNow(g);
    if (stop?.events.some((o) => o.season === season && o.beast?.gerald)) {
      const kits = new Set(stop.events.map(G.kitFor).filter((k): k is CargoId => !!k));
      g = must(G.setOff(g, 'wagon', packFor(kits), atHome(g.house).map((k) => k.id)));
      if (G.onTheRoad(g)) g = must(G.roadFight(g) ? G.rideOn(g) : G.takeWay(g, 'on'));
      for (let o = G.nextUp(g); o; o = G.nextUp(g)) {
        if (o.beast?.gerald) return g;
        g = G.sitOut(g);
      }
    }
    g = G.nextWeek(g);
    yield turnOf(g.house);
  }
  throw new Error(`No Gerald in season ${season}`);
}

const fight = (g: G.Game, id: string, call: string) =>
  G.callIn(must(G.enterCompetition(g, G.nextUp(g)!.id, [id])), call).game;

export function* geraldStory() {
  const start = G.newGame({ seed: 11, name: 'Honeyhill', colours: 'lastlight-teal' });
  const knights = start.house.knights.map((k) => ({ ...k, contract: { signed: 1, until: 99 * 12 } }));
  const first = yield* toGerald({ ...start, house: { ...start.house, knights } }, 2);
  const again = yield* toGerald(G.finish(fight(first, 'torra', 'at.net')).game, 3);
  return { first, return: again, win: fight(again, 'cael', 'at.meat') };
}
