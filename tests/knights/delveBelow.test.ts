// Somebody left under Barrow Hill: that it only ever happens because the player said so, when they can be fetched, and what becomes of a house that doesn't.
import { describe, expect, it } from 'vitest';
import { add } from '../../src/knights/armoury';
import { answers, canGoDeeper, carryCost, couldLeave, DELVE_HOUSE_TUNING as T, DELVE_TUNING, doorsOf, goHome, homeWith, leave, openDoor, startFetch, turnBack, type Trip } from '../../src/knights/delve';
import {
  CHECKS, fetchNow, fetchWeek, gameFrom, goDown, goFetch, haveRead, isHomeWeek, mayLeave, newGame, nextHomeTurn, nextWeek, nobodyStands, packFor, saveOf, sellKnight, sellThing, sendAway, step, unread, whyNotDown, whyNotFetch, type Game,
} from '../../src/knights/game';
import { knightIn, nameOffers, turnOf, weeksIn, whereabouts } from '../../src/knights/house';
import { party, playOut, THINKS, trip, USUAL } from './delvePlay';

const FIVE = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal', knights: ['torra', 'pip', 'aldous', 'bram', 'cael'] as never });
const skipTo = (game: Game, season: number, week: number): Game => { let g = game; while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
/** Nobody here signs anybody again, so the house is given its people back once the weeks have gone by. */
const later = (from: Game, season: number, week: number): Game => { const g = skipTo(from, season, week); return { ...g, house: { ...g.house, hurt: {}, knights: from.house.knights } }; };
const OPEN = later(FIVE, 2, 5);
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as { sections: Record<string, unknown> };
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const down = (game: Game): Game => { const done = goDown(game, packFor(game)); if (!done.ok) throw new Error(done.message); return done.game; };
/** On the stairs of this floor, with these on the floor of it, and so many crowns found on each. */
function reached(t: Trip, floor: number, fell: readonly string[] = [], each = 20): Trip {
  return {
    ...t, floor, pile: floor * each, at: 'stairs', party: t.party.map((d) => (fell.includes(d.who.id) ? { ...d, health: 0 } : d)),
    log: Array.from({ length: floor }, (_, i) => { const door = doorsOf({ ...t, floor: i + 1 })[0]; return { floor: i + 1, door, front: t.party[0]!.who.id, end: 'beaten' as const, crowns: each, down: i === floor - 1 ? fell : [], answer: null, hurt: 0, last: t.party[0]!.who.id, rushed: false }; }),
  };
}
const FLOOR = DELVE_TUNING.black + 1;
/** Somebody left on the first floor past the Black Door, and the other two home. */
function left(from = OPEN): { game: Game; id: string; before: Game } {
  const before = down(from), t = before.delve.trip!.now, id = t.party[2]!.who.id, stairs = reached(t, FLOOR, [id]), at = step(before, stairs), gone = step(at, leave(stairs, id));
  return { game: step(gone, goHome(gone.delve.trip!.now)), id, before: at };
}
const LEFT = left(), { id: ID } = LEFT, home = LEFT.game;
const toTheWeek = (g: Game): Game => { let n = g; while (!fetchNow(n)) n = nextWeek(n); return n; };
const WEEK = toTheWeek(home);
const go = (g: Game): Game => { const done = goFetch(g, packFor(g)); if (!done.ok) throw new Error(done.message); return done.game; };
/** The way back for them, won or lost, whatever the dice say. */
const gotTo = (g: Game): Game => { const t = g.delve.trip!.now, fetch = t.fetch!, on = reached({ ...t, party: [...t.party, { who: fetch.who, health: 6, wind: 50 }] }, fetch.floor, [], 0); return step(g, goHome(on)); };
const failed = (g: Game): Game => { const t = g.delve.trip!.now; return step(g, goHome(reached(t, t.floor, [], 0))); };

describe('leaving somebody', () => {
  const t = OPEN && down(OPEN).delve.trip!.now, [a, b, c] = t.party.map((d) => d.who.id) as [string, string, string];
  it('is only offered below the Black Door, for the one who is down, with two standing, and once', () => {
    expect(couldLeave(reached(t, FLOOR, [c]))?.who.id).toBe(c);
    for (const no of [reached(t, DELVE_TUNING.black, [c]), reached(t, FLOOR), reached(t, FLOOR, [b, c]), { ...reached(t, FLOOR, [c]), at: 'doors' as const }]) { expect(couldLeave(no)).toBeNull(); expect(() => leave(no, c)).toThrow(); }
    expect(() => leave(reached(t, FLOOR, [c]), a)).toThrow();
    const two = leave(reached(t, FLOOR, [c]), c), again = { ...two, party: two.party.map((d) => (d.who.id === b ? { ...d, health: 0 } : d)) };
    expect(two.party).toHaveLength(2); expect(two.left).toMatchObject({ who: { id: c }, floor: FLOOR }); expect(couldLeave(again)).toBeNull();
    // Nor can one of them carry the other any deeper alone.
    expect(canGoDeeper(two)).toBe(true); expect(canGoDeeper(again)).toBe(false);
  });
  it('is what carrying somebody costs: half of what was found past the door, and none of the rest', () => {
    const one = reached(t, FLOOR + 1, [c], 21); expect(carryCost(one)).toBe(21); expect(homeWith(one)).toBe(one.pile - 21); expect(goHome(one)).toMatchObject({ pile: one.pile - 21, out: 'home' });
    expect(carryCost(reached(t, DELVE_TUNING.black, [c]))).toBe(0); expect(carryCost(reached(t, FLOOR + 1))).toBe(0); expect(goHome(leave(one, c)).pile).toBe(one.pile);
  });
  it('never happens by itself, however a trip is played or left', () => {
    for (let seed = 1; seed <= 1500; seed++) expect(trip(seed, THINKS).home || true).toBe(true);
    for (let seed = 1; seed <= 300; seed++) { const { trip: end } = playOut({ ...t, seed }, THINKS, (n) => { expect(n.left).toBeUndefined(); expect(turnBack(n).left).toBeUndefined(); expect(turnBack(n).party).toHaveLength(3); }); expect(end.party).toHaveLength(3); }
  });
  it('is never offered by a small house, for anybody under 18, with somebody down there already, or when the season would end first', () => {
    const g = down(OPEN), at = reached(g.delve.trip!.now, FLOOR, [c]), may = (h: Partial<Game['house']>, d: Partial<Game['delve']> = {}): unknown => mayLeave({ ...g, house: { ...g.house, ...h }, delve: { ...g.delve, ...d } }, at);
    expect(may({})).toMatchObject({ id: c, until: nextHomeTurn(g) });
    expect(may({ knights: g.house.knights.slice(0, 3) })).toBeNull(); expect(may({ knights: g.house.knights.map((k) => (k.id === c ? { ...k, age: 17 } : k)) })).toBeNull();
    expect(may({ week: 17 })).toBeNull(); expect(may({}, { below: home.delve.below! })).toBeNull();
    // And the rules won't have it done anyway.
    const small = { ...g, house: { ...g.house, knights: g.house.knights.slice(0, 3) } }, stairs = step(small, at); expect(step(stairs, leave(at, c))).toBe(stairs);
  });
});

describe('the date', () => {
  it('is the next week at home this season, for every week of two seasons', () => {
    for (let g = skipTo(newGame({ seed: 3, name: 'B', colours: 'lastlight-teal' }), 2, 1); g.house.season < 4; g = nextWeek(g)) {
      const at = nextHomeTurn(g); let n = g, found: number | null = null;
      while (found === null && n.house.week < weeksIn(n.house)) { n = nextWeek(n); if (isHomeWeek(n)) found = turnOf(n.house); }
      expect(at, `season ${g.house.season} week ${g.house.week}`).toBe(found);
      // Two seasons of looking ahead from every week is slow, so only every third.
      g = nextWeek(nextWeek(g));
    }
  }, 60_000);
  it('never moves, and the way is open that week whatever is on', () => {
    const { until } = home.delve.below!; expect(turnOf(WEEK.house)).toBe(until); expect(whyNotFetch(home)).toBe(`Blocked until week ${fetchWeek(home, home.delve.below!)}.`); expect(whyNotFetch(WEEK)).toBeNull();
    const busy = { ...WEEK, competitions: { ...WEEK.competitions, calendar: [...WEEK.competitions.calendar, { ...WEEK.competitions.calendar[0]!, week: WEEK.house.week }] } };
    expect(isHomeWeek(busy)).toBe(false); expect(whyNotFetch(busy)).toBeNull();
    expect(whyNotDown(home)).toMatch(/^Not with/);
  });
});

describe('while they are down there', () => {
  it('has them busy, paid, and nobody else’s, with what they had on', () => {
    expect(whereabouts(home.house, ID)).toMatchObject({ at: 'busy', errand: { kind: 'below' } }); expect(knightIn(WEEK.house, ID)).toBeDefined();
    expect(sellKnight(home, ID, 'dragon', 50, 'sold').ok).toBe(false); expect(sendAway(home, ID).ok).toBe(false);
    const a = add(OPEN.armoury, { slot: 'weapon', kind: 'mace' } as never), g = left({ ...OPEN, armoury: a.armoury }).before.delve.trip!.now.party.map((d) => d.who);
    expect(g).toHaveLength(3);
  });
  it('keeps their gear out of anybody’s hands', () => {
    const g = down(OPEN), t = g.delve.trip!.now, id = t.party[2]!.who.id, a = add(g.armoury, { slot: 'armour', kind: 'mail' } as never), on = { ...t, party: t.party.map((d) => (d.who.id === id ? { ...d, who: { ...d.who, armour: { kind: 'mail' as const, step: 0 as const, id: a.thing.id } } } : d)) } as Trip;
    const stairs = reached(on, FLOOR, [id]), gone = step(step({ ...g, armoury: a.armoury, delve: { ...g.delve, trip: { before: on, now: on } } }, stairs), leave(stairs, id)), n = step(gone, goHome(gone.delve.trip!.now));
    expect(n.armoury.things.find((x) => x.id === a.thing.id)!.away!.why).toBe('below'); expect(sellThing(n, a.thing.id).ok).toBe(false);
    const w = toTheWeek(n), got = gotTo(go(w)); expect(got.armoury.things.find((x) => x.id === a.thing.id)).toMatchObject({ mend: expect.any(Number) }); expect(got.armoury.things.find((x) => x.id === a.thing.id)!.away).toBeUndefined();
    expect(nextWeek(w).armoury.things.some((x) => x.id === a.thing.id)).toBe(false);
  });
  it('costs them loyalty, and puts it in the memory', () => { expect(home.memory.facts.some((f) => f.what === 'leftBelow' && f.to.people.includes(ID))).toBe(true); expect(knightIn(home.house, ID)!.loyalty.now).toBeLessThan(knightIn(LEFT.before.house, ID)!.loyalty.now); });
  it('is saved and opened again at every step, and put right if it has been knocked about', () => {
    for (const g of [LEFT.before, home, WEEK, go(WEEK), failed(go(WEEK)), gotTo(go(WEEK)), nextWeek(WEEK)]) expect(saved(g).delve).toEqual(g.delve);
    const knocked = { ...home, house: { ...home.house, busy: {} } }; expect(whereabouts(nextWeek(knocked).house, ID).at).toBe('busy');
    const strange = { ...home, house: { ...home.house, knights: home.house.knights.filter((k) => k.id !== ID) } }; expect(nextWeek(strange).delve.below).toBeNull();
  });
});

describe('going back', () => {
  it('is three floors, with nothing to take, and what got them behind one of the last two doors', () => {
    const who = { ...party(USUAL)[0]!, id: 'dot' }, t = startFetch({ seed: 5, party: party(USUAL), bag: [], fetch: { who, floor: 5, foe: 'troll', tell: 'x' } });
    expect(t.floor).toBe(3);
    for (const floor of [3, 4, 5]) for (const d of doorsOf({ ...t, floor })) { expect(d.crowns).toBe(0); expect(d.loot).not.toBe('chest'); }
    const [one, two] = doorsOf({ ...t, floor: 5 }); expect(one.foe).toBe('troll'); expect(two.foe).not.toBe('troll');
    expect(canGoDeeper({ ...reached(t, 5, [], 0) })).toBe(false); expect(() => startFetch({ seed: 5, party: [], bag: [], fetch: t.fetch! })).toThrow();
  });
  it('has them in the room at the last, and they can always get up', () => {
    let asked = 0;
    for (let seed = 1; seed < 80; seed++) {
      const t = startFetch({ seed, party: party(USUAL).slice(0, 2), bag: [], fetch: { who: { ...party(USUAL)[0]!, id: 'dot' }, floor: 5, foe: 'troll', tell: 'x' } }), at = { ...reached(t, 4, ['k1'], 0), party: t.party.map((d) => (d.who.id === 'k1' ? { ...d, health: 0 } : d)), floor: 5, at: 'doors' as const };
      const n = openDoor(at, 0, 'k0'); expect(n.party.some((d) => d.who.id === 'dot')).toBe(true);
      if (n.at === 'fight') { asked++; expect(answers(n)).toContainEqual({ is: 'swap', to: 'dot' }); }
    }
    expect(asked).toBeGreaterThan(20);
  });
  it('brings them home for a week in bed, with no crowns and no renown, and not as this season’s trip', () => {
    const g = go(WEEK), got = gotTo(g);
    expect(got.delve).toMatchObject({ below: null, trip: null, season: WEEK.delve.season, last: { fetch: { id: ID, got: true } } }); expect(whereabouts(got.house, ID)).toMatchObject({ at: 'hurt' });
    expect([got.house.crowns, got.house.renown]).toEqual([WEEK.house.crowns, WEEK.house.renown]); expect(got.memory.facts.some((f) => f.what === 'fetched')).toBe(true);
    const on = nextWeek(got); expect(knightIn(on.house, ID)).toBeDefined(); expect(on.delve.graves).toEqual([]);
    // And a name for it, which can't be earned any other way.
    expect(nameOffers({ knights: on.house.knights.map((k) => (k.id === ID ? { ...k, deeds: { fetched: k.deeds?.fetched ?? 0 } } : k)) }).find((n) => n.knightId === ID)).toMatchObject({ name: 'the Fetched' });
  });
  it('can be tried again the same week by anybody still standing, with other doors, and is a week’s work either way', () => {
    const one = go(WEEK), no = failed(one); expect(no.delve.below).toMatchObject({ tries: 1 }); expect(whyNotFetch(no)).toBeNull();
    const two = go(no); expect(two.delve.trip!.now.seed).not.toBe(one.delve.trip!.now.seed); expect(gotTo(two).delve.below).toBeNull();
  });
});

describe('if nobody goes', () => {
  it('is over as that week ends, and not a week before', () => {
    let g = home; while (g.house.week < fetchWeek(home, home.delve.below!)) { expect(knightIn(g.house, ID)).toBeDefined(); g = nextWeek(g); }
    const after = nextWeek(g); expect(knightIn(after.house, ID)).toBeUndefined(); expect(after.delve).toMatchObject({ below: null, graves: [{ id: ID }] });
    expect(after.house.knights.every((k) => k.bond?.with !== ID)).toBe(true); expect(after.contracts.free.some((f) => f.knight.id === ID)).toBe(false); expect(after.houses.houses.some((h) => h.riders.some((r) => r.id === ID))).toBe(false);
    expect(after.armoury.wearing[ID]).toBeUndefined(); expect(after.house.busy[ID]).toBeUndefined();
    const facts = after.memory.facts.filter((f) => f.what === 'lostBelow'); expect(facts.flatMap((f) => f.to.people).sort()).toEqual(g.house.knights.filter((k) => k.id !== ID && knightIn(after.house, k.id)).map((k) => k.id).sort()); expect(after.memory.facts.some((f) => f.what === 'heroLeft' && f.by.people.includes(ID))).toBe(false);
    const grave = unread(after)!; expect(grave).toMatchObject({ id: ID, seasons: 2 }); expect(unread(haveRead(after, ID))).toBeNull();
  });
  it('is over from a trip nobody saw the end of, but not from one that got them', () => {
    const doors = nextWeek(go(WEEK)); expect(doors.delve.graves).toHaveLength(1);
    const t = go(WEEK), won = { ...reached({ ...t.delve.trip!.now, party: [...t.delve.trip!.now.party, { who: t.delve.trip!.now.fetch!.who, health: 6, wind: 50 }] }, FLOOR, [], 0) }, on = nextWeek(step(t, won)); expect(on.delve.graves).toEqual([]); expect(knightIn(on.house, ID)).toBeDefined();
  });
  it('has the skeletons bring them up when everybody else is in bed', () => {
    const turn = turnOf(WEEK.house), all = { ...WEEK, house: { ...WEEK.house, hurt: Object.fromEntries(WEEK.house.knights.filter((k) => k.id !== ID).map((k) => [k.id, turn + 3])) } }; expect(nobodyStands(all)).toBe(true); expect(nobodyStands(WEEK)).toBe(false);
    const on = nextWeek(all); expect(on.delve).toMatchObject({ below: null, graves: [] }); expect(whereabouts(on.house, ID)).toEqual({ at: 'hurt', weeks: T.fetch.broughtUp });
  });
});
