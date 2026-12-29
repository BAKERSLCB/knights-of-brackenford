// Something underhand: the chances, that each trick does what the page says and nothing else, what being caught costs, and what is done to you.
import { describe, expect, it } from 'vitest';
import type { HouseId } from '../../src/art/knights';
import { comesOfTrick, enjoysIt, TRICK_IDS, TRICK_WORDS, trickOdds, UNDERHAND, type Came, type TrickId } from '../../src/knights/camp';
import { CHECKS, enterCompetition, eveningStory, gameFrom, inCamp, latest, marksFor, newGame, nextUp, nextWeek, nightNews, oddsFor, rivalsOf, saveOf, setOff, sitOut, spendEvening, stageNow, watchedNow, type Game } from '../../src/knights/game';
import { ridersNow, whoComes } from '../../src/knights/game/competitions';
import { afterDark, inTheNight, looseAt, wrongBow } from '../../src/knights/game/underhand';
import { steadied } from '../../src/knights/game/camp';
import { atHome } from '../../src/knights/house';
import { currentJoust, numbersOf, type CargoId, type Stop } from '../../src/knights/tourney';
import { outOfTheTent } from '../../src/knights/tourney/tent';
import { kitFor } from '../../src/knights/game/tour';
import { getThere } from './roadBots';

const YOURS = 'lastlight-teal', ALL: readonly CargoId[] = ['joust', 'armour', 'bows', 'feast'];
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
function camped(ok: (s: Stop, g: Game) => boolean, seed = 7): Game {
  let g = newGame({ seed, name: 'Brackenford', colours: YOURS });
  while (g.house.season < 2 || !stageNow(g) || !ok(stageNow(g)!, g)) g = nextWeek(g);
  const there = getThere(must(setOff(g, 'wagon', ALL, atHome(g.house).map((k) => k.id))));
  return { ...there, stages: { ...there.stages, trip: { ...there.stages.trip!, road: { what: 'quiet', done: { way: 'on', good: true } } } } };
}
const plain = (s: Stop, g: Game): boolean => !!s.host && s.host !== YOURS && rivalsOf(g).find((h) => h.house === s.host)!.style !== 'soup';
const away = camped((s, g) => plain(s, g) && s.events.some((o) => !o.stage?.secret && kitFor(o) === 'bows'));
const saved = (game: Game): Game => { const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>; for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull(); return gameFrom(sections)!; };
const feeling = (g: Game, house: string): number => g.neighbours.neighbours.find((n) => n.house === house)!.feeling;
/** The same evening with dice that fall this way. */
function goes(trick: TrickId, came: Came, from = away): { before: Game; after: Game; house: HouseId; who: string } {
  for (let seed = 1; seed < 500; seed++) {
    const before = { ...from, house: { ...from.house, seed, renown: 100 } }, house = marksFor(before, trick)[0]?.house, who = inCamp(before)[0]!.id; if (!house) continue;
    const after = must(spendEvening(before, 'underhand', { trick, house, who }));
    if (after.stages.trip!.evening!.trick!.came === came && !after.stages.trip!.evening!.toYou) return { before, after, house, who };
  }
  throw new Error(`${trick} never ${came}`);
}

describe('the chances', () => {
  it('are the ones on the page, moved by who you send', () => {
    for (const t of TRICK_IDS) {
      const { works, caught } = UNDERHAND.tricks[t], count: Record<Came, number> = { works: 0, caught: 0, nothing: 0 }, even = trickOdds(t, { speed: 50, piety: 50 });
      expect(even).toEqual({ works, caught });
      for (let i = 0; i < 1000; i++) count[comesOfTrick(i / 1000, even)]++;
      expect(count.works / 1000).toBeCloseTo(works, 2); expect(count.caught / 1000).toBeCloseTo(caught, 2);
      expect(trickOdds(t, { speed: 99, piety: 1 }).works).toBeCloseTo(Math.min(1 - caught, works + UNDERHAND.who.most));
      expect(trickOdds(t, { speed: 1, piety: 99 }).works).toBeCloseTo(works - UNDERHAND.who.most);
      const seen = trickOdds(t, { speed: 99, piety: 1 }, true);
      expect(seen.caught).toBeCloseTo(caught * 2); expect(seen.works + seen.caught).toBeLessThanOrEqual(1);
    }
  });
});

describe('what it does', () => {
  it('starts their jouster one hit down, in the first joust and no other', () => {
    const { after, before } = goes('girth', 'works'), joust = stageNow(after)!.events.find((o) => kitFor(o) === 'joust' && !o.stage?.secret)!, id = after.stages.trip!.evening!.trick!.rider;
    expect(looseAt(after, joust)).toEqual([id]); expect(looseAt(before, joust)).toEqual([]);
    let g = after; while (nextUp(g) && nextUp(g)!.id !== joust.id) g = sitOut(g);
    const c = must(enterCompetition(g, joust.id, [inCamp(g)[0]!.id])).competitions.running!, rider = { id } as never;
    expect(c.loosened).toEqual([id]);
    expect(outOfTheTent({ ...c, bouts: [] }, { left: id, right: 'x' }, rider).start?.cracks).toBe(1);
    expect(outOfTheTent({ ...c, bouts: [] }, { left: 'x', right: 'y' }, { id: 'x' } as never).start?.cracks).toBeUndefined();
    expect(outOfTheTent({ ...c, bouts: [{ left: id, right: 'x', winner: id }] as never }, { left: id, right: 'y' }, rider).start?.cracks).toBeUndefined();
    expect(currentJoust(c)).toBeDefined();
  });
  it('makes their archer shoot worse at the bows and nothing else', () => {
    const { after, before, house } = goes('bows', 'works'), id = after.stages.trip!.evening!.trick!.rider;
    for (const o of stageNow(after)!.events.filter((e) => !e.stage?.secret)) {
      const at = (g: Game): Record<string, number> => Object.fromEntries(afterDark(g, o, ridersNow(g)).flatMap((h) => h.riders.map((r) => [r.id, r.stats.archery]))), a = at(before), b = at(after);
      for (const r of Object.keys(a)) expect(b[r]! - a[r]!).toBe(r === id && kitFor(o) === 'bows' ? -Math.min(UNDERHAND.bows, a[r]! - 1) : 0);
    }
    expect(whoComes(before, stageNow(before)!.events.find((o) => kitFor(o) === 'bows')!).some((e) => e.id === id && e.house === house)).toBe(true);
  });
  it('keeps their best two apart for four weeks', () => {
    const { after, house } = goes('rumour', 'works'), { rider, other } = after.stages.trip!.evening!.trick!, melee = { competition: 'melee', id: 'x' } as never;
    const pair = (g: Game): number[] => afterDark(g, melee, rivalsOf(g)).find((h) => h.house === house)!.riders.filter((r) => r.id === rider || r.id === other).map((r) => r.stats.melee), was = (g: Game): number[] => rivalsOf(g).find((h) => h.house === house)!.riders.filter((r) => r.id === rider || r.id === other).map((r) => r.stats.melee);
    expect(numbersOf(melee).sport).toBe('melee');
    expect(pair(after)).toEqual(was(after).map((n) => n - UNDERHAND.rumour.worse));
    expect(marksFor(after, 'rumour').some((m) => m.house === house)).toBe(false);
    let later = after; for (let i = 0; i < UNDERHAND.rumour.weeks; i++) later = nextWeek(later);
    expect(pair(later)).toEqual(was(later));
    // Nobody knows but you.
    expect(after.memory.facts.find((f) => f.what === 'rumour')!.knows).toHaveLength(1);
  });
  it('does nothing but upset whoever was asked, if nothing comes of it', () => {
    for (const t of TRICK_IDS) {
      const { before, after, who } = goes(t, 'nothing');
      expect(after.neighbours).toEqual(before.neighbours); expect(after.house.renown).toBe(before.house.renown); expect(after.house.crowns).toBe(before.house.crowns); expect(after.houses).toEqual(before.houses);
      const k = before.house.knights.find((o) => o.id === who)!, moved = after.house.knights.find((o) => o.id === who)!.loyalty.now - k.loyalty.now;
      expect(Math.sign(moved)).toBe(enjoysIt(k) ? 1 : -1);
      expect(after.house.hurt).toEqual(before.house.hurt);
    }
  });
});

describe('being caught', () => {
  const { before, after, house } = goes('girth', 'caught');
  it('costs what the page says, and never works', () => {
    const { them, others, renown } = UNDERHAND.cost;
    for (const n of before.neighbours.neighbours) expect(feeling(after, n.house)).toBe(Math.max(-6, n.feeling + (n.house === house ? them : others)));
    expect(after.house.renown).toBe(before.house.renown + renown);
    expect(looseAt(after, stageNow(after)!.events.find((o) => kitFor(o) === 'joust')!)).toEqual([]);
    expect(after.house.hurt).toEqual(before.house.hurt);
  });
  it('is watched for the rest of the season, remembered for good, and in the Crier', () => {
    expect(watchedNow(before)).toBe(false); expect(watchedNow(after)).toBe(true);
    const k = inCamp(after)[0]!;
    expect(oddsFor(after, 'bows', k).caught).toBeCloseTo(oddsFor(before, 'bows', k).caught * 2);
    const next = nextWeek(after), said = TRICK_WORDS.crier.yours('Brackenford', '').slice(0, 20);
    expect(JSON.stringify(latest(next))).toContain(said);
    let g = after; while (g.house.season === after.house.season) g = nextWeek(g);
    expect(watchedNow(g)).toBe(false);
    expect(g.memory.facts.some((f) => f.what === 'caught')).toBe(true);
  });
});

describe('what is done to you', () => {
  const lead = (g: Game): Game => ({ ...g, stages: { ...g.stages, results: [{ id: 'x', week: 1, host: null, done: true, events: [{ id: 'x', competition: 'lists', points: { [YOURS]: 50 } as never, house: YOURS }] }] } });
  const seeds = Array.from({ length: 400 }, (_, i) => { const g = lead(away); return { ...g, house: { ...g.house, seed: i + 1 } }; }), nights = seeds.map((g) => ({ g, ...inTheNight(g, false) })), hit = nights.filter((n) => n.toYou);
  it('is only by the two who would, only when you are above them, and never twice in a season', () => {
    expect(hit.length).toBeGreaterThan(20); expect(hit.length).toBeLessThan(200);
    for (const n of hit) expect(UNDERHAND.theirs.styles).toContain(rivalsOf(n.g).find((h) => h.house === n.toYou!.by)!.style);
    expect(seeds.some((g) => inTheNight({ ...g, stages: { ...g.stages, results: [] } }, false).toYou)).toBe(false);
    for (const n of hit) expect(inTheNight(n.game, false).toYou).toBeUndefined();
  });
  it('is found out in the morning, and says who only if they were caught', () => {
    for (const n of hit) {
      const g: Game = { ...n.game, stages: { ...n.game.stages, trip: { ...n.game.stages.trip!, evening: { did: 'early', toYou: n.toYou! } } } }, news = nightNews(g)!, k = inCamp(g).find((o) => o.id === n.toYou!.rider)!, name = rivalsOf(g).find((h) => h.house === n.toYou!.by)!.house;
      expect(news.text).toContain(k.name); expect(news.text).not.toMatch(/[{}]|undefined/);
      expect(news.good).toBe(n.toYou!.came === 'caught');
      expect(news.text.includes(TRICK_WORDS.toYou.nobody)).toBe(n.toYou!.came === 'works');
      expect(n.game.memory.facts.find((f) => f.what === 'tricked')!.knows === undefined).toBe(n.toYou!.came === 'caught');
      const bows = stageNow(g)!.events.find((o) => kitFor(o) === 'bows')!;
      if (n.toYou!.what === 'bows') { expect(wrongBow(g, bows, k.id)).toBe(n.toYou!.came === 'works' ? UNDERHAND.bows : 0); if (n.toYou!.came === 'works') expect(steadied(g, bows, k).archery).toBe(k.stats.archery - UNDERHAND.bows); }
      expect(saved(g)).toEqual(g); void name;
    }
  });
  it('is always caught at a girth if you were with the horses', () => {
    const girths = hit.filter((n) => n.toYou!.what === 'girth');
    expect(girths.length).toBeGreaterThan(0);
    for (const n of girths) expect(inTheNight(n.g, true).toYou!.came).toBe('caught');
  });
});

it('is told every way it can go, saves, and is the same evening however often it is loaded', () => {
  for (const t of TRICK_IDS) for (const came of ['works', 'caught', 'nothing'] as const) {
    const { before, after, house, who } = goes(t, came), { told, did } = eveningStory(after)!;
    expect(told).not.toMatch(/[{}]|undefined|Somebody/); expect(did.some((d) => !d.good)).toBe(came === 'caught');
    expect(saved(after)).toEqual(after);
    expect(must(spendEvening(saved(before), 'underhand', { trick: t, house, who })).stages).toEqual(after.stages);
  }
  expect(spendEvening(away, 'underhand', {}).ok).toBe(false);
  expect(spendEvening(away, 'underhand', { trick: 'girth', house: YOURS as HouseId, who: inCamp(away)[0]!.id }).ok).toBe(false);
});
