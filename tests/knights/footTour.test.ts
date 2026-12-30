// One against one on foot as an event of the tour: the day itself, what they fight with, what it costs and what everybody knows beforehand. How
// a fight goes is in pairs.test.ts and soloBots.ts.
import { describe, expect, it, vi } from 'vitest';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { add, isForFoot, type Kinds, type Step } from '../../src/knights/armoury';
import {
  buyThing, callIn, chances, choicesFor, dressPlaces, enterCompetition, finish, footHabit, gameFrom, getReady, isOver, leaveThemToIt, newGame, nextUp, nextWeek, othersAt, putOn, rivalsOf, saveOf, stageNow, toMine, unready, type Asked, type Desk, type Game,
} from '../../src/knights/game';
import { comesIn, fightFoot, FOOT_HABITS, OLD_FOOT, SOLO_CALLS, soloCall, STANCES, told, type FootDay } from '../../src/knights/pairs';
import { currentFoot, enter, housePoints, nextJoust, placings, playCall, rideOut, rideWithout, outlook, PRACTISING, rivalHouses, settle, skipToMine, stageDraw, stageOffers, TOUR, type Competition, type Entrant, type Offer, type RivalHouse } from '../../src/knights/tourney';
import { fightingTalk, newLedger } from '../../src/knights/rivals';
import { faceToFace } from '../../src/knights/ui/foot';
import { readyPage } from '../../src/knights/ui/ready';
import { open as entryPage } from '../../src/knights/ui/screens/entry';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), coin: () => new StubNode('i'), dressed: (n: unknown) => n, crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => { const c = new StubNode('canvas') as StubNode & { cloneNode?: unknown; getContext?: unknown }; c.cloneNode = () => { const d = new StubNode('canvas') as typeof c; d.getContext = () => ({ drawImage: () => {} }) as never; return d; }; return c; } }));

const YOU = HOUSE_IDS[0]!, seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const offerFor = (seed: number): Offer => stageOffers(seed, 2, 4, HOUSE_IDS[1]!, ['foot', 'lists'])[0]!;
const mine = (stat = 50): Entrant => ({ id: 'a', name: 'Knight a', house: YOU, order: 'Squire', stats: { strength: stat, speed: stat, defense: stat, melee: stat, piety: stat, archery: stat } });
const rivals = (seed: number) => rivalHouses(seed, 2, YOU);
function start(seed: number, stat?: number): Competition { const e = enter(offerFor(seed), { house: YOU, crowns: 0, renown: 0 }, [mine(stat)], rivals(seed)); if (!e.ok) throw new Error(e.message); return e.competition; }
const saved = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('a day on foot', () => {
  it('is one from each house, three rounds, and the same points as a joust, with or without you', () => {
    for (const seed of seeds) {
      const c = start(seed), over = rideOut(c); expect(new Set(c.entrants.map((e) => e.house)).size).toBe(8); expect(over.bouts).toHaveLength(7);
      for (const day of [over, rideWithout(offerFor(seed), rivals(seed), YOU)!]) expect(Object.values(housePoints(day, placings(day))).sort((a, b) => b! - a!)).toEqual([10, 7, 4, 4, 1, 1, 1, 1]);
    }
  });
  it('is the same day wherever you close the game', () => {
    for (const seed of seeds.slice(0, 20)) {
      let a = skipToMine(start(seed, 70)), b = skipToMine(saved(start(seed, 70)));
      for (let i = 0; !isOver(a); i++) { const call = SOLO_CALLS[i % SOLO_CALLS.length]!; a = skipToMine(playCall(a, call).competition); b = skipToMine(saved(playCall(saved(b), call).competition)); }
      expect(b).toEqual(a); expect(settle(b)).toEqual(settle(a));
    }
  });
  it('is over in one call, and nobody told to yield is carried off', () => {
    let yields = 0;
    for (const seed of seeds) {
      const c = skipToMine(start(seed, 30)), { competition } = playCall(c, soloCall('rush', true)), last = competition.bouts[c.bouts.length]!;
      expect(last.left === 'a' || last.right === 'a').toBe(true); expect(last.fallen === 'a' && last.winner === 'a').toBe(false); if (last.by === 'yield' && last.winner !== 'a') { yields++; expect(last.fallen).toBeNull(); }
    }
    expect(yields).toBeGreaterThan(5);
  });
  it('carries half of what hurt into the next fight, and less with a healer', () => {
    const left = (camp: readonly ('horse' | 'healer')[]): number => seeds.reduce((n, seed) => { const c = skipToMine(playCall(skipToMine({ ...start(seed, 85), camp }), soloCall('wait', false)).competition), day = currentFoot(c); return n + (day?.left.hurt ?? 0); }, 0);
    expect(left(['horse'])).toBeGreaterThan(left(['healer'])); expect(left(['healer'])).toBeGreaterThanOrEqual(0);
    const hurt = seeds.map((seed) => currentFoot(skipToMine(playCall(skipToMine({ ...start(seed, 85), camp: ['horse'] }), soloCall('wait', false)).competition))).find((d) => d?.left.hurt);
    const { left: at } = comesIn(hurt!); expect(at.health).toBe(at.full - hurt!.left.hurt!); expect(at.health).toBeGreaterThan(0);
  });
  it('takes all six ways of being told, and tells them apart', () => {
    expect(SOLO_CALLS).toHaveLength(6); for (const s of STANCES) for (const y of [true, false]) expect(told(soloCall(s, y))).toEqual({ stance: s, yields: y });
  });
  it('has rivals who mostly fight the way their lord taught them, and beat it by the right answer', () => {
    const day = (seed: number, style: 'blunt' | 'hedge'): FootDay => ({ seed, left: mine(), right: { ...mine(), id: 'b', name: 'B', style, foot: OLD_FOOT }, fight: null, call: null });
    const habit = seeds.filter((seed) => fightFoot(day(seed, 'blunt'), 'wait.on').fight!.orders.right.stance === FOOT_HABITS.blunt!.stance).length; expect(habit).toBeGreaterThan(24);
    const many = Array.from({ length: 600 }, (_, i) => i), won = (call: (typeof SOLO_CALLS)[number]): number => many.filter((seed) => fightFoot(day(seed, 'blunt'), call).fight!.verdict!.winner === 'left').length;
    expect(won('wait.on')).toBeGreaterThan(won('wear.on') + 30);
  });
});

/** Somebody some points better, or worse, at everything. */
const by = (e: Entrant, points: number): Entrant => ({ ...e, stats: Object.fromEntries(Object.entries(e.stats).map(([s, n]) => [s, Math.min(99, n + points)])) as unknown as Entrant['stats'] });
/** The same day with nobody having practised. */
const unpractised = (c: Competition): Competition => ({ ...c, entrants: c.entrants.map((e) => (c.mine.includes(e.id) ? e : by(e, -TOUR.practised))) });

describe('the other houses practise', () => {
  it('and everybody they send is as much better as everybody else they send, but nobody of yours is, and no locals', () => {
    let seen = 0, locals = 0;
    for (const seed of seeds) {
      const houses = rivals(seed), all = houses.flatMap((h) => h.riders);
      for (const e of start(seed).entrants) { const born = all.find((r) => r.id === e.id); if (born) { seen++; expect(e.stats).toEqual(by(born as unknown as Entrant, TOUR.practised).stats); } }
      expect(start(seed).entrants.find((e) => e.id === 'a')!.stats).toEqual(mine().stats);
      // A house that left its weapons at home doesn't fight, so somebody local does, on no practice at all.
      const without = houses.map((h, i): RivalHouse => (i ? h : { ...h, brought: [] })), names = new Set(all.map((r) => r.id)), drawn = stageDraw(offerFor(seed), [mine()], without, YOU);
      for (const e of drawn.filter((x) => x.id !== 'a' && !names.has(x.id))) { locals++; expect((e.stats.strength + e.stats.melee + e.stats.defense + e.stats.speed) / 4).toBeLessThan(TOUR.local + TOUR.practised); }
    }
    expect(seen).toBeGreaterThan(200); expect(locals).toBeGreaterThan(0);
  });
  it('for this and not for anything else on foot', () => {
    for (const seed of seeds.slice(0, 10)) for (const sport of ['beasts', 'melee'] as const) {
      const houses = rivals(seed), all = houses.flatMap((h) => h.riders), o = { ...offerFor(seed), competition: sport };
      for (const e of stageDraw(o, [], houses, YOU)) { const born = all.find((r) => r.id === e.id); if (born) expect(e.stats).toEqual(born.stats); }
    }
  });
  it('and the odds you are shown have it in them', () => {
    const { g, offer } = there(), shown = chances(g, offer, ['torra'], 400)!, entered = enterCompetition(g, offer.id, ['torra']); if (!entered.ok) throw new Error(entered.message);
    const day = entered.game.competitions.running!; expect(outlook(unpractised(day), 400).points).toBeGreaterThan(outlook(day, 400).points + 0.5); expect(shown.points).toBeLessThan(outlook(unpractised(day), 400).points);
  });
  it('and the page says by how much before you choose who goes, from the number the day uses', () => {
    stubDocument(); const { g, offer } = there(), desk = { game: () => g, set: () => {}, keep: () => {}, go: () => {}, say: () => {}, tell: () => {} } as unknown as Desk<Game>, page = entryPage(desk, offer.id);
    expect(PRACTISING(TOUR.practised)).toContain(`${TOUR.practised} points better`); expect((page.node as unknown as StubNode).textContent).toContain(PRACTISING(TOUR.practised)); page.close?.();
  });
  it('but a day begun before they did is finished against the people it began with', () => {
    let later = 0;
    for (const id of ['torra', 'cael', 'pip', 'aldous']) {
      const { g, offer } = there(), entered = enterCompetition(g, offer.id, [id]); if (!entered.ok) continue;
      const old = unpractised(entered.game.competitions.running!), stats = new Map(old.entrants.map((e) => [e.id, e.stats]));
      let back = gameFrom(saved(saveOf({ ...entered.game, competitions: { ...entered.game.competitions, running: old } }).sections))!; expect(back.competitions.running).toEqual(saved(old));
      for (back = toMine(back); !isOver(back.competitions.running!); back = toMine(callIn(back, soloCall('wait', false)).game)) {
        const them = currentFoot(back.competitions.running!)!.right, met = back.competitions.running!.entrants.find((e) => e.id === them.id)!;
        if (!met.after) expect(them.stats).toEqual(saved(stats.get(them.id))); later++; back = gameFrom(saved(saveOf(back).sections))!;
      }
      expect(finish(back).game.competitions.running).toBeNull();
    }
    expect(later).toBeGreaterThan(3);
  });
});

/** At a stage of the second season with this on, before it starts. */
const there = ((): (() => { g: Game; offer: Offer }) => {
  let kept: Game | undefined;
  return () => {
    for (let g = signedForGood(newGame({ seed: 5, name: 'Brackenford', colours: 'lastlight-teal' })); !kept; g = nextWeek({ ...g, house: { ...g.house, crowns: 3000 } })) if (g.house.season > 1 && stageNow(g)?.events.some((o) => o.competition === 'foot')) kept = readyFor(g, 'foot');
    return { g: kept, offer: nextUp(kept)! };
  };
})();
function give<S extends 'weapon' | 'armour'>(g: Game, slot: S, kind: Kinds[S], step: Step = 0): [Game, string] { const { armoury, thing } = add(g.armoury, { slot, kind, step }); return [{ ...g, armoury }, thing.id]; }
const into = (g: Game, offer: Offer, id: string, asked?: Asked): Game => { const d = enterCompetition(g, offer.id, [id], asked); if (!d.ok) throw new Error(d.message); return toMine(d.game); };

describe('what they fight with', () => {
  it('is a weapon and some armour, and the old ones for a house with nothing', () => {
    const { g, offer } = there(), poor: Game = { ...g, armoury: { ...g.armoury, things: g.armoury.things.filter((t) => t.slot === 'horse') }, house: { ...g.house, crowns: 0 } };
    expect(dressPlaces(poor, offer)).toEqual(['weapon', 'armour']);
    for (const place of ['weapon', 'armour'] as const) { const all = choicesFor(poor, offer, ['torra'], {}, 'torra', place); expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ chosen: true, why: null }); expect(all[0]!.name).toMatch(/^Old /); }
    const c = into(poor, offer, 'torra').competitions.running!; expect(c.entrants.find((e) => e.id === 'torra')!.foot).toEqual(OLD_FOOT);
  });
  it('leaves poles and nets for the chariots, and everything else on its peg', () => {
    let { g, offer } = there(), axe = '', plate = ''; [g] = give(g, 'weapon', 'pole'); [g, axe] = give(g, 'weapon', 'axe', 1); [g, plate] = give(g, 'armour', 'plate');
    const was = g.armoury.wearing.torra; expect(choicesFor(g, offer, ['torra'], {}, 'torra', 'weapon').map((c) => c.kind)).not.toContain('pole');
    let asked: Asked = {}; for (const place of ['weapon', 'armour'] as const) asked = putOn(g, offer, ['torra'], asked, 'torra', place, choicesFor(g, offer, ['torra'], asked, 'torra', place).find((c) => c.id === axe || c.id === plate)!);
    expect(unready(g, offer, ['torra'], asked, 'torra')).toEqual({});
    const day = into(g, offer, 'torra', asked), e = day.competitions.running!.entrants.find((x) => x.id === 'torra')!; expect(e.foot).toMatchObject({ weapon: { kind: 'axe', step: 1 }, armour: { kind: 'plate' } });
    expect(day.armoury.wearing.torra?.horse).toBe(was?.horse); expect(day.armoury.things.filter((t) => t.slot === 'horse' && t.used === g.house.week)).toHaveLength(0);
    expect(day.armoury.wearing.torra).toMatchObject({ weapon: axe, armour: plate });
  });
  it('comes home needing the smith if they went down, and is never lost', () => {
    const { g, offer } = there(); let broke = 0;
    for (let n = 0; n < 12; n++) {
      let [h, mace] = give(g, 'weapon', 'mace'); const o: Offer = { ...offer, seed: offer.seed + n }; h = { ...h, competitions: { ...h.competitions, calendar: h.competitions.calendar.map((x) => (x.id === offer.id ? o : x)) } };
      let day = into(h, o, 'torra', { torra: { weapon: mace } }); while (!isOver(day.competitions.running!)) day = leaveThemToIt(day);
      const fell = day.competitions.running!.bouts.some((b) => b.fallen === 'torra'), { game, bill } = finish(day), t = game.armoury.things.find((x) => x.id === mace)!;
      expect(t).toBeDefined(); expect((t.mend ?? 0) > 0).toBe(fell); expect(bill.some((b) => b.what === 'trodden')).toBe(fell); if (fell) broke++;
    }
    expect(broke).toBeGreaterThan(0);
  });
  it('is picked by the squire only when it has been made better', () => {
    let { g, offer } = there(), fine = ''; [g] = give(g, 'weapon', 'axe'); g = { ...g, armoury: { ...g.armoury, things: g.armoury.things.filter((t) => t.slot !== 'armour') } }; expect(getReady(g, offer, ['torra'])).toEqual({});
    [g, fine] = give(g, 'weapon', 'spear', 1); expect(getReady(g, offer, ['torra']).torra).toMatchObject({ weapon: fine });
  });
  it('is on sale to you and bought by the rivals, who bring it', () => {
    const { g, offer } = there(); expect(buyThing({ ...g, house: { ...g.house, crowns: 500 } }, 'weapon', 'mace').ok).toBe(true);
    const owned = rivalsOf(g).flatMap((h) => g.houses.books[h.house]!.gear.armoury.things).filter(isForFoot); expect(owned.length).toBeGreaterThan(2);
    const kinds = new Set(into(g, offer, 'torra').competitions.running!.entrants.filter((e) => e.id !== 'torra').map((e) => e.foot!.weapon.kind)); expect(kinds.size).toBeGreaterThan(1);
  });
});

describe('what you know', () => {
  it('gives odds that change with the weapon, from what a house usually brings and not what it will', () => {
    const { g, offer } = there(), others = othersAt(g, offer, ['torra']); expect(others).toHaveLength(7); expect(others.filter((r) => footHabit(g, r.id)).length).toBeGreaterThan(3);
    const better = (step: Step): number => { const [h, id] = give(g, 'weapon', 'sword', step); return chances(h, offer, ['torra'], 200, { torra: { weapon: id } })!.points; }; expect(better(2)).toBeGreaterThan(better(0));
  });
  it('opens, saved halfway through a day, exactly where it was', () => {
    const { g, offer } = there(); let day = into(g, offer, 'torra'); if (!isOver(day.competitions.running!)) day = toMine(callIn(day, soloCall('wait', false)).game);
    const back = gameFrom(saved(saveOf(day).sections))!; expect(back.competitions.running).toEqual(saved(day.competitions.running));
  });
  it('says on the page what each choice does, and what the other one is like', () => {
    stubDocument(); const { g, offer } = there(); let day: Game | undefined;
    for (const k of ['torra', 'cael']) { const d = into(g, offer, k); if (nextJoust(d.competitions.running!)?.yours) { day = d; break; } }
    let now = { stance: 'wait' as const, yields: false } as { stance: (typeof STANCES)[number]; yields: boolean };
    const page = faceToFace(day!, day!.competitions.running!, now, (t) => { now = t; }) as unknown as StubNode; expect(page.textContent).toContain('Go at them'); expect(page.textContent).toContain('Beats somebody rushing in');
    expect(page.textContent).toContain(currentFoot(day!.competitions.running!)!.right.name);
  });
  it('says nothing about how anybody rides, even to somebody who used to be yours', () => {
    const { offer } = there(), them = { id: 'x', name: 'Xan', style: 'blunt' as const, former: { how: 'walked' as const, first: true as const, knows: { call: 'high' as const, times: 6, of: 8 } } }, ledger = newLedger(offer.season);
    const talk = fightingTalk(ledger, offer, them, () => null)!; expect(talk.riding).toBeNull(); expect(talk.former!.about).toMatch(/no help/); expect(talk.former!.tells).toBe('');
  });
  it('gets them ready with a weapon and armour, and says who likes what', () => {
    stubDocument(); const { g, offer } = there(), desk = { game: () => g, go: () => {}, say: () => {} } as unknown as Desk<Game>;
    const page = readyPage({ desk, offer, ids: ['torra'], others: othersAt(g, offer, ['torra']), asked: {}, onAsked: () => {}, onBack: () => {}, onRide: () => {} }) as unknown as StubNode;
    for (const words of ['Weapon', 'Armour', 'March out', 'likes these']) expect(page.textContent).toContain(words); for (const words of ['Saddle', 'Lances']) expect(page.textContent).not.toContain(words);
  });
});
