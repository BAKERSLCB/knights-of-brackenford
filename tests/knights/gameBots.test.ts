// Every system at once, for a few seasons: the money holds up, and nobody is stuck. The wide ranges are on
// purpose. For the real tables, see docs/knights/balance.md.
import { describe, expect, it } from 'vitest';
import { SITE_IDS } from '../../src/knights/grounds';
import { change, turnOf, type HouseState } from '../../src/knights/house';
import { bestEvents, mean, middle, PLANS, play } from './gameBots';

const SEEDS = Array.from({ length: 8 }, (_, i) => i * 7919 + 1), SEASONS = 6;

describe('the whole game, played by bots', () => {
  it('leaves a careful house paying its way, with something put by but not a hoard', () => {
    const all = SEEDS.map((s) => play(s, SEASONS, PLANS.sensible)), hand = all.map((c) => c.seasons[SEASONS - 1]!).map((s) => s.crowns / s.bill);
    // Most never owe a week's wages. One bad year can still sink one house in a dozen, for twenty weeks or so: see the tables.
    expect(all.filter((c) => c.owing > 2).length).toBeLessThanOrEqual(2);
    expect(middle(hand)).toBeGreaterThan(2); expect(middle(hand)).toBeLessThan(12);
    const rode = all.flatMap((c) => c.rode), won = rode.reduce((n, r) => n + r.won, 0) / rode.reduce((n, r) => n + r.ridden, 0);
    // One champion a house, and all of them good: winning half your jousts is a fine season.
    expect(won).toBeGreaterThan(0.35); expect(won).toBeLessThan(0.65);
    // The armoury is for using: they buy, they make things better, and they dress for whoever is coming.
    for (const { game: { armoury }, sets } of all) { expect(armoury.things.length).toBeGreaterThan(4); expect(armoury.things.some((t) => t.step > 0)).toBe(true); expect(sets.changed / sets.of).toBeGreaterThan(0.4); }
    // One house is only fifty sets, so one that owns the least can be near half. Between them they change four times in five.
    expect(all.reduce((n, c) => n + c.sets.changed, 0) / all.reduce((n, c) => n + c.sets.of, 0)).toBeGreaterThan(0.7);
    // The aim is four pairs. The Hat Shoot suits nearly every house by season six, so it is three: see "Hosting properly" in docs/knights/balance.md.
    // No two events are the best for everybody. Asked of every house with somewhere to hold them all, because a young one has only built for two or three.
    const pairs = all.flatMap(({ game }) => [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((season) => bestEvents({ ...game, house: { ...game.house, season }, grounds: { ...game.grounds, built: Object.fromEntries(SITE_IDS.map((id) => [id, 0])) } }).sort().join()));
    expect(new Set(pairs).size).toBeGreaterThanOrEqual(3); for (const p of new Set(pairs)) expect(pairs.filter((q) => q === p).length).toBeLessThan(pairs.length * 0.75);
    // Six seasons are half as many weeks again as they were before the tour, and GitHub's machine is half as fast as most.
  }, 120_000);

  it('lives in a full village, a forgotten one or an empty one, as the plan says', () => {
    // Four houses of each, because one can have a poor few years whatever it does.
    const four = (p: keyof typeof PLANS): { homes: number; happy: number } => { const all = SEEDS.slice(0, 4).map((s) => play(s, 4, PLANS[p]).seasons[3]!); return { homes: mean(all.map((s) => s.homes)), happy: mean(all.map((s) => s.happy)) }; };
    const full = four('sensible'), forgotten = four('neglects');
    expect(full.homes).toBeGreaterThan(3); expect(full.happy).toBeGreaterThan(full.homes / 2);
    expect(forgotten.homes).toBeGreaterThan(3); expect(forgotten.happy).toBeLessThan(full.happy);
    expect(play(1, 4, PLANS.ignores).seasons[3]!.homes).toBe(1);
  }, 120_000);

  it('can send invitations by the second stage it could hold, and has somewhere for two proper events by the third', () => {
    // Season two is the first with a stage of yours that you can plan. A field and lists are enough for the odd contests.
    const all = SEEDS.map((s) => play(s, 3, PLANS.sensible).game), third = (h: HouseState): number => turnOf({ ...h, season: 3, week: 1 });
    for (const g of all) expect(['field', 'lists', 'butts'].filter((id) => !(id in g.grounds.built)), `seed ${g.house.seed}`).toEqual([]);
    // One house in eight can have a bad enough first year to be a few weeks late with it.
    expect(all.filter(({ grounds: { built }, house }) => Math.max(built.field!, built.lists!) > third(house)).length).toBeLessThanOrEqual(1);
    expect(play(1, 2, PLANS.private).game.grounds.built).toEqual({});
  }, 60_000);

  it('never buys anything for a house that never opens the Armoury', () => {
    const c = play(1, 2, PLANS.unarmed);
    expect(c.game.armoury.things.every((t) => !t.step && (t.find || (t.slot === 'horse' && !t.paid)))).toBe(true);
  }, 60_000);

  it('lets a house that starts broke and in debt climb out within the season', () => {
    const all = SEEDS.map((s) => play(s, 2, PLANS.handsOff, (g) => ({ ...g, house: { ...change(g.house, { crowns: -340 }, 'A bad start'), owed: 172 } })));
    // Any house can have a bad week, so one of them may be a few crowns short on the very last day.
    expect(all.filter((c) => c.game.house.owed).length).toBeLessThan(2);
    expect(mean(all.map((c) => c.owing))).toBeLessThan(8);
  }, 60_000);
});
