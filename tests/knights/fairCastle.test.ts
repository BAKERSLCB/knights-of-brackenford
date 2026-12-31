import { describe, expect, it } from 'vitest';
import { gain, play, raid, start } from '../../src/labs/knights/fair/castle/rules';
import { CASTLE as T } from '../../src/labs/knights/fair/castle/tuning';
import { card } from '../../src/labs/knights/fair/castle/words';
import { assault, castleSurvey } from './fairCastleBots';

describe('the two flags', () => {
  it('one recall makes all the difference on the same draw', () => {
    const first = start(55);
    const through = [0, 1, 2, 1, 0].reduce(play, first);
    const overrun = [0, 1, 0, 1, 0].reduce(play, first);
    const deadHeat = [0, 2, 1, 0, 1].reduce(play, first);
    expect(through).toMatchObject({ us: 12, them: 9, end: { won: 'us', took: 'red' } });
    expect(overrun).toMatchObject({ us: 14, them: 15, end: { won: 'them', took: 'both' } });
    expect(deadHeat).toMatchObject({ us: 12, them: 12, end: { won: 'level', took: 'both' } });
    expect(card(overrun).result?.detail).toContain('steps');
    expect(card(deadHeat).result?.title).toContain('apiece');
    expect(play(deadHeat, 0)).toBe(deadHeat);
    const timeout = [2, 0, 2, 1, 2, 1].reduce(play, start(1));
    expect(card(timeout).result?.detail).toContain('2 steps short');
    expect(first).toEqual(start(55));
  });
  it('captains help only their own post and recalls must last the whole battle', () => {
    const draw = start(55);
    const torra = play(draw, 0), cael = play(draw, 1), pip = play(draw, 2);
    expect(raid(torra)).toEqual(raid(draw));
    expect(gain(torra, 'ram')).toBe(gain(pip, 'ram') + 1);
    expect(gain(cael, 'ladder')).toBe(gain(pip, 'ladder') + 1);
    expect(pip.recalls).toBe(torra.recalls + 1);
    const saved = play(play(pip, 2), 2);
    expect(saved).toMatchObject({ us: 2, them: 0, recalls: 0 });
    expect(card(saved).calls[2]?.blocked).toBe(true);
    expect(play(saved, 2)).toBe(saved);
    expect(play(saved, -1)).toBe(saved);
    const tired = play(torra, 0);
    expect(gain(tired, 'ram')).toBeLessThan(gain({ ...tired, last: 'ladder' }, 'ram'));
  });
  it('honours the advertised push and explains the last bell', () => {
    const endings = new Set<string>();
    for (let seed = 1; seed <= 150; seed++) {
      const { calls } = assault(seed, seed % 3, seed % 2 ? 'early guard' : 'adapt');
      let s = start(seed);
      for (const call of calls) {
        const old = s;
        s = play(s, call);
        if (!old.captain) continue;
        expect(s.them - old.them).toBe(call === 2 ? 0 : raid(old).push);
        expect(s.us - old.us).toBe(gain(old, T.duties[call]!));
      }
      expect(s.round).toBeLessThanOrEqual(T.bell);
      endings.add(s.end!.took);
      if (s.end?.took === 'neither') {
        expect(s.round).toBe(T.bell);
        expect(card(s).result?.title).toContain('bell');
      }
    }
    expect([...endings].sort()).toEqual(['both', 'neither', 'red', 'teal']);
  });
  it('watching the other crew beats running straight at the gate with any captain', () => {
    const rows = castleSurvey(500);
    for (let captain = 0; captain < 3; captain++) {
      const [read, rush, ram, ladder, early] = rows.filter((r) => r.captain === captain);
      expect(read!.us).toBeGreaterThan(Math.max(rush!.us, ram!.us, ladder!.us, early!.us));
      expect(read!.them).toBeGreaterThan(0);
    }
  });
});
