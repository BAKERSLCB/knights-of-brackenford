import { describe, expect, it, vi } from 'vitest';
import { paddock, ride } from '../../src/art/knights/yard';
import { yardLabRequested } from '../../src/labs/knights/route';
import { fromHash, hashFor, VIEWS } from '../../src/labs/knights/yard/state';
import { YARD as T } from '../../src/labs/knights/yard/tuning';
import type { Pair, Yard } from '../../src/labs/knights/yard/types';
import { WHY } from '../../src/labs/knights/yard/words';
import { advance, breed, find, practice, rooms, sell, skill, startYard, teach, unavailable, whyNotPair } from '../../src/labs/knights/yard/yard';

const pair: Pair = ['bramble', 'pudding'];
const latest = (y: Yard) => y.animals[y.animals.length - 1]!;
const finish = (y: Yard) => teach(y, latest(y).id, latest(y).name, 0);

describe('a yard in a testing build', () => {
  it('opens each practice door directly, with no release route', () => {
    expect(yardLabRequested('#yardlab')).toBe(true);
    expect(yardLabRequested('#yardlabs')).toBe(false);
    for (const view of VIEWS) {
      const url = hashFor({ seed: 51, view });
      expect(yardLabRequested(url)).toBe(true);
      expect(fromHash(url)).toEqual({ seed: 51, view });
    }
    expect(fromHash('#yardlab?view=anything&seed=0')).toEqual({ view: 'stable', seed: T.seed });
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(yardLabRequested('#yardlab?view=stable')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });

  it('keeps the inherited draw across revisits, time changes and the order of the parents', () => {
    const y = startYard(), a = latest(breed(y, pair));
    expect(a).toEqual(latest(breed(y, ['pudding', 'bramble'])));
    expect(latest(breed(advance(y), pair))).toEqual({ ...a, born: a.born + 1 });
    expect(latest(breed(y, ['bramble', 'willow'])).gifts).not.toEqual(a.gifts);
    expect(y).toEqual(startYard());
    const outcomes = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const child = latest(breed(startYard(seed), pair));
      outcomes.add(child.gifts.join(' '));
      expect(['bay', 'dun']).toContain(child.coat);
      expect(['gates', 'puddles']).toContain(child.habit);
    }
    expect(outcomes).toEqual(new Set(['4 5', '2 2']));
  });

  it('disallows the village horse, repeated ids, an absent parent, blocked rooms and overspending', () => {
    const y = startYard();
    expect(rooms(y, 'horse')).toEqual({ limit: 6, used: 3, free: 3 });
    for (const [test, reason] of [['loan', WHY.borrowed], ['bramble', WHY.same], ['missing', WHY.missing]] as const) {
      expect(whyNotPair(y, ['bramble', test])).toBe(reason);
      expect(breed(y, ['bramble', test])).toBe(y);
    }
    for (const [yard, reason] of [[{ ...y, stalls: T.small }, WHY.room], [{ ...y, crowns: T.pair.horse - 1 }, WHY.poor]] as const) {
      expect(whyNotPair(yard, pair)).toBe(reason);
      expect(breed(yard, pair)).toBe(yard);
    }
    expect(sell(y, 'loan')).toBe(y);
    expect(breed({ ...y, crowns: T.pair.horse }, pair).crowns).toBe(0);
  });

  it('takes the quoted amount once and waits for a lesson. Only the chosen course improves', () => {
    const y = startYard(), born = breed(y, pair), a = latest(born);
    expect(born.week).toBe(2);
    expect(born.crowns).toBe(y.crowns - T.pair.horse);
    expect(rooms(born, 'horse').free).toBe(2);
    expect(breed(born, pair)).toBe(born);
    expect(sell(born, a.id)).toBe(born);
    expect(sell(born, 'bramble')).toBe(born);
    expect(unavailable(born, find(born, 'bramble'))).toBe(WHY.resting(3));
    expect(breed(advance(born), [a.id, 'willow'])).toEqual(advance(born));
    for (const name of [' ', '   brAMble  ', 'X'.repeat(T.nameLength + 1)]) expect(teach(born, a.id, name, 0)).toBe(born);
    for (const course of [0, 1] as const) {
      const groomed = teach(born, a.id, ' Mustard ', course), adult = latest(groomed);
      expect(adult.name).toBe('Mustard');
      expect(groomed.week).toBe(3);
      expect(teach(groomed, a.id, 'New name', course)).toBe(groomed);
      expect(skill(adult, course)).toBe(a.gifts[course] + T.bonus);
      const ours = practice(adult, course), other = practice(adult, course === 0 ? 1 : 0);
      expect(ours.before - ours.after).toBe(1);
      expect(other.after).toBe(other.before);
    }
  });

  it('keeps parents in the book after a sale and keeps close family apart', () => {
    const y = finish(breed(startYard(), pair)), child = latest(y);
    expect(whyNotPair(y, [pair[0], child.id])).toBe(WHY.kin);
    const sibling = finish(breed(y, pair)), sib = latest(sibling);
    const after = sell(sibling, 'pudding');
    expect(whyNotPair(after, [child.id, sib.id])).toBe(WHY.kin);
    expect(whyNotPair(after, pair)).toBe(WHY.gone);
    expect(whyNotPair(after, [child.id, 'willow'])).toBeNull();
    const third = finish(breed(after, [child.id, 'willow']));
    expect(whyNotPair(third, ['bramble', latest(third).id])).toBe(WHY.kin);
    const sold = sell(third, child.id), buyer = find(sold, child.id)!.sale!;
    expect(sold.crowns - third.crowns).toBe(buyer.crowns);
    expect(buyer.buyer).toBe('Lady Strake');
    expect(find(sold, child.id)!.parents).toEqual(pair);
    expect(latest(sold).parents).toContain(child.id);
    expect(rooms(sold, 'horse').free).toBe(rooms(third, 'horse').free + 1);
    expect(sell(sold, child.id)).toBe(sold);
  });

  it('draws the selected horses, the foal and the final test ride distinctly and repeatably', () => {
    const y = startYard(), b = find(y, 'bramble')!, p = find(y, 'pudding')!;
    const pairArt = paddock(b, p), foal = latest(breed(y, pair));
    const frame = (data: Uint8ClampedArray) => data.reduce((n, c) => (Math.imul(n, 31) + c) >>> 0, 0);
    const first = frame(pairArt(0).data);
    expect(frame(pairArt(0).data)).toBe(first);
    expect(frame(pairArt(4).data)).not.toBe(first);
    expect(frame(paddock(foal)(0).data)).not.toBe(first);
    expect(frame(ride(foal.coat, 9, 8, false)(24).data)).not.toBe(first);
  });
});
