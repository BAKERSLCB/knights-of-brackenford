// The best jouster of the season: counting every champion's jousts, giving out the gold plume, and what wearing it does.
import { describe, expect, it } from 'vitest';
import { bareheaded, figureFrame, figureKey, portraitArt, withPlume } from '../../src/art/knights';
import { asSeen, bestJousters, canEnter, CHECKS, enterCompetition, eventOver, finish, gameFrom, hasPlume, heldToday, isOver, leaveThemToIt, newGame, nextUp, nextWeek, onTour, rivalsOf, saveOf, sitOut, stageNow, whyLoyal, whyNot, type Game } from '../../src/knights/game';
import { giveThePlume } from '../../src/knights/game/plume';
import { worthOf } from '../../src/knights/houses';
import { plumeMoment } from '../../src/knights/postcard/moments';
import { jousterRows, jousterTable, STAGES, withJousts, type Jouster } from '../../src/knights/stages';
import { isPassing, type Competition } from '../../src/knights/tourney';
import { race } from '../../src/knights/ui/rivalRace';
import { oldSeason, setOut } from './onTour';

const start = (seed = 5): Game => newGame({ seed, name: 'House Test', colours: 'dragon' });
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** A whole season, entering every joust that anybody can. Gives back every champions' joust there was, and the game on the night of the Grand Tourney. */
function season(seed: number): { game: Game; jousts: Competition[] } {
  let g = start(seed);
  const jousts: Competition[] = [];
  for (;;) {
    g = setOut(g);
    for (let o = nextUp(g); o; o = nextUp(g)) {
      const id = g.house.knights.find((k) => whyNot(g, o!, k.id) === null)?.id, done = id && (o.competition === 'lists' || o.competition === 'grand') && canEnter(g, o) ? enterCompetition(g, o.id, [id]) : null;
      if (done?.ok) { g = done.game; while (!isOver(g.competitions.running!)) g = leaveThemToIt(g); g = finish(g).game; } else g = sitOut(g);
    }
    jousts.push(...heldToday(g).filter((c) => c.offer.competition === 'lists' || c.offer.competition === 'grand'));
    if (stageNow(g)?.host === null) return { game: g, jousts };
    g = nextWeek(g);
  }
}
const jouster = (over: Partial<Jouster>): Jouster => ({ name: 'Ann', house: 'emerald', points: 3, won: 3, falls: 0, fell: 0, ...over });

describe('the best jouster of the season', () => {
  const { game, jousts } = season(5);

  it('counts every champion of every house, and adds up', () => {
    const table = bestJousters(game), all = game.stages.jousters!;
    expect(jousts.length).toBeGreaterThan(3); expect(onTour(game)).toBe(true);
    let points = 0;
    for (const c of jousts) for (const b of c.bouts) if (b.by !== 'walkover' && (c.mine.includes(b.winner) || !isPassing({ id: b.winner }))) points += (c.offer.stage!.host ? 1 : 2) + (b.fallen && b.fallen !== b.winner ? 1 : 0);
    expect(table.reduce((n, j) => n + j.points, 0)).toBe(points);
    expect(new Set(jousts.flatMap((c) => c.entrants.map((e) => e.house))).size).toBeGreaterThanOrEqual(8);
    for (const c of jousts) for (const e of c.entrants) if ((c.mine.includes(e.id) || !isPassing(e)) && c.bouts.some((b) => b.by !== 'walkover' && (b.left === e.id || b.right === e.id))) expect(all[e.id], e.name).toBeDefined();
    expect(Object.keys(all).some((id) => isPassing({ id }))).toBe(false);
    expect(table.map((j) => j.place)).toEqual(table.map((_, i) => i + 1));
  });

  it('gives the plume to the first of them after the Grand Tourney, for a year', () => {
    const [best] = bestJousters(game);
    expect(game.stages.plume).toMatchObject({ season: 1, id: best!.id, points: best!.points });
    const next = nextWeek(game);
    expect(next.house.season).toBe(2); expect(next.stages.jousters).toEqual({}); expect(hasPlume(next, best!.id)).toBe(true);
    expect(saved(next)).toEqual(next);
  });

  it('counts an event once, and nothing but the champions', () => {
    const c = jousts[0]!;
    expect(eventOver(game, c)).toBe(game);
    expect(withJousts({}, { ...c, offer: { ...c.offer, stage: undefined } as unknown as Competition['offer'] })).toEqual({});
    const walked = { ...c, bouts: c.bouts.map((b) => ({ ...b, by: 'walkover' })) };
    expect(withJousts({}, walked)).toEqual({});
  });

  it('settles a tie by who fell less, and always shows the best of yours', () => {
    const all = { a: jouster({ fell: 2 }), b: jouster({ fell: 1 }), c: jouster({ fell: 1, house: 'dragon' }), d: jouster({ points: 9 }), e: jouster({ points: 0 }), f: jouster({ points: 8 }), g: jouster({ points: 7 }), h: jouster({ points: 6 }), i: jouster({ points: 5 }) };
    const table = jousterTable(all, 'dragon');
    expect(table.map((j) => j.id)).toEqual(['d', 'f', 'g', 'h', 'i', 'c', 'b', 'a']);
    expect(jousterRows(table, 'dragon').map((j) => j.id)).toEqual(['d', 'f', 'g', 'h', 'i', 'c']);
    expect(jousterRows(table, 'emerald')).toHaveLength(STAGES.plume.shown);
  });

  it('is worth renown, a memory and a postcard if they are yours', () => {
    const base = start(), k = base.house.knights[0]!, mine: Game = { ...base, stages: { ...base.stages, jousters: { [k.id]: jouster({ name: k.name, house: 'dragon' }) } } }, after = giveThePlume(mine);
    expect(after.house.renown - mine.house.renown).toBe(STAGES.plume.renown);
    const now = after.house.knights[0]!;
    expect(whyLoyal(after, now)[0]!.text).toMatch(/best jouster of the season/); expect(now.loyalty.now).toBeGreaterThan(k.loyalty.now);
    expect(plumeMoment(after)).toMatchObject({ about: k.id }); expect(saved(after)).toEqual(after);
    const theirs = giveThePlume({ ...base, stages: { ...base.stages, jousters: { 'rival-0-0': jouster({}) } } });
    expect(theirs.house.renown).toBe(base.house.renown); expect(plumeMoment(theirs)).toBeNull(); expect(theirs.memory).toBe(base.memory);
    // Nobody won a thing: last year's holder doesn't keep it.
    expect(giveThePlume({ ...after, stages: { ...after.stages, jousters: {} } }).stages.plume).toBeUndefined();
  });

  it('puts a rider’s price up a fifth', () => {
    const r = rivalsOf(game)[0]!.riders[0]!;
    expect(worthOf(r, 2, true) / worthOf(r, 2)).toBeCloseTo(1.2);
  });

  it('opens a save from before anybody counted, and starts from there', () => {
    const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as { sections: Record<string, Record<string, unknown>> };
    delete sections.stages!.jousters; delete sections.stages!.plume;
    expect(CHECKS.stages!(sections.stages)).toBeNull();
    const old = gameFrom(sections)!;
    expect(bestJousters(old)).toEqual([]); expect(hasPlume(old, 'torra')).toBe(false);
    for (const bad of [{ jousters: { a: { ...jouster({}), points: -1 } } }, { jousters: 3 }, { plume: { id: 'a' } }]) expect(CHECKS.stages!({ ...sections.stages, ...bad })).not.toBeNull();
  });

  it('takes the race’s page away on the tour, and leaves it to an old season', () => {
    const tour = start(), old = oldSeason(tour);
    expect(race.page!.when!(tour)).toBe(false); expect(race.page!.when!(old)).toBe(true);
  });
});

describe('the gold plume', () => {
  const torra = start().house.knights[0]!, pixels = (who: Parameters<typeof figureFrame>[0], mode: 'foot' | 'mounted') => figureFrame(who, { house: 'dragon', mode, state: 'idle', frame: 0 }).data;
  it('is drawn on whoever has it, yours or theirs, and comes off with the helmet', () => {
    const base = start(), them = rivalsOf(base)[0]!.riders[0]!, wears = (id: string): Game => ({ ...base, stages: { ...base.stages, plume: { season: 1, id, name: 'x', house: 'emerald', points: 3 } } });
    expect(asSeen(base, torra).look.plume).toBeUndefined();
    expect(asSeen(wears(torra.id), torra).look.plume).toBe(true); expect(asSeen(wears(them.id), them).look.plume).toBe(true); expect(asSeen(wears(them.id), torra).look.plume).toBeUndefined();
    const plumed = withPlume(torra), face = them.look.face!;
    expect(figureKey(plumed)).not.toBe(figureKey(torra));
    for (const mode of ['foot', 'mounted'] as const) expect(pixels(plumed, mode)).not.toEqual(pixels(torra, mode));
    expect(bareheaded(plumed).look.plume).toBeUndefined();
    expect(portraitArt({ ...withPlume(them).look, face }, 'emerald').data).not.toEqual(portraitArt({ ...them.look, face }, 'emerald').data);
  });
});
