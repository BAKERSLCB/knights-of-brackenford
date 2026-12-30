// A day against one beast: everybody gets the same one, and the places are fair and repeatable.
import { describe, expect, it } from 'vitest';
import { BEAST_KINDS, BEAST_MOODS, beastFor, huntChance, huntDay, huntOf, PLANS, theirPlan, type Beast, type Hunt } from '../../src/knights/beasts';
import { branch } from '../../src/knights/people/roll';
import { hunter, HUNTS } from './beastsBots';

const eight = (seed: number, level = (_: number): number => 55): Hunt[] => {
  const rng = branch(seed, 'eight');
  return Array.from({ length: 8 }, (_, i) => { const b = rng.pick(HUNTS); return { who: { ...hunter(b, { level: level(i) }), id: `k${i}` }, plan: { stance: b[2], help: b[3] } }; });
};
const BOAR: Beast = { kind: 'boar', mood: 'hungry', fierce: 55 };

describe('a day against one beast', () => {
  it('brings out every kind in every mood, and the same one for the same day', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 300; s++) { const b = beastFor(s, 60); expect(b).toEqual(beastFor(s, 60)); expect(b.fierce).toBe(60); seen.add(`${b.kind} ${b.mood}`); }
    expect(seen.size).toBe(BEAST_KINDS.length * BEAST_MOODS.length);
  });
  it('puts whoever beat it first, by what they had left, and then whoever hurt it most', () => {
    for (let s = 1; s <= 200; s++) {
      const places = huntDay(s, beastFor(s, 55), eight(s));
      expect(places.map((p) => p.place)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(new Set(places.map((p) => p.id)).size).toBe(8);
      places.slice(1).forEach((p, i) => {
        const above = places[i]!;
        expect(Number(above.won)).toBeGreaterThanOrEqual(Number(p.won));
        if (above.won === p.won) { if (p.won) expect(above.left).toBeGreaterThanOrEqual(p.left); else expect(above.done).toBeGreaterThanOrEqual(p.done); }
        if (p.won) expect(p.done).toBe(1); else expect(p.done).toBeLessThan(1);
      });
    }
  });
  it('gives the fight you watch the place on the board, whoever else came and in whatever order', () => {
    const hunts = eight(5), all = huntDay(5, BOAR, hunts), few = huntDay(5, BOAR, [hunts[3]!, hunts[0]!]);
    for (const h of hunts) { const f = huntOf(5, BOAR, h), p = all.find((x) => x.id === h.who.id)!; expect([p.won, p.rounds]).toEqual([f.verdict!.won, f.rounds.length]); }
    for (const p of few) expect({ ...all.find((x) => x.id === p.id)!, place: 0 }).toEqual({ ...p, place: 0 });
  });
  it('has rivals who mostly choose sensibly, and not always', () => {
    let theirs = 0, any = 0, best = 0, n = 0;
    for (let s = 1; s <= 40; s++) {
      const beast = beastFor(s, 55), { who } = eight(s)[0]!, odds = PLANS.map((p) => huntChance(beast, who, p, 200)), plan = theirPlan(s, beast, who);
      theirs += huntChance(beast, who, plan, 200); any += odds.reduce((a, b) => a + b, 0) / odds.length; best += Math.max(...odds); n++;
    }
    expect(theirs / n).toBeGreaterThan(any / n + 0.03);
    expect(theirs / n).toBeLessThan(best / n - 0.005);
  });
  it('is won more often by a better knight', () => {
    let first = 0;
    for (let s = 1; s <= 600; s++) if (huntDay(s, beastFor(s, 60), eight(s, (i) => (i ? 55 : 75)))[0]!.id === 'k0') first++;
    expect(first / 600).toBeGreaterThan(0.22);
    expect(first / 600).toBeLessThan(0.55);
  });
});
