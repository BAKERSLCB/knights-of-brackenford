// Bids at the morning court, and asking about somebody else's rider: who, how many, for how much, and what comes of every answer.
import { describe, expect, it } from 'vitest';
import {
  answerAtCourt, askAbout, atCourt, bidFor, cantSay, CHECKS, gameFrom, houseOfRider, newGame, nextWeek, priceOf, rivalsOf, saveOf, sceneAt, waitingAtCourt, whyNotAsk, wouldCost, wouldJoin, type Answer, type Bid, type Game, type Visit,
} from '../../src/knights/game';
import { bidders, wouldSay } from '../../src/knights/game/bids';
import { tentOf } from '../../src/knights/game/deals';
import { answerFor, ASK_WORDS, DEALS, offerFor } from '../../src/knights/deals';
import { atHome, knightIn, overallOf, turnOf } from '../../src/knights/house';
import { inFair } from '../../src/knights/houses';
import { involving } from '../../src/knights/memory';
import { signedForGood } from './forGood';

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: YOURS }));
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000, renown: 100, owed: 0 } });
const saved = (game: Game): Game => { const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>; for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull(); return gameFrom(sections)!; };
const must = (done: ReturnType<typeof answerAtCourt>): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
/** Week 2 of season two: a fair, with everybody at home. */
const fair = rich(weeksOn(start(), 13));
const at = (game: Game, matter: 'bid' | 'askedAbout', who: string): { game: Game; visit: Visit } => { const turn = turnOf(game.house), visit: Visit = { matter, who, about: [], since: turn, until: turn }; return { game: { ...game, court: { ...game.court, waiting: [visit] } }, visit }; };
function bid(more: Partial<Bid> = {}, loyalty = 65, g = fair): { game: Game; visit: Visit; b: Bid } {
  const b: Bid = { id: 'cael', house: rivalsOf(g)[1]!.house, crowns: 200, more: 240, turn: turnOf(g.house), ...more }, house = { ...g.house, knights: g.house.knights.map((k) => (k.id === 'cael' ? { ...k, loyalty: { ...k.loyalty, now: loyalty } } : k)) };
  return { ...at({ ...g, house, bids: { ...g.bids, open: [b] } }, 'bid', 'cael'), b };
}
const say = (game: Game, visit: Visit, of: (a: Answer) => boolean): Game => must(answerAtCourt(game, visit, sceneAt(game, visit).answers.findIndex(of)));
const loyal = (g: Game): number => knightIn(g.house, 'cael')!.loyalty.now;

describe('bids for your knights', () => {
  it('come only at a fair, never more than two at once, never two from one house in a season, and never for somebody who is going anyway', () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const by: Record<string, number> = {};
      for (let g = start(seed), i = 0; i < 48; i++, g = nextWeek(g)) {
        const { open } = g.bids, letters = g.neighbours.post.filter((p) => p.offer);
        if (!open.length) continue;
        seen += open.length;
        expect(inFair(g.house)).toBe(true); expect(open.length + letters.length).toBeLessThanOrEqual(DEALS.bids.most);
        for (const b of open) {
          const key = `${g.house.season} ${b.house}`; by[key] = (by[key] ?? 0) + 1;
          expect(by[key]).toBe(1); expect(b.id in g.ageing.notices).toBe(false); expect(atHome(g.house).some((k) => k.id === b.id)).toBe(true);
          expect(atCourt(g).filter((v) => v.matter === 'bid' && v.who === b.id)).toHaveLength(1);
          expect(b.more).toBeGreaterThan(b.crowns); expect(bidders(g).has(b.house)).toBe(true);
        }
      }
    }
    expect(seen).toBeGreaterThan(8);
  });
  it('sell a knight who then rides for that house, with their name, face and record, and the crowns are yours', () => {
    const { game, visit, b } = bid(), cael = knightIn(game.house, 'cael')!, after = saved(say(game, visit, (a) => a.deal?.what === 'sell'));
    expect(knightIn(after.house, 'cael')).toBeUndefined(); expect(after.house.crowns - game.house.crowns).toBe(b.crowns);
    const rider = rivalsOf(after).find((h) => h.house === b.house)!.riders.find((r) => r.id === 'cael')!;
    expect(rider).toMatchObject({ name: cael.name, look: cael.look, yours: { record: cael.record } });
    expect(involving(after.memory, { person: 'cael' }).some((f) => f.what === 'sold')).toBe(true); expect(waitingAtCourt(after)).toEqual([]); expect(after.bids.open).toEqual([]);
  });
  it('can be pushed up once, and then they pay it, or don’t, or walk off', () => {
    const got = new Set<string>();
    for (let seed = 1; got.size < 3 && seed < 80; seed++) {
      const { game, visit, b } = bid({}, 65, { ...fair, house: { ...fair.house, seed } }), how = wouldSay(game, b), after = saved(say(game, visit, (a) => !!a.back)), now = bidFor(after, 'cael');
      got.add(how); expect(after.house.crowns).toBe(game.house.crowns); expect(knightIn(after.house, 'cael')).toBeDefined();
      if (how === 'walked') { expect(now).toBeUndefined(); expect(waitingAtCourt(after)).toEqual([]); continue; }
      expect(now).toMatchObject({ asked: how, crowns: how === 'more' ? b.more : b.crowns }); expect(waitingAtCourt(after)).toEqual([visit]);
      expect(sceneAt(after, visit).answers.some((a) => a.back)).toBe(false);
      expect(say(after, visit, (a) => a.deal?.what === 'sell').house.crowns - game.house.crowns).toBe(now!.crowns);
    }
    expect([...got].sort()).toEqual(['less', 'more', 'walked']);
  });
  it('are one price or nothing from Lady Blunt', () => {
    const blunt = rivalsOf(fair).find((h) => h.style === 'blunt')!, { game, visit } = bid({ house: blunt.house });
    expect(sceneAt(game, visit).answers.some((a) => a.back)).toBe(false);
  });
  it('turned down, please somebody who wants to stay and upset somebody who doesn’t, unless you promise', () => {
    const no = (a: Answer): boolean => !!a.marks, happy = bid(), sour = bid({}, 30);
    expect(loyal(say(happy.game, happy.visit, no))).toBeGreaterThan(65); expect(loyal(say(sour.game, sour.visit, no))).toBeLessThan(30);
    const word = say(sour.game, sour.visit, (a) => a.promise === 'stay');
    expect(loyal(word)).toBeGreaterThan(30); expect(knightIn(word.house, 'cael')!.promise?.id).toBe('stay');
  });
  it('say so first when selling breaks your word, and it does', () => {
    const { game, visit } = bid(), promised: Game = { ...game, house: { ...game.house, knights: game.house.knights.map((k) => (k.id === 'cael' ? { ...k, promise: { id: 'stay', since: 1, until: 99 } } : k)) } }, sell = sceneAt(promised, visit).answers[0]!;
    expect(priceOf(promised, sell).does.join('. ')).toContain('Breaks your word'); expect(sceneAt(promised, visit).answers.some((a) => a.promise)).toBe(false);
    expect(say(promised, visit, (a) => !!a.deal).memory.facts.some((f) => f.what === 'broke' && f.to.people.includes('cael'))).toBe(true);
  });
  it('can’t be taken for somebody who is out, or for your last knight, and go away by themselves', () => {
    const { game, visit } = bid(), sell = sceneAt(game, visit).answers[0]!;
    expect(cantSay({ ...game, house: { ...game.house, hurt: { cael: 99 } } }, sell, 'cael')).not.toBeNull();
    expect(cantSay({ ...game, house: { ...game.house, knights: game.house.knights.filter((k) => k.id === 'cael') } }, sell, 'cael')).not.toBeNull();
    const later = nextWeek(game); expect(bidFor(later, 'cael')?.turn).not.toBe(turnOf(game.house)); expect(knightIn(later.house, 'cael')).toBeDefined();
  });
  it('never come from a house in a feud with you, and a friend pays more than a cold one', () => {
    const tent = tentOf(fair, 'x'), yours = fair.house.knights.map((k) => ({ id: k.id, stats: k.stats, ceilings: k.ceilings, order: k.order, overall: overallOf(k), age: k.age!, traits: k.traits, left: 2 })), as = (f: 'feud' | 'frosty' | 'friend') => offerFor({ ...tent, feels: () => f }, yours);
    expect(as('feud')).toBeNull(); expect(as('friend')!.crowns).toBeGreaterThan(as('frosty')!.crowns);
  });
});

describe('asking about a rider', () => {
  const riders = rivalsOf(fair).flatMap((h) => h.riders);
  const back = (answer: NonNullable<Game['bids']['asked']>['answer'], id = riders[0]!.id, g = fair) => at({ ...g, bids: { ...g.bids, asked: { id, house: houseOfRider(g, id)!, turn: turnOf(g.house) - 1, answer: answer! } } }, 'askedAbout', 'perkin');
  it('is for the weeks of a fair, one at a time, and the answer is at the next court', () => {
    expect(whyNotAsk(start())).toBe(ASK_WORDS.whyNot.early); expect(whyNotAsk(fair)).toBeNull(); expect(whyNotAsk(weeksOn(fair, 6))).toMatch(/fair in week \d+/);
    const { id } = riders[3]!, sent = askAbout(fair, id);
    if (!sent.ok) throw new Error(sent.message);
    expect(whyNotAsk(sent.game)).toBe(ASK_WORDS.whyNot.out); expect(waitingAtCourt(saved(sent.game)).some((v) => v.matter === 'askedAbout')).toBe(false);
    const next = nextWeek(sent.game);
    if (houseOfRider(next, id) === riders[3]!.house) { expect(next.bids.asked!.answer).toBeDefined(); expect(waitingAtCourt(next).some((v) => v.matter === 'askedAbout')).toBe(true); expect(nextWeek(next).bids.asked).toBeNull(); }
  });
  it('gives a price, or no and why, and the same all week', () => {
    const t = tentOf(fair, 'x'), said = rivalsOf(fair).flatMap((h) => h.riders.map((r) => answerFor(t, h, r, false)));
    expect(said.some((a) => 'crowns' in a)).toBe(true); expect(said.some((a) => 'no' in a)).toBe(true); expect(rivalsOf(fair).flatMap((h) => h.riders.map((r) => answerFor(t, h, r, false)))).toEqual(said);
    const h = rivalsOf(fair).find((o) => o.style === 'soup')!, best = [...h.riders].sort((a, b) => b.overall - a.overall)[0]!; expect(answerFor(t, h, best, false)).toHaveProperty('no');
    expect(answerFor({ ...t, stays: new Set([riders[0]!.id]) }, rivalsOf(fair)[0]!, riders[0]!, false)).toEqual({ no: 'keeps' });
    for (const r of riders) { expect(wouldCost(fair, r.id)).toBeGreaterThanOrEqual(DEALS.ask.roughly); expect(wouldJoin(fair, r.id).why.length).toBeGreaterThan(0); }
    const yes = riders.filter((r) => wouldJoin(fair, r.id).yes).length / riders.length; expect(yes).toBeGreaterThan(0.2); expect(yes).toBeLessThan(0.9);
  });
  it('brings them home for the price, with the seasons they had left, and pays their lord', () => {
    const r = riders[0]!, { game, visit } = back({ crowns: 300 }), after = saved(say(game, visit, (a) => a.deal?.what === 'buy'));
    expect(knightIn(after.house, r.id)).toMatchObject({ name: r.name, wage: r.wage }); expect(game.house.crowns - after.house.crowns).toBe(300); expect(houseOfRider(after, r.id)).toBeNull();
    expect(after.houses.books[r.house]!.purse - game.houses.books[r.house]!.purse).toBe(300); expect(after.bids.asked).toBeNull();
  });
  it('can’t be paid for with no bed or no crowns, and says so', () => {
    const { game, visit } = back({ crowns: 300 }), [pay] = sceneAt(game, visit).answers;
    expect(cantSay({ ...game, house: { ...game.house, crowns: 10 } }, pay!, 'perkin')).toContain('300'); expect(cantSay({ ...game, house: { ...game.house, owed: 5 } }, pay!, 'perkin')).not.toBeNull();
  });
  it('leaves a no as a no, or a pie, or going round the back, which their lord never forgets', () => {
    const feeling = (g: Game, house: string): number => g.neighbours.neighbours.find((n) => n.house === house)!.feeling, results = new Set<boolean>();
    const cheap: Game = { ...fair, houses: { ...fair.houses, houses: fair.houses.houses.map((h) => ({ ...h, riders: h.riders.map((r, i) => (i ? r : { ...r, wage: 1 })) })) } };
    for (let seed = 1; results.size < 2 && seed < 40; seed++) {
      const g = { ...cheap, house: { ...cheap.house, seed } }, { game, visit } = back({ no: 'keeps' }, riders[0]!.id, g), after = saved(say(game, visit, (a) => a.deal?.what === 'tempt')), came = !!knightIn(after.house, riders[0]!.id);
      results.add(came); expect(feeling(after, riders[0]!.house) - feeling(game, riders[0]!.house)).toBe(DEALS.tempt.feeling);
      expect(after.memory.facts.some((f) => f.what === 'tempted')).toBe(true); expect(after.house.crowns < game.house.crowns).toBe(came);
      expect(sceneAt(game, visit).answers.find((a) => a.deal)!.then.includes('Perkin left by a window')).toBe(!came);
    }
    expect(results.size).toBe(2);
    const { game, visit } = back({ no: 'keeps' }), pie = say(game, visit, (a) => a.crowns === -DEALS.ask.pie.crowns);
    expect(feeling(pie, riders[0]!.house)).toBe(feeling(game, riders[0]!.house) + 1);
  });
});
