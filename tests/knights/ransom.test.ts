// Ransom Day is a lab. These use the real melee, a little calendar and two disposable houses.
import { describe, it, expect, vi } from 'vitest';
import { KNIGHT_IDS } from '../../src/art/knights';
import { seasonAt, weekAt } from '../../src/knights/house';
import { bestPlacing, musterCall, musterCalls, placingCall, WAIT, type Melee, type Side } from '../../src/knights/melee';
import { ransomLabRequested } from '../../src/labs/knights/route';
import { captured, lineUp, record, winnerOf } from '../../src/labs/knights/ransom/record';
import {
  afterMelee, allowed, available, canTransfer, captainedBy, choices, decide, missesOnWait, net, ownerOf,
  type Decision, type Stay,
} from '../../src/labs/knights/ransom/ransom';
import { fromHash, hashFor } from '../../src/labs/knights/ransom/state';
import { CASES, COLOURS, FOUR, RANSOM as T, SIDES, type Case } from '../../src/labs/knights/ransom/tuning';
import { beatLine, news, noGuest } from '../../src/labs/knights/ransom/words';

const left = record(lineUp(T.seed)), right = record(lineUp(T.reverse));
const start = (test: Case = 'usual', seat: Side = 'left', fight: Melee = left): Stay => afterMelee(fight, seat, test)!;
const play = (g: Stay, ...actions: Decision[]): Stay => actions.reduce(decide, g);

describe('a recorded melee, in the lab only', () => {
  it('accepts only the lab address and keeps the seed, situation and seat together', () => {
    expect(ransomLabRequested('#ransomlab')).toBe(true);
    expect(ransomLabRequested('#ransomlab?seed=47')).toBe(true);
    expect(ransomLabRequested('#ransomlabs')).toBe(false);
    for (const test of CASES) {
      const t = { seed: T.reverse, side: 'right', test } as const;
      expect(fromHash(hashFor(t))).toEqual(t);
    }
    expect(fromHash('#ransomlab?seed=-10&side=both&case=anything')).toEqual({ seed: T.seed, side: 'left', test: 'usual' });
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(ransomLabRequested('#ransomlab?seed=8')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });
  it('uses the calls on the field. Moving to the other end of the table does not reroll the outcome', () => {
    for (const [m, keeper, captain] of [[left, 'left', 'aldous'], [right, 'right', 'torra']] as const) {
      let fight = lineUp(m.seed);
      while (!fight.melee?.verdict) fight = musterCall(fight);
      expect(musterCalls(fight).reduce(musterCall, lineUp(m.seed)).melee).toEqual(m);
      expect(start('usual', 'left', m)).toMatchObject({ keeper, captain });
      expect(start('usual', 'right', m)).toEqual({ ...start('usual', 'left', m), you: 'right' });
    }
  });
  it('records a rescue before the blows and a second wind after them', () => {
    const last = left.beats[left.beats.length - 1]!;
    const line = beatLine({ ...last, rises: [{ id: 'bram', by: 'osric', why: 'cleric' }], winds: [{ id: 'aldous', by: null, why: 'second wind' }] });
    expect(line).toMatch(/^Bram got back up\..*floored Aldous\..*Aldous got back up\.$/);
  });
  it('also identifies the correct captain after the Dragon player leads from the left', () => {
    let m = lineUp(61, 'right');
    m = musterCall(m, placingCall(bestPlacing(m.yours, { front: 2, flank: 1, banner: 1 })));
    while (!m.melee?.verdict) m = musterCall(m, WAIT);
    expect(m.melee.verdict.winner).toBe('left'); expect(winnerOf(m.melee)).toBe('right');
    expect(start('usual', 'right', m.melee)).toMatchObject({ captain: 'torra', keeper: 'right', home: 'left' });
  });
  it('needs an adult, a complete four on each side, four upright winners and a final knockdown of the captain', () => {
    expect(captured(left, T.age)?.captain).toBe('aldous');
    for (const age of [NaN, T.age - 1, T.age - .5]) expect(captured(left, age)).toBeNull();
    expect(afterMelee(left, 'left', 'young')).toBeNull();
    expect(noGuest(left, 'young')).toContain('under');
    expect(afterMelee({ ...left, verdict: null }, 'left', 'usual')).toBeNull();
    expect(captured({ ...left, beats: [] }, T.age)).toBeNull();
    expect(captured({ ...left, men: left.men.slice(0, 7) }, T.age)).toBeNull();
    expect(captured({ ...left, men: left.men.map((p, i) => i === 0 ? { ...p, wind: 0 } : p) }, T.age)).toBeNull();
    expect(captured({ ...left, men: left.men.map((p, i) => i === 6 ? { ...p, wind: 1 } : p) }, T.age)).toBeNull();
    for (const by of ['judges', 'banner'] as const) {
      expect(captured({ ...left, verdict: { ...left.verdict!, by } }, T.age)).toBeNull();
    }
    expect(captured({ ...left, beats: left.beats.map((b) => ({ ...b, blows: b.blows.filter((hit) => hit.on !== 'aldous') })) }, T.age)).toBeNull();
    expect(afterMelee(record(lineUp(1)), 'left', 'usual')).toBeNull();
  });
});

describe('two sides of the bargain', () => {
  it('returns the captain immediately for a fair offer with no supper charged, whoever offered first', () => {
    for (const [you, action] of [['left', 'ask'], ['right', 'pay']] as const) {
      const g = decide(start('usual', you), action);
      expect(g.receipt).toEqual({ end: 'paid', amount: T.fair, when: g.first.turn });
      expect(g.suppers).toBe(0); expect(net(g, 'left')).toBe(T.fair);
      expect(captainedBy(g, g.home)).toBe(g.captain); expect(canTransfer(g, g.captain)).toBe(true);
    }
  });
  it('refuses the outrageous price. A new offer costs a supper, a free return costs nothing', () => {
    const refused = decide(start(), 'silly');
    expect(refused.reply).toEqual({ kind: 'refused', why: 'tooMuch' });
    expect(decide(refused, 'ask')).toBe(refused);
    expect(net(play(refused, 'wait', 'ask'), 'left')).toBe(T.fair - T.supper);
    expect(net(decide(refused, 'free'), 'left')).toBe(0);
  });
  it('keeps back enough for food and honours the exact counter in either seat', () => {
    const short = decide(start('short'), 'ask');
    expect(short.reply).toMatchObject({ kind: 'counter', why: 'reserve', amount: T.short - T.reserve });
    expect(decide(short, 'agree').purses.right.crowns).toBe(T.reserve);
    const offer = decide(start('usual', 'right'), 'less');
    expect(offer.reply).toMatchObject({ kind: 'counter', why: 'meet', amount: T.lower });
    expect(decide(offer, 'agree').receipt?.amount).toBe(T.lower);
    expect(play(offer, 'wait', 'wait', 'less').receipt?.amount).toBe(T.half);
    expect(decide(start('usual', 'right'), 'mercy').reply?.why).toBe('noMercy');
  });
  it('a spare horse changes hands once. A house without one can still recover its captain', () => {
    for (const seat of SIDES) {
      const g = decide(start('usual', seat), 'horse');
      expect(g.receipt).toMatchObject({ end: 'horse', horse: 'damson', amount: 0 });
      expect(g.purses.left.horses).toEqual(['hazel', 'damson']); expect(g.purses.right.horses).toEqual([]);
      expect(decide(g, 'horse')).toBe(g);
    }
    const broke = start('broke', 'right');
    for (const action of ['pay', 'less', 'horse'] as const) expect(decide(broke, action)).toBe(broke);
    expect(decide(broke, 'mercy').receipt?.end).toBe('mercy');
    expect(decide(start('broke'), 'horse').reply?.why).toBe('noHorse');
    expect(decide(start('broke'), 'ask').reply?.why).toBe('noMoney');
    expect(start('empty').receipt?.end).toBe('noSupper');
  });
  it('delivers a thank-you letter only the following week, with no extra charge', () => {
    const g = decide(start(), 'free'), next = decide(g, 'next');
    expect(g.thanks).toBe(false); expect(next.thanks).toBe(true);
    expect(news(next)).toContain('Aldous'); expect(news(next)).toContain('owe you a supper');
    expect(next.now.turn).toBe(g.now.turn + 1); expect(next.purses).toBe(g.purses);
    expect(decide(next, 'next')).toBe(next);
  });
});

describe('one chair, a firm date', () => {
  it('the deputy takes over. The guest cannot enter, change sides or be sold', () => {
    const g = start();
    expect(captainedBy(g, 'right')).toBe('hesper'); expect(available(g, 'right')).toHaveLength(3);
    expect(ownerOf(g, g.captain)).toBe(COLOURS.right); expect(canTransfer(g, g.captain)).toBe(false);
    expect(available(g, 'left')).toEqual(FOUR.left);
    expect(missesOnWait(g)).toBe(false); expect(missesOnWait(decide(g, 'wait'))).toBe(true);
    const end = play(g, 'wait', 'wait', 'wait');
    expect(end).toMatchObject({ away: 2, missed: 1, suppers: 3, receipt: { end: 'limit', when: g.until } });
    expect(net(end, 'left')).toBe(-T.supper * T.nights); expect(available(end, 'right')).toEqual(FOUR.right);
  });
  it('the Grand and the new season start with both captains home. A stricter trial protects an ordinary stage too', () => {
    for (const [test, due, suppers, season, week] of [['stage', 'stage', 2, 2, 10], ['eve', 'grand', 2, 2, 18], ['grand', 'winter', 1, 3, 1]] as const) {
      const g = play(start(test), 'wait', 'wait', 'wait');
      expect(g).toMatchObject({ missed: 0, suppers, receipt: { end: due } });
      expect([seasonAt(g.now), weekAt(g.now)]).toEqual([season, week]);
      expect(captainedBy(g, g.home)).toBe(g.captain);
    }
  });
  it('respects the same transfer or farewell on a paid, free or automatic return', () => {
    for (const test of ['transfer', 'retire'] as const) for (const action of ['ask', 'free', 'wait'] as const) {
      const g = play(start(test), action, 'next');
      expect(g.left).toBe(test); expect(g.receipt!.when).toBeLessThanOrEqual(g.until);
      expect(ownerOf(g, g.captain)).toBe(test === 'retire' ? null : 'emerald');
      expect(available(g, g.home)).not.toContain(g.captain); expect(captainedBy(g, g.home)).toBe('hesper');
      expect(decide(g, 'next')).toBe(g);
    }
  });
  it('follows every legal branch in both seats and both results, conserving all people, horses and coins', () => {
    let ends = 0;
    function walk(g: Stay, first: Stay, depth: number): void {
      if (depth > 2 * T.nights + 1) throw new Error('A house cannot get home');
      const next = choices(g).filter((a) => allowed(g, a));
      if (next.length) { for (const a of next) walk(decide(g, a), first, depth + 1); return; }
      const { receipt, keeper, home } = g;
      expect(receipt?.when).toBeLessThanOrEqual(g.until);
      expect(g.captain).toBe(FOUR[home][0]);
      expect(g.purses[home].crowns).toBe(first.purses[home].crowns - receipt!.amount);
      expect(g.purses[keeper].crowns).toBe(first.purses[keeper].crowns + receipt!.amount - g.suppers * T.supper);
      expect(SIDES.flatMap((s) => g.purses[s].horses).sort()).toEqual(SIDES.flatMap((s) => first.purses[s].horses).sort());
      expect([...available(g, home), ...available(g, keeper), ...(g.left ? [g.captain] : [])].sort()).toEqual([...KNIGHT_IDS].sort());
      expect(play(g, 'agree', 'horse', 'pay', 'wait', 'next')).toBe(g);
      ends++;
    }
    for (const test of CASES) for (const seat of SIDES) for (const m of [left, right]) {
      const g = afterMelee(m, seat, test);
      if (g) walk(g, g, 0);
    }
    expect(ends).toBeGreaterThan(250);
  });
});
