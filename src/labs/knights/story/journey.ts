// One real run, replayed up to each choice. The four contracts and Torra's notice are arranged.
// All the fights, the treasure, the standings, the paper and the names come from the game.
import * as D from '../../../knights/delve';
import * as G from '../../../knights/game';
import { answerName, atHome, turnOf } from '../../../knights/house';
import { packFor } from '../../../knights/stages';

function must(r: { ok: true; game: G.Game } | { ok: false; message: string }): G.Game {
  if (!r.ok) throw new Error(r.message);
  return r.game;
}

/** Yield between weeks so a phone can paint and take taps while it lays out the book. */
function* morning(g: G.Game, turn: number): Generator<number, G.Game> {
  while (turnOf(g.house) < turn) {
    g = G.nextWeek(g);
    yield turnOf(g.house);
  }
  return g;
}

function stairs(g: G.Game): G.Game {
  g = must(G.goDown(g, G.packFor(g)));
  for (const floor of [1, 2, 3, 4, 5]) {
    if (floor > 1) g = G.step(g, D.deeper(g.delve.trip!.now));
    g = G.step(g, D.openDoor(g.delve.trip!.now, floor === 5 ? 1 : 0, floor === 1 ? 'aldous' : 'torra'));
    g = G.step(g, D.answer(g.delve.trip!.now, floor === 3 || floor === 4 ? { is: 'hold' } : { is: 'swap', to: 'cael' }));
    if (g.delve.trip?.now.at !== 'stairs') throw new Error(`Lost the way on floor ${floor}`);
  }
  return g;
}

/** The visits before week 14 determine who turns up. Sit out every event except the lists. */
function* inTheLists(g: G.Game): Generator<number, G.Game> {
  while (g.house.week <= 14) {
    const stop = G.stageNow(g);
    if (stop) {
      // Leave the suggested wagon alone and tap each free knight the steward left behind.
      const cargo = packFor(G.stageKits(g, stop).kits);
      const party = new Set(G.bestParty(g, stop, 'wagon', cargo));
      for (const k of atHome(g.house)) party.add(k.id);
      g = must(G.setOffWith(g, 'wagon', cargo, [...party]));
      if (G.onTheRoad(g)) g = must(G.roadFight(g) ? G.rideOn(g) : G.takeWay(g, 'healer'));
      for (let o = G.nextUp(g); o; o = G.nextUp(g)) {
        if (o.id === 's2-w14-lists') return G.toMine(must(G.enterCompetition(g, o.id, ['torra'])));
        g = G.sitOut(g);
      }
    }
    g = G.nextWeek(g);
    yield turnOf(g.house);
  }
  throw new Error('No week 14 lists');
}

function toast(g: G.Game, kind: G.TableScene['kind']): G.Game {
  for (let i = 0; i < G.tableScenes(g).length && G.atLongTable(g); i++) {
    const scene = G.tableScenes(g)[G.atLongTable(g)!.at];
    if (scene?.kind === kind && (scene.kind !== 'farewell' || scene.knight.id === 'torra')) return g;
    g = G.nextToast(g);
  }
  throw new Error(`Missing toast for ${kind}`);
}

export function* journey() {
  const start = G.newGame({ seed: 7000, name: 'Briarwood', colours: 'lastlight-teal' });
  const knights = start.house.knights.map((k) => ({ ...k, contract: { signed: 1, until: 99 * 12 } }));
  const last = yield* morning({ ...start, house: { ...start.house, knights }, ageing: { ...start.ageing, notices: { torra: 30 } } }, 12);
  const spring = G.leaveTable(G.nextWeek(last)), boast = G.speakUp(spring, 'bold');
  const wall = stairs(yield* morning(boast, 17)), offer = G.wallIn(wall);
  if (!offer || offer.who !== 'torra' || offer.what !== 'crown') throw new Error('No crown for Torra');
  const taken = G.reachIn(wall, offer), home = G.step(taken, D.goHome(taken.delve.trip!.now));
  const smith = G.fitHand(home, 'ladle'), named = answerName(smith.house, 'torra', 'ladle', true);
  if (!named.ok) throw new Error(named.message);
  const lists = yield* inTheLists(G.nextWeek({ ...smith, house: named.house }));
  let g = lists;
  for (let i = 0; i < 3; i++) g = G.rideCall(g, 'brace').game;
  while (!G.isOver(g.competitions.running!)) g = G.leaveThemToIt(g);
  const press = G.nextWeek(G.finish(g).game);
  const winter = yield* morning(press, 30), supper = G.nextWeek(winter);
  const bill = toast(supper, 'boast'), vote = toast(bill, 'vote'), honour = G.voteFor(vote, 'torra');
  const farewell = toast(honour, 'farewell'), hall = G.leaveTable(honour);
  return { last, spring, boast, wall, taken, home, smith, lists, press, winter, supper, bill, vote, honour, farewell, hall };
}

export type Chapters = ReturnType<typeof journey> extends Generator<number, infer T> ? T : never;
