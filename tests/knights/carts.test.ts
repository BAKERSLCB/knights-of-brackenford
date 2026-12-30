// A chariot of your own: what a crew takes, what a race does to it, what it costs, and what the seven rival houses do about theirs.
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { add, afterRace, ARMOURY_TUNING as T, buildOf, checkArmoury, costText, crewFor, dressFor, EMPTY, FOR_RACES, goodsFor, harness, HORSE_TUNING, horseLegs, horseText, inLastSeason, isHorse, KIND_TEXT, OLD_SHIELD, pullNotes, thingIn, whyNotCrew, whyNotUse, wreckRisk, type Armoury, type Crew, type Thing } from '../../src/knights/armoury';
import { runMeeting, turnout, USUAL, type Cart, type Entrant, type Fighter } from '../../src/knights/chariots';
import { buyThing, CHECKS, crewWarnings, enterCompetition, gameFrom, improveThing, isOut, mendThing, newGame, nextWeek, onThisWeek, rivalChariot, rivalRaced, rivalsOf, saveOf, sellThing, sentRacing, setsFor, settleChariot, usualCrew, whyNoChariot, type Desk, type Game } from '../../src/knights/game';
import { knightIn, turnOf } from '../../src/knights/house';
import { COMPETITION_NUMBERS, type Offer } from '../../src/knights/tourney';
import { open } from '../../src/knights/ui/screens/armoury';
import { StubNode, stubDocument } from '../ui/stubDom';
import { day_ } from './days';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));
vi.mock('../../src/knights/ui/motion', async (real) => ({ ...(await real<object>()), isCalm: () => true }));
/** Races are on once the calendar has them and there is a screen for them. Any sport with a screen will do. */
const events = COMPETITION_NUMBERS as unknown as Record<string, object>, had = events['chariots'];
const races = (on: boolean): void => { if (on) events['chariots'] = had ?? COMPETITION_NUMBERS.popinjay; else delete events['chariots']; };
beforeEach(() => races(true)); afterAll(() => { if (had) events['chariots'] = had; else delete events['chariots']; });

const json = <X>(v: X): X => JSON.parse(JSON.stringify(v)) as X;
const who = (id: string, name = id): Fighter => ({ id, name, house: 'emerald', order: 'squire', stats: Object.fromEntries(['strength', 'speed', 'piety', 'melee', 'defense', 'charm', 'archery', 'jousting'].map((k) => [k, 55])) } as unknown as Fighter);
/** Bess and Nell, a cart, a ram and an axe, each this well made. */
const stable = (step: 0 | 1 | 2 = 0, bess: object = {}): Armoury => {
  let a = EMPTY;
  for (const [slot, kind, horse] of [['horse', 'heavy', { name: 'Bess', coat: 'bay', since: 1, habit: 'sighs', ...bess }], ['horse', 'fast', { name: 'Nell', coat: 'grey', since: 1, habit: 'goose' }], ['cart', 'war'], ['part', 'ram'], ['weapon', 'axe']] as const) a = add(a, { slot, kind, step: slot === 'horse' ? 0 : step, paid: 90, ...(horse ? { horse } : {}) } as never).armoury;
  return a;
};
const ALL: Crew = { cart: 'thing-3', horses: ['thing-1', 'thing-2'], part: 'thing-4', held: 'thing-5' };
const ended = (a: Armoury, how: Partial<Cart>, crew = ALL): Cart => ({ who: { id: 'you', driver: who('ann', 'Ann'), behind: who('bo', 'Bo'), build: buildOf(a, crew, 'hunt') }, pos: 0, horse: 50, hull: 14, full: 14, hurt: 0, alone: false, nets: 1, out: null, ...how });
/** The first week of Bess's last season. */
const OLD = Array.from({ length: 200 }, (_, i) => i + 1).find((t) => inLastSeason(stable().things[0]!.horse!, day_(t)))!;
const at = (seed = 1, turn = 5) => ({ ...day_(turn), seed, at: 'The Chariots', won: false });
const raced = (a: Armoury, how: Partial<Cart>, seed = 1, turn = 5) => afterRace(a, ended(a, how), at(seed, turn));

describe('getting a chariot ready', () => {
  it('takes the best of what there is, or what went last time, and a big shield if there is nothing better', () => {
    let a = stable(); expect(crewFor(a, 5)).toEqual(ALL);
    a = add(a, { slot: 'cart', kind: 'light', step: 2 }).armoury; expect(crewFor(a, 5)!.cart).toBe('thing-6');
    a = harness(a, { cart: 'thing-3', horses: ['thing-2', null], held: OLD_SHIELD }, 5); expect(crewFor(a, 6)).toMatchObject({ cart: 'thing-3', held: OLD_SHIELD }); expect(crewFor(a, 6)!.part).toBeUndefined();
    expect(crewFor(a, 5)!.cart).toBe('thing-6');
  });

  it('puts something new on where there was nothing, unless it was there and left at home', () => {
    let a = add(EMPTY, { slot: 'cart', kind: 'racer' }).armoury; a = harness(a, crewFor(a, 5)!, 5); expect(crewFor(a, 6)).toMatchObject({ held: OLD_SHIELD }); expect(crewFor(a, 6)!.part).toBeUndefined();
    a = add(a, { slot: 'part', kind: 'ram' }).armoury; const ram = a.things[a.things.length - 1]!.id; a = add(a, { slot: 'weapon', kind: 'pole' }).armoury; const pole = a.things[a.things.length - 1]!.id;
    expect(crewFor(a, 6)).toMatchObject({ part: ram, held: pole });
    // Out once, then left at home on purpose: it stays there.
    a = harness(a, crewFor(a, 6)!, 6); const { part: _, ...bare } = crewFor(a, 7)!; a = harness(a, { ...bare, held: OLD_SHIELD }, 7);
    expect(crewFor(a, 8)!.part).toBeUndefined(); expect(crewFor(a, 8)!.held).toBe(OLD_SHIELD);
  });
  it('can’t be done without a cart, but the village lends horses', () => {
    expect(crewFor(EMPTY, 5)).toBeNull();
    const { armoury } = add(EMPTY, { slot: 'cart', kind: 'racer' }), crew = crewFor(armoury, 5)!;
    expect(crew).toEqual({ cart: 'thing-1', horses: [null, null], held: OLD_SHIELD });
    expect(buildOf(armoury, crew, 'save')).toEqual({ cart: { kind: 'racer', id: 'thing-1' }, horses: [{ kind: 'steady' }, { kind: 'steady' }], part: null, weapon: { kind: 'shield' }, orders: 'save' });
  });
  it('says why something can’t go', () => {
    const a = stable(), change = (id: string, more: Partial<Thing>): Armoury => ({ ...a, things: a.things.map((t) => (t.id === id ? { ...t, ...more } : t)) });
    expect(whyNotCrew(a, ALL, 5)).toBeNull(); expect(whyNotCrew(a, { ...ALL, horses: ['thing-1', 'thing-1'] }, 5)).toBe('That is one horse');
    expect(whyNotCrew(change('thing-3', { mend: 14 }), ALL, 5)).toBe('War cart: needs mending'); expect(whyNotCrew(change('thing-2', { used: 5 }), ALL, 5)).toBe('Nell: already been out this week');
    expect(whyNotCrew(a, { ...ALL, cart: 'thing-4' }, 5)).toBe('That isn’t in the armoury'); expect(whyNotCrew(a, { ...ALL, held: 'thing-9' }, 5)).toBe('That isn’t in the armoury');
    const sword = add(a, { slot: 'weapon', kind: 'sword' }).armoury; expect(whyNotCrew(sword, { ...ALL, held: 'thing-6' }, 5)).toBe('That isn’t in the armoury');
  });
  it('doesn’t let a horse pull a cart and be ridden in the same week, either way round', () => {
    const pulled = harness(stable(), ALL, 5);
    expect(dressFor(pulled, ['ann'], 5, ['ann'], { ann: { horse: 'thing-1' } })).toEqual({ ann: {} }); expect(dressFor(pulled, ['ann'], 6, ['ann'], { ann: { horse: 'thing-1' } })).toEqual({ ann: { horse: 'thing-1' } });
    const a = stable(), ridden = { ...a, things: a.things.map((t) => (t.id === 'thing-1' ? { ...t, used: 5 } : t)) };
    expect(whyNotCrew(ridden, ALL, 5)).toContain('Bess'); expect(crewFor(ridden, 5)!.horses).toEqual(['thing-2', null]);
  });
  it('warns about a Tired or an old horse, and never picks a Tired one by itself', () => {
    const said = (a: Armoury, turn: number): string[] => pullNotes(thingIn(a, 'thing-1'), day_(turn));
    expect(said(stable(), 5)).toEqual([]); expect(said(stable(0, { tired: 60 }), 5)[0]).toMatch(/Tired.*four times/); expect(said(stable(), OLD)[0]).toMatch(/last season.*twice/); expect(said(stable(0, { tired: 60 }), OLD)[0]).toMatch(/Tired.*last season.*eight times/);
    expect(crewFor(stable(0, { tired: 60 }), 5)!.horses).toEqual(['thing-2', null]); expect(buildOf(stable(0, { tired: 60 }), ALL, 'hunt').horses[0].tired).toBe(true);
  });
});

describe('what a race costs', () => {
  it('is nothing for a cart with a few scratches', () => {
    const { bill, armoury } = raced(stable(), { hull: 12 }); expect(bill).toEqual([]); expect(armoury.things.every((t) => !t.mend && t.outings.length === 1)).toBe(true);
  });
  it('is about 14 crowns and the smith for a damaged one', () => {
    const { bill, armoury } = raced(stable(), { hull: 7 }); expect(bill).toEqual([{ what: 'cart', rider: 'Ann', thing: 'War cart', crowns: 13 }]);
    expect(whyNotUse(thingIn(armoury, 'thing-3')!, 6)).toBe('Needs mending'); expect(costText(bill[0]!)).toBe('Ann brought the war cart home with bits missing.');
    // Over whole days of racing, not only down the middle.
    const paid: number[] = [], styles = [...Object.keys(USUAL), 'moon', 'you'];
    for (let s = 0; s < 250; s++) {
      const entrants = styles.map((id): Entrant => ({ id, driver: who(`${id}-d`), behind: who(`${id}-b`), build: turnout(s, (id === 'you' ? 'bills' : id) as 'moon') })), m = runMeeting({ seed: s, entrants });
      for (const e of entrants) { const c = [...(m.final?.carts ?? []), ...m.heats.flatMap((h) => h.carts)].find((o) => o.who.id === e.id)!, got = afterRace(stable(), { ...c, who: { ...c.who, build: { ...e.build, cart: { kind: 'war', id: 'thing-3' } } } }, at(s)); if (c.out === null && got.bill[0]) paid.push(got.bill[0].crowns); }
    }
    const mean = paid.reduce((n, x) => n + x, 0) / paid.length; expect(mean).toBeGreaterThan(12); expect(mean).toBeLessThan(16);
  });
  it('is a step off the cart and what was bolted to it for a wreck, or both of them if they were Plain', () => {
    const fine = raced(stable(1), { hull: 0, out: 5 }); expect(['thing-3', 'thing-4'].map((id) => thingIn(fine.armoury, id)!.step)).toEqual([0, 0]); expect(fine.bill.map((x) => [x.what, x.dropped, x.crowns])).toEqual([['cart', true, T.mend.cart.wreck], ['part', true, T.mend.part], ['held', undefined, T.mend.held]]);
    const plain = raced(stable(0), { hull: 0, out: 5 }); expect(thingIn(plain.armoury, 'thing-3')).toBeUndefined(); expect(thingIn(plain.armoury, 'thing-4')).toBeUndefined(); expect(plain.bill.slice(0, 2).every((x) => x.lost && !x.crowns)).toBe(true);
    expect(plain.bill.map(costText)).toEqual(['The war cart is firewood.', 'Nobody could find all of the ram.', 'Bo dropped the great axe, and somebody drove over it.']);
    expect(checkArmoury(json(plain.armoury))).toBeNull(); expect(raced(stable(), { alone: true }).bill.map((x) => x.what)).toEqual(['held']);
  });
  it('tires both horses like a joust, and they get to know the driver', () => {
    const { armoury } = raced(stable(), {}); for (const id of ['thing-1', 'thing-2']) expect(thingIn(armoury, id)!.horse).toMatchObject({ together: { ann: 1 } });
    expect(thingIn(armoury, 'thing-1')!.horse!.tired).toBeGreaterThan(0); expect(horseLegs(thingIn(raced(stable(0, { tired: 40 }), {}).armoury, 'thing-1')!)).not.toBe('fresh');
  });
  it('leaves the old shield and the village’s horses alone', () => {
    const { armoury } = add(EMPTY, { slot: 'cart', kind: 'war', step: 1 }), crew: Crew = { cart: 'thing-1', horses: [null, null], held: OLD_SHIELD };
    for (let s = 0; s < 200; s++) { const r = afterRace(armoury, ended(armoury, { hull: 0, out: 3, alone: true }, crew), at(s)); expect(r.bill.length).toBe(1); expect(r.news).toEqual([]); }
  });
});

describe('a horse in a wreck', () => {
  const N = 12000, deaths = (a: Armoury, turn = 5, how: Partial<Cart> = { hull: 0, out: 4 }): string[] => Array.from({ length: N }, (_, s) => raced(a, how, s, turn).news.filter((n) => n.what === 'died').map((n) => n.horse)).flat();
  it('dies one time in 7, as the page says, never both, and never without a wreck', () => {
    const all = deaths(stable()), risk = wreckRisk(stable().things, { turn: 5, short: 1 }); expect(Math.round(1 / risk)).toBe(7); expect(all.length / N).toBeGreaterThan(risk * 0.9); expect(all.length / N).toBeLessThan(risk * 1.1); expect(new Set(all)).toEqual(new Set(['Bess', 'Nell']));
    expect(deaths(stable(0, { tired: 60 }), 5, { hull: 1 })).toEqual([]);
    for (let s = 0; s < 2000; s++) expect(raced(stable(0, { tired: 60 }), { hull: 0, out: 4 }, s).armoury.things.filter(isHorse).length).toBeGreaterThan(0);
  });
  it('is likelier for the one you were warned about, by as much as you were told', () => {
    const share = (a: Armoury, turn?: number): number => deaths(a, turn).filter((h) => h === 'Bess').length / N;
    expect(share(stable(0, { tired: 60 }))).toBeGreaterThan(HORSE_TUNING.wreck * 3.5); expect(share(stable(0, { tired: 60 }))).toBeLessThan(HORSE_TUNING.wreck * 4.5); expect(share(stable(), OLD)).toBeGreaterThan(HORSE_TUNING.wreck * 1.7);
  });
  it('is the same every time you look, and is told plainly', () => {
    const a = stable(0, { tired: 60, together: { cy: 9 } }), s = Array.from({ length: 999 }, (_, i) => i).find((i) => raced(a, { hull: 0, out: 4 }, i).news.some((n) => n.horse === 'Bess' && n.what === 'died'))!, one = raced(a, { hull: 0, out: 4 }, s);
    expect(raced(json(a), { hull: 0, out: 4 }, s)).toEqual(one); expect(one.news[0]).toMatchObject({ risked: 'tired', knew: ['cy'], pulling: true }); expect(horseText(one.news[0]!)).toBe('Bess died when the cart was wrecked, with Ann driving, at the Chariots');
    expect(one.armoury.field).toMatchObject([{ name: 'Bess', died: true }]);
  });
});

// ── In the house game ──────────────────────────────────────────────────────

const start = (week = 7, crowns = 3000): Game => { let g = signedForGood(newGame({ seed: 11, name: 'Test', colours: 'emerald' })); while (turnOf(g.house) < week) g = nextWeek(g); return { ...g, house: { ...g.house, crowns }, village: { ...g.village, buildings: [...g.village.buildings, { uid: 900, id: 'smithy', gx: 0, gy: 0 }] } }; };
const yes = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const no = (done: { ok: true; game: Game } | { ok: false; message: string }): string => { if (done.ok) throw new Error('that should not have been allowed'); return done.message; };
const newest = (g: Game): string => g.armoury.things[g.armoury.things.length - 1]!.id;
const reload = (g: Game): Game => gameFrom(json(saveOf(g).sections) as Record<string, unknown>)!;
const offer = (g: Game): Offer => ({ ...g.competitions.calendar[0]!, seed: 77 });
const crewed = (g: Game): { driver: string; behind: string } => ({ driver: g.house.knights[0]!.id, behind: g.house.knights[1]!.id });
/** A race as the tour will run one: off they go, and `how` is the state they come back in. */
function raceDay(g: Game, how: Partial<Cart>): Game {
  const crew = usualCrew(g)!, aboard = crewed(g), sent = sentRacing(g, offer(g), crew, aboard, 'hunt'); if (!sent.ok) throw new Error(sent.message);
  return settleChariot(sent.game, offer(g), { ...ended(stable(), how), who: { id: 'you', driver: who(aboard.driver), behind: who(aboard.behind), build: sent.build } }, false).game;
}

describe('owning one', () => {
  it('buys, improves, wrecks, mends and sells one, with a reload after every step, and pays once for each', () => {
    let g = start(), left = g.house.crowns; const paid = (n: number): void => { expect(left - g.house.crowns).toBe(n); g = reload(g); expect(left - g.house.crowns).toBe(n); left = g.house.crowns; expect(CHECKS.armoury(json(g.armoury))).toBeNull(); };
    expect(whyNoChariot(g)).toBe('You need a cart, and nobody lends one');
    g = yes(buyThing(g, 'cart', 'war')); paid(90); const cart = newest(g); g = yes(buyThing(g, 'part', 'ram')); paid(30);
    g = yes(improveThing(g, cart)); paid(45); expect(whyNoChariot(g)).toContain('Being worked on');
    g = nextWeek(g); left = g.house.crowns; expect(whyNoChariot(g)).toBeNull();
    g = raceDay(g, { hull: 0, out: 6 }); paid(0); expect(thingIn(g.armoury, cart)).toMatchObject({ step: 0, mend: T.mend.cart.wreck });
    g = yes(mendThing(g, cart)); paid(T.mend.cart.wreck); g = nextWeek(g); left = g.house.crowns; expect(whyNoChariot(g)).toBeNull();
    g = yes(sellThing(g, cart)); paid(-Math.floor(135 / 2)); expect(whyNoChariot(g)).toContain('nobody lends one');
  });
  it('can’t sell or mend anything while it is out, and can’t ride its horses either', () => {
    let g = yes(buyThing(start(), 'cart', 'racer')); const cart = newest(g), crew = usualCrew(g)!, sent = sentRacing(g, offer(g), crew, crewed(g), 'inside'); if (!sent.ok) throw new Error(sent.message);
    expect(crew.horses.every(Boolean)).toBe(true); g = sent.game;
    const out: Game = { ...g, competitions: { ...g.competitions, running: { offer: offer(g), entrants: [{ id: 'pip', name: 'Pip', house: g.house.colours, order: 'Squire', stats: knightIn(g.house, 'pip')!.stats, chariot: { build: sent.build } }], mine: ['pip'], bouts: [], calls: [] } } };
    expect(isOut(out, cart)).toBe(true); expect(isOut(out, crew.horses[0]!)).toBe(true); expect(no(sellThing(out, cart))).toBe('Out at an event');
    for (const horse of crew.horses) expect(setsFor(g, ['pip'], { pip: { horse: horse! } })['pip']?.horse).toBeUndefined();
    expect(sentRacing(g, offer(g), crew, crewed(g), 'inside')).toMatchObject({ ok: false }); expect(whyNoChariot(g)).toBe('Already been out this week');
  });
  it('won’t harness a horse that was ridden this week', () => {
    let g = start(4); while (!onThisWeek(g).some((o) => o.competition === 'lists')) g = nextWeek(g);
    g = readyFor(yes(buyThing(g, 'cart', 'racer')), 'lists'); const crew = usualCrew(g)!, joust = onThisWeek(g).find((o) => o.competition === 'lists')!, k = g.house.knights.find((o) => g.stages.trip!.party!.includes(o.id))!, entered = enterCompetition(g, joust.id, [k.id], { [k.id]: { horse: crew.horses[0]! } });
    if (!entered.ok) throw new Error(entered.message); g = entered.game; expect(sentRacing(g, offer(g), crew, crewed(g), 'inside')).toMatchObject({ ok: false }); expect(usualCrew(g)!.horses).not.toContain(crew.horses[0]);
  });
  it('says what is risky before they go', () => {
    let g = yes(buyThing(start(), 'cart', 'racer')); const crew = usualCrew(g)!, id = crew.horses[0]!; g = { ...g, armoury: { ...g.armoury, things: g.armoury.things.map((t) => (t.id === id ? { ...t, horse: { ...t.horse!, tired: 60 } } : t)) } };
    expect(crewWarnings(g, crew, crewed(g)).map((n) => n.text).join(' ')).toMatch(/Tired.*if the cart is wrecked/);
  });
});

describe('the shop', () => {
  const page = (g: Game): string => (open({ game: () => g, keep: () => {}, set: () => {}, say: () => {}, tell: () => {} } as unknown as Desk<Game>, 'shop').node as unknown as StubNode).textContent;
  beforeEach(() => { stubDocument(); });
  it('has carts, parts and what a crew can use, once there are races', () => {
    expect(goodsFor(true).filter((g) => g.slot === 'weapon').map((g) => g.kind)).toEqual(['pole', 'axe', 'net']);
    const shop = page(start()); for (const { slot, kind } of goodsFor(true)) expect(shop).toContain((KIND_TEXT[slot] as Record<string, { name: string }>)[kind]!.name);
    // Swords are for fighting on foot, which is on the tour as well.
    expect(shop).toContain('Sword'); expect(no(buyThing({ ...start(), house: { ...start().house, crowns: 0 } }, 'weapon', 'sword'))).toMatch(/more than you have/);
  });
  it('has none of it until then, and nor has anybody else', () => {
    races(false); let g = start(); expect(page(g)).not.toContain('Carts'); expect(no(buyThing(g, 'cart', 'war'))).toBe('Nobody sells those yet');
    for (let i = 0; i < 12; i++) g = nextWeek(g);
    expect(rivalsOf(g).flatMap((h) => g.houses.books[h.house]!.gear.armoury.things).filter((t) => (FOR_RACES as readonly string[]).includes(t.slot))).toEqual([]);
  });
});

describe('the rival houses', () => {
  const stuff = (g: Game, house: string): string[] => g.houses.books[house as 'emerald']!.gear.armoury.things.filter((t) => ['cart', 'part', 'weapon'].includes(t.slot)).map((t) => t.kind);
  const later = (seed: number, weeks: number): Game => { let g = signedForGood(newGame({ seed, name: 'Test', colours: 'emerald' })); while (turnOf(g.house) < weeks) g = nextWeek(g); return g; };
  it('each have the cart they like by their second season, bought out of their own purse', () => {
    for (const seed of [11, 12, 13, 14, 15, 16]) { const g = later(seed, 13); for (const h of rivalsOf(g)) { const has = stuff(g, h.house), likes = h.style === 'moon' ? null : USUAL[h.style]; if (likes) expect(has, `${h.style} ${seed}`).toContain(likes.cart.kind); else expect(has.length).toBeGreaterThan(0); } }
  }, 60_000);
  it('turn up in what they own, and in something worse once it is wrecked, until they buy another', () => {
    let g = later(11, 13); const h = rivalsOf(g).find((o) => o.style === 'blunt')!, crew = h.riders.slice(0, 2).map((r) => r.id), ids = (): string[] => g.houses.books[h.house]!.gear.armoury.things.map((t) => t.id);
    const now = (): ReturnType<typeof rivalChariot> => rivalChariot(g, h, crew, offer(g)), first = now(); expect(first).toEqual(now()); expect(first.cart).toMatchObject({ kind: 'war' }); for (const x of [first.cart, first.part, first.weapon, ...first.horses]) if (x?.id) expect(ids()).toContain(x.id);
    const last: Cart = { ...ended(stable(), { hull: 0, out: 3 }), who: { id: h.house, driver: who(crew[0]!), behind: who(crew[1]!), build: first } }, purse = g.houses.books[h.house]!.purse;
    g = rivalRaced(g, h.house, last, offer(g)); expect(g.houses.books[h.house]!.purse).toBe(purse); const after = now(); expect(after.cart.id !== first.cart.id || after.cart.step !== first.cart.step).toBe(true);
    let g2 = g; for (let i = 0; i < 12 && !stuff(g2, h.house).includes('war'); i++) g2 = nextWeek(g2); expect(stuff(g2, h.house)).toContain('war');
    expect(CHECKS.houses!(json(saveOf(g2).sections.houses))).toBeNull();
  }, 60_000);
  it('copy yours, if it is Lord Grubb, once he has seen it', () => {
    let g = later(11, 8); const h = rivalsOf(g).find((o) => o.style === 'hedge')!, yours = { ...USUAL.noon, cart: { kind: 'light' as const, step: 2 as const, id: 'thing-9' } }, build = rivalChariot(g, h, [], offer(g));
    g = rivalRaced(g, h.house, { ...ended(stable(), {}), who: { id: h.house, driver: who('x'), behind: who('y'), build } }, offer(g), yours);
    expect(g.houses.books[h.house]!.gear.track!.cart).toEqual({ kind: 'light' }); for (let i = 0; i < 14; i++) g = nextWeek(g); expect(stuff(g, h.house)).toContain('light');
  }, 60_000);
});
