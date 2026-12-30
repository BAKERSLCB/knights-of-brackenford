// Pages: who asks, what a teacher does for one, the day they can ride, and the old knight who stays to coach.
import { describe, expect, it } from 'vitest';
import {
  answerAtCourt, asCoach, CHECKS, chooseCoached, coachedNow, gameFrom, giveTo, letCoachGo, MATTERS, mouthsIn, newGame, nextWeek, OPENS, pageBeds, pageIn, pageOf, pupilsOf, raisedHere, ridesAfter, saveOf, sceneAt,
  SCREENS, stayAsCoach, takeInPage, teachersFree, waitingAtCourt, whyNotCoach, type Game,
} from '../../src/knights/game';
import { mainWeeks } from '../../src/knights/court';
import { heroOf } from '../../src/knights/captain';
import { atHome, endOf, HOUSE, knightIn, overallOf, turnOf } from '../../src/knights/house';
import { LOYALTY } from '../../src/knights/loyalty';
import { CHILD_ASKS, COACH, coachOf, grown, makeChild, PAGES, teacherOf, weekWith, type Page } from '../../src/knights/pages';
import { learns, trait } from '../../src/knights/people';
import { makeRng } from '../../src/utils/rng';
import { signedForGood } from './forGood';
import { PLANS, play } from './gameBots';

const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }));
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 9000, renown: 100, owed: 0 } });
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(rich(nextWeek(g)), n - 1) : g);
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const must = <T extends { ok: boolean }>(done: T): Extract<T, { ok: true }> => { if (!done.ok) throw new Error(JSON.stringify(done)); return done as Extract<T, { ok: true }>; };
/** The morning the first child comes. */
const morning = (seed = 7): Game => { let g = rich(start(seed)); while (!g.pages.asking) g = rich(nextWeek(g)); return g; };
/** A child of this age, given to this knight. */
function taught(by: string | null, age = 15, g: Game = morning()): { game: Game; id: string } {
  const game = takeInPage({ ...g, pages: { ...g.pages, asking: { ...g.pages.asking!, age } } }, by);
  return { game, id: game.pages.here[0]!.who.id };
}
const toTheEnd = (g: Game): Game => { const { season } = g.house; let now = g; while (now.house.season === season) now = rich(nextWeek(now)); return now; };
/** Cael has said this season is his last. */
const last = (g: Game): Game => ({ ...g, ageing: { ...g.ageing, notices: { cael: endOf(g.house, g.house.season) } } });

describe('a child who asks', () => {
  it(`comes from turn ${OPENS.pages}, once or twice a season, and never in the week of a main event`, () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const came: Record<number, number> = {};
      // This house does nothing at all, so left alone it would lose the keep, and nobody asks at a barn.
      for (let g = start(seed), i = 0; i < 84; i++, g = nextWeek({ ...g, seat: { ...g.seat, step: 'steady' } })) if (g.pages.asking) {
        expect(turnOf(g.house)).toBeGreaterThanOrEqual(OPENS.pages); expect(mainWeeks(g.house)).not.toContain(g.house.week);
        expect(g.pages.asking.age).toBeGreaterThanOrEqual(PAGES.age[0]); expect(g.pages.asking.age).toBeLessThanOrEqual(PAGES.age[1]);
        expect(waitingAtCourt(g).some((v) => v.matter === 'askPage')).toBe(true);
        came[g.house.season] = (came[g.house.season] ?? 0) + 1;
      }
      for (const season of [2, 3, 4, 5]) expect([1, 2]).toContain(came[season]);
    }
  });
  it('is like nobody else you know, starts small and could go a long way', () => {
    const g = start();
    for (let i = 0; i < 40; i++) {
      const c = makeChild(makeRng(i), g.house.knights);
      expect(g.house.knights.some((k) => k.name === c.name)).toBe(false); expect(c.look.face.beard).toBe('none'); expect(c.traits).toHaveLength(1);
      expect(c.overall).toBeGreaterThanOrEqual(PAGES.overall[0] - 3); expect(c.overall).toBeLessThanOrEqual(PAGES.overall[1] + 3); expect(c.potential - c.overall).toBeGreaterThan(20);
    }
    for (const says of CHILD_ASKS) expect(says.length).toBeLessThanOrEqual(185);
  });
  it('gets a bed and a teacher from one answer at court, and goes home for good from the other', () => {
    const g = morning(), v = waitingAtCourt(g).find((o) => o.matter === 'askPage')!, { answers } = sceneAt(g, v), who = g.pages.asking!;
    expect(saved(g).pages.asking).toEqual(who);
    const yes = must(answerAtCourt(g, v, 0)).game, no = must(answerAtCourt(g, v, answers.length - 1)).game;
    expect(yes.pages).toMatchObject({ asking: null, here: [{ who: { name: who.name }, teacher: teachersFree(g)[0]!.id }] });
    expect(no.pages).toMatchObject({ asking: null, here: [] }); expect(nextWeek(g).pages).toMatchObject({ asking: null, here: [] });
    expect(mouthsIn(yes)).toBe(mouthsIn(g) + 1); expect(yes.house.knights).toHaveLength(g.house.knights.length);
  });
  it('needs a page\u2019s bed: there are two, and the loft makes four', () => {
    const g = morning(), fill = (n: number): Game['pages'] => ({ ...g.pages, asking: null, here: Array.from({ length: n }, (_, i): Page => ({ who: { ...makeChild(makeRng(i), g.house.knights), age: 14 }, xp: 0, teacher: null, lessons: [], since: 1 })) });
    const loft: Game = { ...g, keep: { ...g.keep, rooms: ['pages'], built: 1 } };
    expect(pageBeds(g)).toBe(2); expect(pageBeds(loft)).toBe(4);
    const asked = (from: Game): boolean => { let now = from; for (let i = 0; i < 18; i++) { now = rich(nextWeek(now)); if (now.pages.asking) return true; } return false; };
    expect(asked({ ...g, pages: fill(2) })).toBe(false); expect(asked({ ...loft, pages: fill(2) })).toBe(true);
    expect(takeInPage({ ...g, pages: { ...fill(2), asking: g.pages.asking } }, null).pages.here).toHaveLength(2);
  });
});

describe('a teacher', () => {
  it('has one page, and a page learns faster with one, in what they are best at', () => {
    const { game, id } = taught('cael'), t = teacherOf(knightIn(game.house, 'cael')!), p = pageIn(game, id)!, run = (by: typeof t | null): Page => { let now = p; for (let i = 0; i < 18; i++) now = weekWith(now, by, makeRng(i)); return now; };
    const alone = run(null), with_ = run(t);
    expect(with_.who.overall).toBeGreaterThan(alone.who.overall); expect(with_.who.stats[t.stat]).toBeGreaterThan(alone.who.stats[t.stat] + 5);
    expect(with_.lessons).toMatchObject([{ id: 'cael', weeks: 18 }]); expect(alone.lessons).toEqual([]);
    expect(pageOf(game, 'cael')?.who.id).toBe(id); expect(teachersFree(game).map((o) => o.id)).not.toContain('cael');
    const two: Game = { ...game, pages: { ...game.pages, here: [p, { ...p, who: makeChild(makeRng(3), game.house.knights), teacher: null }] } };
    expect(giveTo(two, two.pages.here[1]!.who.id, 'cael')).toMatchObject({ ok: false });
  });
  it('never takes them past what the teacher can do', () => {
    const { game, id } = taught('cael'), t = { ...teacherOf(knightIn(game.house, 'cael')!), best: 5 }, p = pageIn(game, id)!;
    const by = weekWith(p, t, makeRng(1)).who.stats, xp = weekWith(p, { ...t, best: 99 }, makeRng(1)).who.stats;
    expect(xp[t.stat] - by[t.stat]).toBe(PAGES.lesson);
  });
  it('can teach nothing while they are away, or to a house that owes them money', () => {
    const { game, id } = taught('cael'), away: Game = { ...game, house: { ...game.house, busy: { cael: { kind: 'quest', id: 'q', title: 'A quest', freeFrom: turnOf(game.house) + 5 } } } };
    expect(pageIn(nextWeek(away), id)).toMatchObject({ teacher: 'cael', lessons: [] });
    expect(pageIn(nextWeek({ ...game, house: { ...game.house, crowns: 0, owed: 50 } }), id)!.who.stats).toEqual(pageIn(game, id)!.who.stats);
  });
  it('who has left leaves a page with nobody, and the paper says so', () => {
    const { game, id } = taught('cael'), gone = nextWeek({ ...game, house: { ...game.house, knights: game.house.knights.filter((k) => k.id !== 'cael') } });
    expect(pageIn(gone, id)!.teacher).toBeNull(); expect(JSON.stringify(gone.house.lastWeek!.lines)).toContain('has nobody to learn from');
    expect(SCREENS.find((s) => s.id === 'pages')!.notice!(gone)).toContain(pageIn(gone, id)!.who.name);
  });
  it('has the promise they were made kept, and gets their wish when a page turns out well', () => {
    const g = morning(), with_ = (change: object): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === 'cael' ? { ...k, ...change } : k)) } }), until = turnOf(g.house) + 9;
    const kept = taught('cael', 15, with_({ promise: { id: 'pupil', since: 1, until } })).game;
    expect(knightIn(kept.house, 'cael')!.promise).toBeUndefined(); expect(kept.memory.facts.some((f) => f.what === 'kept' && f.about === 'promise:pupil')).toBe(true);
    const cael = knightIn(g.house, 'cael')!, wants = with_({ loyalty: { ...cael.loyalty, wants: 'pupil' } }), torra = knightIn(g.house, 'torra')!;
    const good: Game = { ...wants, pages: { ...g.pages, raised: [{ id: 'torra', name: torra.name, by: { id: 'cael', name: 'Cael' }, turn: 1 }] } };
    expect(overallOf(torra)).toBeGreaterThanOrEqual(PAGES.good);
    expect(knightIn(nextWeek(wants).house, 'cael')!.loyalty.wants).toBe('pupil'); expect(knightIn(nextWeek(good).house, 'cael')!.loyalty.wants).not.toBe('pupil');
  });
});

describe('the day they can ride', () => {
  it('is the first of the season after they turn sixteen, and you can see who taught them', () => {
    const { game, id } = taught('cael'), { name } = pageIn(game, id)!.who;
    expect(ridesAfter(game, pageIn(game, id)!)).toBe(endOf(game.house, game.house.season)); expect(ridesAfter(game, taught('cael', 14).game.pages.here[0]!)).toBe(endOf(game.house, game.house.season + 1));
    const after = saved(toTheEnd(game)), k = knightIn(after.house, id)!;
    expect(k).toMatchObject({ name, age: 16, joined: turnOf(after.house), hero: { id: 'cael', over: 'taught' } }); expect(heroOf(k, after.house.knights)?.id).toBe('cael');
    expect(k.loyalty.from).toBe(LOYALTY.start.raised); expect(k.contract.until).toBe(endOf(after.house, after.house.season + PAGES.signs - 1));
    expect(raisedHere(after, id)).toMatchObject({ name, by: { id: 'cael', name: 'Cael' } }); expect(pupilsOf(after, 'cael')).toHaveLength(1);
    expect(after.pages.here).toEqual([]); expect(JSON.stringify(after.house.lastWeek!.lines)).toContain(`${name} is sixteen, and rides for you now. Cael taught them everything`);
  });
  it('waits for a knight\u2019s bed, still learning', () => {
    const { game, id } = taught('cael'), others = Array.from({ length: HOUSE.most - game.house.knights.length }, (_, i) => ({ ...knightIn(game.house, 'pip')!, id: `x${i}`, name: `X${i}` }));
    const full = toTheEnd({ ...game, house: { ...game.house, knights: [...game.house.knights, ...others] } });
    // Pages are the first to say so, if everybody else has stayed.
    expect(full.house.knights).toHaveLength(HOUSE.most); expect(pageIn(full, id)!.who.age).toBe(16); expect(JSON.stringify(full.house.lastWeek!.lines)).toContain('bed is taken');
    const room = nextWeek({ ...full, house: { ...full.house, knights: full.house.knights.filter((k) => k.id !== 'x0') } });
    expect(knightIn(room.house, id)).toBeDefined(); expect(room.pages.here).toEqual([]);
  });
  it('comes with one of their teacher\u2019s traits about two times in five, good or bad, and never two about one thing', () => {
    const g = start(), who = { ...makeChild(makeRng(1), g.house.knights), traits: ['cool-head'] }, lessons = [{ id: 'a', name: 'A', weeks: 3, traits: ['sunny'] }, { id: 'b', name: 'B', weeks: 9, traits: ['wobbly-knees', 'rusty'] }];
    const all = Array.from({ length: 600 }, (_, i) => grown({ who, xp: 0, teacher: 'a', lessons, since: 1 }, makeRng(i * 7919)));
    expect(all.filter((r) => r.trait).length / all.length).toBeGreaterThan(0.33); expect(all.filter((r) => r.trait).length / all.length).toBeLessThan(0.47);
    for (const { who: { traits }, by, trait: got } of all) { expect(by!.id).toBe('b'); expect(got === null || ['wobbly-knees', 'rusty'].includes(got)).toBe(true); expect(new Set(traits.map((t) => trait(t).about)).size).toBe(traits.length); }
  });
});

describe('the coach', () => {
  it('is somebody in their last season who is happy here, and who isn\u2019t having a cottage', () => {
    const g = rich(weeksOn(start(), OPENS.pages)), ready = last(g), sour: Game = { ...ready, house: { ...ready.house, knights: ready.house.knights.map((k) => (k.id === 'cael' ? { ...k, loyalty: { ...k.loyalty, now: 30 } } : k)) } };
    expect(whyNotCoach(g, 'cael')).toContain('retiring'); expect(whyNotCoach(ready, 'cael')).toBeNull(); expect(whyNotCoach(sour, 'cael')).toContain('happy enough');
    const m = MATTERS.find((o) => o.id === 'askCoach')!;
    expect(m.callers(ready).map((c) => c.who)).toEqual(['cael']); expect(m.callers(must(stayAsCoach(ready, 'cael')).game)).toEqual([]);
  });
  it('starts when they stop: no bed, half pay, and lessons for whoever you choose', () => {
    const g = must(stayAsCoach(last(rich(weeksOn(start(), OPENS.pages))), 'cael')).game, wage = knightIn(g.house, 'cael')!.wage, stopped = saved(toTheEnd(g)), { coach } = stopped.pages;
    expect(knightIn(stopped.house, 'cael')).toBeUndefined(); expect(coach).toMatchObject({ id: 'cael', pay: Math.max(1, Math.round(wage * COACH.pay)), paid: true }); expect(stopped.pages.staying).toBeNull();
    const k = coachedNow(stopped)!, chosen = atHome(stopped.house).find((o) => o !== k && learns(o.age) && o.stats[coach!.stat] < Math.min(o.ceilings[coach!.stat], coach!.best));
    if (chosen) expect(coachedNow(chooseCoached(stopped, chosen.id))!.id).toBe(chosen.id);
    const after = nextWeek(stopped);
    expect(after.house.lastWeek!.lines).toContainEqual(expect.objectContaining({ what: 'stat', knightId: k.id, stat: coach!.stat, text: expect.stringContaining('coached by Cael') }));
    expect(after.house.lastWeek!.lines).toContainEqual(expect.objectContaining({ crowns: -coach!.pay, text: expect.stringContaining('your coach') }));
    expect(letCoachGo(after).pages.coach).toBeNull();
  });
  it('does nothing in a week after nobody paid them, and can teach a page as well', () => {
    const g = rich(weeksOn(start(), OPENS.pages)), cael = knightIn(g.house, 'cael')!, with_: Game = { ...g, house: { ...g.house, knights: g.house.knights.filter((k) => k !== cael) }, pages: { ...g.pages, coach: coachOf(cael, 1) } };
    expect(asCoach(g, cael).best).toBe(Math.max(...Object.values(cael.stats)));
    const bill = with_.house.knights.reduce((n, k) => n + k.wage, 0), short = nextWeek({ ...with_, village: { ...with_.village, buildings: [] }, house: { ...with_.house, crowns: bill } });
    expect(short.pages.coach!.paid).toBe(false); expect(coachedNow(short)).toBeNull();
    const child = makeChild(makeRng(9), with_.house.knights), page = takeInPage({ ...with_, pages: { ...with_.pages, asking: child, here: [] } }, 'cael');
    expect(page.pages.here[0]!.teacher).toBe('cael'); expect(pageIn(nextWeek(page), child.id)!.lessons).toMatchObject([{ id: 'cael', weeks: 1 }]);
  });
});

it('a house that takes them in ends up with riders it raised, and every one of them says who by', () => {
  const { game } = play(1, 6, PLANS.raise), raised = game.pages.raised.filter((r) => knightIn(game.house, r.id));
  expect(raised.length).toBeGreaterThan(0); saved(game);
  for (const r of raised.filter((o) => o.by)) expect(pupilsOf(game, r.by!.id)).toContain(r);
}, 60_000);
