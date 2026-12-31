// Reproducible phone saves for #380. Only the four contracts and Torra's notice are arranged.
// No contest scores, appearances, headlines, treasures, names or votes are written by the fixture.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { followingFor, winSong } from '../../src/knights/crowd';
import { journey } from '../../src/labs/knights/story/journey';
import { rematch } from '../../src/labs/knights/story/rematch';
import { pigeonWeek } from '../../src/labs/knights/story/results';
import * as G from '../../src/knights/game';
import { leftThere } from '../../src/knights/game/below';
import { knightIn, turnOf } from '../../src/knights/house';
import { signedForGood } from './forGood';
import { play, PLANS } from './gameBots';
import { storySave } from './storyBots';

const fresh = (seed: number) => G.newGame({ seed, name: 'Briarwood', colours: 'lastlight-teal' });
const must = (r: { ok: true; game: G.Game } | { ok: false; message: string }) => {
  if (!r.ok) throw new Error(r.message);
  return r.game;
};
const morning = (g: G.Game, turn: number): G.Game => {
  while (turnOf(g.house) < turn) g = G.nextWeek(g);
  return g;
};

export function careerSaves() {
  const pages = journey();
  let page = pages.next();
  while (!page.done) page = pages.next();
  const { spring, wall, lists, supper, hall } = page.value;
  assert.equal(G.mayBoast(spring), true);
  assert.deepEqual(G.wallIn(wall), { floor: 5, what: 'crown', who: 'torra' });
  let g = lists;
  for (let pass = 1; pass <= 3; pass++) {
    const { game, joust } = G.rideCall(g, 'brace');
    if (pass === 3) {
      const fans = followingFor(g, joust);
      assert.ok(fans);
      assert.equal(winSong(fans, joust), 'Torra! Soup for all!');
      assert.deepEqual(joust.score, { left: 6, right: 3 });
    }
    g = game;
  }
  while (!G.isOver(g.competitions.running!)) g = G.leaveThemToIt(g);
  const { result } = G.finish(g);
  assert.equal(result.finishes.find((f) => f.knightId === 'torra')?.place, 1);
  assert.equal(G.boastResult(supper, 2)?.kept, false);
  assert.equal(G.boastResult(supper, 2)?.place, 8);
  const p = G.careerPage(hall, 'torra')!;
  assert.equal(p.figure?.look.fitted, 'ladle');
  assert.equal(p.byname, 'of the Ladle');
  assert.equal(p.departed?.turn, 30);
  assert.deepEqual(p.awards, [2]);
  assert.equal(p.counted.won, 3);
  assert.ok(G.guestsFor(hall, 'torra').length);
  return page.value;
}

export function gooseSave(win = true): G.Game {
  const start = morning(fresh(3), 5), offer = start.quests.offers.find((o) => o.questId === 'gooseHunt')!;
  let game = must(G.sendParty(start, offer.id, win ? ['cael', 'pip', 'torra'] : ['pip']));
  for (let i = 0; i < 6 && !G.homeThisWeek(game).length; i++) game = G.nextWeek(game);
  assert.equal(G.homeThisWeek(game)[0]?.success, win);
  return game;
}

/** The rescue decision in the same separate house as the memorial. */
export function rescueSave(): G.Game {
  const game = morning(signedForGood(fresh(7)), 17), head = G.packFor(game).party[0]!;
  const who = G.asDelver(game, knightIn(game.house, head.who)!, head.kit);
  const until = G.nextHomeTurn(game)!;
  const g = morning(leftThere(game, { who, floor: 5, foe: 'troll', tell: 'ceiling' }, until), until);
  assert.equal(G.whyNotFetch(g), null);
  return g;
}

/** The unrescued knight is never a candidate for a toast or a joke. */
export function graveSave(): G.Game {
  const waiting = rescueSave(), g = G.nextWeek(waiting);
  assert.equal(G.latest(g)?.lead.kind, 'lostBelow');
  assert.equal(G.careerPage(g, waiting.delve.below!.who.id)?.departed?.how, 'lost');
  return g;
}

const out = process.env['STORY_OUTPUT'];
if (out) {
  mkdirSync(out, { recursive: true });
  // Cold run. This first-year title is also repeatable after the horse odds fix in #389.
  const champion = play(30757, 1, PLANS.sensible, (g) => ({ ...g, house: { ...g.house, name: 'Briarwood' } })).game;
  assert.equal(G.seasonEnd(champion, 1)?.place, 1);
  assert.deepEqual(G.atLongTable(champion)?.houses.slice(0, 2).map((h) => h.points), [71, 70]);
  // The day-one house on 852c4428 had none of these three sections. Its other 43 are identical.
  const old = G.newGame({ seed: 7000, name: 'Bot', colours: 'lastlight-teal' });
  writeFileSync(join(out, 'opening.json'), storySave(old, ['boast', 'hall', 'longTable']));
  writeFileSync(join(out, 'training.json'), storySave(rematch().lists));
  const story = careerSaves(), results = pigeonWeek();
  const yesterday = Date.now() - 24 * 60 * 60 * 1000;
  // The player has already visited the village, and in Aldous's case the hole.
  const returning = G.hear(gooseSave(false), 'village')!.game;
  const rescue = G.hear(G.hear(rescueSave(), 'village')!.game, 'delve')!.game;
  writeFileSync(join(out, 'returning.json'), storySave(returning, [], yesterday));
  writeFileSync(join(out, 'rescue.json'), storySave(rescue, [], yesterday));
  writeFileSync(join(out, 'stage.json'), storySave(G.nextWeek(story.smith)));
  // This one shows the date of the file to the player.
  writeFileSync(join(out, 'transfer.json'), storySave(story.lists, [], Date.now()));
  const games = { ...story, champion, results, resultsSkip: results, refusal: story.wall, practice: story.last, teaser: story.last, goose: gooseSave(), loss: gooseSave(false), grave: graveSave(),
    pack: morning(story.boast, 17), shovel: story.wall, depths: story.hall };
  for (const [key, g] of Object.entries(games)) {
    writeFileSync(join(out, key + '.json'), storySave(g));
    console.log(key, g.house.season, g.house.week, G.latest(g)?.lead.headline, G.latest(g)?.sport?.kind);
  }
}
