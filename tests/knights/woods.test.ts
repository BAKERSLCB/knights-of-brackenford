// Both tales about the humming thing use the same trip. Watching one is only a reading of the news.
import { describe, expect, it } from 'vitest';
import { END, SHOT, STRIKE, woodFilm } from '../../src/art/knights/quests/woods';
import { boardIsUp, canWatchQuest, CHECKS, gameFrom, homeThisWeek, keepsakesIn, latest, mail, newGame, nextWeek, outing, saveOf, sendParty, type Game } from '../../src/knights/game';
import { knightIn, turnOf, weeksIn, whereabouts } from '../../src/knights/house';
import { questFigures } from '../../src/knights/postcard/moments';
import { inTheWoods, nextWeek as turnBoard, questDef, rewardFor, startQuests } from '../../src/knights/quests';
import { openingFrom } from '../../src/labs/knights/quests/state';
import { signedForGood } from './forGood';

const start = (seed: number) => newGame({ seed, name: 'Crumpet', colours: 'lastlight-teal' });
const save = (g: Game) => JSON.parse(JSON.stringify(saveOf(g).sections)) as ReturnType<typeof saveOf>['sections'];
function reload(g: Game): Game {
  const data = save(g);
  expect(CHECKS.quests!(data.quests)).toBeNull();
  return gameFrom(data)!;
}
function sent(g: Game, ids: string[]): Game {
  const offer = g.quests.offers.find((o) => inTheWoods(o.questId))!;
  const party = sendParty(g, offer.id, ids);
  if (!party.ok) throw new Error(party.message);
  return party.game;
}
function board(g: Game, questId: 'shoes' | 'gooseHunt'): Game {
  const since = g.quests.week;
  return { ...g, quests: { ...g.quests, offers: [{ id: 'q', questId, since, lastWeek: since + 2 }] } };
}

describe('a goose and forty left shoes', () => {
  it('keeps a week-three teaser in the lab and the live board shut until week five', () => {
    expect(openingFrom('#questlab?view=goose&seed=3', 3)).toMatchObject({ week: 3, offers: [{ questId: 'gooseHunt' }] });
    expect(openingFrom('#questlab?seed=3', 3)).toEqual(startQuests(3));
    let game = start(3);
    for (let week = 1; week <= 4; week++) { expect(boardIsUp(game)).toBe(false); game = nextWeek(game); }
    expect(boardIsUp(game)).toBe(true);
    expect(game.quests.offers.some((o) => o.questId === 'gooseHunt')).toBe(true);
  });

  it('takes turns in one place on the board, even if every offer was ignored', () => {
    let q = startQuests(3), last = '', count = 0;
    for (let i = 0; i < 300; i++, q = turnBoard(q)) {
      const woods = q.offers.filter((o) => inTheWoods(o.questId));
      expect(woods.length).toBeLessThanOrEqual(1);
      const offer = woods[0];
      if (offer && offer.since === q.week) {
        expect(offer.questId).not.toBe(last);
        last = offer.questId; count++;
      }
    }
    expect(count).toBeGreaterThan(4);
  });

  it('uses the same terms, odds, roll, recovery time and purse for both stories', () => {
    const endings = new Set<boolean>(), ids = ['cael', 'pip'];
    for (let seed = 1; seed <= 12; seed++) {
      const g = start(seed), a = board(g, 'shoes'), b = board(g, 'gooseHunt');
      expect(outing(a, 'q', ids)?.chance).toBe(outing(b, 'q', ids)?.chance);
      const go = (game: Game) => nextWeek(nextWeek(sent(game, ids)));
      const shoes = go(a), goose = go(b), news = homeThisWeek(shoes)[0]!;
      endings.add(news.success);
      expect(homeThisWeek(goose)[0]).toMatchObject({ success: news.success, hurtWeeks: news.hurtWeeks, reward: news.reward, more: false });
      for (const key of ['crowns', 'renown', 'hurt', 'busy'] as const) expect(goose.house[key]).toEqual(shoes.house[key]);
      expect(keepsakesIn(shoes).goose).toBeUndefined();
    }
    expect(endings.size).toBe(2);
  });

  it.each([true, false])('runs a real rescue (success %s), with and without a goose already on patrol', (won) => {
    const g = nextWeek(nextWeek(nextWeek(nextWeek(start(3)))));
    for (const already of [false, true]) {
      const away = sent(already ? { ...g, keepsakes: { won: { goose: 2 } } } : g, won ? ['pip', 'cael', 'torra'] : ['pip']);
      expect(whereabouts(away.house, 'pip')).toMatchObject({ at: 'busy', weeks: 2 });
      const written = nextWeek(reload(away));
      expect(mail(written)).toEqual([]); expect(homeThisWeek(written)).toEqual([]);
      const game = reload(nextWeek(reload(written))), n = homeThisWeek(game)[0]!;
      expect(n.success).toBe(won);
      expect(latest(game)!.lead.headline).toBe(won ? 'Goose appoints itself constable' : 'Goose still at large');
      expect(n.reward).toEqual(won ? rewardFor('gooseHunt') : []);
      expect(whereabouts(game.house, 'pip')).toEqual(won ? { at: 'home' } : { at: 'hurt', weeks: questDef('gooseHunt').hurt });
      const patrol = already ? 2 : won ? turnOf(game.house) : undefined;
      expect(keepsakesIn(game).goose).toBe(patrol);
      const before = save(game), play = woodFilm(questFigures(game, n.party, 'away'), game.house.colours, true, n.success);
      play(END); play(SHOT); play(0); play(END);
      expect(save(game)).toEqual(before);
      const later = nextWeek(reload(game));
      expect(homeThisWeek(later)).toEqual([]);
      expect(keepsakesIn(later).goose).toBe(patrol);
      expect(later.house.lastWeek!.lines.some((l) => l.text === n.story)).toBe(false);
    }
  });

  it('keeps a retiring rider in the picture across the short and the full winter', () => {
    for (const season of [1, 2]) {
      let g = signedForGood(start(3));
      while (g.house.season < season || g.house.week < weeksIn(g.house) - 1) g = nextWeek(g);
      const game = { ...g, ageing: { ...g.ageing, notices: { aldous: turnOf(g.house) + 1 } } };
      const out = sent(board(game, 'gooseHunt'), ['aldous', 'cael']);
      const sure = { ...out, quests: { ...out.quests, out: out.quests.out.map((e) => ({ ...e, chance: 1 })) } };
      const home = reload(nextWeek(reload(nextWeek(sure)))), n = homeThisWeek(home)[0]!;
      expect(home.house.season).toBe(season + 1);
      expect(knightIn(home.house, 'aldous')).toBeUndefined();
      expect(n.party.find((p) => p.id === 'aldous')?.figure?.look).toBeDefined();
      expect(questFigures(home, n.party, 'away')).toHaveLength(2);
      const old = n.party.map(({ id, name }) => ({ id, name }));
      expect(questFigures(home, old, 'away')).toHaveLength(1);
      expect(canWatchQuest(home, n)).toBe(true);
      expect(canWatchQuest(home, { ...n, questId: 'shoes', party: old })).toBe(false);
      expect(canWatchQuest(home, { ...n, questId: 'shoes', party: old.filter((p) => p.id === 'aldous') })).toBe(false);
    }
  });

  it('can seek, skip and replay the same picture, with different results visible after the arrow lands', () => {
    const { house } = start(15), who = house.knights.slice(0, 3);
    const frames = new Set<string>();
    for (const bird of [true, false]) for (const won of [true, false]) {
      const play = woodFilm(who, house.colours, bird, won);
      const at = (ms: number) => Buffer.from(play(ms).data).toString('base64');
      const end = at(END), start = at(0);
      expect(new Set([start, at(SHOT), at(STRIKE), at(3210), end]).size).toBe(5);
      expect(at(0) === start && at(END) === end).toBe(true);
      frames.add(end);
    }
    expect(frames.size).toBe(4);
  });
});
