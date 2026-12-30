// The seven silly trophies: who takes which at a stage, that each stage counts once, that they last, and what is drawn of them.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { trophyArt, TROPHY_ART, trophyPileArt, trophyShelfArt, SHELF_PLACES, prizeCartArt, groundAt } from '../../src/art/knights';
import {
  CHECKS, eventOver, gameFrom, houseOfTrophy, newGame, nextUp, nextWeek, ownerOf, ridesIn, rivalsOf, saveOf, SCREENS, setOffWith, settleTrophies, sitOut, stageNow, topple, tourOf, trophyAt, trophyOf, yourStage, type Desk, type Game,
} from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { NEIGHBOUR_IDS } from '../../src/knights/neighbours';
import type { StageResult } from '../../src/knights/stages';
import { rideWithout } from '../../src/knights/tourney';
import { checkTrophies, hasAll, heldOf, newTrophies, settleStage, TROPHIES, TROPHY_IDS, TROPHY_WORDS, trophyRecord, WEAR, wearOf, type StageForTrophies, type TrophiesState, type TrophyId } from '../../src/knights/trophies';
import { open as openTrophies } from '../../src/knights/ui/screens/trophies';
import { onShelf, SHELF_AT, trophyLine, trophyNews } from '../../src/knights/ui/trophies';
import { listSome } from '../../src/knights/ui/words';
import { StubNode, stubDocument } from '../ui/stubDom';
import { goThere, oldSeason, withSites } from './onTour';

vi.mock('../../src/knights/ui/faces', async (original) => ({ ...await original<object>(), face: () => new StubNode('i'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', async (original) => ({ ...await original<object>(), toCanvas: () => new StubNode('canvas') }));

const YOURS = 'lastlight-teal';
const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: YOURS });
const skipTo = (game: Game, season: number, week: number): Game => { let g = game; while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
/** Everything in the save, there and back, with every check run on it. */
function saved(game: Game, change: (s: Record<string, unknown>) => void = () => {}): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as { sections: Record<string, unknown> }; change(sections);
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}

describe('what a stage does', () => {
  let turn = 0;
  const day = (host: StageForTrophies['host'], ...places: StageForTrophies['places']): StageForTrophies => ({ id: `s${++turn}`, turn, host, places, party: ['pip'] });
  const having = (...ids: TrophyId[]): TrophiesState => ids.reduce((s, id) => settleStage(s, day(id, 'you', id)), newTrophies());

  it('starts with all seven at home with their own houses', () => { expect(heldOf(newTrophies())).toEqual([]); expect(trophyRecord(newTrophies(), 'moon')).toEqual({ yours: false, won: 0, lost: 0, moves: 0 }); });
  it('is won by finishing above a house at its own stage, wherever either of you came', () => {
    const s = settleStage(newTrophies(), day('hedge', 'moon', 'ladle', 'you', 'brick', 'hedge'));
    expect(heldOf(s)).toEqual(['hedge']); expect(s.at.hedge).toEqual({ yours: true, won: 1, lost: 0, moves: 1 }); expect(s.last).toMatchObject({ won: 'hedge', party: ['pip'] });
  });
  it('is not won by finishing below it, or above anybody else', () => {
    const s = settleStage(newTrophies(), day('hedge', 'hedge', 'you', 'ladle', 'moon'));
    expect(heldOf(s)).toEqual([]); expect(s.at).toEqual({ hedge: { yours: false, won: 0, lost: 1, moves: 0 } }); expect(s.last).toBeNull();
  });
  it('is taken back at theirs by finishing above you, whoever else did, and nobody else’s goes with it', () => {
    const s = having('hedge', 'ladle', 'moon'), lost = settleStage(s, day('hedge', 'ladle', 'hedge', 'moon', 'you'));
    expect(heldOf(lost)).toEqual(['ladle', 'moon']); expect(lost.at).toEqual({ ...s.at, hedge: { yours: false, won: 1, lost: 1, moves: 2 } }); expect(lost.last).toEqual({ stage: `s${turn}`, lost: 'hedge' });
    // Losing there again is only one more on the record, and beating them wins it back.
    const again = settleStage(lost, day('hedge', 'hedge', 'you')); expect(again.at.hedge).toEqual({ yours: false, won: 1, lost: 2, moves: 2 }); expect(again.last).toBeNull();
    expect(settleStage(again, day('hedge', 'you', 'hedge')).at.hedge).toEqual({ yours: true, won: 2, lost: 2, moves: 3 });
  });
  it('is kept at theirs by finishing above them again, even if somebody else beat you both', () => {
    const kept = settleStage(having('hedge', 'ladle'), day('hedge', 'ladle', 'you', 'hedge')); expect(heldOf(kept)).toEqual(['ladle', 'hedge']); expect(kept.at.hedge).toEqual({ yours: true, won: 2, lost: 0, moves: 1 }); expect(kept.last).toBeNull();
  });
  it('is taken back at yours only by the best of the seven to beat you', () => {
    const s = having('hedge', 'ladle', 'moon');
    const lost = settleStage(s, day('you', 'ladle', 'hedge', 'you', 'moon'));
    expect(heldOf(lost)).toEqual(['hedge', 'moon']); expect(lost.at.ladle).toEqual({ yours: false, won: 1, lost: 1, moves: 2 }); expect(lost.last).toMatchObject({ lost: 'ladle' });
    // The best one's is with them already, so nobody else's goes in its place.
    expect(settleStage(s, day('you', 'brick', 'ladle', 'you')).at).toEqual(s.at);
    expect(settleStage(s, day('you', 'you', 'ladle', 'hedge')).at).toEqual(s.at);
  });
  it('leaves it alone if you never went, or if they never turned up at their own', () => {
    const s = having('ladle', 'hedge');
    for (const d of [day('hedge', 'hedge', 'ladle'), day('hedge', 'you', 'ladle'), day('hedge'), day(null, 'you', 'hedge')]) { const n = settleStage(s, d); expect(n.at).toEqual(s.at); expect(n.last).toBeNull(); }
  });
  it('can still be taken back if you hold a stage and nobody of yours enters anything', () => {
    expect(heldOf(settleStage(having('ladle', 'brick'), day('you', 'ladle', 'brick')))).toEqual(['brick']); expect(heldOf(settleStage(having('ladle'), day('you')))).toEqual(['ladle']);
  });
  it('counts both stages of a house that holds two', () => {
    const one = settleStage(newTrophies(), day('pillow', 'pillow', 'you')), two = settleStage(one, day('pillow', 'you', 'pillow')), three = settleStage(two, day('pillow', 'you', 'pillow')), four = settleStage(two, day('pillow', 'pillow', 'you'));
    expect(two.at.pillow).toEqual({ yours: true, won: 1, lost: 1, moves: 1 }); expect(three.at.pillow).toEqual({ yours: true, won: 2, lost: 1, moves: 1 }); expect(three.last).toBeNull();
    // Won at the first and lost at the second.
    expect(four.at.pillow).toEqual({ yours: false, won: 1, lost: 2, moves: 2 }); expect(four.last).toMatchObject({ lost: 'pillow' });
  });
  it('settles a stage once, and never an older one', () => {
    const d = day('hedge', 'you', 'hedge'), s = settleStage(newTrophies(), d);
    expect(settleStage(s, d)).toBe(s); expect(settleStage(s, { ...d, places: ['hedge', 'you'] })).toBe(s); expect(settleStage(s, { ...d, turn: d.turn - 1, host: 'brick', places: ['you', 'brick'] })).toBe(s);
  });
  it('remembers the first time all seven were yours', () => {
    const six = having(...TROPHY_IDS.slice(0, 6)); expect(hasAll(six)).toBe(false); expect(six.all).toBeUndefined();
    const last = day('brick', 'you', 'brick'), seven = settleStage(six, last); expect(hasAll(seven)).toBe(true); expect(seven.all).toBe(last.turn);
    const lost = settleStage(seven, day('you', 'moon', 'you')); expect(hasAll(lost)).toBe(false); expect(settleStage(lost, day('moon', 'you', 'moon')).all).toBe(last.turn);
    const theirs = settleStage(seven, day('moon', 'moon', 'you')); expect(hasAll(theirs)).toBe(false); expect(theirs.all).toBe(last.turn);
  });
  it('gets more battered each time it changes hands', () => {
    expect([0, 1, 2, 3, 6, 10, 99].map((moves) => wearOf({ moves }))).toEqual(['Spotless', 'Scuffed', 'Scuffed', 'Dented', 'Mostly glue', 'Best not to ask', 'Best not to ask']);
    expect(TROPHY_WORDS.record(4, 6, WEAR[2])).toBe('Won 4, lost 6. Dented.');
  });
});

describe('in the house game', () => {
  const g = skipTo(start(), 2, 1), hedge = houseOfTrophy(g, 'hedge')!;
  const at = (game: Game, host: StageResult['host'], ...points: StageResult['events'][number]['points'][]): StageResult => ({ id: `s${game.house.season}-w${game.house.week}`, week: game.house.week, host, done: true, events: points.map((p, i) => ({ id: `${i}`, competition: 'lists' as const, points: p, house: Object.entries(p).sort((a, b) => b[1] - a[1])[0]![0] as typeof YOURS })) });

  it('has one for each lord and lady, and Lord Grubb has the Hedge', () => {
    expect(TROPHY_IDS.map((id) => TROPHIES[id].from).sort()).toEqual([...NEIGHBOUR_IDS].sort()); expect(new Set(rivalsOf(g).map((h) => trophyOf(g, h.house))).size).toBe(7); expect(trophyOf(g, YOURS)).toBeNull();
    expect(['hedge', 'ladle', 'pillow'].map((id) => ownerOf(g, id as TrophyId))).toEqual(['Lord Grubb', 'Lady Marrowfat', 'Lord Lull']);
  });
  it('breaks a tie as the stage’s own table does: more events won, and then yours', () => {
    const tie = (...p: Parameters<typeof at>[2][]): TrophyId[] => heldOf(settleTrophies(g, at(g, hedge, ...p)).trophies);
    expect(tie({ [hedge]: 10, [YOURS]: 7 }, { [YOURS]: 10, [hedge]: 7 })).toEqual(['hedge']);
    expect(tie({ [hedge]: 10, [YOURS]: 4 }, { dragon: 10, [YOURS]: 6 })).toEqual([]);
    expect(tie({ [hedge]: 4, [YOURS]: 10 }, { dragon: 10, [hedge]: 6 })).toEqual(['hedge']);
  });
  it('has nothing to say about a house nobody knows', () => { const r = at(g, null, { [YOURS]: 10, [hedge]: 7 }); expect(settleTrophies(g, r).trophies.at).toEqual({}); expect(trophyAt(g, { host: null })).toBeNull(); expect(trophyAt(g, { host: YOURS })).toBeNull(); });
  it('loses one at its own house’s stage if they beat you there, and nobody rides home with anything', () => {
    const mine: Game = { ...g, trophies: { ...newTrophies(), at: { hedge: { yours: true, won: 1, lost: 0, moves: 1 } } } }, after = (...p: Parameters<typeof at>[2][]): Game => settleTrophies(mine, at(mine, hedge, ...p));
    const lost = after({ [hedge]: 10, [YOURS]: 7 }); expect(lost.trophies.at.hedge).toEqual({ yours: false, won: 1, lost: 1, moves: 2 }); expect(lost.trophies.last).toEqual({ stage: 's2-w1', lost: 'hedge' });
    expect(ridesIn(lost).some((r) => r.key.startsWith('trophy'))).toBe(false); expect(onShelf(lost, null)).toEqual([]); expect(saved(lost).trophies).toEqual(lost.trophies);
    // You stayed at home, or they did, or it was level and the table put you first.
    for (const kept of [after({ [hedge]: 10, dragon: 7 }), after({ [YOURS]: 7, dragon: 10 }), after({ [hedge]: 10, [YOURS]: 7 }, { [YOURS]: 10, [hedge]: 7 })]) expect(heldOf(kept.trophies)).toEqual(['hedge']);
  });
  it('loses one at your own stage to the best house that beat you, and only if you have theirs', () => {
    const [soup, moon] = [houseOfTrophy(g, 'ladle')!, houseOfTrophy(g, 'moon')!], mine: Game = { ...g, trophies: { ...newTrophies(), at: Object.fromEntries((['ladle', 'hedge'] as const).map((id) => [id, { yours: true, won: 1, lost: 0, moves: 1 }])) } };
    const after = (...p: Parameters<typeof at>[2][]): TrophyId[] => heldOf(settleTrophies(mine, at(mine, YOURS, ...p)).trophies);
    expect(after({ [hedge]: 10, [soup]: 7, [YOURS]: 5 })).toEqual(['ladle']); expect(after({ [moon]: 10, [soup]: 7, [YOURS]: 5 })).toEqual(['ladle', 'hedge']);
    // Level on points, and nobody won more of it: the clerk drinks at your tavern.
    expect(after({ dragon: 10, [hedge]: 7, [YOURS]: 7 })).toEqual(['ladle', 'hedge']); expect(after({ [YOURS]: 10, [hedge]: 7 })).toEqual(['ladle', 'hedge']);
    // Not turning up to your own stage doesn't save it.
    expect(after({ [soup]: 10, [hedge]: 7 })).toEqual(['hedge']);
  });
  it('stays with the seat when a house changes hands', () => { const fell = topple(g, hedge); expect(trophyOf(fell, hedge)).toBe('hedge'); expect(ownerOf(fell, 'hedge')).toBe('Dame Agatha'); });

  it('settles every stage of three seasons once, whether you go or the week goes by without you, and keeps them over the winter', () => {
    let now = withSites(start(11)), went = 0, kept = 0;
    while (now.house.season <= 3) {
      const stop = stageNow(now), before = now.trophies, turn = turnOf(now.house);
      // Every other stage is left to the week to finish.
      if (stop && (stop.week / 2) % 2) { now = goThere(now); went++; now = sitOut(now); }
      const next = nextWeek({ ...now, house: { ...now.house, crowns: 2000 } }), { trophies } = next;
      expect(trophies.settled).toBe(stop ? turn : before.settled); if (!stop) expect(trophies).toBe(before);
      const total = (s: TrophiesState): number => TROPHY_IDS.reduce((n, id) => n + trophyRecord(s, id).won + trophyRecord(s, id).lost, 0); expect(total(trophies) - total(before)).toBeLessThanOrEqual(1);
      if (next.house.season > now.house.season) { expect(trophies.at).toEqual(now.trophies.at); kept++; }
      now = next;
    }
    expect(went).toBeGreaterThan(5); expect(kept).toBe(3); expect(saved(now).trophies).toEqual(now.trophies);
  });
  it('has a page from the first stage on, and nobody stops you to say so', () => {
    const page = SCREENS.find((s) => s.id === 'trophies')!, first = tourOf(start())[0]!.week; expect(page.when!(skipTo(start(), 1, first - 1))).toBe(false); expect(page.when!(skipTo(start(), 1, first))).toBe(true);
    expect([page.hello, page.notice, page.waiting]).toEqual([undefined, undefined, undefined]);
  });
  it('takes nothing from a stage you stayed at home for, and moves one when you win there, once', () => {
    const first = skipTo(start(), 2, tourOf(g).find((s) => s.host !== YOURS && !s.events.some((o) => o.competition === 'chariots'))!.week), stop = stageNow(first)!, theirs = trophyAt(first, stop)!;
    expect(theirs.yours).toBe(false);
    const home = setOffWith(first, 'home'); if (!home.ok) throw new Error(home.message); expect(home.game.trophies).toMatchObject({ at: {}, settled: turnOf(first.house), last: null });
    // You win everything there by being the only house anybody marks.
    let there = goThere(first); const rivals = rivalsOf(there);
    for (let o = nextUp(there); o; o = nextUp(there)) { const c = rideWithout(o, rivals, YOURS)!, swap = c.entrants[0]!.house, mine = { ...c, entrants: c.entrants.map((e) => (e.house === swap ? { ...e, house: YOURS } as typeof e : e)) }; there = { ...eventOver({ ...there, stages: { ...there.stages, missed: [...there.stages.missed, mine] } }, mine) }; }
    const r = there.trophies.at[theirs.id]; expect(r!.won + r!.lost).toBe(1); expect(settleTrophies(there, there.stages.results[there.stages.results.length - 1]!).trophies).toBe(there.trophies); expect(nextWeek(there).trophies).toBe(there.trophies);
  });
  it('touches nothing else', () => { const r = at(g, hedge, { [YOURS]: 10, [hedge]: 7 }), { trophies: _, ...after } = settleTrophies(g, r), { trophies: __, ...before } = g; expect(after).toEqual(before); });

  it('opens a save from before there were any, in a tour or an older season, with all of them still to win', () => {
    for (const old of [g, oldSeason(g), goThere(skipTo(start(), 2, 2))]) { const back = saved(old, (s) => { delete s.trophies; }); expect(back.trophies).toEqual(newTrophies()); expect(nextWeek(back).trophies.settled).toBe(stageNow(old) ? turnOf(old.house) : 0); }
  });
  it('refuses a save that makes no sense, and takes one that does', () => {
    const good: TrophiesState = { at: { hedge: { yours: true, won: 4, lost: 6, moves: 5 } }, settled: 30, last: { stage: 's2-w4', won: 'hedge', party: ['pip'] }, all: 28 }; expect(checkTrophies(good)).toBeNull(); expect(checkTrophies(newTrophies())).toBeNull();
    for (const bad of [null, [], {}, { ...good, at: { spoon: good.at.hedge } }, { ...good, at: { hedge: { ...good.at.hedge, won: -1 } } }, { ...good, at: { hedge: { ...good.at.hedge, yours: 'yes' } } }, { ...good, settled: 1.5 }, { ...good, last: undefined }, { ...good, last: { stage: 's', won: 'spoon' } }, { ...good, last: { stage: 's', party: [3] } }, { ...good, all: 'soon' }]) expect(checkTrophies(bad), JSON.stringify(bad)).toBeTypeOf('string');
  });

  it('brings one home on the cart, and the seventh with the whole village out', () => {
    const won: Game = { ...g, trophies: settleStage(newTrophies(), { id: 's2-w1', turn: turnOf(g.house), host: 'hedge', places: ['you', 'hedge'], party: ['torra', 'pip'] }) };
    expect(ridesIn(won).find((r) => r.key === 'trophy/s2-w1')?.party).toEqual({ mood: 'won', knights: ['torra', 'pip'], cargo: 'trophy-hedge', words: 'brought the Hedge home.' });
    const all: Game = { ...won, trophies: { ...won.trophies, at: Object.fromEntries(TROPHY_IDS.map((id) => [id, { yours: true, won: 1, lost: 0, moves: 1 }])), all: won.trophies.settled } };
    expect(ridesIn(all).find((r) => r.key === 'trophy/s2-w1')?.party).toMatchObject({ cargo: 'all-seven', title: true }); expect(ridesIn(g).some((r) => r.key.startsWith('trophy'))).toBe(false);
    // It isn't on the shelf until it gets there.
    expect(onShelf(won, 'trophy-hedge')).toEqual([]); expect(onShelf(won, null)).toEqual(['hedge']); expect(onShelf(all, 'all-seven')).toEqual([]); expect(onShelf(all, null)).toHaveLength(7);
  });
});

describe('what the village says', () => {
  it('names four at most, however many went', () => {
    expect(listSome(['Torra'])).toBe('Torra'); expect(listSome(['Torra', 'Cael', 'Pip', 'Sage'])).toBe('Torra, Cael, Pip and Sage'); expect(listSome(['Torra', 'Cael', 'Pip', 'Sage', 'Bram'])).toBe('Torra, Cael and 3 more');
  });
});

describe('the pictures', () => {
  it('has seven different ones, which all fit on the shelf, and a shelf with six places', () => {
    expect([...TROPHY_ART]).toEqual([...TROPHY_IDS]); const all = TROPHY_ART.map(trophyArt); expect(new Set(all.map((a) => a.data.join())).size).toBe(7);
    for (const a of all) { expect(a.w).toBeLessThanOrEqual(25); expect(a.h).toBeLessThanOrEqual(25); expect(prizeCartArt(a).h).toBeGreaterThan(a.h); }
    expect(SHELF_PLACES).toBe(6); const shelves = Array.from({ length: 7 }, (_, n) => trophyShelfArt(TROPHY_ART.slice(0, n)).data.join()); expect(new Set(shelves).size).toBe(7);
    expect(trophyShelfArt([]).w).toBeGreaterThanOrEqual(44); expect(groundAt(Math.floor(SHELF_AT.gx), Math.floor(SHELF_AT.gy))).not.toBe('grass');
  });
  it('piles all seven higher than any shelf, and sways without moving its feet', () => {
    const [left, still, right] = [-2, 0, 2].map((n) => trophyPileArt(n)) as [ReturnType<typeof trophyPileArt>, ReturnType<typeof trophyPileArt>, ReturnType<typeof trophyPileArt>], foot = (a: typeof still): string => a.data.slice(-a.w * 4 * 8).join();
    expect(still.h).toBeGreaterThan(trophyShelfArt([]).h); expect(foot(left)).toBe(foot(still)); expect(foot(right)).toBe(foot(still)); expect(left.data.join()).not.toBe(right.data.join());
    expect(still.data.slice(-still.w * 4).some((v) => v > 0)).toBe(true); expect(prizeCartArt(still).h).toBeGreaterThan(still.h);
  });
});

describe('the pages', () => {
  beforeEach(() => { stubDocument(); });
  const desk = (game: Game, went: string[] = []): Desk<Game> => ({ game: () => game, set: () => {}, tell: () => {}, go: (s: string) => { went.push(s); }, say: () => {} } as unknown as Desk<Game>);
  /** What goes at the top of a stage's page. */
  const line = (game: Game, went?: string[]): StubNode[] => trophyLine(desk(game, went), stageNow(game)!) as unknown as StubNode[];
  const g = skipTo(start(), 2, 2), id = trophyAt(g, stageNow(g)!)!.id, { name } = TROPHIES[id], having = (game: Game, ...ids: TrophyId[]): Game => ({ ...game, trophies: { ...newTrophies(), at: Object.fromEntries(ids.map((o) => [o, { yours: true, won: 4, lost: 6, moves: 4 }])) } });

  it('says before you decide to go that it is theirs, or yours to lose, and a tap shows them all', () => {
    const went: string[] = [], [row] = line(g, went) as [StubNode];
    expect(row.textContent).toBe(`${name} is theirs`); row.click(); expect(went).toEqual(['trophies']); expect(line(having(g, id))[0]!.textContent).toBe(`Going risks ${name.replace('The', 'the')}`); expect(line(skipTo(g, 2, 18))).toEqual([]);
  });
  it('says at your own that one could go, if you have any to lose', () => {
    const mine = skipTo(withSites(g), 2, yourStage(withSites(g))!.week); expect(line(having(mine))).toEqual([]); expect(line(having(mine, 'hedge', 'moon'))[0]!.textContent).toBe(TROPHY_WORDS.atYours);
  });
  it('says what changed hands once the day is over, and nothing if nothing did', () => {
    const stop = stageNow(g)!, news = (last: TrophiesState['last']): string => (trophyNews({ ...g, trophies: { ...newTrophies(), last } }, stop) as unknown as StubNode[]).map((n) => n.textContent).join();
    expect([news({ stage: stop.id, won: 'hedge' }), news({ stage: stop.id, lost: 'ladle' }), news({ stage: 's1-w4', won: 'hedge' }), news(null)]).toEqual(['The Hedge is yours!', 'Lady Marrowfat has the Ladle back.', '', '']);
  });
  it('shows all seven with who has each, and the pile once they are all yours', () => {
    const page = (game: Game): string => (openTrophies(desk(game)).node as unknown as StubNode).textContent;
    const some = page(having(g, 'hedge')); for (const t of TROPHY_IDS) { expect(some).toContain(TROPHIES[t].name); if (t !== 'hedge') expect(some).toContain(ownerOf(g, t)); } expect(some).toContain('Won 4, lost 6. Dented.'); expect(some).not.toContain(TROPHY_WORDS.all);
    expect(page(having(g, ...TROPHY_IDS))).toContain(TROPHY_WORDS.all);
  });
});
