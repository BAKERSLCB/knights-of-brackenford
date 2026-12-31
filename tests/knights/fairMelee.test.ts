import { describe, expect, it } from 'vitest';
import { KNIGHT_IDS } from '../../src/art/knights/roster';
import { line, pip, play, remaining, start } from '../../src/labs/knights/fair/melee/rules';
import { RING } from '../../src/labs/knights/fair/melee/tuning';
import { card } from '../../src/labs/knights/fair/melee/words';
import { meleeRun, meleeSurvey } from './fairMeleeBots';

describe('the free-for-all', () => {
  it('the same eight can produce an early exit or a win', () => {
    const draw = start(11);
    const win = [0, 0, 1, 0, 1, 0].reduce(play, draw);
    expect(draw.field.map((f) => f.id).sort()).toEqual([...KNIGHT_IDS].sort());
    expect(win.end?.champion).toBe('pip');
    expect(win.end?.place).toBe(1);
    expect(remaining(win)).toHaveLength(1);
    expect(card(win).result?.won).toBe(true);
    expect(play(win, 0)).toBe(win);
    expect(meleeRun(11, 'strike')).toMatchObject({ place: 4, champion: 'osric', fallen: true });
    expect(meleeRun(11, 'strike')).toEqual(meleeRun(11, 'strike'));
  });
  it('a charge actually changes opponents and a counter is worth keeping wind for', () => {
    const s = start(11), { foe, prey } = line(s);
    const hit = play(s, 2);
    expect(foe.id).not.toBe(prey.id);
    expect(hit.blows[0]).toMatchObject({ from: 'pip', to: prey.id });
    expect(hit.wind).toBe(0);
    expect(play(hit, 2)).toBe(hit);
    const rush = [0, 0].reduce(play, s);
    expect(line(rush).plan).toBe('rush');
    expect(pip(play(rush, 1)).guard).toBeGreaterThan(pip(play(rush, 0)).guard);
    expect(s.field).toEqual(start(11).field);
  });
  it('no double falls, no damage out of nowhere, and every plan has one winner', () => {
    for (let seed = 1; seed <= 200; seed++) {
      let s = start(seed);
      const plan = meleeRun(seed, 'random');
      for (const call of plan.calls) {
        const prior = s;
        expect(card(s).calls[call]?.blocked).toBeFalsy();
        s = play(s, call);
        for (const f of s.field) {
          const startGuard = prior.field.find((a) => a.id === f.id)!.guard;
          expect(s.blows.filter((b) => b.to === f.id).reduce((g, b) => g - b.force, startGuard)).toBe(f.guard);
          expect(f.guard).toBeGreaterThanOrEqual(0);
        }
        expect(s.wind).toBeGreaterThanOrEqual(0);
        expect(s.wind).toBeLessThanOrEqual(RING.wind);
      }
      expect(s.beat).toBeLessThanOrEqual(RING.lastBell);
      expect(s.end?.champion).toBe(plan.champion);
      expect(remaining(s).some((f) => f.id === plan.champion)).toBe(true);
      expect(plan.place === 1).toBe(plan.champion === 'pip');
    }
  });
  it('reading a rush pays without making victory certain', () => {
    const [read, strike, charge, brace, random] = meleeSurvey(1000);
    expect(read!.won).toBeGreaterThan(Math.max(strike!.won, charge!.won, brace!.won, random!.won));
    expect(read!.won).toBeLessThan(970);
    expect(random!.bell).toBeGreaterThan(0);
  });
});
