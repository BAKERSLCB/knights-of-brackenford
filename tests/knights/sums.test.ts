// The title sums, held against every way a few small seasons could end, and then against real ones as they are played.
import { describe, expect, it } from 'vitest';
import type { HouseId } from '../../src/art/knights/palette';
import { makeRng } from '../../src/utils/rng';
import { enterCompetition, canEnter, finish, isOver, leaveThemToIt, newGame, nextUp, nextWeek, seasonTable, sitOut, stageNow, titleSums, tourOf, whyNot, type Game, type TitleSums } from '../../src/knights/game';
import { bestPlace, couldPass, couldPassYou, isEnough, stillIn, whatYouNeed, worstPlace, type Banked, type Need, type ToCome } from '../../src/knights/stages';
import { sumsText } from '../../src/knights/ui/sums';
import { setOut } from './onTour';

const HOUSES: readonly HouseId[] = ['emerald', 'dragon', 'shadow', 'silverwind'];
const orders = <T,>(all: readonly T[]): T[][] => (all.length < 2 ? [[...all]] : all.flatMap((x, i) => orders([...all.slice(0, i), ...all.slice(i + 1)]).map((rest) => [x, ...rest])));
const some = <T,>(all: readonly T[]): T[][] => (all.length ? some(all.slice(1)).flatMap((rest) => [rest, [all[0]!, ...rest]]) : [[]]);

/** One way an event could go: a place for everybody, and nothing for whoever left the kit at home. */
interface Went { id: string; place: Record<string, number>; paid: Record<string, number>; first: string | null }
const ways = (e: ToCome): Went[] => {
  const must = e.open ? [] : [HOUSES[0]!], may = [...new Set([HOUSES[0]!, ...(e.shy ?? [])])];
  return orders(HOUSES).flatMap((order) => some(may).filter((away) => must.every((h) => away.includes(h))).map((away) => ({
    id: e.id, place: Object.fromEntries(order.map((h, i) => [h, away.includes(h) ? 99 : i + 1])), paid: Object.fromEntries(order.map((h, i) => [h, away.includes(h) ? 0 : e.worth[i]!])), first: away.includes(order[0]!) ? null : order[0]!,
  })));
};
interface End { went: Went[]; table: string[]; points: Record<string, number> }
/** Every way all of them could go, and the table each leaves. */
function ends(all: readonly Banked[], events: readonly ToCome[]): End[] {
  const every = events.map(ways).reduce<Went[][]>((so, one) => so.flatMap((s) => one.map((w) => [...s, w])), [[]]);
  return every.map((went) => {
    const at = all.map((b, i) => ({ h: b.house, i, points: b.points + went.reduce((n, w) => n + w.paid[b.house]!, 0), won: b.won + went.filter((w) => w.first === b.house).length }));
    return { went, points: Object.fromEntries(at.map((x) => [x.h, x.points])), table: at.sort((a, b) => b.points - a.points || b.won - a.won || a.i - b.i).map((x) => x.h) };
  });
}
const kept = (went: readonly Went[], aims: readonly { id: string; place: number }[]): boolean => aims.every((a) => went.find((w) => w.id === a.id)!.place[HOUSES[0]!]! <= a.place);

/** What was said, held against every end there is. `events` are the ones it was about. */
function honest(all: readonly Banked[], events: readonly ToCome[], need: Need): void {
  const you = HOUSES[0]!, every = ends(all, events), top = (e: End): boolean => e.table[0] === you;
  switch (need.what) {
    case 'safe': expect(every.every(top)).toBe(true); return;
    case 'do': { const done = every.filter((e) => kept(e.went, need.aims)); expect(done.length).toBeGreaterThan(0); expect(done.every(top)).toBe(true); expect(every.every(top)).toBe(false); return; }
    case 'ahead': expect(every.filter((e) => e.went[0]!.paid[you]! > e.went[0]!.paid[need.of]!).every(top)).toBe(true); return;
    case 'hold': {
      const won = every.filter((e) => kept(e.went, need.aims)), took = (e: End): number => e.went.reduce((n, w) => n + w.paid[need.of]!, 0);
      expect(won.every(top)).toBe(false); expect(won.filter((e) => took(e) <= need.most).every(top)).toBe(true); expect(every.some(top)).toBe(true);
      // One more point would be too many, unless there is no way to get just that.
      const over = won.filter((e) => took(e) > need.most); if (events.every((e) => e.open)) expect(over.some(top)).toBe(false);
      if (need.place) expect(won.filter((e) => e.went[0]!.place[need.of]! >= need.place!).every(top)).toBe(true);
      return;
    }
    case 'hope': { const won = every.filter((e) => kept(e.went, need.aims)); for (const h of need.others) expect(won.some((e) => e.table.indexOf(h) < e.table.indexOf(you))).toBe(true); expect(every.some(top)).toBe(true); return; }
    case 'later': expect(every.some(top)).toBe(false); return;
    case 'out': expect(every.some(top)).toBe(false); expect(Math.min(...every.map((e) => e.table.indexOf(you) + 1))).toBe(need.best);
  }
}

const dice = makeRng(20261230), WORTH = [[10, 7, 4, 4], [10, 7, 5, 3], [20, 14, 8, 2], [10, 4, 1, 0]];
const season = (n: number, spread: number): { all: Banked[]; events: ToCome[] } => {
  const kinds = Array.from({ length: n }, () => dice.pick(WORTH)), soon = dice.int(1, n);
  return {
    all: HOUSES.map((house) => ({ house, points: 60 + dice.int(0, spread), won: dice.int(0, 4) })),
    events: kinds.map((worth, i) => ({ id: `e${i}`, worth, open: dice.next() < 0.8, soon: i < soon, ...(dice.next() < 0.3 ? { shy: [dice.pick(HOUSES.slice(1))] } : {}) })),
  };
};

describe('the sums, against every way it could go', () => {
  it.each([[1, 26, 60], [2, 40, 24]])('are true with %i to come', (n, spread, tries) => {
    const said = new Set<string>();
    for (let i = 0; i < tries; i++) {
      const { all, events } = season(n, spread), every = ends(all, events), need = whatYouNeed(all, events), soon = events.filter((e) => e.soon);
      expect(new Set(stillIn(all, events))).toEqual(new Set(every.map((e) => e.table[0])));
      expect(bestPlace(all, events)).toBe(Math.min(...every.map((e) => e.table.indexOf(HOUSES[0]!) + 1)));
      expect(worstPlace(all, events)).toBeGreaterThanOrEqual(Math.max(...every.map((e) => e.table.indexOf(HOUSES[0]!) + 1)));
      for (const h of HOUSES.slice(1)) { const above = (e: End): boolean => e.table.indexOf(h) < e.table.indexOf(HOUSES[0]!); expect(couldPass(all, events, h)).toBe(!every.every(above)); expect(couldPassYou(all, events).includes(h)).toBe(every.some(above)); }
      // About the season, it covers everything to come. About the table, only this stage, or the next event if that alone does it.
      const about = need.what === 'out' || ('season' in need && need.season) ? events : need.what === 'do' && !isEnough(all, soon, need.aims) ? [soon[0]!] : soon;
      honest(all, about, need); said.add(need.what);
    }
    // Between them they get round to nearly everything there is to say.
    expect(said.size).toBeGreaterThanOrEqual(n === 1 ? 5 : 6);
  }, 60_000);
});

describe('what it says', () => {
  const KNOCKOUT = [20, 14, 8, 8, 2, 2, 2, 2], eight: readonly HouseId[] = ['emerald', 'dragon', 'shadow', 'silverwind', 'lionheart', 'royal-guard', 'sun-templar', 'rusty-hedge'];
  const table = (...points: number[]): Banked[] => eight.map((house, i) => ({ house, points: points[i]!, won: 0 })), events = (...ids: string[]): ToCome[] => ids.map((id) => ({ id, worth: KNOCKOUT, open: true, soon: true }));
  it('asks for no more than it takes', () => {
    expect(whatYouNeed(table(130, 100, 90, 80, 70, 60, 50, 40), events('castle', 'grand'))).toEqual({ what: 'do', season: true, stay: true, aims: [{ id: 'castle', place: 2 }] });
    expect(whatYouNeed(table(100, 95, 60, 60, 60, 60, 60, 60), events('grand'))).toEqual({ what: 'ahead', season: true, id: 'grand', of: 'dragon' });
    expect(whatYouNeed(table(150, 90, 60, 60, 60, 60, 60, 60), events('castle', 'grand'))).toEqual({ what: 'safe', season: true });
  });
  it('names the one house in the way, and how far it may get', () => {
    expect(whatYouNeed(table(100, 108, 60, 60, 60, 60, 60, 60), events('grand'))).toEqual({ what: 'hold', season: true, aims: [{ id: 'grand', place: 1 }], of: 'dragon', most: 12, place: 3 });
    expect(whatYouNeed(table(100, 108, 107, 60, 60, 60, 60, 60), events('grand'))).toMatchObject({ what: 'hope', others: ['dragon', 'shadow'] });
  });
  it('knows when it is over, however close the points look', () => {
    // Twenty to win, and nobody at the Grand Tourney goes home with less than two.
    expect(whatYouNeed(table(100, 119, 60, 60, 60, 60, 60, 60), events('grand'))).toEqual({ what: 'out', best: 2, now: 2 });
    expect(stillIn(table(100, 119, 60, 60, 60, 60, 60, 60), events('grand'))).toEqual(['dragon']);
    expect(stillIn(table(100, 118, 60, 60, 60, 60, 60, 60), events('grand'))).toEqual(['emerald', 'dragon']);
  });
  it('is quick with nine to come and everybody level', () => {
    const at = performance.now(), nine = Array.from({ length: 9 }, (_, i): ToCome => ({ id: `e${i}`, worth: [10, 7, 4, 4, 1, 1, 1, 1], open: true, soon: i < 3 }));
    for (let gap = 0; gap <= 90; gap += 2) { const all = table(80, 80 + gap, 79 + gap, 78 + gap, 78 + gap, 77 + gap, 70, 60); whatYouNeed(all, nine); stillIn(all, nine); }
    expect(performance.now() - at).toBeLessThan(6000);
  });
});

/** A first season, riding in whatever `rides` says, and what the steward said before each event from the third-last stage on. */
function played(seed: number, rides: (n: number) => boolean): { said: { sums: TitleSums; game: Game }[]; end: Game } {
  const said: { sums: TitleSums; game: Game }[] = [];
  let g = newGame({ seed, name: 'Brackenford', colours: 'dragon' }), n = 0;
  for (;;) {
    if (stageNow(g)) g = setOut(g);
    for (let o = stageNow(g) && nextUp(g); o; o = nextUp(g)) {
      const sums = titleSums(g), fit = g.house.knights.filter((k) => whyNot(g, o!, k.id) === null).map((k) => k.id);
      if (sums) said.push({ sums, game: g });
      const done = fit.length && rides(n++) && canEnter(g, o) ? enterCompetition(g, o.id, fit.slice(0, 1)) : null;
      if (done?.ok) { g = done.game; while (!isOver(g.competitions.running!)) g = leaveThemToIt(g); g = finish(g).game; } else g = sitOut(g);
    }
    if (stageNow(g)?.host === null) return { said, end: g };
    g = nextWeek(g);
  }
}

describe('a real season', () => {
  it('is only added up from the third-last stage on, and was right about how it ended', () => {
    const lines = new Set<string>();
    for (const seed of [3, 8, 14]) for (const rides of [() => true, () => false, (n: number) => n % 3 > 0]) {
      const { said, end } = played(seed, rides), final = seasonTable(end).map((r) => r.house), mine = end.house.colours;
      const late = tourOf(end).slice(-3);
      expect(said).toHaveLength(late.reduce((n, stop) => n + stop.events.length, 0)); expect(said[0]!.game.house.week).toBe(late[0]!.week); expect(titleSums(end)).toBeNull();
      let gone: readonly HouseId[] = [];
      for (const { sums, game } of said) {
        const text = sumsText(game, sums); lines.add(text.replace(/[0-9]+/g, '#'));
        expect(text, text).not.toMatch(/undefined|null|NaN|\{|\.\./); expect(text.length, text).toBeLessThanOrEqual(125);
        // Whoever won it was never crossed off, and nobody comes back.
        expect(sums.out).not.toContain(final[0]); expect(gone.every((h) => sums.out.includes(h))).toBe(true); gone = sums.out;
        if (sums.need.what === 'safe' && sums.need.season) expect(final[0]).toBe(mine);
        if (sums.need.what === 'out') { expect(final[0]).not.toBe(mine); expect(final.indexOf(mine) + 1).toBeGreaterThanOrEqual(sums.need.best); }
        if (sums.champion) expect(final[0]).toBe(sums.champion);
        if (sums.cheer) { expect(sums.events).toHaveLength(1); expect(sums.out).not.toContain(sums.cheer); expect(sums.cheer).not.toBe(mine); }
      }
    }
    expect(lines.size).toBeGreaterThan(8);
  }, 120_000);
});
