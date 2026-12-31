// The hole under Barrow Hill over whole careers, played by bots: a house that never leaves anybody never loses anybody, and a house that does only loses whoever it doesn't go back for.
import { describe, expect, it } from 'vitest';
import { remembered } from '../../src/knights/game';
import { play, PLANS, suppose, type Career, type Plan } from './gameBots';

const SEEDS = [1, 4 * 7919 + 1, 9 * 7919 + 1];
const careers = (plan: Plan, seasons: number, seeds = SEEDS): Career[] => seeds.map((s) => play(s, seasons, plan));

describe('whole careers of the hole', () => {
  it('has nobody left behind, and no graves, for any house that never says so', () => {
    for (const plan of [PLANS.sensible, PLANS.careless]) for (const c of careers(plan, 4, SEEDS.slice(0, 2))) {
      expect(c.delves.length).toBeGreaterThan(1); expect(remembered(c.game)).toEqual([]);
      expect([c.left, c.fetches.length, c.broughtUp]).toEqual([0, 0, 0]); expect(c.game.memory.facts.some((f) => f.what === 'leftBelow' || f.what === 'lostBelow')).toBe(false);
    }
  }, 180_000);
  it('loses exactly whoever was left and never fetched', () => {
    const all = careers(PLANS.abandons, 5), left = all.reduce((n, c) => n + c.left, 0);
    expect(left).toBeGreaterThan(0);
    for (const c of all) { expect(c.fetches).toEqual([]); expect(remembered(c.game).length + c.broughtUp).toBe(c.left); for (const { id } of remembered(c.game)) expect(c.game.house.knights.some((k) => k.id === id)).toBe(false); }
  }, 120_000);
  it('gets them back more often than not at the first try, when a house goes for them', () => {
    const tries = SEEDS.slice(0, 2).flatMap((s) => { const weeks: boolean[] = []; play(s, 4, PLANS.sensible, undefined, undefined, { after: () => {}, week: (g) => { const t = suppose(g); if (t) weeks.push(t[0]!.got); return g; } }); return weeks; });
    expect(tries.length).toBeGreaterThan(20); expect(tries.filter(Boolean).length / tries.length).toBeGreaterThan(0.5);
  }, 120_000);
});
