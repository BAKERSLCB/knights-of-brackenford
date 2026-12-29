// The deal tent: who changes hands, for how much, what the page says about it first, and that nobody rides for two houses in one stage.
import { describe, expect, it } from 'vitest';
import type { CargoId, Stop } from '../../src/knights/tourney';
import { DEALS, haggled, unhappy, wouldSell, type Struck, type Tent } from '../../src/knights/deals';
import { CHECKS, dealStory, dealsTonight, dealText, eveningRows, eveningStory, gameFrom, houseOfRider, ifDealt, inCamp, newGame, nextUp, nextWeek, ridesFromNext, rivalsOf, saveOf, setOff, sitOut, spendEvening, stageNow, strikeDeal, takesPlaceOf, whyNotDeal, type Deal, type Game } from '../../src/knights/game';
import { ridersNow, whyNot } from '../../src/knights/game/competitions';
import { atHome, endOf, HOUSE, overallOf, turnOf, wageBill } from '../../src/knights/house';
import { HOUSES_TUNING, worthOf } from '../../src/knights/houses';
import { involving } from '../../src/knights/memory';
import { weeklyWage } from '../../src/knights/people';
import { getThere } from './roadBots';

const YOURS = 'lastlight-teal', ALL: readonly CargoId[] = ['joust', 'armour', 'bows', 'feast'];
const must = <T extends { ok: true; game: Game }>(done: T | { ok: false; message: string }): T => { if (!done.ok) throw new Error(done.message); return done as T; };
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000, owed: 0 } });
/** At a stage with an evening to spend, in this season. */
function camped(seed: number, season = 2, ok: (s: Stop) => boolean = (s) => !!s.host && s.host !== YOURS): Game {
  let g = newGame({ seed, name: 'Brackenford', colours: YOURS });
  while (g.house.season < season || !stageNow(g) || !ok(stageNow(g)!)) g = nextWeek(g);
  const there = getThere(must(setOff(rich(g), 'wagon', ALL, atHome(g.house).map((k) => k.id))).game);
  return { ...there, stages: { ...there.stages, trip: { ...there.stages.trip!, road: { what: 'quiet', done: { way: 'on', good: true } } } } };
}
const games = [3, 5, 7, 9, 11, 13].map((s) => camped(s)), first = <T>(of: (g: Game) => T | null | undefined): { g: Game; it: T } => { for (const g of games) { const it = of(g); if (it) return { g, it }; } throw new Error('nobody'); };
const selling = first((g) => dealsTonight(g).sell), buying = first((g) => dealsTonight(g).buy[0]), tempting = first((g) => dealsTonight(g).tempt);
/** The same tent with other dice for how it goes. */
const struck = (g: Game, deal: Deal, seen: (d: Struck) => boolean): { game: Game; deal: Struck } => {
  // Only who is there depends on the stage and the seed, so look for a house whose dice fall this way.
  for (let seed = 1; seed < 400; seed++) { const h = { ...g, house: { ...g.house, seed } }, t = dealsTonight(h), id = deal.what === 'tempt' ? t.tempt?.id : t.sell?.id; if (!id) continue; const d = strikeDeal(h, { ...deal, id }); if (d.ok && seen(d.deal)) return d; }
  throw new Error('never happens');
};
const saved = (game: Game): Game => { const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>; for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull(); return gameFrom(sections)!; };
const everyone = (g: Game): string[] => [...g.house.knights, ...rivalsOf(g).flatMap((h) => h.riders)].map((r) => r.id), purse = (g: Game, house: string): number => g.houses.books[house as never]!['purse' as never];
const feeling = (g: Game, house: string): number => g.neighbours.neighbours.find((n) => n.house === house)!.feeling;

describe('what there is in the tent', () => {
  it('is the same however often you look, and keeps to every limit', () => {
    for (const g of games) {
      const t = dealsTonight(g);
      expect(dealsTonight(saved(g))).toEqual(t);
      expect(t.buy.length).toBeLessThanOrEqual(DEALS.forSale);
      expect(new Set([...t.buy.map((b) => b.house)]).size).toBe(t.buy.length);
      for (const b of [...t.buy, ...(t.tempt ? [t.tempt] : [])]) {
        expect(rivalsOf(g).find((h) => h.house === b.house)!.riders.length).toBeGreaterThan(HOUSES_TUNING.riders.least);
        expect(b.id in g.ageing.notices).toBe(false);
        expect(b.id).not.toBe(g.stranger.who);
      }
      if (t.sell) {
        expect(rivalsOf(g).find((h) => h.house === t.sell!.house)!.riders.length).toBeLessThan(HOUSES_TUNING.riders.most);
        expect(purse(g, t.sell.house)).toBeGreaterThanOrEqual(t.sell.more);
        expect(t.sell.knight.joined).toBeLessThanOrEqual(turnOf(g.house) - 1);
      }
    }
  });
  it('sells only whom that house would sell anyway, and never the best Lady Marrowfat has', () => {
    for (const g of games) for (const h of rivalsOf(g)) {
      const tent = { seed: 1, when: '', season: g.house.season, houses: g.houses, stays: new Set<string>(), feels: () => 'civil', plumed: () => false, known: () => false } as Tent, all = wouldSell(tent, h);
      expect(all.every((r) => h.riders.includes(r))).toBe(true);
      if (h.style === 'soup' && h.riders.length > HOUSES_TUNING.riders.least && purse(g, h.house) > 1000) expect(all).not.toContain([...h.riders].sort((a, b) => b.overall - a.overall)[0]);
    }
  });
  it('asks less of a friend, more in a feud, and nobody in a feud buys from you', () => {
    const { g, it: b } = buying, felt = (n: number): Game => ({ ...g, neighbours: { ...g.neighbours, neighbours: g.neighbours.neighbours.map((o) => ({ ...o, feeling: n })) } }), at = (n: number): number => dealsTonight(felt(n)).buy.find((o) => o.id === b.id)!.crowns, plain = at(0);
    expect(at(6) / plain).toBeCloseTo(0.8, 1); expect(at(-6) / plain).toBeCloseTo(4 / 3, 1);
    expect(dealsTonight(felt(-6)).sell).toBeNull();
  });
  it('never pays more for one of yours than they are worth, or takes less for one of theirs', () => {
    for (const g of games) {
      const { sell, buy } = dealsTonight(g), k = sell?.knight;
      if (k) expect(sell!.crowns).toBeLessThanOrEqual(worthOf({ ...k, overall: overallOf(k), age: k.age ?? 30 }, 3) + 5);
      for (const b of buy) expect(b.crowns).toBeGreaterThanOrEqual(worthOf(b.rider, b.left) * DEALS.asks.friend - 5);
    }
  });
  it('is shut until the houses trade at all', () => {
    const early = { ...games[0]!, house: { ...games[0]!.house, season: 1, week: HOUSES_TUNING.starts - 1 } };
    expect(dealsTonight(early)).toEqual({ sell: null, buy: [], tempt: null });
  });
  it('knows who is unhappy', () => {
    for (const g of games) for (const h of rivalsOf(g)) for (const r of h.riders) {
      const why = unhappy(h, r);
      if (why === 'paid') expect(r.wage).toBeLessThan(weeklyWage(r.overall, r.traits));
      if (why === 'bench') expect(h.riders.filter((o) => o.overall >= r.overall).length).toBeGreaterThan(HOUSES_TUNING.riders.least);
    }
  });
});

describe('selling', () => {
  const { g, it: offer } = selling, deal: Deal = { what: 'sell', id: offer.id };
  it('sends them, pays you, and is remembered for good', () => {
    const { game: after } = must(strikeDeal(g, deal));
    expect(after.house.crowns).toBe(g.house.crowns + offer.crowns);
    expect(after.house.knights.some((k) => k.id === offer.id)).toBe(false);
    expect(houseOfRider(after, offer.id)).toBe(offer.house);
    expect(purse(after, offer.house)).toBe(purse(g, offer.house) - offer.crowns);
    expect(involving(after.memory, { person: offer.id }).some((f) => f.what === 'sold' && f.other?.house === offer.house)).toBe(true);
    expect(new Set(everyone(after)).size).toBe(everyone(after).length);
    expect(saved(after)).toEqual(after);
  });
  it('says who else will mind, and is right', () => {
    const { game: after } = must(strikeDeal(g, deal));
    for (const r of ifDealt(g, deal)) expect(after.house.knights.find((k) => k.id === r.id)!.loyalty.now - g.house.knights.find((k) => k.id === r.id)!.loyalty.now).toBe(r.points);
  });
  it('can be asked for a fifth more, once', () => {
    const { by, pays, walks } = DEALS.more, count = { more: 0, less: 0, walked: 0 };
    for (let i = 0; i < 1000; i++) count[haggled(i / 1000)]++;
    expect(count).toEqual({ more: pays * 1000, less: Math.round((1 - pays - walks) * 1000), walked: walks * 1000 });
    expect(offer.more / offer.crowns).toBeCloseTo(1 + by, 1);
    const no = struck(g, { ...deal, what: 'more' }, (d) => d.how === 'walked');
    expect(no.game.house.knights.length).toBe(g.house.knights.length);
    expect(no.game.house.crowns).toBe(g.house.crowns);
    expect(struck(g, { ...deal, what: 'more' }, (d) => d.how === 'more').deal.crowns).toBeGreaterThan(struck(g, { ...deal, what: 'more' }, (d) => d.how === 'less').deal.crowns * 0.5);
  });
  it('breaks your word if you gave it', () => {
    const sworn: Game = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === offer.id ? { ...k, promise: { id: 'stay', since: 1, until: 999 } } : k)) } };
    expect(dealText(sworn, deal)!.breaks).toContain(offer.knight.name);
    expect(dealText(g, deal)!.breaks).toBeNull();
    expect(involving(must(strikeDeal(sworn, deal)).game.memory, { person: offer.id }).some((f) => f.what === 'broke')).toBe(true);
  });
  it('is never somebody who has only just come', () => {
    const fresh = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => ({ ...k, joined: turnOf(g.house) })) } };
    expect(dealsTonight(fresh).sell).toBeNull();
  });
});

describe('buying', () => {
  const { g, it: b } = buying, deal: Deal = { what: 'buy', id: b.id };
  it('brings the same person, at the wage and for the seasons it said', () => {
    const { game: after } = must(strikeDeal(g, deal)), k = after.house.knights.find((o) => o.id === b.id)!;
    expect(k).toMatchObject({ name: b.rider.name, stats: b.rider.stats, ceilings: b.rider.ceilings, traits: b.rider.traits, wage: b.wage, joined: turnOf(g.house) });
    expect(k.contract.until).toBe(endOf(g.house, g.house.season + b.left - 1));
    expect(after.house.crowns).toBe(g.house.crowns - b.crowns);
    expect(wageBill(after.house)).toBe(wageBill(g.house) + b.wage);
    expect(purse(after, b.house)).toBe(purse(g, b.house) + b.crowns);
    expect(houseOfRider(after, b.id)).toBeNull();
    expect(after.houses.until[b.id]).toBeUndefined();
    expect(after.houses.moves[after.houses.moves.length - 1]).toMatchObject({ what: 'toYours', house: b.house });
    expect(new Set(everyone(after)).size).toBe(everyone(after).length);
    expect(saved(after)).toEqual(after);
  });
  it('says why not', () => {
    const with_ = (house: Partial<Game['house']>): Game => ({ ...g, house: { ...g.house, ...house } });
    expect(whyNotDeal(with_({ crowns: b.crowns - 1 }), deal)).toContain(String(b.crowns));
    expect(whyNotDeal(with_({ owed: 5 }), deal)).toBeTruthy();
    expect(whyNotDeal(with_({ knights: Array.from({ length: HOUSE.most }, (_, i) => ({ ...g.house.knights[0]!, id: `k${i}` })) }), deal)).toBeTruthy();
    expect(whyNotDeal(g, { what: 'buy', id: 'nobody' })).toBeTruthy();
    expect(strikeDeal(with_({ crowns: 0 }), deal).ok).toBe(false);
  });
  it('breaks a promise that nobody would take somebody’s place', () => {
    const placed: Game = { ...g, house: { ...g.house, knights: g.house.knights.map((k, i) => (i ? k : { ...k, order: b.rider.order, stats: { strength: 5, speed: 5, defense: 5, melee: 5, archery: 5, piety: 5 }, promise: { id: 'place', since: 1, until: 999 } })) } };
    expect(takesPlaceOf(placed, b.rider)).toHaveLength(1);
    expect(dealText(placed, deal)!.breaks).toContain(placed.house.knights[0]!.name);
    expect(must(strikeDeal(placed, deal)).game.house.knights[0]!.promise).toBeUndefined();
  });
  it('keeps what somebody you sold did for you, for if they come back', () => {
    const { g: s, it: offer } = selling, sold = must(strikeDeal(s, { what: 'sell', id: offer.id })).game, was = s.house.knights.find((k) => k.id === offer.id)!;
    const rider = rivalsOf(sold).flatMap((h) => h.riders).find((r) => r.id === offer.id)!;
    expect(rider.yours!.record).toEqual(was.record);
  });
});

describe('tempting', () => {
  const { g } = tempting;
  it('works some of the time, costs nothing when it doesn’t, and is never forgotten', () => {
    const yes = struck(g, { what: 'tempt', id: '' }, (d) => d.went), no = struck(g, { what: 'tempt', id: '' }, (d) => !d.went);
    expect(yes.game.house.crowns).toBe(g.house.crowns - yes.deal.crowns);
    expect(no.game.house.crowns).toBe(g.house.crowns);
    expect(yes.game.house.knights.some((k) => k.id === yes.deal.id)).toBe(true);
    expect(no.game.house.knights).toHaveLength(g.house.knights.length);
    for (const { game, deal } of [yes, no]) {
      expect(feeling(game, deal.house)).toBe(Math.max(-6, feeling(g, deal.house) + DEALS.tempt.feeling));
      expect(involving(game.memory, { person: deal.id }).some((f) => f.what === 'tempted')).toBe(true);
      expect(saved(game).memory).toEqual(game.memory);
    }
  });
});

describe('as an evening', () => {
  const { g, it: b } = buying;
  it('takes the evening, and nobody rides for two houses in one stage', () => {
    const { game: bought } = must(spendEvening(g, 'deal', { deal: { what: 'buy', id: b.id } })), offer = nextUp(bought)!;
    expect(bought.stages.trip!.evening).toMatchObject({ did: 'deal', deal: { what: 'buy', id: b.id, went: true } });
    expect(ridesFromNext(bought, b.id)).toBe(true);
    expect(whyNot(bought, offer, b.id)).toBeTruthy();
    expect(ridersNow(bought).flatMap((h) => h.riders).some((r) => r.id === b.id)).toBe(false);
    const { g: s, it: o } = selling, { game: sold } = must(spendEvening(s, 'deal', { deal: { what: 'sell', id: o.id } }));
    expect(ridersNow(sold).flatMap((h) => h.riders).some((r) => r.id === o.id)).toBe(false);
    expect(inCamp(sold).some((k) => k.id === o.id)).toBe(false);
    // The rest of the stage goes ahead, and next week they ride.
    let over = sold; while (nextUp(over)) over = sitOut(over);
    over = nextWeek(over);
    expect(ridesFromNext(over, o.id)).toBe(false);
    expect(ridersNow(over).flatMap((h) => h.riders).some((r) => r.id === o.id) || houseOfRider(over, o.id) === null).toBe(true);
    expect(saved(sold)).toEqual(sold); expect(saved(bought)).toEqual(bought);
  });
  it('is told every way it can go', () => {
    const base: Struck = { what: 'sell', id: 'x', name: 'Pip', house: 'dragon', crowns: 90, went: true };
    for (const d of [base, { ...base, what: 'more', how: 'more' }, { ...base, what: 'more', how: 'less' }, { ...base, what: 'more', how: 'walked', went: false }, { ...base, what: 'buy' }, { ...base, what: 'tempt' }, { ...base, what: 'tempt', went: false }] as Struck[]) {
      const { told, did } = dealStory({ neighbours: { neighbours: [] } } as unknown as Game, d);
      expect(told).not.toMatch(/[{}]|undefined/); expect(did.length).toBeGreaterThan(0);
      expect(did.some((x) => !x.good)).toBe(d.what === 'tempt');
    }
    const row = eveningRows(g).find((r) => r.id === 'deal')!;
    expect(row.why).toBeNull(); expect(row.text.first).toMatch(/for sale/);
    expect(eveningStory(must(spendEvening(g, 'deal', { deal: { what: 'buy', id: b.id } })).game)!.told).toContain(b.rider.name);
    expect(spendEvening(g, 'deal').ok).toBe(false);
  });
});
