// The beast pen as an event of the tour: the day itself, what is known beforehand, what it costs, and the pages. How a fight goes is in
// beasts.test.ts, and how a day of them is ranked in beastsDay.test.ts.
import { describe, expect, it, vi } from 'vitest';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { add, type Kinds, type Step } from '../../src/knights/armoury';
import { BEAST_KINDS, BEASTS_TUNING, beastName, huntOf } from '../../src/knights/beasts';
import { callIn, chances, choicesFor, dressPlaces, enterCompetition, finish, gameFrom, isOver, leaveThemToIt, newGame, nextUp, nextWeek, othersAt, saveOf, stageNow, toMine, type Asked, type Desk, type Game } from '../../src/knights/game';
import { BEAST_CALLS, beastAt, beastCall, currentPen, enter, fierceIn, housePoints, penToll, placings, planOf, playCall, rideOut, rideWithout, rivalHouses, settle, stageOffers, tourCalendar, type Competition, type Entrant, type Offer } from '../../src/knights/tourney';
import { atTheGate, fightOf, foughtBeast, penBoard } from '../../src/knights/ui/beasts';
import { readyPage } from '../../src/knights/ui/ready';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => { const c = new StubNode('canvas') as StubNode & { cloneNode?: unknown; getContext?: unknown }; c.cloneNode = () => { const d = new StubNode('canvas') as typeof c; d.getContext = () => ({ drawImage: () => {} }) as never; return d; }; return c; } }));

const YOU = HOUSE_IDS[0]!, seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const offerFor = (seed: number, season = 2): Offer => stageOffers(seed, season, 4, HOUSE_IDS[1]!, ['beasts', 'lists'])[0]!;
const mine = (stat = 50): Entrant => ({ id: 'a', name: 'Knight a', house: YOU, order: 'Squire', stats: { strength: stat, speed: stat, defense: stat, melee: stat, piety: stat, archery: stat } });
const rivals = (seed: number) => rivalHouses(seed, 2, YOU);
function start(seed: number, stat?: number): Competition { const e = enter(offerFor(seed), { house: YOU, crowns: 0, renown: 0 }, [mine(stat)], rivals(seed)); if (!e.ok) throw new Error(e.message); return e.competition; }
const saved = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('a day at the pen', () => {
  it('is one from each house against the same beast, for the points of a ranked event, with or without you', () => {
    for (const seed of seeds) {
      const over = rideOut(start(seed)); expect(new Set(over.entrants.map((e) => e.house)).size).toBe(8); expect(over.bouts).toHaveLength(0);
      for (const day of [over, rideWithout(offerFor(seed), rivals(seed), YOU)!]) expect(Object.values(housePoints(day, placings(day))).sort((a, b) => b! - a!)).toEqual([10, 7, 5, 3, 2, 1, 1, 0]);
    }
  });
  it('is over in one call, and the same day wherever you close the game', () => {
    seeds.forEach((seed, i) => {
      const call = BEAST_CALLS[i % BEAST_CALLS.length]!, a = playCall(start(seed), call).competition, b = saved(playCall(saved(start(seed)), call).competition);
      expect(isOver(a)).toBe(true); expect(b).toEqual(saved(a)); expect(settle(b)).toEqual(settle(a)); expect(currentPen(a)!.places!.find((p) => p.id === 'a')!.plan).toEqual(planOf(call));
    });
    expect(BEAST_CALLS).toHaveLength(9); for (const c of BEAST_CALLS) expect(beastCall(planOf(c))).toBe(c);
  });
  it('changes nobody else’s fight, whatever yours is told', () => {
    const others = (call: (typeof BEAST_CALLS)[number]) => currentPen(playCall(start(3), call).competition)!.places!.filter((p) => p.id !== 'a').map(({ place: _, ...p }) => p);
    expect(others('at.meat')).toEqual(others('stand.net'));
  });
  it('shows the very fight that was scored', () => {
    for (const seed of seeds) for (const p of currentPen(rideOut(start(seed)))!.places!) {
      const c = rideOut(start(seed)), f = fightOf(c, p.id)!; expect([f.verdict!.won, f.health / f.full, f.rounds.length, f.verdict!.by === 'mauled']).toEqual([p.won, p.left, p.rounds, p.mauled]); break;
    }
    expect(fightOf(start(1), 'a')).toBeNull(); expect(huntOf).toBeTypeOf('function');
  });
  it('only hurts somebody who was mauled, now and then, and for a week', () => {
    let mauled = 0, hurt = 0;
    for (let seed = 1; seed <= 150; seed++) { const c = rideOut(start(seed, 40)), r = settle(c), bad = penToll(currentPen(c)).trodden.includes('a'); if (bad) mauled++; if (r.hurts.length) { hurt++; expect(bad).toBe(true); expect(r.hurts[0]!.weeks).toBeLessThanOrEqual(2); } }
    expect(hurt).toBeGreaterThan(mauled * 0.15); expect(hurt).toBeLessThan(mauled * 0.6);
  });
});

describe('what is behind the gate', () => {
  it('is on the calendar, the same all season, and any of them can turn up', () => {
    const all = seeds.map((s) => offerFor(s)); expect(new Set(all.map((o) => o.beast!.kind)).size).toBe(BEAST_KINDS.length); expect(new Set(all.map((o) => o.beast!.mood)).size).toBe(4);
    // Other dice for a guess at the odds must not bring another beast.
    for (const o of all) expect(beastAt({ ...o, seed: o.seed + 1 })).toEqual(beastAt(o));
  });
  it('gets fiercer every season, up to a point', () => {
    const f = Array.from({ length: 30 }, (_, i) => fierceIn(i + 1)); expect(f[1]).toBe(BEASTS_TUNING.fierce.from); expect(f).toEqual([...f].sort((a, b) => a - b)); expect(f[29]).toBe(BEASTS_TUNING.fierce.most);
  });
  it('stays out of a first season, and turns up at two of the hosts’ after that', () => {
    const tour = { yours: YOU, rivals: rivals(1) }, held = (season: number): number => tourCalendar(9, season, tour).filter((o) => o.competition === 'beasts').length;
    expect(held(1)).toBe(0); for (const s of [2, 3, 7]) expect(held(s)).toBe(2);
  });
});

/** At a stage of the second season with this on, before it starts. */
const there = ((): (() => { g: Game; offer: Offer }) => {
  let kept: Game | undefined;
  return () => {
    for (let g = signedForGood(newGame({ seed: 5, name: 'Brackenford', colours: 'lastlight-teal' })); !kept; g = nextWeek({ ...g, house: { ...g.house, crowns: 3000 } })) if (g.house.season > 1 && stageNow(g)?.events.some((o) => o.competition === 'beasts')) kept = readyFor(g, 'beasts');
    return { g: kept, offer: nextUp(kept)! };
  };
})();
function give<S extends 'weapon' | 'armour'>(g: Game, slot: S, kind: Kinds[S], step: Step = 0): [Game, string] { const { armoury, thing } = add(g.armoury, { slot, kind, step }); return [{ ...g, armoury }, thing.id]; }
const into = (g: Game, offer: Offer, id: string, asked?: Asked): Game => { const d = enterCompetition(g, offer.id, [id], asked); if (!d.ok) throw new Error(d.message); return toMine(d.game); };

describe('in the house game', () => {
  it('is dressed for like any fight on foot, and says what each thing does to this beast', () => {
    let { g, offer } = there(); [g] = give(g, 'weapon', 'axe'); expect(dressPlaces(g, offer)).toEqual(['weapon', 'armour']);
    const weapons = choicesFor(g, offer, ['torra'], {}, 'torra', 'weapon'); expect(weapons.find((c) => c.kind === 'axe')!.about).toContain('Lands less often'); expect(chances(g, offer, ['torra'], 40)!.points).toBeGreaterThan(0);
  });
  it('needs the smith after a mauling, yours and theirs, and nothing is lost', () => {
    const { g, offer } = there(); let broke = 0;
    for (let n = 0; n < 10; n++) {
      let [h, mace] = give(g, 'weapon', 'mace'); const o: Offer = { ...offer, seed: offer.seed + n }; h = { ...h, competitions: { ...h.competitions, calendar: h.competitions.calendar.map((x) => (x.id === offer.id ? o : x)) } };
      const day = leaveThemToIt(into(h, o, 'torra', { torra: { weapon: mace } })), c = day.competitions.running!; expect(isOver(c)).toBe(true);
      const bad = penToll(currentPen(c)).trodden.includes('torra'), { game, bill } = finish(day), t = game.armoury.things.find((x) => x.id === mace)!;
      expect((t.mend ?? 0) > 0).toBe(bad); expect(bill.some((b) => b.what === 'trodden')).toBe(bad); if (bad) broke++;
      // Theirs went out and came back too, each to its own house.
      const out = c.entrants.flatMap((e) => (e.id === 'torra' ? [] : [e.foot!.weapon.id, e.foot!.armour.id].flatMap((id) => game.houses.books[e.house]?.gear.armoury.things.filter((x) => x.id === id) ?? []))); expect(out.length).toBeGreaterThan(0); for (const x of out) expect(x.used).toBeDefined();
    }
    expect(broke).toBeGreaterThan(0);
  });
  it('opens, saved before or after the gate, exactly where it was', () => {
    const { g, offer } = there(), before = into(g, offer, 'torra'), after = callIn(before, 'move.torch').game;
    for (const day of [before, after]) expect(gameFrom(saved(saveOf(day).sections))!.competitions.running).toEqual(saved(day.competitions.running));
  });
  it('says on the page what is in there and what each choice does, and afterwards how everybody got on', () => {
    stubDocument(); const { g, offer } = there(), day = into(g, offer, 'torra'); let now = planOf('stand.net');
    const page = atTheGate(day, day.competitions.running!, now, (t) => { now = t; }) as unknown as StubNode; for (const words of [beastName(beastAt(offer)), 'Keep moving', 'Raw meat', 'Works ', 'Torra']) expect(page.textContent).toContain(words);
    const c = callIn(day, beastCall(now)).game.competitions.running!, told = penBoard(c) as unknown as StubNode; for (const e of c.entrants) expect(told.textContent).toContain(e.name);
    expect(told.textContent).toContain('Stand firm, with a net'); expect(foughtBeast(c, 'torra')).toBeTruthy();
    const desk = { game: () => g, go: () => {}, say: () => {} } as unknown as Desk<Game>, ready = readyPage({ desk, offer, ids: ['torra'], others: othersAt(g, offer, ['torra']), asked: {}, onAsked: () => {}, onBack: () => {}, onRide: () => {} }) as unknown as StubNode;
    for (const words of ['Behind the gate', beastName(beastAt(offer)), 'March out']) expect(ready.textContent).toContain(words); expect(ready.textContent).not.toContain('usually bring');
  });
});
