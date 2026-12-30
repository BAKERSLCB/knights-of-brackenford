// Pairs as an event of the tour: the day itself, what two of yours take and are told, and what they think of each other afterwards. How a fight
// goes is in pairs.test.ts and pairsBots.ts.
import { describe, expect, it, vi } from 'vitest';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { add } from '../../src/knights/armoury';
import { afterRace, feelingBetween, type Bonded } from '../../src/knights/bonds';
import { callIn, choicesFor, enterCompetition, finish, gameFrom, getReady, isOver, leaveThemToIt, newGame, nextUp, nextWeek, othersAt, pairHabit, putOn, saveOf, stageNow, toMine, whyLoyal, type Asked, type Game } from '../../src/knights/game';
import { knightIn } from '../../src/knights/house';
import { rememberPair } from '../../src/knights/game/memory';
import { ANSWER_TO, fightDay, OLD_FOOT, PAIR_CALLS, PAIR_HABITS, pairCall, pairsComeIn, theirCall, type PairsDay } from '../../src/knights/pairs';
import { branch } from '../../src/knights/people/roll';
import { currentPairs, enter, housePoints, nextTie, placings, playCall, rideOut, rideWithout, rivalHouses, settle, skipToMine, stageOffers, tourCalendar, type Competition, type Entrant, type Offer } from '../../src/knights/tourney';
import { foughtAsPair, pairToPair } from '../../src/knights/ui/foot';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));

const YOU = HOUSE_IDS[0]!, seeds = Array.from({ length: 40 }, (_, i) => i + 1);
const offerFor = (seed: number): Offer => stageOffers(seed, 2, 4, HOUSE_IDS[1]!, ['pairs', 'lists'])[0]!;
const mine = (stat = 50, id = 'a'): Entrant => ({ id, name: `Knight ${id}`, house: YOU, order: 'Squire', stats: { strength: stat, speed: stat, defense: stat, melee: stat, piety: stat, archery: stat } });
const rivals = (seed: number) => rivalHouses(seed, 2, YOU);
function start(seed: number, stat?: number): Competition { const e = enter(offerFor(seed), { house: YOU, crowns: 0, renown: 0 }, [mine(stat), mine(stat, 'b')], rivals(seed)); if (!e.ok) throw new Error(e.message); return e.competition; }
const saved = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('a day of pairs', () => {
  it('is two from each house, three rounds, and the points of a knockout, with or without you', () => {
    for (const seed of seeds) {
      const c = start(seed), over = rideOut(c); expect(c.entrants).toHaveLength(16); expect(new Set(c.entrants.map((e) => e.house)).size).toBe(8); expect(over.ties).toHaveLength(7);
      for (const day of [over, rideWithout(offerFor(seed), rivals(seed), YOU)!]) expect(Object.values(housePoints(day, placings(day))).sort((a, b) => b! - a!)).toEqual([10, 7, 4, 4, 1, 1, 1, 1]);
      expect(settle(over).finishes).toHaveLength(2);
    }
  });
  it('takes one, or three, of yours for an answer: no', () => {
    const who = { house: YOU, crowns: 0, renown: 0 }; for (const ids of [['a'], ['a', 'b', 'c']]) expect(enter(offerFor(1), who, ids.map((id) => mine(50, id)), rivals(1)).ok).toBe(false);
  });
  it('is the same day wherever you close the game, with other orders each round', () => {
    for (const seed of seeds.slice(0, 20)) {
      let a = skipToMine(start(seed, 75)), b = skipToMine(saved(start(seed, 75)));
      for (let i = 0; !isOver(a); i++) { const call = PAIR_CALLS[(seed + i) % PAIR_CALLS.length]!; a = skipToMine(playCall(a, call).competition); b = skipToMine(saved(playCall(saved(b), call).competition)); }
      expect(b).toEqual(a); expect(settle(b)).toEqual(settle(a));
    }
  });
  it('leaves everybody sore for the next one, and yours less so with a healer', () => {
    const sore = (camp: readonly ('horse' | 'healer')[]): number => seeds.reduce((n, seed) => { const day = currentPairs(skipToMine(playCall(skipToMine({ ...start(seed, 85), camp }), 'each.fetch').competition)); return n + (day?.left.team.reduce((s, m) => s + (m.hurt ?? 0), 0) ?? 0); }, 0);
    expect(sore(['horse'])).toBeGreaterThan(sore(['healer']));
    const day = seeds.map((seed) => currentPairs(skipToMine(playCall(skipToMine({ ...start(seed, 85), camp: ['horse'] }), 'each.fetch').competition))).find((d) => d?.left.team.some((m) => m.hurt))!, who = day.left.team.find((m) => m.hurt)!, at = pairsComeIn(day)[who.id]!;
    expect(at.health).toBe(Math.max(1, at.full - who.hurt!));
  });
  it('has houses that mostly fight the way they were taught, and lose to whatever beats it', () => {
    const side = (ids: string[], style?: 'blunt'): PairsDay['left'] => ({ team: ids.map((id) => ({ ...mine(50, id), foot: OLD_FOOT, ...(style ? { style } : {}) })) }), day = (seed: number): PairsDay => ({ seed, left: side(['a', 'b']), right: side(['c', 'd'], 'blunt'), fight: null, call: null });
    const { way, down } = PAIR_HABITS.blunt!; expect(seeds.filter((s) => theirCall(day(s)) === pairCall(way, down)).length).toBeGreaterThan(22);
    const won = (call: (typeof PAIR_CALLS)[number]): number => Array.from({ length: 600 }, (_, s) => fightDay(day(s), call)).filter((d) => d.fight!.verdict!.winner === 'left').length;
    expect(won(pairCall(ANSWER_TO[way], 'fetch'))).toBeGreaterThan(won(pairCall(ANSWER_TO[ANSWER_TO[way]], 'fetch')) + 30);
  });
  it('is held once a season at a rival’s, and never in the first', () => {
    for (const seed of seeds) {
      const on = { yours: YOU, rivals: rivals(seed).map(({ house, style }) => ({ house, style: style! })) }; expect(tourCalendar(seed, 1, on).some((o) => o.competition === 'pairs')).toBe(false);
      expect(tourCalendar(seed, 2, on).filter((o) => o.competition === 'pairs')).toHaveLength(1);
    }
  });
});

const there = ((): (() => { g: Game; offer: Offer }) => {
  let kept: Game | undefined;
  return () => {
    for (let g = signedForGood(newGame({ seed: 5, name: 'Brackenford', colours: 'lastlight-teal' })); !kept; g = nextWeek({ ...g, house: { ...g.house, crowns: 3000 } })) if (g.house.season > 1 && stageNow(g)?.events.some((o) => o.competition === 'pairs')) kept = readyFor(g, 'pairs');
    return { g: kept, offer: nextUp(kept)! };
  };
})();
const TWO = ['torra', 'cael'];
const into = (g: Game, offer: Offer, asked?: Asked): Game => { const d = enterCompetition(g, offer.id, TWO, asked); if (!d.ok) throw new Error(d.message); return toMine(d.game); };

describe('two of yours', () => {
  it('can go with no crowns and nothing in the armoury', () => {
    const { g, offer } = there(), poor: Game = { ...g, armoury: { ...g.armoury, things: g.armoury.things.filter((t) => t.slot === 'horse') }, house: { ...g.house, crowns: 0 } }, c = into(poor, offer).competitions.running!;
    for (const id of TWO) expect(c.entrants.find((e) => e.id === id)!.foot).toEqual(OLD_FOOT);
  });
  it('can’t both have the one axe, whoever dresses them, and nor can two of theirs', () => {
    const { g: was, offer } = there(), { armoury, thing } = add({ ...was.armoury, things: was.armoury.things.filter((t) => t.slot !== 'weapon') }, { slot: 'weapon', kind: 'axe', step: 1 }), g = { ...was, armoury };
    const asked = putOn(g, offer, TWO, {}, 'torra', 'weapon', { slot: 'weapon', id: thing.id }), theirs = choicesFor(g, offer, TWO, asked, 'cael', 'weapon').find((c) => c.id === thing.id)!; expect(theirs.why).toMatch(/Torra has this one/); expect(theirs.about).toContain('Slow');
    const squire = getReady({ ...g, armoury: { ...g.armoury, wearing: {} } }, offer, TWO); expect(Object.values(squire).filter((w) => w.weapon === thing.id)).toHaveLength(1);
    const c = into(g, offer, asked).competitions.running!; expect(c.entrants.find((e) => e.id === 'torra')!.foot!.weapon.kind).toBe('axe'); expect(c.entrants.find((e) => e.id === 'cael')!.foot!.weapon.kind).toBe('sword');
    for (const slot of ['weapon', 'armour'] as const) { const ids = c.entrants.flatMap((e) => (e.foot![slot].id && !TWO.includes(e.id) ? [`${e.house} ${e.foot![slot].id}`] : [])); expect(new Set(ids).size).toBe(ids.length); }
    expect(othersAt(g, offer, TWO).some((r) => pairHabit(g, r.id))).toBe(true);
  });
  it('opens, saved halfway through the day, exactly where it was, and says what each order does', () => {
    stubDocument(); const { g, offer } = there(); let day = into(g, offer); const c = day.competitions.running!;
    if (nextTie(c)?.yours) { const page = pairToPair(day, c, { way: 'both', down: 'leave' }, () => {}) as unknown as StubNode; for (const words of ['Two on one', 'Go back for them', 'less loyal to you', 'six times in ten', currentPairs(c)!.right.team[1]!.name]) expect(page.textContent).toContain(words); }
    if (!isOver(c)) day = toMine(callIn(day, 'both.leave').game);
    expect(gameFrom(saved(saveOf(day).sections))!.competitions.running).toEqual(saved(day.competitions.running));
  });
  it('remember who went back for them and who was told not to, and “Why?” says so', () => {
    const { g, offer } = there(), seen = new Set<string>();
    for (let n = 0; n < 60 && seen.size < 2; n++) {
      const o: Offer = { ...offer, seed: offer.seed + n }, h: Game = { ...g, competitions: { ...g.competitions, calendar: g.competitions.calendar.map((x) => (x.id === offer.id ? o : x)) } };
      let day = into(h, o); const down = n % 2 ? 'leave' : 'fetch'; while (!isOver(day.competitions.running!)) day = nextTie(day.competitions.running!)?.yours ? toMine(callIn(day, `each.${down}`).game) : leaveThemToIt(day);
      const c = day.competitions.running!, aid = c.ties!.find((t) => t.aid)?.aid; if (!aid) continue;
      expect(aid.how).toBe(down === 'leave' ? 'left' : 'fetched'); seen.add(aid.how);
      const before = knightIn(day.house, aid.on)!.loyalty.now, after = rememberPair(day, c), k = knightIn(after.house, aid.on)!; if (aid.how === 'left') expect(k.loyalty.now).toBeLessThan(before); else expect(k.loyalty.now).toBeGreaterThan(before);
      expect(whyLoyal(after, k).some((r) => r.text.includes(aid.how === 'left' ? 'on the floor' : 'went back for'))).toBe(true); expect(foughtAsPair(c, aid.on)).toMatch(aid.how === 'left' ? /as told/ : /went back for them/);
      expect(settle(c).shared).toMatchObject({ how: aid.how }); expect(finish(day).game.memory.facts.some((f) => f.what === (aid.how === 'left' ? 'leftThere' : 'wentBack'))).toBe(true);
    }
    expect(seen.size).toBe(2);
  });
  it('come home friends, or not speaking, and old friends stay friends', () => {
    const two: Bonded[] = TWO.map((id) => ({ id, name: id })), after = (how: 'fetched' | 'left' | 'pairWon', from: readonly Bonded[] = two) => seeds.map((s) => afterRace(from, TWO, how, 9, branch(s, 'x')).knights).map(([a, b]) => feelingBetween(a!, b!));
    expect(new Set(after('fetched'))).toEqual(new Set(['friends', null])); expect(new Set(after('pairWon'))).toEqual(new Set(['friends', null])); expect(new Set(after('left'))).toEqual(new Set(['notSpeaking', null]));
    const pals = two.map((k, i) => ({ ...k, bond: { with: TWO[1 - i]!, feeling: 'friends' as const, over: 'pie' as const, since: 1 } })); expect(new Set(after('left', pals))).toEqual(new Set(['friends']));
  });
});
