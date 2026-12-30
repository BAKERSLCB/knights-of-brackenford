// What a race leaves behind: who was hurt, and what everybody it happened to remembers about it.
import { describe, expect, it } from 'vitest';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { momentArt } from '../../src/art/knights/moments';
import { CARD } from '../../src/art/knights/quests';
import { afterRace, BONDS, feelingBetween } from '../../src/knights/bonds';
import { CHARIOT_TUNING, plainBuild } from '../../src/knights/chariots';
import { bestCrew, crashOf, enterCompetition, finish, gameFrom, leaveThemToIt, newGame, nextUp, nextWeek, saveOf, stageNow, usualCrew, whyNot, buyThing, CHECKS, type Game } from '../../src/knights/game';
import { hearResult, letterOf } from '../../src/knights/neighbours';
import { cartLine, feudOf, newLedger, noteCompetition, recordOf, swornAt } from '../../src/knights/rivals';
import { competitionMoment } from '../../src/knights/postcard/moments';
import { blowsIn, enter, rideOut, rivalHouses, settle, stageOffers, type Competition, type Entrant } from '../../src/knights/tourney';
import { makeRng } from '../../src/utils/rng';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

const YOU = HOUSE_IDS[0]!, STATS = ['strength', 'speed', 'defense', 'melee', 'piety', 'charisma', 'archery'];
const crew = (): Entrant[] => ['a', 'b'].map((id, i) => ({ id, name: `Knight ${id}`, house: YOU, order: 'Squire', stats: Object.fromEntries(STATS.map((s) => [s, 57])), ...(i ? {} : { chariot: { build: plainBuild('racer', 'steady', 'ram', 'pole', 'hunt') } }) }) as unknown as Entrant);
/** A finished day of chariots, with everybody at it fresh. */
function day(seed: number): Competition {
  const e = enter(stageOffers(seed, 2, 4, HOUSE_IDS[1]!, ['chariots', 'lists'])[0]!, { house: YOU, crowns: 0, renown: 0 }, crew(), rivalHouses(seed, 2, YOU));
  if (!e.ok) throw new Error(e.message);
  return rideOut(e.competition);
}
const days = Array.from({ length: 400 }, (_, i) => day(i + 1)), mine = (c: Competition, e: Entrant | undefined): boolean => !!e && c.mine.includes(e.id);
/** The first day one of yours did this to one of theirs, or had it done to them. */
const dayWhen = (what: 'thrown' | 'wrecked', yours: boolean): Competition => days.find((c) => { const all = blowsIn(c).filter((b) => b.by && mine(c, b.by.who) !== mine(c, b.on.people[0])); return all.length === 1 && all[0]!.what === what && mine(c, all[0]!.on.people[0]) === yours; })!;

describe('hurts', () => {
  it('come from going over the side, last one to three weeks, and spoil about one race day in six', () => {
    const all = days.map((c) => ({ c, hurts: settle(c).hurts })), some = all.filter((d) => d.hurts.length), [least, most] = CHARIOT_TUNING.hurt.weeks;
    expect(some.length / all.length).toBeGreaterThan(0.11); expect(some.length / all.length).toBeLessThan(0.23);
    for (const { c, hurts } of some) for (const { knightId, weeks } of hurts) {
      expect(weeks).toBeGreaterThanOrEqual(least); expect(weeks).toBeLessThanOrEqual(most);
      expect(blowsIn(c).some((b) => b.on.people.some((p) => p.id === knightId))).toBe(true);
    }
  });
  it('are the same however often you ask, and in a save from before anybody counted', () => {
    expect(settle(days[0]!)).toEqual(settle(days[0]!));
    const old: Competition = { ...days[0]!, races: days[0]!.races!.map(({ hits: _, ...r }) => r) }; expect(blowsIn(old)).toEqual([]); expect(settle(old).hurts).toEqual([]);
  });
});

describe('what the two houses remember', () => {
  it('is who did it, who to, and to the one it hurts to think about', () => {
    for (const c of days.slice(0, 80)) for (const { what, on, by } of blowsIn(c)) {
      expect(on.people.length).toBeGreaterThan(0); expect(on.people.every((e) => e.house === on.house)).toBe(true);
      if (what === 'thrown') { expect(on.people).toHaveLength(1); expect(by).not.toBeNull(); }
      if (by) { expect(by.who.house).toBe(by.house); expect(by.house).not.toBe(on.house); }
    }
  });
  it('adds to a feud whoever did it, though once isn’t enough, and is said before the next joust', () => {
    for (const what of ['thrown', 'wrecked'] as const) for (const yours of [true, false]) {
      const c = dayWhen(what, yours), blow = blowsIn(c).find((b) => b.by && mine(c, b.by.who) !== mine(c, b.on.people[0]))!, them = yours ? blow.by!.who : blow.on.people[0]!, { ledger } = noteCompetition(newLedger(2), c), r = recordOf(ledger, them.id);
      expect(r).toMatchObject({ met: 0, owed: yours, cart: { what, yours, week: 4, season: 2 } }); expect(feudOf(ledger, them.id)).toBe(0);
      expect(cartLine(r, 2)).toContain('in week 4'); expect(cartLine(r, 3)).toContain('last season'); expect(cartLine(r, 5)).toContain('in season 2');
      // And they come looking at the next stage.
      expect(swornAt({}, c, [])).toMatchObject([{ why: 'cart', house: them.house }]);
    }
  });
  it('gets a letter from the house whose cart it was, and only for a wreck', () => {
    const at = (c: Competition) => hearResult({ neighbours: HOUSE_IDS.filter((h) => h !== YOU).map((house) => ({ house, who: 'soup' as const, feeling: 0 })), post: [], met: [], past: {} }, c).met;
    expect(at(dayWhen('wrecked', false))).toMatchObject([{ wrecked: true, youWon: true }]);
    for (const c of [dayWhen('wrecked', true), dayWhen('thrown', true), dayWhen('thrown', false)]) expect(at(c)).toEqual([]);
    expect(letterOf('soup-wreck').on).toBe('wreck');
  });
});

describe('two who shared a chariot', () => {
  const pair = (bond?: 'friends' | 'notSpeaking') => [{ id: 'a', name: 'A', ...(bond ? { bond: { with: 'b', feeling: bond, over: 'pie' as const, since: 1 } } : {}) }, { id: 'b', name: 'B', ...(bond ? { bond: { with: 'a', feeling: bond, over: 'pie' as const, since: 1 } } : {}) }];
  const after = (how: 'won' | 'crashed', bond?: 'friends' | 'notSpeaking'): (string | null)[] => Array.from({ length: 400 }, (_, s) => { const { knights: [a, b] } = afterRace(pair(bond), ['a', 'b'], how, 5, makeRng(s)); return feelingBetween(a!, b!); });
  const share = (all: (string | null)[], f: string): number => all.filter((x) => x === f).length / all.length;
  it('may come home friends if they won, or Not Speaking if they crashed', () => {
    expect(share(after('won'), 'friends')).toBeCloseTo(BONDS.chance.raceWon, 1); expect(share(after('crashed'), 'notSpeaking')).toBeCloseTo(BONDS.chance.crashed, 1);
  });
  it('make it up if they win, and stay friends whatever happens', () => { expect(share(after('won', 'notSpeaking'), 'friends')).toBe(1); expect(share(after('crashed', 'friends'), 'friends')).toBe(1); });
  it('are only told about once, for winning or for a wreck they were both in', () => {
    for (const c of days) { const { shared, finishes } = settle(c), crashed = blowsIn(c).some((b) => b.what === 'wrecked' && b.on.house === YOU && b.on.people.length === 2); expect(shared?.how).toBe(finishes[0]!.place === 1 ? 'won' : crashed ? 'crashed' : undefined); }
  });
});

describe('in the house game', () => {
  const must = (d: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!d.ok) throw new Error(d.message); return d.game; };
  /** Home from a few races, each in a different house. */
  const raced = Array.from({ length: 6 }, (_, seed) => {
    let g = signedForGood(newGame({ seed: seed + 1, name: 'Brackenford', colours: 'lastlight-teal' }));
    while (g.house.season === 1 || !stageNow(g)?.events.some((o) => o.competition === 'chariots')) g = nextWeek({ ...g, house: { ...g.house, crowns: 5000 } });
    g = readyFor(must(buyThing(must(buyThing({ ...g, house: { ...g.house, crowns: 5000 } }, 'cart', 'war')), 'weapon', 'axe')), 'chariots');
    const offer = nextUp(g)!, ids = bestCrew(g, offer, g.house.knights.filter((k) => whyNot(g, offer, k.id) === null))!;
    let on = must(enterCompetition(g, offer.id, ids, undefined, { crew: usualCrew(g)!, orders: 'hunt' }));
    while (on.competitions.running!.races?.length !== 3) on = leaveThemToIt(on);
    return { before: g, c: on.competitions.running!, done: finish(on) };
  });
  it('never kills anybody', () => { for (const { before, done } of raced) expect(done.game.house.knights.map((k) => k.id)).toEqual(before.house.knights.map((k) => k.id)); });
  it('goes in the long memory of both crews, and on the page of whoever it was done to', () => {
    const told = raced.flatMap(({ c, done: { game } }) => {
      const blows = blowsIn(c).filter((b) => b.by && mine(c, b.by.who) !== mine(c, b.on.people[0]) && [b.by.who, b.on.people[0]!].every((e) => mine(c, e) || game.houses.houses.some((h) => h.riders.some((r) => r.id === e.id))));
      expect(game.memory.facts.filter((f) => f.what === 'thrown' || f.what === 'wrecked')).toHaveLength(blows.length);
      return blows.map((b) => { const said = crashOf(game, b.on.people[0]!.id); expect(said).toContain('Season 2, week'); return b; });
    });
    expect(told.length).toBeGreaterThan(0);
  });
  it('makes a postcard of the best of it, and saves all of it', () => {
    const cards = raced.flatMap(({ c, done: { game } }) => { const m = competitionMoment(game, c); return m?.art.kind === 'moment' && m.art.picture.what === 'cart' ? [m] : []; });
    expect(cards.length).toBeGreaterThan(0);
    for (const { art, alt } of cards) { if (art.kind !== 'moment') continue; const b = momentArt(art.picture); expect(b.opaqueCount()).toBe(CARD.w * CARD.h); expect(alt).toContain('chariot'); }
    for (const { done: { game } } of raced) { const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>; for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull(); expect(gameFrom(sections)).toEqual(game); }
  });
});
