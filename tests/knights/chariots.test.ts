// The chariot race's rules: the same race from the same seed, choices that do what they say and get the credit for it, a day of two
// heats and a final, and a balance where no one chariot is always right. The bots are in chariotBots.ts.
import { describe, expect, it } from 'vitest';
import {
  anyBuild, barsOf, CHARIOT_TUNING as T, creditsOf, drawHeats, finalists, GROUNDS, lineOdds, patched, plainBuild, raceBeat, raceSeed, runFinal, runMeeting, runRace,
  standings, startRace, through, TURNS, turnout, USUAL, type Build, type Entrant, type Race,
} from '../../src/knights/chariots';
import { branch } from '../../src/knights/people/roll';
import { again, allAt, builtForThem, BUILDS, buildName, crew, crewShare, days, entrant, field, HOUSES, partShares, partsOf, rankBuilds, share } from './chariotBots';
import { plain } from './meleeBots';

const seeds = Array.from({ length: 400 }, (_, i) => i + 1), any = (i: number): Build => anyBuild(branch(i, 'mine'));
const four = (i: number): Entrant[] => [entrant('me', any(i)), ...field(i, any(i))];
const all = seeds.map((seed) => runRace({ seed, entrants: four(seed) })), moments = all.flatMap((r) => r.beats.flatMap((b) => b.moments));
const eight = (i: number): Entrant[] => [entrant('me', any(i)), ...HOUSES.map((h) => entrant(h, turnout(i, h, any(i))))];

describe('a chariot race', () => {
  it('is the same every time from the same seed, and as plain as a save', () => {
    for (const seed of seeds.slice(0, 40)) { const r = runRace({ seed, entrants: four(seed) }); expect(r).toEqual(all[seed - 1]); expect(JSON.parse(JSON.stringify(r))).toEqual(r); }
    expect(new Set(all.map((r) => JSON.stringify(r.places) + r.beats.length + r.carts[0]!.pos)).size).toBeGreaterThan(395);
  });

  it('is the same run a beat at a time, and never changes the race it was given', () => {
    let r = startRace({ seed: 9, entrants: four(9) });
    while (!r.places) { const was = JSON.stringify(r), next = raceBeat(r); expect(JSON.stringify(r)).toBe(was); r = next; }
    expect(r).toEqual(all[8]); expect(() => raceBeat(r)).toThrow(/over/);
  });

  it('is three laps, unless there is nobody left to race', () => {
    for (const r of all) {
      const left = r.carts.filter((c) => c.out === null).length;
      if (r.beats.length < TURNS * 2) expect(left).toBeLessThanOrEqual(1); else expect(r.beats).toHaveLength(12);
      expect([...r.places!].sort()).toEqual([0, 1, 2, 3]);
      if (left) expect(r.carts[r.places![0]!]!.out).toBeNull();
      r.beats.forEach((b, i) => { expect(b.number).toBe(i + 1); expect(b.kind).toBe(i % 2 ? 'turn' : 'straight'); });
    }
  });

  it('never mends a cart, never puts anybody back on board, and leaves a wreck out of it', () => {
    for (const r of all) r.grid.forEach((start, i) => {
      let was = start;
      for (const b of r.beats) {
        const c = b.carts[i]!;
        expect(c.hull).toBeLessThanOrEqual(was.hull); expect(c.hull).toBeGreaterThanOrEqual(0); expect(c.horse).toBeGreaterThanOrEqual(0); expect(c.horse).toBeLessThanOrEqual(100);
        if (was.alone) expect(c.alone).toBe(true);
        expect(c.out !== null).toBe(c.hull <= 0);
        if (was.out !== null) { expect(c.out).toBe(was.out); expect(b.moments.some((m) => m.who === i || m.on === i && m.what !== 'wrecked')).toBe(false); }
        was = c;
      }
    });
  });

  it('has a cow on the second lap about one race in three, and never in a final', () => {
    const cows = all.filter((r) => r.cow); expect(cows.length / all.length).toBeGreaterThan(0.25); expect(cows.length / all.length).toBeLessThan(0.42);
    for (const r of cows) expect([2, 3]).toContain(r.cow!.turn);
    expect(seeds.some((seed) => startRace({ seed, entrants: four(seed), final: true }).cow)).toBe(false);
    expect(moments.some((m) => m.what === 'cow')).toBe(true);
  });

  it('turns away a grid it can’t race', () => {
    const [a, b] = four(1) as [Entrant, Entrant];
    expect(() => startRace({ seed: 1.5, entrants: [a, b] })).toThrow(/whole-number/);
    expect(() => startRace({ seed: 1, entrants: [] })).toThrow(/Between/);
    expect(() => startRace({ seed: 1, entrants: [a, a] })).toThrow(/themselves/);
    expect(() => startRace({ seed: 1, entrants: [{ ...a, behind: a.driver }, b] })).toThrow(/on board twice/);
  });
});

describe('the seven choices', () => {
  it('get the credit for what they did, and only what was there can', () => {
    for (const r of all) for (const b of r.beats) for (const m of b.moments) {
      expect(new Set(m.credits.map((c) => c.of)).size).toBe(m.credits.length);
      for (const c of m.credits) expect([m.who, m.on]).toContain(c.of);
      const mine = r.carts[m.who]!.who.build;
      if (m.what === 'chopped') expect(mine.weapon!.kind).toBe('axe');
      if (m.what === 'struck' || m.what === 'thrown') expect(mine.weapon!.kind).toBe('pole');
      if (m.what === 'netted') expect(mine.weapon!.kind).toBe('net');
      if (m.what === 'spiked') expect(r.carts[m.on!]!.who.build.part!.kind).toBe('hubs');
      if (m.what === 'clean' && m.credits.some((c) => c.cause === 'part')) expect(mine.part!.kind).toBe('axle');
      if (m.what === 'blocked') for (const c of m.credits.filter((x) => x.good)) expect(c.cause === 'weapon' ? r.carts[c.of]!.who.build.weapon!.kind : r.carts[c.of]!.who.build.part!.kind).toBe(c.cause === 'weapon' ? 'shield' : 'sides');
    }
    for (const cause of ['driver', 'cart', 'horses', 'part', 'weapon', 'orders']) for (const good of [true, false]) if (cause !== 'part' || good) expect(moments.some((m) => m.credits.some((c) => c.cause === cause && c.good === good)), `${cause} ${good}`).toBe(true);
  });

  it('show in every race at least three times, bar the odd one that is over in seconds', () => {
    const few = all.flatMap((r) => r.carts.map((_, i) => creditsOf(r, i).length)).filter((n) => n < 3).length;
    expect(few / all.length / 4).toBeLessThan(0.002);
  });

  it('throw a net once', () => { for (const r of all) r.carts.forEach((_, i) => expect(r.beats.flatMap((b) => b.moments).filter((m) => m.who === i && (m.what === 'netted' || m.what === 'blocked') && r.carts[i]!.who.build.weapon!.kind === 'net').length).toBeLessThanOrEqual(1)); });

  it('leave nobody fighting once they are out of the cart', () => {
    for (const r of all) r.beats.forEach((b, n) => { for (const m of b.moments) if (['chopped', 'struck', 'thrown', 'netted'].includes(m.what)) expect((n ? r.beats[n - 1]!.carts : r.grid)[m.who]!.alone).toBe(false); });
  });

  it('decide what the crew go for most of the time, and tired horses argue', () => {
    const r = startRace({ seed: 4, entrants: [entrant('a', plainBuild('racer', 'fast', 'ram', 'pole', 'hunt')), entrant('b', plainBuild('racer', 'fast', 'ram', 'pole', 'inside')), entrant('c', plainBuild('racer', 'fast', 'ram', 'pole', 'save'))] });
    const [hunt, inside, save] = [0, 1, 2].map((i) => lineOdds(r, i)); expect(hunt!.ram).toBeGreaterThan(hunt!.in + hunt!.wide); expect(inside!.in).toBeGreaterThan(inside!.wide + inside!.ram); expect(save!.wide).toBeGreaterThan(save!.in + save!.ram);
    const spent: Race = { ...r, carts: r.carts.map((c) => ({ ...c, horse: 10 })) }; expect(lineOdds(spent, 1).in).toBeLessThan(inside!.in); expect(lineOdds(spent, 1).wide).toBeGreaterThan(inside!.wide);
  });

  it('show on the bars as what they are', () => {
    const bars = (b: Build): ReturnType<typeof barsOf> => barsOf(entrant('x', b)), a = plainBuild('light', 'fast', 'sides', 'pole', 'inside'), z = plainBuild('war', 'heavy', 'ram', 'shield', 'inside');
    expect(bars(a).speed).toBeGreaterThan(bars(z).speed); expect(bars(a).corners).toBeGreaterThan(bars(z).corners); expect(bars(z).tough).toBeGreaterThan(bars(a).tough); expect(bars(z).ram).toBeGreaterThan(bars(a).ram); expect(bars(a).fight).toBeGreaterThan(bars(z).fight);
    expect(bars(plainBuild('racer', 'steady', 'axle', 'net', 'save')).stay).toBeGreaterThan(bars(a).stay);
    for (const b of BUILDS) for (const v of Object.values(bars(b))) { expect(v).toBeGreaterThanOrEqual(4); expect(v).toBeLessThanOrEqual(100); }
  });

  it('can be a mixed pair of horses, a bare cart or empty hands', () => {
    const odd: Build = { cart: { kind: 'racer' }, horses: [{ kind: 'fast', step: 2 }, { kind: 'heavy', tired: true }], part: null, weapon: null, orders: 'inside' };
    const r = runRace({ seed: 5, entrants: [entrant('me', odd), ...field(5)] }); expect(r.grid[0]!.horse).toBe(100 - T.tired); expect(r.places).toHaveLength(4);
  });

  it('are good at the same things once they are better made, and as bad at the rest', () => {
    for (const [slot, kinds] of Object.entries(T.better)) for (const [kind, by] of Object.entries(kinds)) for (const [what, n] of Object.entries(by)) {
      const plainly = (T[slot as 'cart'] as Record<string, Record<string, number>>)[kind]![what] ?? 0;
      const less = ['drain', 'clip', 'wall', 'high', 'guard'].includes(what); expect(n < 0, `${kind} ${what}`).toBe(less); if (less) continue;
      // Boards and shields get lighter, but never light.
      if (plainly < 0) expect(plainly + n * 2, `${kind} ${what}`).toBeLessThan(0); else expect(plainly, `${kind} ${what}`).toBeGreaterThan(0);
    }
  });
});

describe('a day of it', () => {
  it('is two heats of four and a final, the same every time', () => {
    for (let i = 1; i <= 60; i++) {
      const m = runMeeting({ seed: i, entrants: eight(i) }); expect(runMeeting({ seed: i, entrants: eight(i) })).toEqual(m);
      expect([...m.places].sort()).toEqual(['me', ...HOUSES].sort());
      const [a, b] = drawHeats(i, eight(i).map((e) => e.id)); expect(new Set([...a, ...b]).size).toBe(8); expect(m.heats[0].carts.map((c) => c.who.id)).toEqual(a);
      const in4 = m.heats.flatMap(through).map((c) => c.who.id); expect(new Set(m.places.slice(0, 4))).toEqual(new Set(in4));
      for (const c of m.final?.carts ?? []) expect(in4).toContain(c.who.id);
    }
  });

  it('runs the other heat the same whatever you bring to yours', () => {
    const run = (b: Build): Race => { const e = [entrant('me', b), ...HOUSES.map((h) => entrant(h, turnout(3, h)))], m = runMeeting({ seed: 3, entrants: e }); return m.heats.find((h) => !h.carts.some((c) => c.who.id === 'me'))!; };
    expect(run(any(1))).toEqual(run(any(2)));
  });

  it('patches half of the damage, or all of it with the smith there, and rests the horses halfway', () => {
    const c = all.flatMap((r) => r.carts).find((x) => x.out === null && x.hull < x.full - 2)!;
    expect(patched(c)!.hull).toBeCloseTo((c.hull + c.full) / 2); expect(patched(c, true)!.hull).toBeCloseTo(c.full); expect(patched(c)!.horse).toBeCloseTo((c.horse + 100) / 2);
    expect(patched({ ...c, out: 3 })).toBeNull();
  });

  it('lets you change the orders for the final and nothing else', () => {
    const m = runMeeting({ seed: 8, entrants: eight(8) }), first = through(m.heats[0])[0]!.who, orders = first.build.orders === 'hunt' ? 'save' : 'hunt';
    const again = finalists({ heats: m.heats, orders: { [first.id]: orders } }).find((e) => e.id === first.id)!;
    expect(again.build).toEqual({ ...first.build, orders }); expect(again.worn).toBeDefined();
  });

  it('gives a wrecked qualifier their place and no race, and copes with nobody left at all', () => {
    let short = 0;
    for (let i = 1; i <= 400; i++) { const m = runMeeting({ seed: i, entrants: eight(i) }); if ((m.final?.carts.length ?? 0) < 4) { short++; expect(m.places).toHaveLength(8); expect(new Set(m.places).size).toBe(8); } }
    expect(short).toBeGreaterThan(5); expect(short).toBeLessThan(70);
    const firewood = all[0]!, gone: Race = { ...firewood, carts: firewood.carts.map((c, i) => ({ ...c, out: 4 + i, hull: 0 })), places: [3, 2, 1, 0] }, other: Race = { ...gone, carts: gone.carts.map((c, i) => ({ ...c, who: { ...c.who, id: `other ${i}` } })) };
    expect(runFinal({ seed: 1, heats: [gone, other] })).toBeNull(); expect(new Set(standings([gone, other], null)).size).toBe(8);
    expect(raceSeed(1, 0)).not.toBe(raceSeed(1, 1));
  });
});

describe('the balance', () => {
  const rows = rankBuilds(200), best = again(rows.slice(0, 24), 1600);

  it('has no chariot that always wins, and nothing that has to be on it', () => {
    expect(best[0]!.win, buildName(best[0]!.build)).toBeLessThan(0.37);
    for (const [part, win] of Object.entries(partShares(rows))) { expect(win, part).toBeGreaterThan(0.205); expect(win, part).toBeLessThan(0.285); }
  }, 120_000);

  it('has more than one good idea', () => {
    const ten = best.slice(0, 10).map((r) => r.build); expect(ten.some((a) => ten.some((b) => a.cart.kind !== b.cart.kind && a.orders !== b.orders)), ten.map(buildName).join(', ')).toBe(true);
    expect(new Set(ten.map((b) => partsOf(b)[1])).size + new Set(ten.map((b) => partsOf(b)[2])).size).toBeGreaterThan(2);
  });

  it('pays you to build for the three in front of you', () => {
    const { own, usual } = builtForThem(12, best[0]!.build, rows.slice(0, 140).map((r) => r.build)); expect(own - usual).toBeGreaterThan(0.025);
  }, 120_000);

  it('makes a Master chariot better than a Plain one, but not by much', () => {
    const at = (step: 0 | 2): number => share(8000, (i) => entrant('me', allAt(any(i), step)), { rivals: (i) => field(i) }), gain = at(2) - at(0);
    expect(gain).toBeGreaterThan(0.035); expect(gain).toBeLessThan(0.085);
  }, 120_000);

  it('gives every house a turn', () => {
    const { wins, anyWreck, thrown } = days(2500), of = HOUSES.map((h) => wins[h]!); expect(Math.max(...of) / Math.min(...of), JSON.stringify(wins)).toBeLessThan(2.2);
    expect(anyWreck).toBeGreaterThan(0.55); expect(anyWreck).toBeLessThan(0.8); expect(thrown).toBeGreaterThan(0.35);
  }, 120_000);

  it('suits fast horses on fast ground and heavy ones on soft, and nobody by much', () => {
    const on = (kind: 'fast' | 'heavy', ground: (typeof GROUNDS)[number]): number => share(5000, (i) => entrant('me', { ...any(i), horses: [{ kind }, { kind }] }), { ground, rivals: (i) => field(i) });
    for (const [kind, good, bad] of [['fast', 'fast', 'soft'], ['heavy', 'mud', 'fast']] as const) { const firm = on(kind, 'firm'), up = on(kind, good) - firm, down = firm - on(kind, bad); expect(up).toBeGreaterThan(0.005); expect(up).toBeLessThan(0.07); expect(down).toBeGreaterThan(0.005); expect(down).toBeLessThan(0.07); }
  }, 120_000);

  it('wants somebody quick and devout on the reins and somebody large behind them', () => {
    expect(crewShare(1500, (i) => crew(i, 'Squire', 'Berserker'))).toBeGreaterThan(crewShare(1500, (i) => crew(i, 'Berserker', 'Squire')) + 0.15);
    const getOn = (bond?: 'friends' | 'rivals' | 'notSpeaking'): number => crewShare(2500, (i) => crew(i, undefined, undefined, bond)), usual = getOn();
    expect(getOn('friends')).toBeGreaterThan(usual); expect(getOn('rivals')).toBeGreaterThan(usual); expect(getOn('notSpeaking')).toBeLessThan(usual - 0.05);
    expect(share(2000, (i) => entrant('me', any(i), { driver: plain('d', 65), behind: plain('b', 65) }))).toBeGreaterThan(0.33);
  }, 120_000);

  it('sends every house in its usual, with one thing changed', () => {
    for (const h of HOUSES) for (let i = 0; i < 40; i++) { if (h === 'moon') continue; const b = turnout(i, h), changed = partsOf(b).filter((p, n) => p !== partsOf(USUAL[h])[n]).length; expect(changed).toBeLessThanOrEqual(1); expect(b.orders).toBe(USUAL[h].orders); }
    const mine = any(7); expect(turnout(1, 'hedge', mine)).toEqual(mine);
  });
});
