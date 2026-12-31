// Barrow Hill's separate table. A season of doing nothing must still be the very same season of sport.
import { describe, expect, it } from 'vitest';
import { goHome, SHOVEL, turnBack } from '../../src/knights/delve';
import { deepestOf, depthScore, depthsOf, gameFrom, goDown, holdsShovel, nextWeek, packFor, rivalsOf, SCREENS, step, SYSTEMS, whyNotDown, type DepthMark, type Game } from '../../src/knights/game';
import { checkDelve } from '../../src/knights/game/delve';
import { depthWeek, theirDepth } from '../../src/knights/game/depths';
import { endWeek, turnOf } from '../../src/knights/house';
import { blankDepth, chalked, DEPTH_CSS } from '../../src/knights/ui/depthTable';
import { comfortProblems } from '../../src/knights/ui/rules';
import { briarwood } from './depthBots';
import { storySave } from './storyBots';
import { careerSaves } from './storySaves';

const reload = (game: Game) => gameFrom(JSON.parse(storySave(game)).sections)!;
const without = (g: Game): Game => {
  const { depths: _, ...delve } = g.delve;
  return { ...g, delve };
};
const ours = (game: Game) => depthsOf(game).now.trips.find((t) => t.house === game.house.colours);
const { last, spring, wall, home, winter, hall } = careerSaves();
const us = wall.house.colours, them = rivalsOf(wall)[0]!.house;
const homeOnFive = { house: us, floor: 5, week: 5, out: 'home' } as const;

describe('the first spring of the shovel', () => {
  it('opens for spectators at the start of season two, with the old week for going down', () => {
    const page = (game: Game, name: string) => SCREENS.find((s) => s.id === name)!.when!(game);
    expect(last.delve.depths).toBeUndefined();
    expect(page(last, 'rivals')).toBe(false);
    expect(page(spring, 'rivals')).toBe(true);
    expect(page(spring, 'delve')).toBe(false);
    expect(page(wall, 'delve')).toBe(true);
    expect(comfortProblems(DEPTH_CSS)).toEqual([]);
  });

  it('uses the doors, people, equipment and dice of each house, even if you never go', () => {
    const g = nextWeek(nextWeek(spring)), rivals = rivalsOf(g);
    const trips = rivals.map((r) => theirDepth(g, r));
    expect(trips.filter(Boolean)).toHaveLength(3);
    expect([...rivals].reverse().map((r) => theirDepth(g, r)).reverse()).toEqual(trips);
    expect(new Set(trips.map((t) => t?.seed).filter(Boolean)).size).toBe(3);
    trips.forEach((t, i) => {
      if (!t) return;
      const rival = rivals[i]!;
      expect(t.party).toHaveLength(3);
      expect(t.log).toHaveLength(t.floor);
      expect(t.party.every(({ who }) => rival.riders.some((r) => r.id === who.id))).toBe(true);
      const weapons = t.party.flatMap(({ who }) => 'id' in who.weapon ? [who.weapon.id] : []);
      expect(new Set(weapons).size).toBe(weapons.length);
      expect(theirDepth(g, { ...rival, riders: rival.riders.slice(0, 2) })).toBeNull();
    });
    const today = depthWeek(g);
    expect(without(today)).toEqual(without(g));
    expect(depthWeek(today)).toBe(today);
    expect(deepestOf(today.delve.depths!.now).map(depthScore)).toEqual([3, 3]);
    const down = today.delve.depths!.now.trips.find((t) => t.out === 'carried');
    expect(down?.floor).toBe(5);
    expect(depthScore(down)).toBe(0);
  });

  it('writes on the home stairs, never on the way down, and cannot pay twice or take the Hand for you', () => {
    const g = reload(wall), up = goHome(g.delve.trip!.now);
    expect(ours(g)).toBeUndefined();
    expect(ours(step(g, { ...up, floor: 6 }))).toBeUndefined();
    const back = step(g, up);
    expect(ours(back)).toEqual(homeOnFive);
    expect(ours(home)).toEqual(ours(back)); // The same trip, with the bargain made.
    expect(chalked(back)).toBe('Floor 5 · New hill record!');
    expect(back.house.diary.lines.filter((l) => l.text === SHOVEL.chalk('Briarwood', 5))).toHaveLength(1);
    expect(back.house.crowns - g.house.crowns).toBe(293);
    expect(back.house.renown - g.house.renown).toBe(8);
    expect(back.delve.hand?.choose).toBeUndefined();
    expect(home.delve.hand?.choose).toBe('torra');
    const again = reload(back);
    expect(step(again, up)).toBe(again);
    expect(ours(nextWeek(wall))).toEqual(ours(again));
    expect(holdsShovel(again)).toBe(false);
    expect(deepestOf(reload(hall).delve.depths!.winter)).toEqual([{ house: 'lastlight-azure', week: 5, floor: 6, out: 'home' }]);
  });

  it('leaves a first-week trip before the book opened blank, even in the winter table', () => {
    let first = briarwood(7000);
    while (first.house.season < 3) first = nextWeek(first);
    const down = goDown(first, packFor(first));
    if (!down.ok) throw new Error(down.message);
    expect(first.house.week).toBe(1);
    expect(blankDepth(first, depthsOf(first).now, true)).toBe(SHOVEL.pending);
    const old = reload(without(step(down.game, turnBack(down.game.delve.trip!.now))));
    expect(whyNotDown(old)).not.toBeNull();
    expect(ours(old)).toBeUndefined();
    expect(blankDepth(old, depthsOf(old).now, true)).toBe(SHOVEL.blank);
    let after = old;
    while (after.house.season === old.house.season) after = nextWeek(after);
    const last = depthsOf(reload(after)).winter!;
    expect(last.trips.some((r) => r.house === us)).toBe(false);
    expect(blankDepth(after, last, true)).toBe(SHOVEL.blank);
  });

  it('does not credit a party at the doors or reconstruct old trips from the personal best', () => {
    let g = spring;
    while (turnOf(g.house) < 17) g = nextWeek(g);
    expect(whyNotDown(g)).toBeNull();
    const down = goDown(g, packFor(g));
    if (!down.ok) throw new Error(down.message);
    const back = nextWeek(down.game);
    expect(ours(back)?.out).toBe('back');
    expect(depthScore(ours(back))).toBe(0);
    const old = reload(without(winter));
    expect(old.delve.deepest?.floor).toBe(5);
    expect(depthsOf(old)).toEqual({ now: { season: 2, from: 18, trips: [] } });
    const after = reload(nextWeek(old));
    expect(after.delve.depths).toEqual({ now: { season: 3, from: 1, trips: [] }, winter: { season: 2, from: 18, trips: [] } });
    expect(holdsShovel(after)).toBe(false);
    const found = step(reload(without(wall)), goHome(wall.delve.trip!.now));
    expect(found.delve.depths?.now).toEqual({ season: 2, from: 5, trips: [homeOnFive] });
  });
});

describe('the winter prize', () => {
  const final = (trips: DepthMark[]): Game => ({ ...winter, delve: { ...winter.delve, depths: {
    now: { season: 2, from: 1, trips }, ...(deepestOf({ season: 2, from: 1, trips }).length ? { best: { house: us, season: 2, floor: 5 } } : {}),
  } } });
  it.each([false, true])('awards the shovel exactly once with no points or money (shared %s)', (shared) => {
    const g = final(shared ? [homeOnFive, { ...homeOnFive, house: them }] : [homeOnFive]);
    const awarded = depthWeek(g);
    expect(depthWeek(awarded)).toBe(awarded);
    expect(awarded.house.crowns).toBe(g.house.crowns);
    expect(awarded.house.renown).toBe(g.house.renown);
    expect(awarded.house.tally).toBe(g.house.tally);
    expect(awarded.competitions).toBe(g.competitions);
    const spring = reload(nextWeek(g));
    expect(holdsShovel(spring)).toBe(true);
    expect(deepestOf(spring.delve.depths?.winter)).toHaveLength(shared ? 2 : 1);
    expect(spring.house.lastWeek!.lines.filter((l) => l.text === SHOVEL.won(5, shared))).toHaveLength(1);
    expect(depthWeek(spring).house.diary.lines.some((l) => /golden shovel/.test(l.text))).toBe(false);
  });
  it('returns it to the shed when all stayed home or nobody scored', () => {
    const won = reload(nextWeek(final([homeOnFive])));
    for (const trips of [[], [{ ...homeOnFive, out: 'carried' as const }]]) {
      const last = { ...won, house: { ...won.house, week: 18 }, delve: { ...won.delve, depths: { ...won.delve.depths!, now: { season: 3, from: 1, trips } } } };
      expect(holdsShovel(last)).toBe(true);
      const spring = reload(nextWeek(last));
      expect(deepestOf(spring.delve.depths?.winter)).toEqual([]);
      expect(holdsShovel(spring)).toBe(false);
      expect(spring.delve.depths?.best).toEqual(won.delve.depths?.best);
      expect(spring.house.lastWeek!.lines.some((l) => /golden shovel/.test(l.text))).toBe(false);
    }
  });
  it('rejects duplicate houses, impossible marks, fake records and inconsistent seasons', () => {
    const g = final([homeOnFive]), d = g.delve.depths!;
    const page = (...trips: unknown[]) => ({ ...d, now: { ...d.now, trips } });
    const smudges = [{ week: 19 }, { floor: 7 }, { house: 'unknown' }, { out: 'won' }];
    for (const bad of [null, { ...d, winter: d.now }, { now: d.now }, { ...d, best: { ...d.best, floor: 6 } },
      page(homeOnFive, homeOnFive), page({ ...homeOnFive, house: them }, homeOnFive), ...smudges.map((p) => page({ ...homeOnFive, ...p }))]) {
      expect(checkDelve({ ...g.delve, depths: bad })).toMatch(/shovel/);
    }
  });
});

it('replays three winters, ignoring the hill, against the week without the shovel', () => {
  const steps = SYSTEMS.flatMap((s) => s.steps ?? []).filter((s) => s.id !== 'delve-depths');
  let g = briarwood(7000), same = g;
  while (g.house.season <= 4) {
    const old = endWeek(same, steps);
    same = [...SYSTEMS].reverse().reduce((game, s) => s.morning?.(game) ?? game, old);
    g = nextWeek(g);
    if (g.house.week === 1) {
      expect(without(g)).toEqual(same);
      expect(ours(g)).toBeUndefined();
      if (g.house.season >= 3) {
        expect(g.delve.depths!.winter!.trips.some((t) => t.house === us)).toBe(false);
        expect(reload(g).delve.depths).toEqual(g.delve.depths);
      }
    }
  }
}, 60_000);
