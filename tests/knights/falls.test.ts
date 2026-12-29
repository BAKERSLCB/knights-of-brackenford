// Rival houses that fall: the steps down, what stops one, what changes hands and what doesn't, and whoever comes to see you after.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FALLS as T, FALLS_WORDS as W, type StepId } from '../../src/knights/falls';
import {
  answerAtCourt, atCourt, CHECKS, exileNow, fallOf, gameFrom, houseThen, latest, lendTo, newGame, nextWeek, raceIn, rivalBook, rivalsOf, saveOf, sceneAt, standingOf, topple, troubleFor, villagerAt, whyNotLend, type Game,
} from '../../src/knights/game';
import { canFall } from '../../src/knights/game/falls';
import { hire, turnOf, weeksIn } from '../../src/knights/house';
import { plotsHeld, plotsOf } from '../../src/knights/land';
import { houseName, letterOf, lordOf, neighbourAt } from '../../src/knights/neighbours';
import { safetyOf } from '../../src/knights/ui/rivalFalls';
import { fortunesOf } from '../../src/knights/ui/rivalFortunes';
import { HOUSES, type HouseId } from '../../src/art/knights/palette';

const YOURS = 'lastlight-teal';
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000, owed: 0 } });
const skipTo = (g: Game, season: number): Game => { while (g.house.season < season) g = nextWeek(rich(g)); return g; };
const lastWeek = (g: Game): Game => { while (g.house.week < weeksIn(g.house)) g = nextWeek(rich(g)); return g; };
/** The last week of season four, with nothing wrong anywhere but what a test says. */
const quiet = (g: Game): Game => ({ ...g, houses: { ...g.houses, moves: g.houses.moves.filter((m) => m.what !== 'broke') }, falls: { at: {}, woes: [], lent: [], fell: [] } });
const eve = quiet(lastWeek(skipTo(newGame({ seed: 7, name: 'Brackenford', colours: YOURS }), 4)));
/** Somebody who will finish well clear of the bottom, whatever happens. */
const A = nextWeek(eve).stages.past.find((p) => p.season === 4)!.table.find((r) => r.house !== YOURS)!.house, others = rivalsOf(eve).map((h) => h.house).filter((h) => h !== A);
const on = (g: Game, house: HouseId, step: StepId): Game => ({ ...g, falls: { ...g.falls, at: { ...g.falls.at, [house]: { step, why: [] } } } });
const broke = (g: Game, house: HouseId): Game => ({ ...g, houses: { ...g.houses, moves: [...g.houses.moves, { turn: turnOf(g.house), what: 'broke', house }] } });
/** Everything in the week's diary. */
const said = (g: Game): string => g.house.lastWeek!.lines.map((l) => l.text).join('\n');
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const steps = (g: Game): (StepId | undefined)[] => [A].map((h) => standingOf(g, h).step);

describe('a house on its way down', () => {
  it('goes down one step for a bad season, up one for a good one, and says so each time', () => {
    const name = houseName(eve, A), down = nextWeek(broke(eve, A)), further = nextWeek(broke(on(eve, A, 'stretched'), A)), better = nextWeek(on(eve, A, 'stretched'));
    expect(steps(down)).toEqual(['stretched']); expect(standingOf(down, A).why).toEqual(['broke']); expect(said(down)).toContain(`${name} is stretched`);
    expect(steps(further)).toEqual(['shaky']); expect(said(further)).toContain(`${name} is shaky`);
    expect(steps(better)).toEqual(['steady']); expect(said(better)).toContain(`${name} has found its feet`);
    expect(safetyOf(further, { house: A })).toMatchObject({ shaky: true, was: null, step: expect.stringContaining('couldn\u2019t pay their riders') }); expect(safetyOf(better, { house: A }).step).toBeNull();
  });
  it('falls only from the last step, never before the end of season four, and never close to another', () => {
    const shaky = broke(on(eve, A, 'shaky'), A);
    expect(fallOf(nextWeek(shaky), A)).toMatchObject({ house: A, who: neighbourAt(eve.neighbours, A)!.who });
    expect(canFall({ ...eve, house: { ...eve.house, season: T.from - 1 } }, A)).toBe(false);
    const lately: Game = { ...shaky, falls: { ...shaky.falls, fell: [{ house: others[0]!, turn: turnOf(eve.house) - 30, who: neighbourAt(eve.neighbours, others[0]!)!.who, pushed: false }] } }, held = nextWeek(lately);
    expect(fallOf(held, A)).toBeNull(); expect(steps(held)).toEqual(['shaky']); expect(said(held)).toContain('still shaky');
    // One at a time, and whoever has most gone wrong goes first.
    const two = [A, ...others].reduce((g, h) => broke(on(g, h, 'shaky'), h), eve);
    expect(nextWeek(two).falls.fell).toHaveLength(1);
  });
  it('gets a worse season from trouble that other parts of the game report, once each', () => {
    const g = troubleFor(troubleFor(eve, A), A);
    expect(g.falls.woes).toHaveLength(1); expect(standingOf(nextWeek(g), A)).toEqual({ step: 'stretched', why: ['trouble'] }); expect(nextWeek(g).falls.woes).toEqual([]);
  });
  it('can be lent enough for one thing going wrong, which comes back a year later', () => {
    const shaky = broke(rich(on(eve, A, 'shaky')), A), lent = must(lendTo(shaky, A));
    expect(whyNotLend(eve, A)).toBe(W.lend.no.fine); expect(whyNotLend({ ...shaky, house: { ...shaky.house, crowns: 10 } }, A)).toContain('you have 10'); expect(whyNotLend(lent, A)).toBe(W.lend.no.done);
    expect(lent.house.crowns).toBe(5000 - T.loan.crowns); expect(neighbourAt(lent.neighbours, A)!.feeling).toBe(Math.min(10, neighbourAt(shaky.neighbours, A)!.feeling + T.loan.feeling));
    const safe = nextWeek(lent); expect(fallOf(safe, A)).toBeNull(); expect(steps(safe)).toEqual(['stretched']); expect(safe.falls.lent).toHaveLength(1);
    expect(fallOf(nextWeek(troubleFor(lent, A)), A)).not.toBeNull();
    const year = nextWeek(lastWeek(safe)); expect(year.falls.lent).toEqual([]); expect(said(year)).toContain('paid you back');
    saved(lent);
  });
});

describe('a house changing hands', () => {
  const g = topple(eve, A), f = fallOf(g, A)!, riders = (x: Game, h: HouseId): string[] => rivalsOf(x).find((o) => o.house === h)!.riders.map((r) => r.id);
  it('keeps its seat and colours, and gets a new lord and a new name', () => {
    expect(rivalsOf(g).map((h) => h.house)).toEqual(rivalsOf(eve).map((h) => h.house)); expect(g.neighbours.neighbours).toHaveLength(7);
    expect(houseName(g, A)).not.toBe(houseName(eve, A)); expect(neighbourAt(g.neighbours, A)).toMatchObject({ feeling: 0 }); expect(g.neighbours.post.some((p) => p.house === A)).toBe(false);
    expect(rivalBook(g).find((h) => h.house === A)).toBeDefined(); expect(standingOf(g, A).step).toBe('steady'); expect(canFall(g, A)).toBe(false);
    expect(g.house.diary.lines.some((l) => l.what === 'fell' && l.text.includes(houseName(eve, A)) && l.text.includes(houseName(g, A)))).toBe(true);
    expect(safetyOf(g, { house: A }).was).toContain(houseName(eve, A));
  });
  it('keeps one rider, sends its best to your gate and leaves nobody in two places', () => {
    const before = rivalsOf(eve).find((h) => h.house === A)!.riders, asks = g.hiring.candidates[g.hiring.candidates.length - 1]!;
    expect(riders(g, A)).toHaveLength(1); expect(before.map((r) => r.id)).toContain(asks.recruit.id); expect(rivalsOf(g).flatMap((h) => h.riders).some((r) => r.id === asks.recruit.id)).toBe(false);
    const all = rivalsOf(g).flatMap((h) => h.riders.map((r) => r.id)); expect(new Set(all).size).toBe(all.length);
    for (const r of rivalsOf(g).flatMap((h) => h.riders)) expect(g.houses.until[r.id], r.title).toBeGreaterThanOrEqual(g.house.season);
    const hired = hire(rich(g).house, asks.recruit, 2); expect(hired.ok).toBe(true);
  });
  it('never puts one of your first knights on the board, who have no face for it', () => {
    const faceless: Game = { ...eve, houses: { ...eve.houses, houses: eve.houses.houses.map((h) => (h.house === A ? { ...h, riders: h.riders.map((r) => { const { face: _, ...look } = r.look; return { ...r, look }; }) } : h)) } }, now = topple(faceless, A);
    expect(now.hiring.candidates).toEqual(eve.hiring.candidates); expect(riders(now, A)).toHaveLength(1); expect(() => nextWeek(nextWeek(now))).not.toThrow();
  });
  it('fills up again by the first morning of the next season, and plays on', () => {
    let now = nextWeek(broke(on(eve, A, 'shaky'), A));
    expect(fallOf(now, A)).not.toBeNull(); expect(riders(now, A).length).toBeGreaterThanOrEqual(4); expect(latest(now)).not.toBeNull();
    expect(raceIn(now)).toBeDefined(); now = saved(now);
    for (let i = 0; i < 20; i++) now = nextWeek(rich(now));
    expect(rivalsOf(now)).toHaveLength(7); saved(now);
  });
  it('hears from the new lord by letter, and never again from the old one', () => {
    let g = topple(eve, A), wrote = 0;
    for (let i = 0; i < 36; i++) { g = nextWeek(rich(g)); for (const p of g.neighbours.post.filter((o) => o.house === A)) { wrote++; expect(letterOf(p.letter).from).toBe(neighbourAt(g.neighbours, A)!.who); } }
    expect(wrote).toBeGreaterThan(0);
  });
  it('gives you up to two plots if you pushed it, and none if you didn\u2019t', () => {
    expect(f.pushed).toBe(false); expect(plotsOf(g.house.land, 'you')).toEqual(plotsOf(eve.house.land, 'you'));
    const took: Game = { ...eve, claims: { ...eve.claims, took: [{ house: A, turn: turnOf(eve.house) - 10 }] } }, pushed = topple(took, A);
    expect(fallOf(pushed, A)!.pushed).toBe(true); expect(plotsOf(pushed.house.land, 'you').length - plotsOf(eve.house.land, 'you').length).toBe(T.gains);
    expect(plotsHeld(pushed.house.land, A)).toBe(T.plots); saved(pushed);
  });
  it('leaves the past to whoever was there', () => {
    const then = turnOf(eve.house) - 3, old = houseName(eve, A);
    expect(houseThen(g, A, then)).toBe(old); expect(houseThen(g, A, turnOf(eve.house) + 1)).toBe(houseName(g, A));
    expect(fortunesOf(g, { house: A }).sore).toBeNull(); expect(fortunesOf(g, { house: A }).lord).toContain(lordOf(neighbourAt(g.neighbours, A)!.who).name);
  });
});

describe('whoever lost it', () => {
  it('comes to see you once, a few weeks later, under their own name', () => {
    let g = topple(eve, A), seen = 0; const who = fallOf(g, A)!.who;
    expect(exileNow(g)).toBeNull();
    for (let i = 0; i < T.exile.until + 2; i++) {
      g = nextWeek(rich(g));
      const v = atCourt(g).find((o) => o.matter === 'exile'); if (!v) continue;
      seen++; expect(villagerAt(g, 'exile').name).toBe(lordOf(who).name); expect(sceneAt(g, v).says).toContain(HOUSES[A].name.replace(/^The /, ''));
      g = must(answerAtCourt(g, v, 0)); expect(fallOf(g, A)!.came).toBe(true); saved(g);
    }
    expect(seen).toBe(1); expect(exileNow(g)).toBeNull();
  });
});

describe('what a house is called', () => {
  it('is never read from its colours, because it can change', () => {
    const allowed = ['neighbours/lords.ts', 'ui/houseNames.ts', 'ui/banner.ts', 'joust/screen.ts', 'rivals/stranger.ts', 'memory/memory.ts'];
    const files = (readdirSync('src/knights', { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    expect(files.filter((f) => /HOUSES\[[^\]]+\]!?\.name/.test(readFileSync(join('src/knights', f), 'utf8'))).map((f) => f.replace(/\\/g, '/')).filter((f) => !allowed.includes(f))).toEqual([]);
  });
});
