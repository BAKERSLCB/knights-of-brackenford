// The hole under Barrow Hill in the house game: when it is open, what goes down, what comes back up, and that a trip is only ever paid once.
import { describe, expect, it } from 'vitest';
import { add, EMPTY, FIND_IDS, thingIn } from '../../src/knights/armoury';
import { answers, answer, canGoDeeper, deeper, DELVE_HOUSE_TUNING as T, DELVE_TUNING, doorsOf, goHome, hardFor, holeOf, knows, levelOf, openDoor, paysFor, renownFor, startTrip, tipOf, turnBack, type Trip } from '../../src/knights/delve';
import {
  asDelver, CHECKS, gameFrom, goDown, guestList, ifLeft, improveThing, isHomeWeek, lastChance, legsIn, loreOf, newGame, nextWeek, packFor, piecesFor, saveOf, seedOf, sellKnight, sellThing, step, undone, whyNotDown, type Game, type Pack,
} from '../../src/knights/game';
import { SPREAD_IDS } from '../../src/knights/feast';
import { knightIn, turnOf, whereabouts } from '../../src/knights/house';
import { OLD_FOOT, type FootKit } from '../../src/knights/pairs';
import { makeRng } from '../../src/utils/rng';
import { bagFor, party, playOut, THINKS, USUAL } from './delvePlay';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
const skipTo = (game: Game, season: number, week: number): Game => { let g = game; while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
/** Nobody here signs anybody again, so the house is given its people back once the weeks have gone by. */
const later = (from: Game, season: number, week: number, who = from): Game => { const g = skipTo(from, season, week); return { ...g, house: { ...g.house, hurt: {}, knights: who.house.knights } }; };
const FIVE = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal', knights: ['torra', 'pip', 'aldous', 'bram', 'cael'] as never }), OPEN = later(FIVE, 2, 5);
/** Everything in the save, there and back, with every check run on it. */
function saved(game: Game, change: (s: Record<string, unknown>) => void = () => {}): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as { sections: Record<string, unknown> }; change(sections);
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const down = (game: Game, pack: Partial<Pack> = {}): Game => { const done = goDown(game, { ...packFor(game), ...pack }); if (!done.ok) throw new Error(done.message); return done.game; };
const now = (g: Game): Trip => g.delve.trip!.now;
/** As if they had got this far: so many floors won, these ones on the floor, and this much to carry. */
function reached(game: Game, floor: number, { fell = {}, pile = 200, at = 'stairs' as Trip['at'], out = null as Trip['out'] } = {}): Trip {
  const t = now(game), doors = Array.from({ length: floor }, (_, i) => doorsOf({ ...t, floor: i + 1 })[0]), down = Object.entries(fell as Record<string, number>);
  return {
    ...t, floor, pile, at, out, party: t.party.map((d) => (down.some(([id]) => id === d.who.id) ? { ...d, health: 0 } : d)),
    log: doors.map((door, i) => ({ floor: i + 1, door, front: t.party[0]!.who.id, end: out === 'carried' && i === floor - 1 ? 'lost' as const : 'beaten' as const, crowns: 10, down: down.filter(([, f]) => f === i + 1).map(([id]) => id), answer: null, hurt: 0, last: t.party.find((d) => !down.some(([id]) => id === d.who.id))?.who.id ?? t.party[0]!.who.id, rushed: false })),
  };
}
const ids = (g: Game): string[] => now(g).party.map((d) => d.who.id);

describe('when it is open', () => {
  it('opens in week 5 of the second season, and not before', () => {
    let g = start(); const open: number[] = [];
    while (turnOf(g.house) <= 17) { if (whyNotDown(g) === null) open.push(turnOf(g.house)); g = nextWeek(g); }
    expect(open).toEqual([17]);
  });
  it('is open on the weeks at home and no others, all season', () => {
    for (const season of [3, 4]) {
      let g = skipTo(start(3), season, 1); const open: number[] = [];
      for (; g.house.season === season; g = nextWeek(g)) { const all = { ...g, house: { ...g.house, hurt: {}, knights: FIVE.house.knights } }; expect(whyNotDown(all) === null).toBe(isHomeWeek(g)); if (isHomeWeek(g)) open.push(g.house.week); }
      expect(open).toEqual([1, 3, 5, 7, 9, 11, 13, 15, 17]);
    }
  });
  it('knows when it is the last week before the Grand Tourney', () => {
    expect(lastChance(OPEN)).toBe(false);
    expect(lastChance(skipTo(OPEN, 2, 17))).toBe(true);
  });
  it('says why not, one thing at a time', () => {
    const { knights } = OPEN.house, hurt = { ...OPEN, house: { ...OPEN.house, hurt: Object.fromEntries(knights.slice(2).map((k) => [k.id, 99])) } };
    expect(whyNotDown(hurt)).toBe('It takes three who can stand.');
    expect(whyNotDown({ ...OPEN, house: { ...OPEN.house, turnedOut: true } })).toBe('Not while somebody else has the keep.');
    expect(whyNotDown({ ...OPEN, competitions: { ...OPEN.competitions, running: {} as never } })).toBe('Finish the joust first.');
    expect(whyNotDown(skipTo(OPEN, 2, 6))).toBe('Open on a week at home.');
  });
  it('is once a season, whatever the page says', () => {
    const g = down(OPEN);
    expect(goDown(g, packFor(OPEN)).ok).toBe(false);
    const done = step(g, goHome(reached(g, 1)));
    expect(whyNotDown(done)).toBe('Shut until next season. They’re tidying up.');
    expect(goDown(done, packFor(OPEN)).ok).toBe(false);
    expect(whyNotDown(later(done, 3, 1))).toBeNull();
  });
  it('is the same hole all season, and another one the next', () => {
    expect(seedOf(OPEN)).toBe(seedOf(skipTo(OPEN, 2, 9)));
    expect(now(down(OPEN)).seed).toBe(seedOf(OPEN));
    expect(seedOf(skipTo(OPEN, 3, 1))).not.toBe(seedOf(OPEN));
  });
});

describe('how bad it is', () => {
  it('goes by the best three in the house', () => {
    expect([45, 55, 65, 80, 95].map(hardFor)).toEqual([-4, 0, 7, 18, 22]);
    expect([-4, 0, 8, 22].map((h) => Math.round(paysFor(h) * 100) / 100)).toEqual([1.8, 2, 2.56, 3.5]);
    expect([1, 2, 3, 4, 5, 6].map(renownFor)).toEqual([0, 1, 2, 4, 8, 14]);
    const { knights } = OPEN.house, weak = [...knights].sort((a, b) => a.stats.melee - b.stats.melee).slice(0, 3), all = now(down(OPEN));
    // Sending somebody else doesn't change it.
    const other = down(OPEN, { party: weak.map((k) => ({ who: k.id, kit: OLD_FOOT })) });
    expect(now(other).hard).toBe(all.hard);
    expect(all.hard ?? 0).toBe(hardFor(levelOf(knights)));
  });
  it('changes how fierce it is and what it pays, and leaves the plain hole alone', () => {
    const seed = 99, plain = JSON.stringify(holeOf(seed)), t = startTrip({ seed, party: party(USUAL), bag: [], hard: 8, pays: 2.5 });
    for (let floor = 1; floor <= DELVE_TUNING.floors; floor++) doorsOf({ ...t, floor }).forEach((d, i) => {
      const was = holeOf(seed)[floor - 1]![i]!;
      expect(d).toEqual({ ...was, fierce: was.fierce + 8, crowns: Math.round(was.crowns * 2.5) });
    });
    expect(JSON.stringify(holeOf(seed))).toBe(plain);
    expect(doorsOf(startTrip({ seed, party: party(USUAL), bag: [] }))).toBe(holeOf(seed)[0]);
  });
});

describe('what they take', () => {
  const stocked = (): Game => {
    let a = OPEN.armoury; for (const [slot, kind, s] of [['weapon', 'axe', 0], ['weapon', 'axe', 1], ['weapon', 'mace', 0], ['weapon', 'net', 0], ['armour', 'plate', 2], ['armour', 'mail', 0]] as const) a = add(a, { slot, kind, step: s } as Parameters<typeof add>[1]).armoury;
    return { ...OPEN, armoury: a };
  };
  it('offers the best of each kind they could use, and the old one', () => {
    const g = stocked(), axes = piecesFor(g, 'weapon');
    expect(axes.map((p) => [p.kind, p.step ?? 0])).toEqual([['axe', 1], ['mace', 0], ['sword', 0]]);
    expect(piecesFor(g, 'weapon', [axes[0]!.id!]).map((p) => [p.kind, p.step ?? 0])).toEqual([['axe', 0], ['mace', 0], ['sword', 0]]);
    expect([...piecesFor(OPEN, 'weapon')].pop()).toEqual(OLD_FOOT.weapon);
  });
  it('packs nothing twice, and it all really goes', () => {
    const g = stocked(), pack = packFor(g), things = pack.party.flatMap(({ kit }) => [kit.weapon.id, kit.armour.id]).filter((x) => x !== undefined);
    expect(new Set(things).size).toBe(things.length);
    expect(things).toHaveLength(5);
    const gone = down(g);
    for (const id of things) expect(thingIn(gone.armoury, id)!.used).toBe(turnOf(g.house));
    expect(gone.armoury.wearing).toEqual(g.armoury.wearing);
    expect(now(gone).party.map((d) => ({ weapon: d.who.weapon, armour: d.who.armour }))).toEqual(pack.party.map((p) => p.kit));
  });
  it('refuses what the house hasn’t got, and the same thing twice', () => {
    const g = stocked(), who = packFor(g).party.map((p) => p.who), axe = piecesFor(g, 'weapon')[0]!, wear = (...kits: Partial<FootKit>[]): Pack => ({ party: who.map((id, i) => ({ who: id, kit: { ...OLD_FOOT, ...kits[i] } })), bag: [] });
    expect(goDown(g, wear({ weapon: axe })).ok).toBe(true);
    expect(goDown(g, wear({ weapon: axe }, { weapon: axe })).ok).toBe(false);
    expect(goDown(g, wear({ weapon: { kind: 'axe' } })).ok).toBe(false);
    expect(goDown(g, wear({ weapon: { ...axe, step: 2 } })).ok).toBe(false);
    expect(goDown(OPEN, wear({ weapon: axe })).ok).toBe(false);
    expect(goDown(g, { party: wear().party.slice(1), bag: [] }).ok).toBe(false);
    expect(goDown(g, { party: [wear().party[0]!, wear().party[0]!, wear().party[1]!], bag: [] }).ok).toBe(false);
  });
  it('leaves tired ones at home if it can, and they are worse at it', () => {
    const [first] = packFor(OPEN).party, tired: Game = { ...OPEN, legs: { tiredness: { [first!.who]: 95 } } }, k = knightIn(OPEN.house, first!.who)!;
    expect(packFor(tired).party.map((p) => p.who)).not.toContain(first!.who);
    expect(legsIn(tired, k.id)).toBe('spent');
    expect(asDelver(tired, k, OLD_FOOT).stats.melee).toBeLessThan(k.stats.melee);
    const sent = down(tired, { party: [first!, ...packFor(tired).party.slice(0, 2)] });
    expect(sent.memory.facts.some((f) => f.what === 'spent' && f.about === 'delve')).toBe(true);
  });
});

describe('what comes of it', () => {
  it('pays what they walked out with, once', () => {
    const g = down(OPEN), done = step(g, goHome(reached(g, 3))), { last } = done.delve;
    expect(done.house.crowns - g.house.crowns).toBe(200);
    expect(done.house.renown - g.house.renown).toBe(2);
    expect(last).toMatchObject({ out: 'home', floor: 3, crowns: 200, renown: 2, hurt: {}, record: true });
    expect(done.delve.trip).toBeNull();
    for (const id of ids(g)) { expect(done.legs.tiredness[id]).toBe(T.tires.each + (g.legs.tiredness[id] ?? 0)); expect(whereabouts(done.house, id)).toMatchObject({ at: 'busy', weeks: 1 }); }
    expect(step(done, goHome(reached(g, 3)))).toBe(done);
    expect(nextWeek(done).delve.last).toEqual(last);
  });
  it('hurts whoever fell, for longer below the Black Door, and dents what they had on', () => {
    const [a, b] = ids(down(OPEN)) as [string, string, string], own = packFor(OPEN).party.map((p) => p.who).indexOf(a);
    const mail = add(OPEN.armoury, { slot: 'armour', kind: 'mail' }), g = down({ ...OPEN, armoury: mail.armoury }, { party: packFor(OPEN).party.map((p, i) => ({ who: p.who, kit: { weapon: OLD_FOOT.weapon, armour: i === own ? { kind: 'mail', id: mail.thing.id } : OLD_FOOT.armour } })) });
    const done = step(g, goHome(reached(g, 5, { fell: { [a]: 2, [b]: 5 } }))), { hurt } = done.delve.last!;
    expect(hurt[a]).toBeGreaterThanOrEqual(1); expect(hurt[b]).toBeGreaterThan(hurt[a]!);
    expect(done.house.hurt[a]).toBe(turnOf(g.house) + 1 + hurt[a]!);
    expect(done.legs.tiredness[a]).toBe(T.tires.fell + (g.legs.tiredness[a] ?? 0));
    expect(thingIn(done.armoury, mail.thing.id)).toMatchObject({ mend: 5 });
    expect(whereabouts(nextWeek(done).house, a).at).toBe('hurt');
  });
  it('pays nothing for being carried out', () => {
    const g = down(OPEN), all = Object.fromEntries(ids(g).map((id) => [id, 5])), done = step(g, reached(g, 5, { fell: all, at: 'over', out: 'carried', pile: 0 }));
    expect([done.house.crowns, done.house.renown]).toEqual([g.house.crowns, g.house.renown]);
    expect(Object.keys(done.delve.last!.hurt)).toHaveLength(3);
    expect(done.delve.deepest).toBeNull();
    // What they won on the way down still taught them something.
    expect(done.delve.last!.log.filter((l) => l.end === 'beaten')).toHaveLength(4);
  });
  it('remembers the deepest, and only for walking out', () => {
    const g = down(OPEN), one = step(g, goHome(reached(g, 4)));
    expect(one.delve.deepest).toEqual({ floor: 4, season: 2, names: now(g).party.map((d) => d.who.name) });
    const next = down(later(one, 3, 1)), two = step(next, goHome(reached(next, 2)));
    expect(two.delve.deepest).toEqual(one.delve.deepest); expect(two.delve.last!.record).toBeUndefined();
  });
  it('sometimes has something odd at the bottom, if there is anything left', () => {
    const at = (seed: number, armoury = OPEN.armoury): Game => { const g = down({ ...OPEN, armoury, house: { ...OPEN.house, seed } }); return step(g, goHome(reached(g, 6))); };
    const all = Array.from({ length: 60 }, (_, i) => at(i + 1)), found = all.filter((g) => g.delve.last!.find);
    expect(found.length).toBeGreaterThan(18); expect(found.length).toBeLessThan(42);
    for (const g of found) expect(g.armoury.things.filter((t) => t.find === g.delve.last!.find)).toHaveLength(1);
    const full = { ...EMPTY, things: FIND_IDS.map((find, i) => ({ id: `thing-${i + 1}`, slot: 'treasure', kind: 'helm', step: 0, paid: 0, find, outings: [] })), next: 99 } as unknown as Game['armoury'];
    for (let i = 1; i < 12; i++) expect(at(i, full).delve.last!.find).toBeUndefined();
  });
  it('is no rest', () => {
    const [id] = packFor(OPEN).party.map((p) => p.who), g = down({ ...OPEN, legs: { tiredness: { [id!]: 10 } } }, { party: packFor(OPEN).party }), done = step(g, goHome(reached(g, 1)));
    expect(nextWeek(done).legs.tiredness[id!]).toBe(done.legs.tiredness[id!]);
  });
  it('won’t sell somebody who is down there', () => {
    const g = down(OPEN), [id] = ids(g), to = g.houses.houses[0]!.house;
    expect(sellKnight(g, id!, to, 50, 'Sold').ok).toBe(false);
    expect(sellKnight(OPEN, id!, to, 50, 'Sold').ok).toBe(true);
  });
  it('keeps them and what they have on away from the table, the smith and the shop until they are up', () => {
    const mail = add(OPEN.armoury, { slot: 'armour', kind: 'mail' }), rich: Game = { ...OPEN, armoury: mail.armoury, house: { ...OPEN.house, crowns: 999 } }, [a] = packFor(rich).party.map((p) => p.who), { id } = mail.thing;
    const g = down(rich, { party: packFor(rich).party.map((p, i) => ({ who: p.who, kit: { weapon: OLD_FOOT.weapon, armour: i ? OLD_FOOT.armour : { kind: 'mail', id } } })) }), done = step(g, goHome(reached(g, 1)));
    const comes = (x: Game): string | null => guestList(x, SPREAD_IDS[0]!)[x.house.knights.findIndex((k) => k.id === a)]!.why;
    expect(improveThing(g, id).ok).toBe(false); expect(sellThing(g, id).ok).toBe(false); expect(comes(g)).toBe('Down the hole');
    expect(sellThing(done, id).ok).toBe(true); expect(comes(done)).toBeNull();
  });
  it('skips anybody, and anything, that has gone since', () => {
    const g = down(OPEN), [id] = ids(g), without: Game = { ...g, armoury: EMPTY, house: { ...g.house, knights: g.house.knights.filter((k) => k.id !== id) } }, done = step(without, goHome(reached(g, 2, { fell: { [id!]: 1 } })));
    expect(done.house.crowns - g.house.crowns).toBe(200); expect(done.delve.last!.hurt).toEqual({}); expect(done.house.hurt[id!]).toBeUndefined();
  });
});

describe('what they learn', () => {
  it('hears the goatherd, knows what it has met, and keeps it for good', () => {
    const g = down(OPEN), tip = tipOf(seedOf(OPEN));
    expect(knows(loreOf(OPEN.delve), tip.foe, tip.fact)).toBe(false);
    expect(knows(loreOf(g.delve), tip.foe, tip.fact)).toBe(true);
    const done = step(g, reached(g, 3)), lore = loreOf(done.delve);
    for (const { door } of now(done).log) { expect(lore.met.has(door.foe)).toBe(true); expect(lore.tells.has(door.tell)).toBe(true); }
    expect(loreOf(saved(done).delve)).toEqual(lore);
  });
});

describe('if the week ends with them down there', () => {
  const play = (g: Game, to: Trip['at']): Game | null => {
    let at = step(g, openDoor(now(g), 0, ids(g)[0]!));
    for (let i = 0; i < 12 && now(at)?.at !== to; i++) {
      const t = at.delve.trip?.now; if (!t) return null;
      at = step(at, t.at === 'fight' ? answer(t, { is: 'hold' }) : t.at === 'stairs' ? (canGoDeeper(t) ? deeper(t) : goHome(t)) : openDoor(t, 0, t.party.find((d) => d.health > 0)!.who.id));
      if (!at.delve.trip) return null;
    }
    return at;
  };
  it('brings them home from the stairs with the pile, and from the doors with nothing', () => {
    const g = down(OPEN), stairs = step(g, reached(g, 3)), doors = step(stairs, deeper(now(stairs)));
    expect([ifLeft(stairs), ifLeft(doors), ifLeft(OPEN)]).toEqual(['stairs', 'doors', null]);
    const pays = (from: Game): number => { const { last } = nextWeek(from).delve; return last!.crowns; };
    expect(pays(stairs)).toBe(200); expect(pays(doors)).toBe(0); expect(pays(g)).toBe(0);
    const out = nextWeek(doors);
    expect(out.delve).toMatchObject({ trip: null, deepest: null, last: { out: 'back', floor: 4, renown: 0 } });
    expect(undone(stairs)[0]).toEqual({ what: 'Three of yours are down the hole', cost: 'They come home with what they’ve got.', screen: 'delve' });
    expect(undone(doors)[0]!.cost).toBe('They come home without the crowns.');
    expect(undone(OPEN).some((u) => u.screen === 'delve')).toBe(false);
  });
  it('has them hold in a fight, and never does better than the page would', () => {
    let fights = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = down({ ...OPEN, house: { ...OPEN.house, seed } }), at = play(g, 'fight'); if (!at) continue;
      fights++; const t = now(at), held = answer(t, { is: 'hold' }), out = turnBack(t);
      expect(undone(at)[0]!.cost).toBe('They fight on without you.');
      expect(out).toEqual(held.at === 'stairs' ? goHome(held) : held);
      expect(nextWeek(at).delve.last!.crowns).toBe(held.at === 'stairs' ? held.pile : 0);
    }
    expect(fights).toBeGreaterThan(3);
  });
});

describe('the save', () => {
  it('holds a trip wherever it has got to', () => {
    const g = down(OPEN), fight = Array.from({ length: 2 }, (_, i) => openDoor(now(g), i as 0 | 1, ids(g)[0]!)).find((t) => t.at === 'fight');
    for (const at of [g, step(g, reached(g, 2)), step(g, deeper(reached(g, 2))), step(g, goHome(reached(g, 2))), ...(fight ? [step(g, fight)] : [])]) {
      expect(saved(at).delve).toEqual(at.delve);
      if (at.delve.trip) for (const a of answers(now(at))) expect(answer(now(saved(at)), a)).toEqual(answer(now(at), a));
    }
  });
  it('opens a house from before there was one', () => {
    const old = saved(OPEN, (s) => { delete s.delve; });
    expect(old.delve).toEqual({ season: 0, facts: [], tells: [], met: [], deepest: null, trip: null, last: null, below: null, graves: [] });
    expect(whyNotDown(old)).toBeNull();
  });
  it('minds only what would stop it', () => {
    const check = CHECKS.delve!, g = down(OPEN), fight = ([0, 1] as const).map((i) => openDoor(now(g), i, ids(g)[0]!)).find((x) => x.at === 'fight'), s = g.delve, t = s.trip!.now, { hard: _, pays: __, ...plain } = t, trip = (x: object): object => ({ ...s, trip: { before: t, now: { ...t, ...x } } });
    for (const fine of [s, { ...s, met: ['cockatrice'], facts: ['cockatrice.weapon'] }, { ...s, trip: { before: plain, now: plain } }, trip({ party: t.party.map((d) => ({ ...d, who: { ...d.who, id: 'nobody' } })) })]) expect(check(fine)).toBeNull();
    for (const bad of [null, [], { ...s, season: -1 }, { ...s, facts: 'all' }, { ...s, tells: [1] }, { ...s, trip: {} }, { ...s, trip: { now: t } }, trip({ floor: 7 }), trip({ floor: 0 }), trip({ at: 'pub' }), trip({ at: 'over', out: null }), ...(fight ? [trip({ ...fight, fight: { ...fight.fight!, asked: 'done' } }), trip({ ...fight, fight: { ...fight.fight!, door: { ...fight.fight!.door, foe: 'cockatrice' } } })] : []), trip({ party: [] }), trip({ party: t.party.map((d) => ({ ...d, health: NaN })) }), trip({ at: 'fight', fight: null }), { ...s, last: 3 }]) expect(check(bad)).toBeTypeOf('string');
    // Knowing about something nobody has heard of does no harm.
    expect(() => loreOf({ ...s, met: ['cockatrice'] })).not.toThrow();
  });
});

it('never costs anybody their life, or the house a knight', () => {
  const dice = makeRng(5); let crowns = 0, out = 0;
  for (let i = 0; i < 300; i++) {
    const g = down({ ...OPEN, house: { ...OPEN.house, seed: dice.int(1, 1e9) } }, { bag: bagFor(i) }), done = step(g, playOut(now(g), THINKS, undefined, loreOf(g.delve)).trip);
    expect(done.house.knights.map((k) => k.id)).toEqual(OPEN.house.knights.map((k) => k.id));
    expect(done.delve.trip).toBeNull(); expect(done.house.crowns - g.house.crowns).toBe(done.delve.last!.crowns);
    crowns += done.delve.last!.crowns; out += Number(done.delve.last!.out === 'home');
  }
  expect(crowns / 300).toBeGreaterThan(80); expect(out / 300).toBeGreaterThan(0.6);
});
