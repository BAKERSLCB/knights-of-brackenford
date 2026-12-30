// A rival house talking to one of yours in secret: who, who tells you, what you can do about it, and what happens if nobody does.
import { describe, expect, it } from 'vitest';
import { answerAtCourt, cantSay, CHECKS, contractsEnding, gameFrom, houseOfRider, knownPoacher, newGame, nextWeek, nowFor, poacherOf, rivalsOf, saveOf, sceneAt, SCREENS, termsFor, whoTells, whyNoTalk, type Answer, type Game, type Visit } from '../../src/knights/game';
import { DEALS, poacher } from '../../src/knights/deals';
import { tentOf } from '../../src/knights/game/deals';
import { endOf, knightIn, overallOf, turnOf, weeksIn } from '../../src/knights/house';
import { signedForGood } from './forGood';

const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }));
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const saved = (game: Game): Game => { const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>; for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull(); return gameFrom(sections)!; };
const feel = (g: Game, id: string, now: number): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, loyalty: { ...k.loyalty, now } } : k)) } });
/** Cael is Restless and in the last season of a contract, and nobody else is going anywhere. Torra is Loyal and captain. */
const base: Game = (() => {
  const g = weeksOn(start(), 14), house = { ...g.house, crowns: 5000, owed: 0, knights: g.house.knights.map((k) => (k.id === 'cael' ? { ...k, contract: { signed: 1, until: endOf(g.house, g.house.season), release: 500 } } : k)) };
  return feel(feel({ ...g, house: { ...house, knights: house.knights.map((k) => { const { captain: _, ...rest } = k; return k.id === 'torra' ? { ...rest, captain: { since: 1, owed: 0 } } : rest; }) } }, 'cael', 30), 'torra', 80);
})();
const cael = (g: Game) => knightIn(g.house, 'cael')!;
const by = rivalsOf(base).find((h) => nowFor(base, cael(base), h.house) > 0)!.house;
const talking: Game = { ...base, poaching: { talk: { id: 'cael', house: by, since: turnOf(base.house) }, season: base.house.season } };
const visit: Visit = { matter: 'whisper', who: 'torra', about: ['cael'], since: turnOf(base.house), until: turnOf(base.house) };
const at = (g: Game): Game => ({ ...g, court: { ...g.court, waiting: [visit] } });
const say = (g: Game, of: (a: Answer) => boolean): Game => { const done = answerAtCourt(at(g), visit, sceneAt(at(g), visit).answers.findIndex(of)); if (!done.ok) throw new Error(done.message); return saved(done.game); };
/** To the last week of the season, with Cael as cross as ever and nobody answering anybody. */
const toEnd = (g: Game): Game => (g.house.week < weeksIn(g.house) ? toEnd(feel(nextWeek(g), 'cael', 30)) : feel(g, 'cael', 30));

describe('who gets talked to', () => {
  const k = { ...cael(base), overall: overallOf(cael(base)), left: 1, age: 25 }, t = tentOf(base, 'x');
  it('never by a friend, soonest by a house in a feud with you or one you have crossed', () => {
    const odds = (f: 'feud' | 'civil' | 'friend', crossed: readonly string[] = []): number => Array.from({ length: 200 }, (_, i) => poacher({ ...t, feels: () => f }, k, new Set(crossed) as never, i / 200, 0.5)).filter(Boolean).length;
    expect(odds('friend')).toBe(0); expect(odds('feud')).toBeGreaterThan(odds('civil')); expect(odds('civil', rivalsOf(base).map((h) => h.house))).toBeGreaterThan(odds('civil')); expect(odds('feud')).toBeLessThanOrEqual(200 * DEALS.poach.most);
  });
  it('is only somebody Restless in their last season, and once a season', () => {
    let begun = 0;
    for (const seed of [1, 2, 3, 4]) {
      let g = newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }), last: Game['poaching']['talk'] = null; const seasons: number[] = [];
      for (let i = 0; i < 48; i++) {
        g = nextWeek({ ...g, house: { ...g.house, knights: g.house.knights.map((o) => ({ ...o, loyalty: { ...o.loyalty, now: 30 } })) } });
        const { talk } = g.poaching;
        if (talk && talk.since !== last?.since) { begun++; seasons.push(g.house.season); const who = knightIn(g.house, talk.id)!; expect(who.contract.until).toBe(endOf(g.house, g.house.season)); expect(who.contract.met).toBeUndefined(); }
        last = talk;
      }
      expect(new Set(seasons).size).toBe(seasons.length);
    }
    expect(begun).toBeGreaterThan(3);
  });
  it('stops as soon as they are Content', () => {
    expect(poacherOf(talking, cael(talking))).toBe(by); const glad = feel(talking, 'cael', 60);
    expect(poacherOf(glad, cael(glad))).toBeNull(); expect(nextWeek(glad).poaching.talk).toBeNull();
  });
});

describe('if nobody tells you', () => {
  it('they won’t sign, the village still says the contract is ending, and they go to that house as the season ends', () => {
    // Nobody at home is fond enough of you to say.
    const alone = toEnd(feel(talking, 'torra', 50)), notice = SCREENS.find((s) => s.id === 'contract')!.notice!;
    expect(whoTells(alone)).toBeNull(); expect(alone.poaching.talk?.id).toBe('cael'); expect(knownPoacher(alone, cael(alone))).toBeNull();
    expect(contractsEnding(alone).map((k) => k.id)).toContain('cael'); expect(notice(alone)).toMatch(/contract/);
    expect(whyNoTalk(alone, cael(alone))).toContain('won’t sign'); expect(termsFor(alone, cael(alone), 1, true)).toBeNull();
    const paid = (g: Game): boolean => JSON.stringify(g.house.lastWeek ?? '').includes('paid for Cael');
    let after = saved(nextWeek(saved(alone)));
    // Nobody pays the release price for somebody who walks.
    expect(paid(after)).toBe(false);
    for (let i = 0; i < 4 && knightIn(after.house, 'cael'); i++) { after = nextWeek(after); expect(paid(after)).toBe(false); }
    expect(knightIn(after.house, 'cael')).toBeUndefined(); expect(houseOfRider(after, 'cael')).toBe(by); expect(after.poaching.talk).toBeNull();
    const facts = after.memory.facts.filter((f) => f.what === 'ranOut' || f.what === 'poached');
    expect(facts.find((f) => f.what === 'poached')).toMatchObject({ by: { house: by }, other: { people: ['cael'] } }); expect(facts.find((f) => f.what === 'ranOut')).toMatchObject({ to: { people: ['cael'] }, other: { house: by } });
  });
});

describe('if somebody does', () => {
  it('is your captain or an admirer, Loyal and at home, and only once', () => {
    expect(whoTells(talking)?.id).toBe('torra'); expect(whoTells(feel(talking, 'torra', 50))).toBeNull(); expect(whoTells({ ...talking, house: { ...talking.house, hurt: { torra: 99 } } })).toBeNull();
    const heard = say(talking, (a) => !a.crowns && !a.deal && !a.marks); expect(whoTells(heard)).toBeNull(); expect(knownPoacher(heard, cael(heard))).toBe(by);
    expect(whyNoTalk({ ...heard, house: { ...heard.house, week: weeksIn(heard.house), turn: endOf(heard.house, heard.house.season) } as never }, cael(heard))).toContain('talking to Cael');
  });
  it('keeps them for more than they would usually ask', () => {
    const usual = termsFor(base, cael(base), 2, true)!, kept = say(talking, (a) => !!a.crowns && !a.deal);
    expect(cael(kept).wage).toBeGreaterThan(usual.wage); expect(cael(kept).contract.until).toBeGreaterThan(cael(base).contract.until); expect(kept.poaching.talk).toBeNull(); expect(poacherOf(kept, cael(kept))).toBeNull();
  });
  it('sells them now for less than they are worth', () => {
    const sold = say(talking, (a) => !!a.deal); expect(houseOfRider(sold, 'cael')).toBe(by); expect(sold.house.crowns - talking.house.crowns).toBe(nowFor(talking, cael(talking), by));
  });
  it('ends it, or doesn’t, if you ask them in front of everybody, and they mind either way', () => {
    const got = new Set<boolean>();
    for (let seed = 1; got.size < 2 && seed < 40; seed++) {
      const g = { ...talking, house: { ...talking.house, seed } }; if (!nowFor(g, cael(g), by)) continue;
      const after = say(g, (a) => !!a.marks); got.add(after.poaching.talk === null); expect(cael(after).loyalty.now).toBeLessThan(30);
    }
    expect(got.size).toBe(2);
  });
  it('can’t be paid for by a house that owes wages, and never leaves you with no answer', () => {
    const owing = at({ ...talking, house: { ...talking.house, owed: 5, crowns: 0 } }), { answers } = sceneAt(owing, visit);
    expect(answers.some((a) => a.crowns)).toBe(false); expect(answers.some((a) => cantSay(owing, a, 'torra') === null)).toBe(true);
  });
});
