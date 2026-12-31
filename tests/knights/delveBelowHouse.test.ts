// Everywhere else in the house that has to know somebody is down the hole. They are paid, and nothing else happens to them until they are fetched.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { captainOf } from '../../src/knights/captain';
import { DELVE_TUNING, doorsOf, FETCH, goHome, leave, type Trip } from '../../src/knights/delve';
import {
  atCourt, candidates, contractsEnding, drillThem, fetchNow, giveRaise, giveTo, goDown, goFetch, goOn, guestList, hasSaid, hear, holdTheRest, ifCaptain, inTalks, knownPoacher, makeCaptain, makeUp, newGame, nextStop, nextWeek, nobodyStands, oathOn, packFor, partyNow,
  poacherOf, promisesFor, refusesPromise, remembered, sellKnight, sendAway, stageNow, step, teachersFree, undone, waitingAtCourt, whyNotCaptain, whyNotCoach, whyNotDown, whyNotDrill, whyNoTalk, whyNotOn, whyNot, wordOn, type Game,
} from '../../src/knights/game';
import { aboveGround, atHome, downTheHole, endOf, giveStat, giveXp, knightIn, letGo, retire, turnOf, wageBill, weeksIn, whereabouts, type HouseKnight } from '../../src/knights/house';
import { MATTERS } from '../../src/knights/game/matters';
import { lostBelow } from '../../src/knights/game/below';
import { couldGo } from '../../src/knights/game/deals';
import { hiring } from '../../src/knights/game/hiring';
import { memory } from '../../src/knights/game/memory';
import { oathsStep } from '../../src/knights/game/oaths';
import { pages } from '../../src/knights/game/pages';
import { poaching } from '../../src/knights/game/poaching';
import { supper } from '../../src/knights/game/supper';
import { wakeInTents } from '../../src/knights/game/onward';
import { withdrawOffers } from '../../src/knights/neighbours';
import type { WeekStep } from '../../src/knights/house';
import { claims } from '../../src/knights/game/claims';
import { open as knightsPage } from '../../src/knights/ui/screens/knights';
import { open as pagesPage } from '../../src/knights/ui/screens/pages';
import { open as questsPage } from '../../src/knights/ui/screens/quests';
import { StubNode, stubDocument } from '../ui/stubDom';
import { goThere } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));
vi.mock('../../src/knights/ui/chimes', () => ({ stamped: () => {} }));
beforeEach(() => { stubDocument(); });

const FIVE = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal', knights: ['torra', 'pip', 'aldous', 'bram', 'cael'] as never });
const skipTo = (game: Game, season: number, week: number): Game => { let g = game; while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
const later = (from: Game, season: number, week: number): Game => { const g = skipTo(from, season, week); return { ...g, house: { ...g.house, hurt: {}, knights: from.house.knights } }; };
const OPEN = later(FIVE, 2, 5), FLOOR = DELVE_TUNING.black + 1;
function reached(t: Trip, floor: number, fell: readonly string[] = [], each = 20): Trip {
  return {
    ...t, floor, pile: floor * each, at: 'stairs', party: t.party.map((d) => (fell.includes(d.who.id) ? { ...d, health: 0 } : d)),
    log: Array.from({ length: floor }, (_, i) => { const door = doorsOf({ ...t, floor: i + 1 })[0]; return { floor: i + 1, door, front: t.party[0]!.who.id, end: 'beaten' as const, crowns: each, down: i === floor - 1 ? fell : [], answer: null, hurt: 0, last: t.party[0]!.who.id, rushed: false }; }),
  };
}
const must = <R extends { ok: true; game: Game } | { ok: false; message: string }>(r: R): Game => { if (!r.ok) throw new Error(r.message); return r.game; };
/** Somebody left past the Black Door, and the other two home. */
function left(from = OPEN): { game: Game; id: string } {
  const before = must(goDown(from, packFor(from))), t = before.delve.trip!.now, id = t.party[2]!.who.id, stairs = reached(t, FLOOR, [id]), gone = step(step(before, stairs), leave(stairs, id));
  return { game: step(gone, goHome(gone.delve.trip!.now)), id };
}
const { game: LEFT, id: ID } = left(), NAME = knightIn(LEFT.house, ID)!.name;
const WEEK = ((): Game => { let g = LEFT; while (!fetchNow(g)) g = nextWeek(g); return g; })();
/** Change whoever is down there, or anybody else. */
const like = (g: Game, id: string, by: Partial<HouseKnight>): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, ...by } : k)) } });
const them = (g: Game): HouseKnight => knightIn(g.house, ID)!, OTHER = LEFT.house.knights.find((k) => k.id !== ID)!.id;
/** The same week with them safely at home, to show that it is the hole and nothing else. */
const safe = (g: Game): Game => { const { [ID]: _, ...busy } = g.house.busy; return { ...g, house: { ...g.house, busy }, delve: { ...g.delve, below: null } }; };
const run = (s: WeekStep<Game>, g: Game): Game => s.run(g, { turn: turnOf(g.house), short: g.house.short, season: g.house.season, week: g.house.week, lastOfSeason: false, dice: { next: () => 0.5 } as never });
const others = (g: Game): string[] => g.house.knights.filter((k) => k.id !== ID).map((k) => k.id);
const allHurt = (g: Game): Game => ({ ...g, house: { ...g.house, hurt: Object.fromEntries(others(g).map((id) => [id, turnOf(g.house) + 3])) } });

describe('before the week ends', () => {
  it('says so first of all, in the week they can be fetched, and not before', () => {
    expect(undone(LEFT).some((u) => u.screen === 'delve')).toBe(false);
    expect(undone(WEEK)[0]).toEqual({ what: `${NAME} is still down the hole`, cost: 'They die as the week ends.', screen: 'delve' });
  });
  it('says the skeletons will bring them when nobody can stand', () => {
    const g = allHurt(WEEK); expect(nobodyStands(g)).toBe(true); expect(undone(g)[0]).toEqual({ what: `${NAME} is still down the hole`, cost: FETCH.stands, screen: 'delve' });
  });
  it('still says it with somebody on the way down to them, and only stops once they are on the stairs together', () => {
    const g = must(goFetch(WEEK, packFor(WEEK))), t = g.delve.trip!.now, rows = undone(g).filter((u) => u.screen === 'delve');
    expect(rows).toEqual([{ what: `${NAME} is still down the hole`, cost: 'They die as the week ends.', screen: 'delve' }, { what: `You are on the way down to ${NAME}`, cost: `They come home without ${NAME}.`, screen: 'delve' }]);
    const found: Trip = reached({ ...t, party: [...t.party, { who: t.fetch!.who, health: 6, wind: 50 }] }, t.fetch!.floor, [], 0), up: Game = { ...g, delve: { ...g.delve, trip: { before: found, now: found } } };
    expect(undone(up).filter((u) => u.screen === 'delve')).toEqual([{ what: `You are bringing ${NAME} home`, cost: `They come home with ${NAME}.`, screen: 'delve' }]);
    // It is true: the week does bring them home.
    const after = nextWeek(up); expect(knightIn(after.house, ID)).toBeDefined(); expect(after.delve.below).toBeNull(); expect(remembered(after)).toHaveLength(0);
    // And so is the other: left as it stands, nobody gets to them.
    expect(remembered(nextWeek(g)).map((o) => o.id)).toEqual([ID]);
  });
});

describe('going straight on', () => {
  it('is refused while somebody is down there', () => {
    expect(whyNotOn(LEFT)).toBe(`Not with ${NAME} down the hole.`); expect(whyNotOn(OPEN)).toBeNull();
    let g = OPEN; while (!stageNow(g) || stageNow(g)!.host === g.house.colours || !nextStop(g) || atHome(g.house).length < 3) g = nextWeek(g);
    const over = holdTheRest(goThere(g)), who = partyNow(over)[0]!, down: Game = { ...over, delve: { ...over.delve, below: LEFT.delve.below! } };
    expect(goOn(over, [who.id]).ok).toBe(true); expect(goOn(down, [who.id])).toEqual({ ok: false, message: `Not with ${NAME} down the hole.` });
    // Everybody going home is always an answer.
    expect(goOn(down, []).ok).toBe(true);
  });
  it('never puts anybody in a tent who is down the hole', () => {
    const next = LEFT.competitions.calendar.find((o) => o.stage && o.week > LEFT.house.week)!, g: Game = { ...LEFT, house: { ...LEFT.house, week: next.week - 1 } }, was = { stage: 'before', how: 'wagon' as const, cargo: [], on: [ID, OTHER] };
    expect(wakeInTents(g, was as never, () => 'x').house.busy[ID]?.kind).toBe('below'); expect(wakeInTents(g, was as never, () => 'x').stages.trip).toBeNull();
  });
});

describe('what doesn’t happen to them', () => {
  it('is in one place, and is told from being sent anywhere else', () => {
    expect(downTheHole(WEEK.house, ID)).toBe(true); expect(downTheHole(WEEK.house, OTHER)).toBe(false); expect(aboveGround(WEEK.house).map((k) => k.id)).toEqual(others(WEEK)); expect(atHome(WEEK.house).map((k) => k.id)).not.toContain(ID);
    const under = must(goFetch(WEEK, packFor(WEEK))); for (const { who } of under.delve.trip!.now.party) expect(downTheHole(under.house, who.id)).toBe(false);
  });
  it('they are still paid', () => {
    const next = nextWeek({ ...LEFT, house: { ...LEFT.house, crowns: 2000, owed: 0 } }); expect(wageBill(LEFT.house)).toBe(LEFT.house.knights.reduce((n, k) => n + k.wage, 0)); expect(next.house.lastWeek!.lines.some((l) => l.what === 'wages' && l.text === `Wages for ${LEFT.house.knights.length} knights`)).toBe(true);
  });
  it('learns nothing, whoever is giving the lessons', () => {
    expect(giveXp(LEFT.house, ID, 500, 'x', 'x')).toBe(LEFT.house); expect(giveStat(LEFT.house, ID, 'lance' as never, 5, 'x')).toBe(LEFT.house); expect(giveXp(safe(LEFT).house, ID, 500, 'x', 'x')).not.toBe(safe(LEFT).house);
    let g = LEFT; const was = them(g); while (!fetchNow(g)) { g = nextWeek(g); expect(them(g).xp).toBe(was.xp); expect(them(g).stats).toEqual(was.stats); }
    expect(whyNotDrill(WEEK, ID)).toBe('Down the hole'); expect(drillThem(WEEK, ID, true).stages.drill).not.toContain(ID);
  });
  it('can’t be sent away, sold or let go home, and nor can the last one who could fetch them', () => {
    const two: Game = { ...LEFT, house: { ...LEFT.house, knights: LEFT.house.knights.filter((k) => k.id === ID || k.id === OTHER) } };
    expect(sendAway(LEFT, ID).ok).toBe(false); expect(sellKnight(LEFT, ID, 'dragon', 50, 'x')).toEqual({ ok: false, message: 'Down the hole.' });
    expect(letGo(two.house, OTHER).ok).toBe(false); expect(sellKnight(two, OTHER, 'dragon', 50, 'x').ok).toBe(false); expect(retire(two.house, OTHER)).toBe(two.house); expect(couldGo(two, atHome(two.house))).toEqual([]);
    expect(letGo(safe(two).house, OTHER).ok).toBe(true); expect(retire(LEFT.house, ID)).toBe(LEFT.house);
    const post = [{ letter: 'x', house: 'dragon', turn: turnOf(LEFT.house), details: {}, offer: { knightId: ID, crowns: 5 } }] as never, g: Game = { ...LEFT, neighbours: { ...LEFT.neighbours, post } };
    expect(withdrawOffers(g.neighbours, [ID]).post).toHaveLength(0); expect(nextWeek(g).neighbours.post.some((p) => p.offer?.knightId === ID)).toBe(false);
  });
  it('won’t talk about a contract, and nobody else talks to them about one', () => {
    const ends = endOf(LEFT.house, LEFT.house.season), late: Game = like({ ...LEFT, house: { ...LEFT.house, week: weeksIn(LEFT.house) - 1, busy: { [ID]: { ...LEFT.house.busy[ID]!, freeFrom: ends + 2 } } } }, ID, { contract: { signed: 1, until: ends }, loyalty: { ...them(LEFT).loyalty, now: 5 } });
    expect(inTalks(safe(late), them(late))).toBe(true); expect(inTalks(late, them(late))).toBe(false); expect(whyNoTalk(late, them(late))).toBe('Down the hole.'); expect(contractsEnding(late).map((k) => k.id)).not.toContain(ID);
    const talk = { talk: { id: ID, house: 'dragon' as const, since: 1, told: true as const }, season: late.house.season };
    expect(poacherOf({ ...safe(late), poaching: talk }, them(late))).toBe('dragon'); expect(knownPoacher({ ...late, poaching: talk }, them(late))).toBeNull(); expect(poaching.morning!({ ...late, poaching: talk }).poaching.talk).toBeNull();
    for (let seed = 1; seed < 60; seed++) expect(poaching.morning!({ ...late, house: { ...late.house, seed }, poaching: { talk: null, season: 0 } }).poaching.talk?.id).not.toBe(ID);
  });
  it('is never still there when a season ends, so no contract runs out on them', () => {
    let g = LEFT; const season = g.house.season; while (g.house.season === season) { if (g.delve.below) expect(g.house.week).toBeLessThan(weeksIn(g.house)); g = nextWeek(g); }
    expect(g.delve.below).toBeNull();
  });
  it('can’t ride for your land, so a house where everybody else is in bed isn’t to blame for not turning up', () => {
    const { land } = WEEK.house, due: Game = { ...WEEK, house: { ...WEEK.house, land: { ...land, plots: { ...land.plots, rows: { ...land.plots.rows, owner: 'you' } } } }, claims: { ...WEEK.claims, theirs: { house: 'dragon', why: 'hedge', plot: 'rows', heard: 1, rides: turnOf(WEEK.house), ended: null } } }, on = (g: Game): string | null | undefined => run(claims.steps![0]!, g).claims.theirs?.ended;
    expect(on(allHurt(due))).toBe('lapsed'); expect(on(due)).toBe('lost');
  });
  it('has no chair at the feast', () => { expect(guestList(LEFT, 'roast' as never).find((o) => o.guest.knightId === ID)?.why).toBe('Down the hole'); });
  it('teaches nobody, and nobody asks them to', () => {
    const page = { who: { ...them(LEFT), id: 'kid', name: 'Kid', age: 13 }, xp: 0, teacher: null, lessons: [], since: 1 } as never, g: Game = { ...LEFT, pages: { ...LEFT.pages, here: [page] } };
    expect(teachersFree(g).map((t) => t.id)).toEqual(expect.arrayContaining(others(g))); expect(teachersFree(g).map((t) => t.id)).not.toContain(ID); expect(giveTo(g, 'kid', ID)).toEqual({ ok: false, message: 'Down the hole' });
    expect(whyNotCoach({ ...g, ageing: { ...g.ageing, notices: { [ID]: endOf(g.house, g.house.season) } } }, ID)).toBe('Down the hole');
    // Whoever they were teaching already waits for them, and learns by themselves.
    const had: Game = { ...LEFT, pages: { ...LEFT.pages, here: [{ ...(page as object), teacher: ID } as never] } }, on = pages.steps!.find((s) => s.id === 'pages-lessons')!.run(had, { turn: turnOf(had.house) } as never);
    expect(on.pages.here[0]!.teacher).toBe(ID); expect(on.pages.here[0]!.lessons).toEqual([]);
  });
  it('is neither made captain nor replaced as captain', () => {
    expect(whyNotCaptain(LEFT, ID)).toBe('Down the hole.'); expect(makeCaptain(LEFT, ID).ok).toBe(false); expect(ifCaptain(LEFT, ID)).toBeNull();
    const none: Game = { ...LEFT, house: { ...LEFT.house, knights: LEFT.house.knights.map(({ captain: _, ...k }) => k) } }, led = like(none, ID, { captain: { since: 1 } as never });
    expect(captainOf(led.house.knights)?.id).toBe(ID); expect(makeCaptain(led, OTHER)).toEqual({ ok: false, message: `Not with ${NAME} down the hole.` }); expect(makeCaptain(none, OTHER).ok).toBe(true); expect(makeCaptain(safe(led), OTHER).ok).toBe(true);
  });
  it('is promised nothing, given nothing, and argues about nothing', () => {
    const { oath: _, promise: _p, ...bare } = them(LEFT), clean: Game = { ...LEFT, house: { ...LEFT.house, knights: LEFT.house.knights.map((k) => (k.id === ID ? bare : k)) } };
    expect(refusesPromise(clean, ID, 'raise')).toBe('Down the hole.'); expect(promisesFor(clean, ID)).toEqual([]); expect(promisesFor(safe(clean), ID).length).toBeGreaterThan(0);
    const owed = like(clean, ID, { promise: { id: 'raise', since: 1, until: turnOf(LEFT.house) + 1 } }); expect(wordOn(safe(owed), them(owed))?.raise).toBeGreaterThan(0); expect(wordOn(owed, them(owed))?.raise).toBeNull(); expect(giveRaise(owed, ID)).toEqual({ ok: false, message: 'Down the hole.' });
    const sworn = like(clean, ID, { oath: { id: 'crowd', since: 1, saved: 5 } }), sworn2 = like(clean, ID, { oath: { id: 'idle', since: 1, saved: 5 } });
    expect(oathOn(safe(sworn2), them(sworn2))?.now).toBe('atRisk');
    for (const g of [sworn, sworn2]) { expect(oathOn(g, them(g))?.now).toBe('kept'); expect(run(oathsStep, g).house.diary.lines).toEqual(g.house.diary.lines); expect(makeUp(g, ID).ok).toBe(false); }
    // Nor does anybody argue about them.
    const about = like(clean, OTHER, { oath: { id: 'only', since: 1, saved: 5 }, order: them(clean).order }), alone: Game = { ...about, house: { ...about.house, knights: about.house.knights.filter((k) => k.id === ID || k.id === OTHER) } };
    expect(oathOn(safe(alone), knightIn(alone.house, OTHER)!)?.now).toBe('atRisk'); expect(oathOn(alone, knightIn(alone.house, OTHER)!)?.now).toBe('kept');
  });
  it('gets no wish, and nobody starts or stops looking up to them', () => {
    const step2 = (id: string): WeekStep<Game> => memory.steps!.find((s) => s.id === id)!, led = like(like(LEFT, ID, { captain: { since: 1 } as never }), ID, { loyalty: { ...them(LEFT).loyalty, wants: 'captaincy' } });
    const plain = run(step2('memory-wishes'), led); expect(them(plain).loyalty.wants).toBe('captaincy'); expect(them(run(step2('memory-wishes'), safe(led))).loyalty.wants).not.toBe('captaincy');
    const all = LEFT.house.knights.map(({ hero: _, bond: _b, ...k }) => ({ ...k, joined: 1, order: them(LEFT).order, ...(k.id === ID ? { stats: Object.fromEntries(Object.keys(k.stats).map((s) => [s, 99])) as never } : {}) })), g: Game = { ...LEFT, house: { ...LEFT.house, knights: all } };
    const heroesOf = (o: Game): (string | undefined)[] => o.house.knights.filter((k) => k.id !== ID).map((k) => k.hero?.id);
    expect(heroesOf(run(step2('memory-heroes'), safe(g)))).toContain(ID); const now = run(step2('memory-heroes'), g); expect(heroesOf(now)).not.toContain(ID); expect(them(now).hero).toBeUndefined(); expect(now.house.diary.lines.slice(g.house.diary.lines.length).some((l) => l.text.includes(NAME))).toBe(false);
    const fond = like(g, OTHER, { hero: { id: ID, over: 'best', since: 1, owed: 0 } as never }); expect(knightIn(run(step2('memory-heroes'), fond).house, OTHER)!.hero?.id).toBe(ID);
  });
  it('says nothing at court, and nobody comes about them', () => {
    const g: Game = { ...LEFT, court: { ...LEFT.court, waiting: [{ matter: 'tiredLegs', who: ID, about: [], since: turnOf(LEFT.house), until: turnOf(LEFT.house) + 2 }, { matter: 'quarrel', who: OTHER, about: [ID], since: turnOf(LEFT.house), until: turnOf(LEFT.house) + 2 }] as never } };
    expect(waitingAtCourt(g)).toEqual([]); expect(atCourt(g)).toEqual([]); expect(waitingAtCourt(safe(g)).length).toBeGreaterThan(0);
    let n = LEFT; while (!fetchNow(n)) { n = nextWeek(n); for (const m of MATTERS) for (const c of m.callers(n)) expect(c.who, m.id).not.toBe(ID); for (const v of n.court.waiting) expect([v.who, ...v.about]).not.toContain(ID); }
  });
});

describe('on every list', () => {
  it('is only ever “Down the hole”, with no number of weeks', () => {
    const w = whereabouts(LEFT.house, ID); expect(w.at === 'busy' && w.errand.title).toBe('Down the hole');
    let seen = 0;
    for (let g = LEFT; g.delve.below; g = nextWeek(g)) {
      for (const o of g.competitions.calendar.filter((x) => x.week >= g.house.week)) { seen++; expect(whyNot(g, o, ID)).toBe('Down the hole'); }
      for (const o of g.quests.offers) { const c = candidates(g, o).find((x) => x.knight.id === ID)!; expect(c.busy).toBe('Down the hole'); }
    }
    expect(seen).toBeGreaterThan(0);
  });
  /** A page as it is drawn, and what the steward was told to say on it. */
  const page = (open: typeof knightsPage, g: Game, about?: string): { node: StubNode; told: string[]; said: string[] } => {
    const told: string[] = [], said: string[] = [], desk = { game: () => g, set: () => {}, say: (t: string) => { said.push(t); }, tell: (id: string) => { told.push(id); }, go: () => {} };
    return { node: open(desk as never, about).node as unknown as StubNode, told, said };
  };
  it('says so on the knights’ page, faint on the list, with nothing to press and no weeks', () => {
    const g = like({ ...WEEK, legs: { ...WEEK.legs, tiredness: { ...WEEK.legs.tiredness, [ID]: 100 } } }, ID, { oath: { id: 'crowd', since: 1, saved: 5 } }), { node, told } = page(knightsPage, g, ID);
    const rows = node.all().filter((n) => n.className.includes('kh-pick ') || n.className.endsWith('kh-pick')), faint = rows.filter((n) => n.className.includes('is-below'));
    expect(faint).toHaveLength(1); expect(faint[0]!.textContent).toContain(NAME); expect(faint[0]!.textContent).toContain('down the hole');
    const card = node.all().find((n) => n.className.includes('kh-knight'))!.textContent; expect(card).toContain('Down the hole'); expect(card).not.toContain('Busy:'); expect(card).not.toMatch(/weeks? at home would/);
    expect(told).toContain('below'); expect(page(knightsPage, LEFT, ID).told).not.toContain('below'); expect(page(knightsPage, safe(g), ID).node.textContent).toMatch(/weeks? at home would/);
  });
  it('says so to anybody choosing a party or a teacher', () => {
    let g = LEFT; while (!g.quests.offers.length && g.delve.below) g = nextWeek(g);
    const quests = page(questsPage, { ...g, quests: { ...g.quests, offers: g.quests.offers.length ? g.quests.offers : [{ id: 'q0', questId: 'siege', since: 1, lastWeek: 18 }] as never } }), tile = quests.node.querySelectorAll('[data-knight]').find((n) => n.attrs['data-knight'] === ID)!;
    expect(tile.attrs['aria-disabled']).toBe('true'); tile.click(); expect(quests.said).toEqual([`${NAME}: down the hole.`]);
    const kid = { who: { ...them(LEFT), id: 'kid', name: 'Kid', age: 13 }, xp: 0, teacher: null, lessons: [], since: 1 } as never, pick = page(pagesPage, { ...LEFT, pages: { ...LEFT.pages, here: [kid] } }, 'kid').node.all().find((n) => n.tagName === 'BUTTON' && n.textContent.startsWith(NAME))!;
    expect(pick.textContent).toContain('Down the hole');
  });
  it('has the steward say one thing about it, once', () => { const said = hear(WEEK, 'below')!; expect(said.text).toBe('They have half a blanket and the end of a loaf. Go and get them.'); expect(hasSaid(said.game, 'below')).toBe(true); expect(hear(said.game, 'below')).toBeNull(); });
});

describe('afterwards', () => {
  const gone = lostBelow(WEEK, WEEK.delve.below!), night = nextWeek(WEEK);
  it('nobody jokes about supper that night, and they do again the week after', () => {
    expect(night.house.lastWeek!.lines.some((l) => l.what === 'lostBelow')).toBe(true); expect(night.supper.heard).toBeNull(); expect(nextWeek(night).supper.heard).not.toBeNull(); expect(supper.check!(night.supper)).toBeNull();
  });
  it('nobody new is ever called the same', () => {
    // Somebody on the board, with everybody they might be mixed up with gone but for this one.
    const board = hiring.morning!(gone).hiring.candidates, kept = board.map((c) => c.recruit).filter((r) => !gone.hiring.candidates.some((c) => c.recruit.id === r.id)); expect(kept.length).toBeGreaterThan(0);
    for (const r of kept) {
      const named: Game = { ...gone, delve: { ...gone.delve, graves: [...remembered(gone), { ...remembered(gone)[0]!, id: 'x', name: r.name }] } };
      expect(hiring.morning!(named).hiring.candidates.map((c) => c.recruit.name).filter((n) => !gone.hiring.candidates.some((c) => c.recruit.name === n))).not.toContain(r.name);
    }
    for (let g = night, n = 0; n < 40; g = nextWeek(g), n++) for (const name of [...g.hiring.candidates.map((c) => c.recruit.name), ...(g.pages.asking ? [g.pages.asking.name] : []), ...g.houses.houses.flatMap((h) => h.riders.map((r) => r.name))]) expect(name).not.toBe(NAME);
  });
  it('is not somebody you have met before, or who is looking for a house', () => { expect(night.contracts.free.map((f) => f.knight.id)).not.toContain(ID); expect(night.houses.houses.flatMap((h) => h.riders).map((r) => r.id)).not.toContain(ID); });
  it('leaves the house whole: every week after it can still be played', () => { let g = night; for (let n = 0; n < 30; n++) g = nextWeek(g); expect(g.house.knights.length).toBeGreaterThan(0); });
});

describe('what the first reading of it got wrong', () => {
  const wake = (): Game => { let g = LEFT; while (!fetchNow(g)) g = nextWeek(g); return g; };
  const WEEK = wake(), turn = turnOf(WEEK.house), others = WEEK.house.knights.filter((k) => k.id !== ID).map((k) => k.id);
  const lost = (): Game => nextWeek(WEEK);
  it('keeps its word about the skeletons, even when somebody would be up by the morning', () => {
    for (const weeks of [1, 2, 3]) {
      const all = { ...WEEK, house: { ...WEEK.house, hurt: Object.fromEntries(others.map((id) => [id, turn + weeks])) } }; expect(undone(all)[0]!.cost).toBe(FETCH.stands);
      const on = nextWeek(all); expect(knightIn(on.house, ID), `${weeks}`).toBeDefined(); expect(remembered(on)).toEqual([]);
    }
  });
  it('has nobody who didn’t come back up under a mask, or at the top of the jousters', () => {
    const points = { ...WEEK, stages: { ...WEEK.stages, jousters: { ...WEEK.stages.jousters, [ID]: { name: NAME, house: WEEK.house.colours, points: 99, won: 30, fell: 0 } } } } as unknown as Game, g = nextWeek(points);
    expect(remembered(g).map((x) => x.id)).toEqual([ID]); expect(g.stranger.old.some((k) => k.id === ID)).toBe(false); expect(g.stages.jousters?.[ID]).toBeUndefined();
  });
  it('says so if somebody did go back, and couldn’t get to them', () => {
    expect(remembered(lost())[0]!.tried).toBeUndefined();
    const went = must(goFetch(WEEK, packFor(WEEK))), t = went.delve.trip!.now, back = step(went, goHome(reached(t, t.floor, [], 0)));
    expect(remembered(nextWeek(back))[0]!.tried).toBe(true);
    // And somebody sent somewhere else since is still there.
    const id = t.party[0]!.who.id, away = { ...back, house: { ...back.house, busy: { ...back.house.busy, [id]: { kind: 'quest' as const, id: 'q', title: 'A quest', freeFrom: turn + 4 } } } };
    expect(whereabouts(nextWeek(away).house, id)).toMatchObject({ at: 'busy', errand: { kind: 'quest' } });
  });
  it('waits with a promise, and with a quarrel, until they are back', () => {
    const [other] = others as [string], bound = (k: HouseKnight): HouseKnight => (k.id === ID ? { ...k, promise: { id: 'raise', since: 1, until: turn - 1 }, bond: { with: other, feeling: 'notSpeaking', since: 1, until: turn } } : k.id === other ? { ...k, bond: { with: ID, feeling: 'notSpeaking', since: 1, until: turn } } : k) as HouseKnight;
    const early = { ...LEFT, house: { ...LEFT.house, knights: LEFT.house.knights.map(bound) } }; expect(undone({ ...WEEK, house: { ...WEEK.house, knights: WEEK.house.knights.map(bound) } }).some((u) => u.what.includes('Your word'))).toBe(false);
    let g: Game = early; while (!fetchNow(g)) g = nextWeek(g);
    expect(knightIn(g.house, ID)).toMatchObject({ promise: { id: 'raise' }, bond: { with: other } });
    const went = must(goFetch(g, packFor(g))), t = went.delve.trip!.now, got = step(went, goHome({ ...reached(t, t.fetch!.floor, [], 0), party: [...t.party, { who: t.fetch!.who, health: 6, wind: 50 }] }));
    expect(knightIn(got.house, ID)!.promise!.until).toBe(turn + 2);
  });
  it('has nothing funny to say about why the hole is shut', () => { expect(whyNotDown(lost())).toBe('Shut until next season.'); });
  it('plays on with a stone that has lost its face', () => {
    let g: Game = lost(); g = { ...g, delve: { ...g.delve, graves: remembered(g).map(({ figure: _, ...rest }) => rest as never) } };
    for (let i = 0; i < 30; i++) g = nextWeek(g);
    expect(remembered(g)).toHaveLength(1);
  });
});
