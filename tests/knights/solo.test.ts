// One against one, told how to fight: nothing is simply better, and each way of fighting beats the one the page says it beats. Every number
// is in docs/knights/pairs.md, and soloBots.ts measures them.
import { describe, expect, it } from 'vitest';
import { ANSWER, isSolo, PAIR_ARMOURS, PAIR_WEAPONS, STANCES } from '../../src/knights/pairs';
import { alone, ALONE, soloBetter, soloRate, soloSurvey, stanceTable } from './soloBots';

describe('one against one', () => {
  it('has no weapon, coat or way of fighting that is simply better', () => {
    const { wins, judges, exchanges } = soloSurvey(9000);
    for (const [what, rate] of Object.entries(wins)) { expect(rate, what).toBeGreaterThan(0.46); expect(rate, what).toBeLessThan(0.54); }
    expect(judges).toBeLessThan(0.15); expect(exchanges).toBeGreaterThan(6); expect(exchanges).toBeLessThan(12);
  }, 60_000);
  it('has ways of fighting that beat each other in a circle', () => {
    const rates = stanceTable(3000); for (const s of STANCES) expect(rates[`${ANSWER[s]} beats ${s}`], s).toBeGreaterThan(0.54);
  }, 60_000);
  it('keeps that true for two people with the same things, or near enough', () => {
    const all: number[] = [];
    for (const weapon of PAIR_WEAPONS) for (const armour of PAIR_ARMOURS) for (const s of STANCES) { const rate = soloRate({ weapon, armour, stance: ANSWER[s] }, [{ weapon, armour, stance: s }], 500); all.push(rate); expect(rate, `${weapon} ${armour} ${s}`).toBeGreaterThan(0.44); }
    expect(all.filter((r) => r > 0.5).length).toBeGreaterThan(30);
  }, 60_000);
  it('rewards being better, and never makes it certain', () => { const by20 = soloBetter(3000, { level: 75 }); expect(by20).toBeGreaterThan(0.7); expect(by20).toBeLessThan(0.88); }, 60_000);
  it('is the same fight every time, from the same dice', () => { for (const b of ALONE.slice(0, 6)) { const f = alone(9, b, ALONE[20]!); expect(isSolo(f)).toBe(true); expect(alone(9, b, ALONE[20]!)).toEqual(f); } });
});
