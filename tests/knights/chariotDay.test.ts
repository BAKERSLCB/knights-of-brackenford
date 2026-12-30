// A day at the races in the house game: choosing the crew, the bill afterwards, and closing the game anywhere on the way.
import { describe, expect, it, vi } from 'vitest';
import { bestCrew, buyThing, callIn, canEnter, chances, CHECKS, enterCompetition, finish, finishedIn, gameFrom, heatFor, isOver, isOut, leaveThemToIt, legsIn, newGame, nextUp, nextWeek, saveOf, sitOut, stageNow, toMine, usualCrew, whyNot, whyNotEnter, wreckNote, type Desk, type Game, type Racing } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { HORSE_TUNING } from '../../src/knights/armoury';
import { dayNote, type Competition, type Offer } from '../../src/knights/tourney';
import { openCrew } from '../../src/knights/ui/crew';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';
import { readyFor } from './onTour';

vi.mock('../../src/knights/ui/faces', () => ({ face: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/joust/canvas', () => ({ toCanvas: () => new StubNode('canvas') }));
vi.mock('../../src/knights/chariots/screen/still', () => ({ chariotStill: () => new StubNode('canvas') }));
vi.mock('../../src/knights/ui/motion', async (real) => ({ ...(await real<object>()), isCalm: () => true }));

const must = (d: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!d.ok) throw new Error(d.message); return d.game; };
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000 } });
const races = (g: Game): Offer | undefined => stageNow(g)?.events.find((o) => o.competition === 'chariots');
/** The first stage of a second season with chariots on, before anybody has bought a cart. */
const early = ((): (() => Game) => {
  let kept: Game | undefined;
  return () => {
    if (!kept) for (let g = signedForGood(newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' })); !kept; g = nextWeek(rich(g))) {
      if (g.house.season === 1) expect(races(g)).toBeUndefined(); else if (races(g)) kept = rich(g);
    }
    return kept;
  };
})();
const equipped = (): Game => must(buyThing(must(buyThing(must(buyThing(early(), 'cart', 'war')), 'part', 'hubs')), 'weapon', 'pole'));
const ready = (): { g: Game; offer: Offer; ids: readonly [string, string]; racing: Racing } => {
  const g = readyFor(equipped(), 'chariots'), offer = nextUp(g)!;
  return { g, offer, ids: bestCrew(g, offer, g.house.knights.filter((k) => whyNot(g, offer, k.id) === null))!, racing: { crew: usualCrew(g)!, orders: 'hunt' } };
};
const saved = (g: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** To the prize-giving, with the game closed and opened again before every race if `closing`. */
const through = (g: Game, closing = false): Game => {
  for (g = toMine(g); !isOver(g.competitions.running!); g = toMine(callIn(closing ? saved(g) : g, 'inside').game)) expect(g.competitions.running).not.toBeNull();
  return closing ? saved(g) : g;
};

describe('entering the chariots', () => {
  it('can’t be done without a cart, says so, and the day goes on without you', () => {
    const g = readyFor(early(), 'chariots'), offer = nextUp(g)!, two = g.house.knights.slice(0, 2).map((k) => k.id);
    expect(canEnter(g, offer)).toBe(false); expect(whyNotEnter(g, offer, two)).toMatch(/cart/);
    const after = sitOut(g); expect(nextUp(after)?.id).not.toBe(offer.id);
    // Some locals take your place, in colours nobody else has.
    const missed = after.stages.missed.find((c) => c.offer.id === offer.id)!;
    expect(missed.races).toHaveLength(3); expect(missed.entrants.some((e) => e.house === g.house.colours)).toBe(false); expect(missed.mine).toEqual([]);
  });
  it('takes two and a chariot, for the fee, and nobody can sell the cart while it’s out', () => {
    const { g, offer, ids, racing } = ready();
    expect(canEnter(g, offer)).toBe(true); expect(enterCompetition(g, offer.id, ids).ok).toBe(false); expect(whyNotEnter(g, offer, ids.slice(0, 1))).not.toBeNull();
    const heat = heatFor(g, offer, ids, racing)!; expect(heat.rivals).toHaveLength(3); expect(heat.you.build.cart.kind).toBe('war');
    expect(chances(g, offer, ids, 20, undefined, racing)!.points).toBeGreaterThan(0);
    const into = must(enterCompetition(g, offer.id, ids, undefined, racing)), cart = into.competitions.running!.entrants.find((e) => e.id === ids[0])!.chariot!.build;
    expect(cart).toMatchObject({ orders: 'hunt', cart: { kind: 'war' }, part: { kind: 'hubs' }, weapon: { kind: 'pole' } }); expect(isOut(into, racing.crew.cart)).toBe(true);
  });
  it('is the same day however often the game is closed on the way, and the save opens each time', () => {
    const { g, offer, ids, racing } = ready(), into = must(enterCompetition(g, offer.id, ids, undefined, racing));
    const straight = finish(through(into)), closed = finish(through(into, true));
    expect(closed.result).toEqual(straight.result); expect(saved(closed.game)).toEqual(saved(straight.game));
  });
  it('ends with a smith’s bill, tired legs, and rivals who know what you brought', () => {
    const { g, offer, ids, racing } = ready(), into = must(enterCompetition(g, offer.id, ids, undefined, racing)), done = finish(through(into));
    expect(finishedIn(done.game, offer.id)!.finishes.length).toBeGreaterThan(0); expect(done.game.competitions.running).toBeNull(); expect(isOut(done.game, racing.crew.cart)).toBe(false);
    const { bill } = done; expect(bill).toBeDefined();
    for (const id of ids) expect(legsIn(done.game, id)).not.toBe('fresh');
    // A Plain cart that is wrecked is only firewood, and the bill has to say so.
    expect(done.game.armoury.things.some((t) => t.id === racing.crew.cart)).toBe(!bill!.some((b) => b.what === 'cart' && b.lost)); expect(saved(done.game)).toEqual(done.game);
  });
  it('can be left to them, and a house that never saw a race still opens', () => {
    const { g, offer, ids, racing } = ready(); let left = must(enterCompetition(g, offer.id, ids, undefined, racing));
    while (!isOver(left.competitions.running!)) left = leaveThemToIt(left);
    expect(finish(left).game.competitions.finished.some((f) => f.id === offer.id)).toBe(true);
  });
});

describe('a wreck', () => {
  /** The same day, but yours came to bits at the end of it, under these terms. */
  const wrecked = (terms?: Competition['terms'], at = 0): { died: number; game: Game } => {
    const { g, offer, ids, racing } = ready(), bess = g.armoury.things.find((t) => t.slot === 'horse')!.id, over = through(must(enterCompetition(g, offer.id, ids, undefined, { ...racing, crew: { ...racing.crew, horses: [bess, null] } }))), c = over.competitions.running!, { terms: _, ...rest } = c;
    const day: Competition = { ...rest, offer: { ...c.offer, seed: c.offer.seed + at }, ...(terms ? { terms } : {}), races: c.races!.map((r) => ({ ...r, carts: r.carts.map((x) => (x.house === g.house.colours ? { ...x, hull: 0, out: 3 } : x)) })) };
    const done = finish(saved({ ...over, competitions: { ...over.competitions, running: day } })); return { died: done.horses.filter((h) => h.what === 'died').length, game: done.game };
  };
  it('is as dangerous for the horses as it was when they entered, however long ago that was', () => {
    const { g, offer, ids, racing } = ready(); expect(must(enterCompetition(g, offer.id, ids, undefined, racing)).competitions.running!.terms).toEqual({ wreck: HORSE_TUNING.wreck });
    expect(wrecked({ wreck: 1 }).died).toBe(1); expect(wrecked({ wreck: 0 }).died).toBe(0);
    // One from before it was written down goes by what it was then.
    const deaths = (terms?: Competition['terms']): number[] => Array.from({ length: 60 }, (_, at) => wrecked(terms, at).died), old = deaths(); expect(old).toEqual(deaths({ wreck: HORSE_TUNING.wreckBefore })); expect(old).not.toEqual(deaths({ wreck: HORSE_TUNING.wreck }));
  });
});

describe('the page before a race', () => {
  const page = (game: Game, offer: Offer): { root: StubNode; at: () => Game; went: string[]; close: () => void } => {
    stubDocument(); let now = game; const went: string[] = [];
    const desk = { game: () => now, set: (g: Game) => { now = g; }, saveNow: () => true, say: () => {}, tell: () => {}, go: (to: string) => { went.push(to); }, home: () => { went.push('home'); } } as unknown as Desk<Game>, shown = openCrew(desk, offer);
    return { root: shown.node as unknown as StubNode, at: () => now, went, close: () => shown.close?.() };
  };
  const all = (n: StubNode): StubNode[] => [n, ...n.childNodes.flatMap(all)], press = (root: StubNode, words: string): void => { const b = all(root).find((n) => n.tagName === 'BUTTON' && n.textContent.includes(words)); if (!b) throw new Error(`No button says ${words}`); b.click(); };
  it('shows who has the reins, everything on the chariot and who else is in the heat, and sends them', () => {
    const { g, offer, ids } = ready(), { root, at, went, close } = page(g, offer), names = ids.map((id) => g.house.knights.find((k) => k.id === id)!.name), words = root.textContent;
    for (const x of [...names, 'War cart', 'Spiked hubs', 'Drives', 'Fights from a cart']) expect(words.toLowerCase()).toContain(x.toLowerCase());
    press(root, 'To the start'); expect(at().competitions.running!.mine).toEqual([...ids]); expect(went).toEqual(['contest']); close();
  });
  it('says how the other houses are at this, and what a wreck could cost whichever horses are going', () => {
    const { g, offer } = ready(), { root, close } = page(g, offer), horses = usualCrew(g)!.horses.filter((h) => h !== null).length;
    expect(root.textContent).toContain(dayNote(offer)!); expect(horses).toBeGreaterThan(0); expect(root.textContent).toContain(wreckNote(g, usualCrew(g)!)!); close();
    const odds = (n: number, tired?: number): string | null => { const own = g.armoury.things.filter((t) => t.slot === 'horse').slice(0, n), ids = own.map((t) => t.id); return wreckNote({ ...g, armoury: { ...g.armoury, things: g.armoury.things.map((t) => (ids.includes(t.id) ? { ...t, horse: { ...t.horse!, since: turnOf(g.house), ...(tired ? { tired } : {}) } } : t)) } }, { ...usualCrew(g)!, horses: [ids[0] ?? null, ids[1] ?? null] }); };
    expect(odds(0)).toBeNull(); expect(odds(1)).toContain('1 in 14 '); expect(odds(2)).toContain('1 in 7 '); expect(odds(2, 60)).toContain('1 in 2 ');
  });
  it('sends you to the Armoury if you have no cart', () => {
    const g = readyFor(early(), 'chariots'), { root, went, close } = page(g, nextUp(g)!);
    expect(root.textContent).toMatch(/cart/); press(root, 'The Armoury'); expect(went).toEqual(['armoury']); close();
  });
});
