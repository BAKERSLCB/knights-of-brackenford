// Two against two on foot (src/knights/pairs): that it always ends and always ends the same way, that nothing you can choose is simply
// better, that looking at the other pair is worth more than anything you own, and that what is said about a blow is what decided it.
import { describe, expect, it } from 'vitest';
import {
  choicesAtWork, fightExchange, fightPairs, PAIRS_TUNING as T, startPairs, stillHurt, verdictText, blowAtWork, IF_DOWN, WAYS_TO_FIGHT,
  type PairsFight, type PairsSetup,
} from '../../src/knights/pairs';
import { makeRng } from '../../src/utils/rng';
import { best, better, BUILDS, crowd, fight, plain, rate, survey, type Build } from './pairsBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const pick = (seed: number): [Build, Build] => { const rng = makeRng(seed); return [rng.pick(BUILDS), rng.pick(BUILDS)]; };
const some = (n: number): PairsFight[] => seeds(n).map((s) => fight(s, ...pick(s)));
const setup = (seed: number, more: Partial<PairsSetup['left']> = {}): PairsSetup => ({
  seed, left: { team: [plain('a', ['sword', 'mail']), plain('b', ['axe', 'plate'])], orders: { way: 'both', down: 'fetch' }, ...more },
  right: { team: [plain('c', ['spear', 'light']), plain('d', ['mace', 'mail'])], orders: { way: 'each', down: 'leave' } },
});

describe('a pairs fight', () => {
  it('always ends, one way or another, and says so', () => {
    const ways = new Set<string>();
    for (const f of [...some(300), ...seeds(40).map((s) => fight(s, { ...pick(s)[0], down: 'yield' }, pick(s)[1]))]) {
      ways.add(f.verdict!.by);
      expect(f.exchanges.length).toBeLessThanOrEqual(T.exchanges); expect(verdictText(f)).toBeTruthy(); expect(() => fightExchange(f)).toThrow(/over/);
      for (const m of f.men) { expect(m.health).toBeGreaterThanOrEqual(0); expect(m.health).toBeLessThanOrEqual(m.full); expect(m.wind).toBeGreaterThanOrEqual(0); expect(m.wind).toBeLessThanOrEqual(100); }
      if (f.verdict!.by === 'floored') expect(f.men.filter((m) => m.side !== f.verdict!.winner).every((m) => m.health === 0)).toBe(true);
    }
    expect([...ways].sort()).toEqual(['floored', 'judges', 'yield']);
  });

  it('is the same for the same seed and choices, even out of a save in the middle', () => {
    for (const seed of seeds(40)) {
      let f = startPairs(setup(seed));
      while (!f.verdict) { const was = JSON.stringify(f); const next = fightExchange(f); expect(JSON.stringify(f)).toBe(was); f = JSON.parse(JSON.stringify(next)) as PairsFight; }
      expect(f).toEqual(JSON.parse(JSON.stringify(fightPairs(setup(seed)))));
    }
    expect(fightPairs(setup(1))).not.toEqual(fightPairs(setup(2)));
  });

  it('turns away anything it cannot use', () => {
    expect(() => startPairs(setup(1.5))).toThrow(/whole-number/);
    expect(() => startPairs(setup(1, { team: [] }))).toThrow(/one or 2 knights/);
    expect(() => startPairs(setup(1, { team: [plain('a', ['sword', 'mail']), plain('c', ['axe', 'mail'])] }))).toThrow(/twice/);
    expect(() => startPairs(setup(1, { team: [plain('a', ['net' as 'sword', 'mail']), plain('b', ['axe', 'mail'])] }))).toThrow(/with that/);
    expect(() => startPairs(setup(1, { orders: { way: 'hide' as 'both', down: 'fetch' } }))).toThrow(/tell a pair/);
  });

  it('adds up: every blow comes off whoever it hit', () => {
    for (const f of some(150)) {
      const health: Record<string, number> = Object.fromEntries(f.men.map((m) => [m.who.id, T.health]));
      for (const x of f.exchanges) {
        for (const g of x.fetches) { expect(health[g.on]).toBe(0); if (g.up) health[g.on] = T.fetch.health; }
        for (const b of x.blows) { expect(health[b.on]).toBeGreaterThan(0); health[b.on] = Math.max(0, health[b.on]! - b.hurt); expect(b.left).toBe(health[b.on]); expect(b.floored).toBe(b.left === 0); }
        for (const k of x.boots) expect(health[k.on]).toBe(0);
      }
      expect(health).toEqual(Object.fromEntries(f.men.map((m) => [m.who.id, m.health])));
      for (const m of f.men) expect(m.falls).toBe(f.exchanges.flatMap((x) => x.blows).filter((b) => b.floored && b.on === m.who.id).length);
    }
  });
});

describe('what they were told', () => {
  it('is what they do when one goes down', () => {
    const did = { fetch: 0, leave: 0, yield: 0 };
    for (const down of IF_DOWN) for (const seed of seeds(80)) {
      const f = fight(seed, { ...pick(seed)[0], down }, pick(seed)[1]);
      for (const x of f.exchanges) {
        if (x.did.left in did) did[x.did.left as keyof typeof did]++;
        if (down !== 'fetch') expect(x.did.left).not.toBe('fetch');
        if (down !== 'yield') expect(x.did.left).not.toBe('yield');
      }
      if (down !== 'fetch') expect(f.men[0]!.fetchedBy ?? f.men[1]!.fetchedBy).toBeNull();
      // Nobody is dragged up twice.
      expect(f.exchanges.flatMap((x) => x.fetches).filter((g) => g.up && g.on === 'l0').length).toBeLessThanOrEqual(1);
    }
    for (const n of Object.values(did)) expect(n).toBeGreaterThan(20);
  });

  it('is mostly how they fight while both are up', () => {
    for (const way of WAYS_TO_FIGHT) {
      const first = seeds(600).map((s) => fight(s, { ...pick(s)[0], way }, pick(s)[1]).exchanges[0]!.did.left);
      expect(first.filter((d) => d === way).length / 600).toBeCloseTo(T.obey, 1);
    }
  });

  it('comes round: each way beats one and loses to another', () => {
    const arms: Build = { a: ['sword', 'mail'], b: ['mace', 'mail'], way: 'both', down: 'fetch' }, wins = (a: Build['way'], b: Build['way']): number => rate({ ...arms, way: a }, [{ ...arms, way: b }], 1500);
    expect(wins('both', 'each')).toBeGreaterThan(0.53); expect(wins('each', 'backs')).toBeGreaterThan(0.53); expect(wins('backs', 'both')).toBeGreaterThan(0.53);
  });
});

describe('fairness', () => {
  const all = survey(24_000);
  it('has nothing in it that is simply better', () => {
    expect(Object.keys(all.wins)).toHaveLength(12);
    for (const [what, share] of Object.entries(all.wins)) { expect(share, what).toBeGreaterThan(0.46); expect(share, what).toBeLessThan(0.54); }
    expect(all.left).toBeCloseTo(0.5, 1);
  });
  it('goes to the judges now and then, and usually lasts about eight exchanges', () => {
    expect(all.judges).toBeGreaterThan(0.01); expect(all.judges).toBeLessThan(0.06);
    expect(all.exchanges).toBeGreaterThan(7); expect(all.exchanges).toBeLessThan(9);
  });
  it('is won by looking at the pair in front of you, not by one good pair', () => {
    const foes = crowd(200), [top] = best(BUILDS, foes, [[80, 30], [1000, 1]]), overall = rate(top!, crowd(400, 9), 5000);
    expect(overall).toBeLessThan(0.63);
    const answers = foes.slice(0, 8).map((foe) => rate(best(BUILDS, [foe], [[25, 30], [300, 1]])[0]!, [foe], 1000));
    expect(answers.reduce((a, b) => a + b, 0) / answers.length).toBeGreaterThan(overall + 0.1);
  });
  it('still goes to the better pair more often than not', () => {
    const ten = better(6000, { level: 65 }), twenty = better(6000, { level: 75 });
    expect(ten).toBeGreaterThan(0.6); expect(ten).toBeLessThan(0.7); expect(twenty).toBeGreaterThan(0.75); expect(twenty).toBeLessThan(0.85);
    for (const stat of ['strength', 'melee', 'defense', 'speed'] as const) expect(better(4000, { more: { [stat]: 75 } }), stat).toBeGreaterThan(0.54);
  });
  it('is worth a little more with better gear, and a lot less if they are not speaking', () => {
    const master = better(6000, { step: 2 });
    expect(master).toBeGreaterThan(0.55); expect(master).toBeLessThan(0.62);
    expect(better(6000, { feeling: 'friends' })).toBeGreaterThan(0.505); expect(better(6000, { feeling: 'notSpeaking' })).toBeLessThan(0.45);
  });
});

describe('between rounds', () => {
  it('half the hurt goes, or all but a scratch with a healer', () => {
    expect(stillHurt({ full: 12, health: 12 }, false)).toBe(0); expect(stillHurt({ full: 12, health: 0 }, false)).toBe(6); expect(stillHurt({ full: 12, health: 5 }, false)).toBe(4);
    expect(stillHurt({ full: 12, health: 0 }, true)).toBe(1); expect(stillHurt({ full: 12, health: 12 }, true)).toBe(0);
    const f = startPairs(setup(1, { team: [{ ...plain('a', ['sword', 'mail']), hurt: 4 }, plain('b', ['axe', 'plate'])] }));
    expect(f.men.map((m) => m.health)).toEqual([8, 12, 12, 12]); expect(f.men.every((m) => m.wind === 100)).toBe(true);
  });
});

describe('what is said about it', () => {
  it('names a choice for nearly half the blows, and only one that side made', () => {
    let blows = 0, said = 0;
    for (const f of some(200)) for (const x of f.exchanges) for (const b of x.blows) {
      blows++; const by = f.men.find((m) => m.who.id === b.by)!, on = f.men.find((m) => m.who.id === b.on)!, r = b.because;
      if (!r) continue;
      said++;
      // What helped it land was good for whoever swung, and the other side is told the opposite.
      const l = blowAtWork(f, x, b, 'left')!, right = blowAtWork(f, x, b, 'right')!;
      expect(l.good).toBe(!right.good); expect(l.long).toBe(right.long); expect(l.good).toBe((b.hurt > 0 && !b.turned) === (by.side === 'left'));
      const whose = r.side === by.side ? by : on;
      if (r.why === 'shield') expect(whose.who.weapon.kind).toBe('sword');
      if (r.why === 'armour') expect(['light', 'plate']).toContain(whose.who.armour.kind);
      if (r.why === 'weapon') expect(whose).toBe(by);
      if (r.why === 'down') expect(['fetch', 'leave']).toContain(x.did[r.side]);
      if (r.why === 'way') expect(WAYS_TO_FIGHT).toContain(x.did[r.side]);
    }
    expect(said / blows).toBeGreaterThan(0.4);
  });

  it('lists each thing once at the end, with how often', () => {
    for (const f of some(60)) {
      const list = choicesAtWork(f, 'left');
      expect(new Set(list.map((x) => x.long)).size).toBe(list.length);
      expect(list.every((x) => x.times > 0 && !/undefined|null/.test(x.long) && x.short.length <= 16)).toBe(true);
    }
  });
});

describe('one against one', () => {
  it('fights on the same rules, with the orders going to nobody', () => {
    let left = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const who = (id: string) => ({ id, name: id, house: 'dragon', stats: { strength: 50, speed: 50, defense: 50, melee: 50, archery: 50, piety: 50 }, weapon: { kind: 'sword' as const }, armour: { kind: 'mail' as const } });
      const f = fightPairs({ seed, left: { team: [who('a')], orders: { way: 'backs', down: 'fetch' } }, right: { team: [who('b')], orders: { way: 'each', down: 'yield' } } });
      expect(f.men).toHaveLength(2); expect(f.exchanges.every((x) => !x.fetches.length && !x.boots.length && x.did.left === 'both')).toBe(true); expect(f.verdict!.by).not.toBe('yield');
      if (f.verdict!.winner === 'left') left++;
    }
    expect(left / 400).toBeGreaterThan(0.42); expect(left / 400).toBeLessThan(0.58);
  });
});
