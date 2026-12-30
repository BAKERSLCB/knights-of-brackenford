// What Next week warns about (src/knights/game/undone.ts): only what would really be lost, and never what can wait.
import { describe, expect, it } from 'vitest';
import { drillThem, givePromise, holdTheRest, newGame, nextWeek, onThisWeek, SCREENS, setOffWith, sitOut, stageNow, undone, waitingAtCourt, yourStage, type Game } from '../../src/knights/game';
import { send, turnOf } from '../../src/knights/house';
import { goThere, withSites } from './onTour';

const start = (seed = 7): Game => newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });
const until = (g: Game, stop: (g: Game) => boolean): Game => { for (let i = 0; i < 80; i++) { if (stop(g)) return g; g = nextWeek(g); } throw new Error('It never came'); };
const on = (g: Game, screen: string): string[] => undone(g).filter((u) => u.screen === screen).map((u) => u.what);
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };

describe('what is still undone', () => {
  it('starts with the goose', () => {
    const g = start();
    expect(undone(g)).toMatchObject([{ screen: 'entry', about: onThisWeek(g)[0]!.id }]);
  });

  it('has a stage on it until it is over, or you have said you are staying', () => {
    const g = until(start(), (o) => stageNow(o) !== null && stageNow(o)!.host !== o.house.colours && stageNow(o)!.events.length > 2);
    expect(on(g, 'stage')[0]).toContain('set off');
    const there = goThere(g), events = stageNow(g)!.events.length;
    expect(on(there, 'stage')[0]).toContain(`${events} events to go`);
    expect(on(sitOut(there), 'stage')[0]).toContain(`${events - 1} ${events === 2 ? 'event' : 'events'} to go`);
    expect(on(holdTheRest(there), 'stage')).toEqual([]);
    expect(on(must(setOffWith(g, 'home')), 'stage')).toEqual([]);
  });

  it('leaves out a stage nobody is there to go to, but never your own', () => {
    const away = (g: Game): Game => { const sent = send(g.house, g.house.knights.map((k) => k.id), { kind: 'court', id: 'x', title: 'Out' }); if (!sent.ok) throw new Error(sent.message); return { ...g, house: sent.house }; };
    const theirs = until(start(), (o) => stageNow(o) !== null && stageNow(o)!.host !== o.house.colours), yours = until(withSites(until(start(), (o) => o.house.season === 2)), (o) => yourStage(o)?.week === o.house.week);
    expect(on(away(theirs), 'stage')).toEqual([]);
    expect(on(away(yours), 'stage')[0]).toContain('gates');
  });

  it('has a promise that is about to break on it, and not one with time left', () => {
    const g = must(givePromise(start(), 'torra', 'raise')), now = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.promise ? { ...k, promise: { ...k.promise, until: turnOf(g.house) } } : k)) } };
    expect(on(g, 'knights')).toEqual([]);
    expect(on(now, 'knights')).toEqual(['Your word to Torra']);
  });

  it('has somebody at court on it only in their last week', () => {
    let last = 0, waits = 0;
    for (let seed = 1; seed <= 12; seed++) for (let g = start(seed), i = 0; i < 24; i++, g = nextWeek(g)) {
      const here = waitingAtCourt(g), due = here.filter((v) => v.until <= turnOf(g.house));
      expect(on(g, 'court')).toHaveLength(due.length ? 1 : 0);
      if (due.length) last++; else if (here.length) waits++;
    }
    expect(last).toBeGreaterThan(0); expect(waits).toBeGreaterThan(0);
  });

  it('warns of a hungry week, and it comes true unless there is grain', () => {
    const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000 }, estate: { ...g.estate, store: 0 } });
    const g = rich(until(start(), (o) => on(rich(o), 'land').length > 0)), fed = { ...g, estate: { ...g.estate, store: 500 } };
    expect(nextWeek(g).estate.short).toBe(g.house.season);
    expect(on(fed, 'land')).toEqual([]);
    expect(nextWeek(fed).estate.short).not.toBe(g.house.season);
    expect(on({ ...g, house: { ...g.house, crowns: 0 } }, 'land')).toEqual([]);
  });

  it('says nothing in a week at home with nobody waiting, whoever is resting', () => {
    const g = until(start(), (o) => turnOf(o.house) > 3 && !stageNow(o) && !waitingAtCourt(o).length && !undone(o).length);
    expect(undone(drillThem(g, 'torra', true))).toEqual([]);
  });

  it('only sends you to screens that are there, at any time in two seasons', () => {
    const ids = new Set(SCREENS.map((s) => s.id)), seen = new Map<string, number>();
    let quiet = 0, weeks = 0;
    for (let seed = 1; seed <= 8; seed++) for (let g = start(seed), i = 0; i < 36; i++, g = nextWeek(g)) {
      const left = undone(g);
      weeks++; if (!left.length) quiet++;
      for (const u of left) { expect(ids.has(u.screen), u.screen).toBe(true); expect(u.what && u.cost).toBeTruthy(); expect(u.what + u.cost).not.toContain('undefined'); seen.set(u.screen, (seen.get(u.screen) ?? 0) + 1); }
    }
    console.info(`Nothing to say in ${quiet} of ${weeks} weeks for a house that does nothing.`, Object.fromEntries(seen));
    for (const screen of ['stage', 'court', 'liege', 'letters', 'lodgers', 'contract']) expect(seen.has(screen), screen).toBe(true);
  });
});
