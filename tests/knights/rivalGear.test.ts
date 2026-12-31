// What the seven rival houses own: bought, broken, mended and chosen by the rules you have, and by what they have seen of you.
import { describe, expect, it } from 'vitest';
import { CHECKS, gameFrom, gotSince, houseOfRider, newGame, nextWeek, rivalsOf, saveOf, type Game } from '../../src/knights/game';
import { ridersNow } from '../../src/knights/game/competitions';
import { afterThem } from '../../src/knights/game/rivalGear';
import { ARMOURY_TUNING, bestAgainst, edgeOf, EMPTY, inLastSeason, isHorse, OLD_SET, plainKit, whyNotUse, type Choices } from '../../src/knights/armoury';
import { turnOf } from '../../src/knights/house';
import { billOf, gotText, HOUSES_TUNING, kitsNow, lessons, watched, type HouseGear } from '../../src/knights/houses';
import { choose, gearAfter, gearWeek } from '../../src/knights/houses/gear';
import { isPassing, type Competition, type RivalHouse } from '../../src/knights/tourney';
import { STYLE_IDS } from '../../src/knights/rivals';
import { SLOTS, type Kit } from '../../src/match/joust';
import { ALL_KITS, tilt, wonBy } from './gearBots';
import { day_, SHORT } from './days';

const T = HOUSES_TUNING.gear, json = <X>(v: X): X => JSON.parse(JSON.stringify(v)) as X;
const start = (seed = 11): Game => newGame({ seed, name: 'Test', colours: 'emerald' });
const weeks = (g: Game, n: number): Game => { for (let i = 0; i < n; i++) g = nextWeek(g); return g; };
const kinds = (k: Kit): string => SLOTS.map((s) => k[s]!.kind).join(' ');
const gearOf = (g: Game, h: Pick<RivalHouse, 'house'>): HouseGear => g.houses.books[h.house]!.gear;
const styled = (g: Game, style: string): RivalHouse => rivalsOf(g).find((h) => h.style === style)!;
const FOE: Kit = { horse: { kind: 'heavy' }, armour: { kind: 'plate' }, shield: { kind: 'tower' }, lance: { kind: 'oak' }, saddle: { kind: 'low' } };
const week = (gear: HouseGear, h: RivalHouse, turn: number, purse = 900) => gearWeek(gear, h, { purse, bill: billOf(h), plan: 'glory', seed: 11, turn, ...SHORT, lastOfSeason: turn % 12 === 0, buys: true });

describe('remembering a horse in the gear odds', () => {
  const known = { ...OLD_SET, horse: { ...OLD_SET.horse, known: true } } as const;
  const tired = { ...OLD_SET, horse: { ...OLD_SET.horse, tired: true } } as const;
  const both = { ...OLD_SET, horse: { ...known.horse, tired: true } } as const;
  const sets = [OLD_SET, known, tired, both];
  const choices: Choices = { horse: [OLD_SET.horse], armour: [OLD_SET.armour], shield: [OLD_SET.shield], lance: [OLD_SET.lance], saddle: [OLD_SET.saddle] };

  it('counts both conditions on either side in either order', () => {
    // A steady horse has the same odds on both grounds. Ask about the same pairs in opposite orders.
    const pairs = sets.flatMap((a) => sets.map((b) => [a, b] as const));
    const firm = pairs.map(([a, b]) => edgeOf(a, b));
    const fast = [...pairs].reverse().map(([a, b]) => edgeOf(a, b, 'fast'));
    for (const rival of sets) {
      expect(edgeOf(rival, rival)).toBeCloseTo(0.5);
      for (const [worse, better] of [[tired, OLD_SET], [both, known], [OLD_SET, known], [tired, both]] as const) {
        expect(edgeOf(better, rival)).toBeGreaterThan(edgeOf(worse, rival));
        expect(edgeOf(rival, better)).toBeLessThan(edgeOf(rival, worse));
      }
    }
    expect(fast.reverse()).toEqual(firm);
  });
  it('compares otherwise identical horses and keeps the one already chosen on a tie', () => {
    const pick = (from: Kit, other: Kit) => bestAgainst({ ...choices, horse: [other.horse!] }, [OLD_SET], from);
    expect(pick(tired, OLD_SET).horse).toBe(OLD_SET.horse);
    expect(pick(OLD_SET, known).horse).toBe(known.horse);
    expect(pick(tired, both).horse).toBe(both.horse);
    const twin = { ...known, horse: { ...known.horse, step: 0, id: 'another' } } as const;
    expect(edgeOf(twin, tired)).toBe(edgeOf(known, tired));
    expect(pick(known, twin)).toBe(known);
  });
  it('keeps Aldous on long lances in week six of seed 34 after comparing the old set', () => {
    const rack: Choices = { ...choices, shield: [OLD_SET.shield, { kind: 'curved' }], lance: [OLD_SET.lance, { kind: 'oak' }, { kind: 'hollow' }] };
    bestAgainst(rack, [OLD_SET], OLD_SET);
    const fast = { ...known.horse, kind: 'fast' } as const;
    const rivals: Kit[] = [{ ...OLD_SET, horse: fast, shield: { kind: 'curved' }, lance: { kind: 'hollow' } },
      { ...OLD_SET, horse: fast, armour: { kind: 'plate' }, saddle: { kind: 'straps' } }, known];
    expect(bestAgainst(rack, rivals, OLD_SET).lance?.kind).toBe('long');
  });
});

describe('guessing how one set does against another', () => {
  it('is even against itself, and fair to both sides', () => {
    for (const kit of ALL_KITS.filter((_, i) => i % 20 === 0)) { expect(edgeOf(kit, kit)).toBeCloseTo(0.5, 1); expect(edgeOf(kit, FOE) + edgeOf(FOE, kit)).toBeCloseTo(1, 1); }
  });
  it('agrees with jousts that are really ridden', () => {
    const mine = [...ALL_KITS].sort((a, b) => edgeOf(b, FOE) - edgeOf(a, FOE)), won = (kit: Kit): number => { let n = 0; for (let i = 0; i < 1500; i++) if (wonBy(tilt(i * 7919, { kit, way: 'own' }, { kit: FOE, way: 'own' }), 'left')) n++; return n / 1500; };
    expect(won(mine[0]!)).toBeGreaterThan(won(mine[mine.length - 1]!) + 0.15);
    for (const kit of [mine[0]!, mine[121]!, mine[242]!]) expect(Math.abs(won(kit) - edgeOf(kit, FOE))).toBeLessThan(0.1);
  });
});

describe('what each house owns', () => {
  it('starts as what its riders were always seen in, on their own horses', () => {
    const g = start();
    for (const h of rivalsOf(g)) for (const r of h.riders) { const kit = ridersNow(g).flatMap((o) => o.riders).find((o) => o.id === r.id)!.kit!; expect(kinds(kit)).toBe(kinds(plainKit(11, r.id, r.mount.coat, h.style))); }
  });
  it('opens a save from before with the same things, and saves them', () => {
    const g = weeks(start(), 9), { sections } = json(saveOf(g)), old = sections['houses'] as { books: Record<string, { gear?: unknown }> };
    for (const b of Object.values(old.books)) delete b.gear;
    expect(CHECKS['houses']!(old)).toBeNull();
    const back = gameFrom(sections)!;
    for (const h of rivalsOf(back)) expect(gearOf(back, h).armoury.things).toHaveLength(h.riders.length * 4);
    expect(CHECKS['houses']!(json(back.houses))).toBeNull(); expect(gameFrom(json(saveOf(back)).sections as Record<string, unknown>)!.houses).toEqual(back.houses);
    const [first] = rivalsOf(g); expect(CHECKS['houses']!({ ...g.houses, books: { ...g.houses.books, [first!.house]: { ...g.houses.books[first!.house]!, gear: { armoury: {}, got: [], saw: {} } } } })).not.toBeNull();
  });
  it('never puts one thing on two riders, or sends out anything broken', () => {
    let g = start(5); const did = new Set<string>();
    for (let i = 0; i < 40; i++) {
      g = nextWeek(g);
      // Only the last few are kept, so look every week.
      for (const h of rivalsOf(g)) for (const { how } of gearOf(g, h).got) did.add(how);
      for (const h of rivalsOf(g)) {
        const { armoury } = gearOf(g, h), kits = Object.values(kitsNow(gearOf(g, h), h.riders, turnOf(g.house))), ids = kits.flatMap((k) => SLOTS.flatMap((s) => k[s]!.id ?? []));
        expect(new Set(ids).size).toBe(ids.length); for (const id of ids) expect(whyNotUse(armoury.things.find((t) => t.id === id)!, turnOf(g.house))).toBeNull();
      }
    }
    // Three seasons in, they have been to the shop and the smith, and all of it still fits in the save.
    expect(did).toContain('bought'); expect(did).toContain('improved');
    expect(JSON.stringify(rivalsOf(g).map((h) => gearOf(g, h))).length).toBeLessThan(40_000);
  });
});

describe('a week at the smith’s', () => {
  const g = start(), h = styled(g, 'blunt'), gear = gearOf(g, h);
  it('only spends what is spare on buying and upgrading, so gear alone never empties a purse', () => {
    for (let turn = 7; turn < 60; turn++) for (const purse of [0, 40, 300, 900]) {
      const keeps = billOf(h) * T.keeps.glory, oats = ARMOURY_TUNING.eats * gear.armoury.things.filter(isHorse).length, { crowns } = week(gear, h, turn, purse);
      expect(purse + crowns).toBeGreaterThanOrEqual(0);
      if (crowns < -oats) expect(purse + crowns).toBeGreaterThanOrEqual(keeps);
    }
  });
  it('turns up in something worse until it can pay for the mending', () => {
    const [r] = h.riders, id = gear.armoury.wearing[r!.id]!.shield!, broken: HouseGear = { ...gear, armoury: { ...gear.armoury, things: gear.armoury.things.map((t) => (t.id === id ? { ...t, mend: 5 } : t)) } };
    expect(kitsNow(broken, h.riders, 8)[r!.id]!.shield).toEqual(OLD_SET.shield);
    const poor = week(broken, h, 8, 0).gear, paid = week(broken, h, 8, 900).gear;
    expect(poor.armoury.things.find((t) => t.id === id)!.mend).toBe(5); expect(kitsNow(poor, h.riders, 9)[r!.id]!.shield!.id).not.toBe(id);
    expect(paid.armoury.things.find((t) => t.id === id)!.mend).toBeUndefined();
  });
  it('loses a Plain shield for good, and drops a better one a step', () => {
    const [r] = h.riders, id = gear.armoury.wearing[r!.id]!.shield!;
    for (const step of [0, 1] as const) {
      const has: HouseGear = { ...gear, armoury: { ...gear.armoury, things: gear.armoury.things.map((t) => (t.id === id ? { ...t, step } : t)) } }, kit = kitsNow(has, h.riders, 8)[r!.id]!;
      const c = { offer: { id: 'x', competition: 'goose', season: 1, week: 8, seed: 1 }, mine: [], calls: [], entrants: [{ ...r!, kit }], bouts: [{ label: '', left: r!.id, right: 'bo', winner: 'bo', by: '', score: { left: 0, right: 1 }, fallen: null, toll: { [r!.id]: { lances: 1, split: true } } }] } as unknown as Competition;
      const after = gearAfter(has, c, [r!.id], day_(8)), shield = after.gear.armoury.things.find((t) => t.id === id);
      if (step) expect(shield).toMatchObject({ step: 0, mend: 5 }); else expect(shield).toBeUndefined();
      expect(kitsNow(after.gear, h.riders, 9)[r!.id]!.shield!.id).toBeUndefined(); expect(after.crowns).toBe(kit.lance!.kind === 'long' ? 0 : 3);
    }
  });
});

describe('their horses', () => {
  const g = start(), h = styled(g, 'blunt'), gear = gearOf(g, h), [r] = h.riders, horseOf = (x: HouseGear) => x.armoury.things.find((t) => t.id === gear.armoury.wearing[r!.id]!.horse);
  const joust = (seed: number, mine: string[] = []): Competition => ({ offer: { id: 'x', competition: 'goose', season: 1, week: 8, seed }, mine, calls: [], entrants: [{ ...r!, kit: kitsNow(gear, h.riders, 8)[r!.id] }, { id: 'bo', name: 'Bo' }], bouts: [{ label: '', left: r!.id, right: 'bo', winner: 'bo', by: '', score: { left: 0, right: 1 }, fallen: null, toll: { [r!.id]: { lances: 0, split: false } } }] }) as unknown as Competition;
  const deadly = (): number => { for (let s = 1; s < 5000; s++) if (gearAfter(gear, joust(s), [r!.id], day_(8)).news.some((n) => n.what === 'died')) return s; throw new Error('No horse ever dies'); };
  it('tire like yours, and stay at home while they are Tired', () => {
    const after = gearAfter(gear, joust(1), [r!.id], day_(8)).gear, tired: HouseGear = { ...gear, armoury: { ...gear.armoury, things: gear.armoury.things.map((t) => (isHorse(t) ? { ...t, horse: { ...t.horse, tired: 60 } } : t)) } };
    expect(horseOf(after)!.horse!.tired).toBeGreaterThan(0);
    for (const kit of Object.values(kitsNow(tired, h.riders, 9))) expect(kit.horse).toEqual(OLD_SET.horse);
  });
  it('can die, are gone the next time you meet, and are remembered if it was against yours', () => {
    const c = joust(deadly(), ['bo']), { gear: after } = gearAfter(gear, c, [r!.id], day_(8)), game = afterThem(g, c);
    expect(horseOf(after)).toBeUndefined(); expect(after.armoury.field).toBeUndefined();
    expect(kitsNow(after, h.riders, 9)[r!.id]!.horse!.id).not.toBe(gear.armoury.wearing[r!.id]!.horse);
    expect(game.memory.facts.filter((f) => f.what === 'rivalHorse')).toHaveLength(1);
  });
  it('grow old and go out to grass, and the house buys another', () => {
    let now = gear; const old = horseOf(gear)!.id;
    for (let turn = 7; turn <= 126; turn++) { now = week(now, h, turn).gear; if (turn % 12 === 0) for (const t of now.armoury.things) if (isHorse(t)) expect(inLastSeason(t.horse, day_(turn))).toBe(false); }
    expect(now.armoury.things.some((t) => t.id === old)).toBe(false); expect(now.armoury.things.filter(isHorse).length).toBeGreaterThanOrEqual(h.riders.length); expect(now.armoury.field).toBeUndefined();
  });
});

describe('what they make of you', () => {
  const g = start(), seen = (gear: HouseGear, times: number, kit = FOE): HouseGear => { for (let i = 0; i < times; i++) gear = watched(gear, [{ id: 'torra', kit }], 10 + i); return gear; };
  it('takes two goes to learn a set, or one for a house after glory', () => {
    const gear = gearOf(g, styled(g, 'blunt'));
    expect(lessons(seen(gear, 1), 'blunt', 'build', 12)).toHaveLength(0); expect(lessons(seen(gear, 2), 'blunt', 'build', 12)).toHaveLength(1); expect(lessons(seen(gear, 1), 'blunt', 'glory', 12)).toHaveLength(1);
    // Something quite different, and they have to start again. A long while without you, and it is forgotten.
    expect(lessons(seen(seen(gear, 1), 1, OLD_SET), 'blunt', 'build', 12)).toHaveLength(0); expect(lessons(seen(gear, 2), 'blunt', 'build', 12 + T.forgets)).toHaveLength(0);
  });
  it('has them wear a better answer, and go shopping for one', () => {
    for (const style of STYLE_IDS.filter((s) => s !== 'hedge' && s !== 'moon')) {
      const h = styled(g, style), plain = gearOf(g, h), taught = seen(plain, 2), best = [...h.riders].sort((a, b) => b.overall - a.overall)[0]!;
      const against = (gear: HouseGear): number => edgeOf(kitsNow({ ...gear, armoury: choose(gear, h, 'glory', 11, 12) }, h.riders, 12)[best.id]!, FOE);
      expect(against(taught), style).toBeGreaterThanOrEqual(against(plain));
      let later = taught; for (let turn = 12; turn < 22; turn++) later = week(later, h, turn, 2000).gear;
      expect(against(later), style).toBeGreaterThan(0.52);
    }
  });
  it('has Lord Grubb copy you, and nobody guess Lord Oddwick', () => {
    const grubb = styled(g, 'hedge'); let gear = seen(gearOf(g, grubb), 1);
    for (let turn = 12; turn < 40; turn++) gear = week(watched(gear, [{ id: 'torra', kit: FOE }], turn), grubb, turn, 3000).gear;
    const worn = Object.values(kitsNow(gear, grubb.riders, 40)); expect(Math.max(...worn.map((k) => SLOTS.filter((s) => k[s]!.kind === FOE[s]!.kind).length))).toBeGreaterThanOrEqual(4);
    const odd = styled(g, 'moon'), sets = new Set<string>(); for (let turn = 10; turn < 30; turn++) sets.add(kinds(kitsNow({ ...gearOf(g, odd), armoury: choose(gearOf(g, odd), odd, 'build', 11, turn) }, odd.riders, turn)[odd.riders[0]!.id]!));
    expect(sets.size).toBeGreaterThan(6);
  });
  it('only learns from an event its own riders were at', () => {
    const [here, there] = rivalsOf(g), r = here!.riders[0]!, kit = ridersNow(g).flatMap((h) => h.riders).find((o) => o.id === r.id)!.kit!;
    const c = { offer: { id: 'x', competition: 'goose', season: 1, week: 1, seed: 1 }, mine: ['torra'], calls: [], entrants: [{ ...r, kit }, { id: 'torra', name: 'Torra', house: 'emerald', kit: FOE }], bouts: [] } as unknown as Competition, after = afterThem(g, c);
    expect(gearOf(after, here!).saw).toHaveProperty('torra'); expect(gearOf(after, there!).saw).toEqual({});
  });
});

describe('what you can find out', () => {
  it('says what a house has got since, in words, and nothing about somebody passing through', () => {
    const g = weeks(start(5), 40), h = rivalsOf(g).find((o) => gearOf(g, o).got.length > 1)!, r = h.riders[0]!, all = gotSince(g, r.id, 1);
    expect(all.length).toBeGreaterThan(1); expect(gotSince(g, r.id, turnOf(g.house) + 1)).toEqual([]); expect(gotText([], 'Since then')).toBeNull();
    expect(gotText([{ turn: 1, how: 'bought', name: 'Plate', slot: 'armour' }, { turn: 2, how: 'improved', name: 'Fine small shield', slot: 'shield' }, { turn: 3, how: 'bought', name: 'Gravy', slot: 'horse' }], 'Since then')).toBe('Since then: a horse called Gravy, fine small shield and plate.');
    expect(isPassing({ id: 'stranger' })).toBe(true); expect(houseOfRider(g, 'stranger')).toBeNull(); expect(gotSince(g, 'stranger', 1)).toEqual([]);
    expect(EMPTY.things).toEqual([]);
  });
});
