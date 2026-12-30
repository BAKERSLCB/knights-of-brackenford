// Helping your own at your own stage: what each tilt does, who notices, and what being caught costs.
import { describe, expect, it } from 'vitest';
import { CHECKS, enterCompetition, finish, gameFrom, holdTourney, newGame, nextWeek, rivalsOf, saveOf, sendInvitations, setOffWith, sitOut, nextUp, whyNot, whyNotHold, yourStage, type Game } from '../../src/knights/game';
import { countUp, forecast, HOSTING, noticed, starsFor, tiltOf, watched, WORDS, type Booked, type Champion, type Held, type Plan } from '../../src/knights/hosting';
import { fortunesOf } from '../../src/knights/ui/rivalFortunes';
import { nextJoust, rideOut, SPORTS, suitability, numbersOf, TILT_IDS, type Competition, type TiltId } from '../../src/knights/tourney';
import { withSites } from './onTour';
import { winsWith } from './tiltBots';

const YOURS = 'lastlight-teal', PLAN: Plan = { event: 'lists', events: ['pies', 'poetry'], purse: 'proper', gate: 'fair', extra: 'none' }, mine = { mine: true } as Champion;
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const toWeek = (g: Game, season: number, week = 1): Game => { while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
const base = ((): Game => { const g = toWeek(newGame({ seed: 5, name: 'Brackenford', colours: YOURS }), 2); return withSites({ ...g, house: { ...g.house, crowns: 9000 } }); })();
/** At your own joust, with somebody of yours in it. */
function atTheJoust(tilts?: readonly TiltId[], seed?: number): Game {
  let g = must(sendInvitations(base, { ...PLAN, ...(tilts ? { tilts } : {}) }));
  if (seed !== undefined) g = { ...g, competitions: { ...g.competitions, calendar: g.competitions.calendar.map((o) => (o.id === g.hosting.booked!.offerId ? { ...o, seed } : o)) } };
  g = must(setOffWith(toWeek(g, 2, yourStage(g)!.week), 'host'));
  while (nextUp(g)!.competition !== 'lists') g = sitOut(g);
  const offer = nextUp(g)!; return must(enterCompetition(g, offer.id, [g.house.knights.find((k) => !whyNot(g, offer, k.id))!.id]));
}
const riding = (g: Game): Competition => g.competitions.running!;
const effects = (c: Competition): { yours: string[]; theirs: string[] } => {
  const p = nextJoust(c)!, find = (id: string) => c.entrants.find((e) => e.id === id)!, m = SPORTS.joust.start(1, [find(p.left), find(p.right)], c), ids = (side: 'left' | 'right'): string[] => (m.riders[side].effects ?? []).map((e) => e.id).filter((id) => id.startsWith('tilt'));
  return { yours: ids('left'), theirs: ids('right') };
};
const day = (tilts: readonly TiltId[], seed: number, more: Partial<Plan> = {}): Held => countUp({ ...PLAN, seats: 400, ...more, tilts, offerId: 'x', season: 2, week: 6 } as Booked, { seed }, 100, 1, mine, 0);

describe('tilting it your way', () => {
  it('goes on the offer, and does nothing to a joust between two of theirs', () => {
    const plain = riding(atTheJoust()), all = riding(atTheJoust(TILT_IDS)); expect(plain.offer.hosted).not.toHaveProperty('tilts'); expect(all.offer.hosted!.tilts).toEqual(TILT_IDS);
    expect(effects(plain)).toEqual({ yours: [], theirs: [] }); expect(effects(all)).toEqual({ yours: ['tilt-word'], theirs: ['tilt-wet'] });
    const [a, b] = all.entrants.filter((e) => !all.mine.includes(e.id)), m = SPORTS.joust.start(1, [a!, b!], all); for (const side of ['left', 'right'] as const) expect((m.riders[side].effects ?? []).some((e) => e.id.startsWith('tilt'))).toBe(false);
  });
  it('has your champion meet the worst jouster first, with the same people there', () => {
    const plain = riding(atTheJoust()), kind = riding(atTheJoust(['draw'])), p = nextJoust(kind)!, theirs = kind.entrants.filter((e) => !kind.mine.includes(e.id)), numbers = numbersOf(kind.offer);
    expect(p.yours).toBe(true); expect(suitability(numbers, theirs.find((e) => e.id === p.right)!)).toBe(Math.min(...theirs.map((e) => suitability(numbers, e)))); expect(kind.entrants.map((e) => e.id).sort()).toEqual(plain.entrants.map((e) => e.id).sort());
  });
  it('gives yours every pass that would have been level, by a point, and no other', () => {
    let given = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const c = { ...riding(atTheJoust(['word'])) }, p = nextJoust(c)!, find = (id: string) => c.entrants.find((e) => e.id === id)!;
      let m = SPORTS.joust.start(seed, [find(p.left), find(p.right)], c); while (!m.verdict) m = SPORTS.joust.play(m);
      for (const pass of m.passes) { expect(pass.strikes.left.points).not.toBe(pass.strikes.right.points); if (pass.fired.some((f) => f.id === 'tilt-word')) { given++; expect(pass.edge).toBe('left'); expect(pass.strikes.left.points - pass.strikes.right.points).toBe(1); } }
    }
    expect(given).toBeGreaterThan(5);
  });
  // Over 12,000 stages each is worth 1 to 3 wins in a hundred to an ordinary house: see tiltBots.ts. This is a small look, to see that none has stopped working.
  it('is worth something, and never the whole day', () => {
    const fair = winsWith([], 60, { better: 16 }); for (const t of TILT_IDS) { const more = winsWith([t], 60, { better: 16 }) - fair; expect(more, t).toBeGreaterThan(0); expect(more, t).toBeLessThan(9); }
  }, 60_000);
});

describe('somebody noticing', () => {
  it('never happens to good manners, and is as likely as the page says beyond them', () => {
    expect(TILT_IDS.map((t) => tiltOf({ tilts: [t] }))).toEqual([1, 1, 2]);
    for (const [tilts, risk] of [[[], 0], [['draw'], 0], [['wet'], 0], [['word'], 0.25], [['draw', 'wet'], 0.25], [['draw', 'word'], 0.55], [TILT_IDS, 0.55]] as const) {
      expect(noticed({ tilts })).toBe(risk); const caught = Array.from({ length: 2000 }, (_, seed) => day(tilts, seed)).filter((h) => h.caught).length / 2000; if (risk) expect(Math.abs(caught - risk)).toBeLessThan(0.04); else expect(caught).toBe(0);
    }
    const { stars, renown } = HOSTING.tilt; expect([stars, renown]).toEqual([2, 12]); expect(WORDS.tilt.seen).toMatch(/two stars fewer|two stars, 12 renown/);
  });
  it('takes two stars off whatever the day was worth, and 12 renown', () => {
    const plan = { ...PLAN, purse: 'silly', gate: 'free', extra: 'minstrels', kitchens: true } as const; expect(starsFor(plan, false)).toBe(5); expect(starsFor(plan, false, 0, true)).toBe(3);
    const seed = Array.from({ length: 50 }, (_, i) => i).find((i) => day(['word'], i, { gate: 'free' }).caught)!, h = day(['word'], seed, { gate: 'free' }), was = day([], seed, { gate: 'free' });
    expect(h.stars).toBe(Math.max(1, was.stars - 2)); expect(h.renown).toBe(was.renown - 12 - (h.stars === 1 ? HOSTING.after.renown : 0));
  });
  it('is a scandal: seven cooler houses who never forget, a story in the Crier, and a herald at the next one', () => {
    const tilts = ['draw', 'word'] as const, seed = Array.from({ length: 50 }, (_, i) => i).find((i) => day(tilts, i).caught)!;
    const on = atTheJoust(tilts, seed), before = finish({ ...on, competitions: { ...on.competitions, running: rideOut(riding(on)) } }).game, { held, game } = holdTourney(before)!, feel = (g: Game): number[] => g.neighbours.neighbours.map((n) => n.feeling);
    expect(held.caught).toBe(true); expect(held.tilts).toEqual(tilts); feel(game).forEach((f, i) => expect(f).toBeLessThan(Math.max(-5, feel(before)[i]!)));
    expect(game.memory.facts.filter((f) => f.what === 'scandal').map((f) => f.to.house).sort()).toEqual(rivalsOf(game).map((h) => h.house).sort());
    expect(fortunesOf(game, { house: rivalsOf(game)[0]!.house }).sore).toMatch(/tilted your own stage/); expect(saved(game)).toEqual(game);
    const later = nextWeek(game), paper = later.crier.back[later.crier.back.length - 1]!; expect([paper.lead, ...paper.others].some((s) => s.kind === 'scandal')).toBe(true);
    const next = toWeek(withSites({ ...later, house: { ...later.house, crowns: 9000 } }), 3); expect(watched(next.hosting.held)).toBe(true);
    for (const t of TILT_IDS) expect(whyNotHold(next, { ...PLAN, tilts: [t] })).toBe(WORDS.no.watched); expect(whyNotHold(next, PLAN)).toBeNull();
    // And after a fair one nobody is watching any more.
    expect(watched([...next.hosting.held, { ...held, caught: undefined } as unknown as Held])).toBe(false);
  });
  it('can’t happen when nobody of yours was in it to help', () => {
    let g = must(sendInvitations(base, { ...PLAN, tilts: TILT_IDS })); g = must(setOffWith(toWeek(g, 2, yourStage(g)!.week), 'host')); while (nextUp(g)) g = sitOut(g);
    const { held } = holdTourney(g)!; expect(held.caught).toBeUndefined(); expect(held.tilts).toBeUndefined();
  });
  it('is in the forecast only as a chance, and old shows open without any of it', () => {
    expect(forecast({ ...PLAN, tilts: TILT_IDS }, 100, 1)).toEqual(forecast(PLAN, 100, 1)); expect(watched([])).toBe(false); expect(CHECKS['hosting']!({ fame: 0, booked: null, held: [{ ...day(['draw'], 1), champion: { name: 'x', look: {} }, tilts: 3 }] })).not.toBeNull();
  });
});
