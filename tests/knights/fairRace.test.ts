import { describe, expect, it } from 'vitest';
import { trial } from '../../src/labs/knights/fair/race';
import { place, play, start, tactics } from '../../src/labs/knights/fair/race/rules';
import { FORM, MOUNTS } from '../../src/labs/knights/fair/race/tuning';
import { plans, share } from './fairRaceBots';

const course = (...calls: number[]) => calls.reduce(play, start(11));

describe('the King’s Steeplechase trial', () => {
  it('shows a lead change and one last call worth a rematch', () => {
    const turn = course(0, 1, 1);
    expect(place(turn)).toBe(3);
    const ahead = play(turn, 2);
    expect(place(ahead)).toBe(1);
    expect(trial.card(ahead).beat).toContain('pass');
    const tied = play(ahead, 0);
    expect(trial.card(tied).status[1]).toBe('Neck and neck');
    const sprint = play(tied, 1), hold = play(tied, 0);
    expect(trial.card(sprint).result).toEqual({ won: true, title: 'Mist wins!', detail: 'You 23 · Bram 22 · Torra 14 lengths' });
    expect(trial.card(hold).result?.won).toBe(false);
    expect(play(sprint, 0)).toBe(sprint);
    expect(play(tied, 9)).toBe(tied);
    expect(trial.card(sprint).calls).toHaveLength(0);
  });

  it('keeps the same ground and rivals when I swap horses and change my plan', () => {
    const reckless = course(2, 2, 2, 2, 2);
    expect(reckless.riders[0]).toMatchObject({ breath: 0, stumbled: true, gained: 0 });
    expect(trial.card(reckless).beat).toContain('clips the rail');
    const spent = play(reckless, 1), other = course(0, 1, 1, 2, 0, 1);
    expect(spent.riders.slice(1)).toEqual(other.riders.slice(1));
    expect(spent.course).toEqual(other.course);
    expect(trial.card(spent).result?.won).toBe(false);
    expect(course(0, 1, 1, 2, 0, 1)).toEqual(other);
  });

  it('quotes the actual breath cost and possible gain, even on a tired horse', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = start(seed);
      expect(s.course.map(l => l.kind)).toEqual(expect.arrayContaining(['ford', 'fence', 'sprint', 'bend']));
      for (let i = 0; i < MOUNTS.length; i++) {
        let race = play(s, i);
        for (const leg of race.course) {
          const calls = trial.card(race).calls;
          const r = race.riders[0];
          tactics(r, leg).forEach((t, index) => {
            const next = play(race, index).riders[0];
            expect(next.breath).toBe(r.breath - t.cost);
            expect(next.breath).toBeGreaterThanOrEqual(0);
            expect(next.breath).toBeLessThanOrEqual(FORM[r.mount].breath);
            expect(next.lengths).toBe(r.lengths + (next.stumbled ? 0 : t.gain));
            expect(calls[index].hint).toContain(String(t.gain) + ' lengths');
            if (t.pace === 2) expect(calls[index].label).toContain(String(t.chance) + '%');
          });
          race = play(race, calls.length - 1);
        }
      }
    }
  });

  it('rewards reading the ground more often than pushing all the way on every mount', () => {
    MOUNTS.forEach((_, i) => expect(share(300, i, plans.read)).toBeGreaterThan(share(300, i, plans.push) + .2));
  });
});
