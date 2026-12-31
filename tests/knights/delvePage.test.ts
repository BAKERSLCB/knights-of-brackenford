// The hole under Barrow Hill as a page of the house game: real knights and their real gear, nothing seen before it is saved, picked up
// where it was left, and shut the rest of the time. Also the mound in the village.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BARROW_AT, BARROW_LANTERNS, barrowHillArt, DECOR_PLACEMENTS, plotAt, VILLAGE_ROADS } from '../../src/art/knights';
import { add } from '../../src/knights/armoury';
import { rankStories } from '../../src/knights/crier';
import { answer, deeper, openDoor, type Trip } from '../../src/knights/delve';
import { goDown, nextWeek, newGame, packFor, step, whyNotDown, type Desk, type Game, type OpenScreen } from '../../src/knights/game';
import { barrowIn } from '../../src/knights/ui/barrow';
import { nextPiece, open } from '../../src/knights/ui/screens/delve';
import { StubNode, stubDocument } from '../ui/stubDom';

const ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => ({ data: new Uint8ClampedArray(4 * (a[2] ?? a[0]!) * (a[3] ?? a[1]!)) }) : String(k).startsWith('create') ? () => ({ addColorStop: () => {} }) : () => {}), set: () => true });
const FIVE = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal', knights: ['torra', 'pip', 'aldous', 'bram', 'cael'] as never });
const OPEN = ((): Game => { let g = FIVE; while (g.house.season < 2 || g.house.week < 5) g = nextWeek(g); return { ...g, house: { ...g.house, hurt: {}, knights: FIVE.house.knights } }; })();

const last = <T>(all: readonly T[]): T => all[all.length - 1]!;
let frames: ((now: number) => void)[] = [], now = 0, opened: OpenScreen[] = [];
beforeEach(() => {
  stubDocument(); frames = []; now = 0; opened = [];
  vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.stubGlobal('HTMLCanvasElement', class {}); (StubNode.prototype as unknown as { cloneNode(): StubNode }).cloneNode = () => new StubNode('canvas');
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('window', { devicePixelRatio: 1, addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
});
afterEach(() => { for (const s of opened) s.close?.(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** A desk with a phone behind it that can be full. */
function sitting(from: Game) {
  const at = { game: from, full: false, saves: 0, home: 0 };
  const desk = { game: () => at.game, keep: (g: Game) => { at.game = g; }, set: (g: Game) => { at.game = g; }, saveNow: () => { if (!at.full) at.saves++; return !at.full; }, tell: () => {}, say: () => {}, home: () => { at.home++; }, go: () => {} } as unknown as Desk<Game>;
  const page = open(desk); opened.push(page);
  const node = page.node as unknown as StubNode, all = (cls: string): StubNode[] => node.all().filter((n) => n.className.split(' ').includes(cls)), hidden = (n: StubNode): boolean => n.hidden;
  const dock = (): StubNode[] => { const d = all('dv-dock')[0]!; return hidden(d) ? [] : d.all().filter((n) => n.tagName === 'BUTTON'); };
  const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
  const until = (is: () => boolean): void => { for (let i = 0; !is() && i < 160; i++) run(500); expect(is()).toBe(true); };
  const doors = (): boolean => !hidden(all('dv-hall')[0]!), ended = (): boolean => !hidden(all('dv-end').find((n) => !n.className.includes('dv-notes'))!);
  return { at, node, all, dock, run, until, doors, ended };
}
const below = (g = OPEN): Game => { const d = goDown(g, packFor(g)); if (!d.ok) throw new Error(d.message); return d.game; };
/** A floor with a question in it, and that question answered. */
const asked = (g: Game): Trip => { const t = g.delve.trip!.now; for (const door of [0, 1] as const) for (const { who } of t.party) { const n = openDoor(t, door, who.id); if (n.at === 'fight') return n; } throw new Error('Nobody was asked'); };

describe('the page', () => {
  it('goes down, plays a floor and comes home, and saves before each of them', () => {
    const s = sitting(OPEN); expect(s.node.words()).toContain('Once a season'); expect(s.node.words()).not.toContain('Another go');
    s.all('dv-big')[0]!.click(); expect(s.at.saves).toBe(1); expect(s.at.game.delve).toMatchObject({ season: 2, trip: { now: { floor: 1, at: 'doors' } } });
    s.all('dv-door')[0]!.click(); s.all('dv-first')[0]!.click(); expect(s.at.saves).toBe(2); expect(s.at.game.delve.trip!.now.at).not.toBe('doors');
    for (let i = 0; i < 4 && !s.ended() && !s.all('dv-dock')[0]!.words().includes('Home'); i++) { s.until(() => s.dock().length > 0 || s.ended()); if (s.all('dv-dock')[0]!.className.includes('is-ask')) s.dock()[1]!.click(); s.run(300); s.until(() => s.dock().length > 0 || s.ended()); }
    const { pile } = s.at.game.delve.trip!.now, had = s.at.game.house.crowns; last(s.dock()).click();
    expect(s.at.game.delve).toMatchObject({ trip: null, last: { out: 'home', crowns: pile } }); expect(s.at.game.house.crowns).toBe(had + pile);
    s.until(s.ended); expect(s.node.words()).toContain('Deepest yet'); expect(s.node.words()).not.toContain('Same hole');
    last(s.all('is-real')[0]!.all().filter((n) => n.tagName === 'BUTTON')).click(); expect(s.at.home).toBe(1);
  });
  it('shows nothing and changes nothing when it can’t be saved', () => {
    const s = sitting(OPEN); s.at.full = true; s.all('dv-big')[0]!.click(); expect(s.doors()).toBe(false); expect(s.at.game).toBe(OPEN);
    s.at.full = false; s.all('dv-big')[0]!.click(); expect(s.doors()).toBe(true); const at = s.at.game;
    s.at.full = true; s.all('dv-door')[0]!.click(); s.all('dv-first')[0]!.click(); s.run(3000); expect(s.doors()).toBe(true); expect(s.at.game).toBe(at);
    s.at.full = false; s.all('dv-first')[0]!.click(); s.run(3000); expect(s.doors()).toBe(false); expect(s.at.game).not.toBe(at);
  });
  it('carries on from the doors, the question or the stairs, without a blow being struck again', () => {
    const g = below(), a = asked(g), b = answer(a, { is: 'hold' });
    expect(sitting(g).doors()).toBe(true);
    const q = sitting(step(g, a)); expect(q.dock()).toEqual([]); q.until(() => q.dock().length > 0); expect(q.all('dv-dock')[0]!.className).toContain('is-ask'); expect(q.at.game.delve.trip!.now).toEqual(a);
    if (b.at === 'stairs') { const s = sitting(step(step(g, a), b)); expect(last(s.dock()).words()).toContain(b.pile ? `Home, with ${b.pile} crowns` : 'Home, with nothing'); }
  });
  it('still has what they were carrying, wherever it is picked up', () => {
    let g = below(); const won = ((): Trip => { for (let seed = 1; seed < 60; seed++) { const s = { ...g, delve: { ...g.delve, trip: { ...g.delve.trip!, now: { ...g.delve.trip!.now, seed }, before: { ...g.delve.trip!.before, seed } } } }; for (const { who } of s.delve.trip.now.party) { let t = openDoor(s.delve.trip.now, 0, who.id); if (t.at === 'fight') t = answer(t, { is: 'hold' }); if (t.at === 'stairs' && t.pile > 0) { g = s; return t; } } } throw new Error('Nobody won'); })();
    const next = deeper(won), strip = (t: Trip, from: Trip): string => { const s = sitting({ ...g, delve: { ...g.delve, trip: { before: from, now: t } } as never }); s.run(200); return s.all('dv-pile')[0]!.words(); };
    expect(strip(next, next)).toContain(`${won.pile}`); for (const door of [0, 1] as const) for (const { who } of next.party) { if (next.party.find((d) => d.who.id === who.id)!.health <= 0) continue; const f = openDoor(next, door, who.id); if (f.at === 'fight') expect(strip(f, next)).toContain(`${won.pile}`); }
  });
  it('sends what the house owns, and only what nobody else going has got', () => {
    const one = add(OPEN.armoury, { slot: 'weapon', kind: 'mace' } as never), two = add(one.armoury, { slot: 'weapon', kind: 'axe' } as never), g: Game = { ...OPEN, armoury: { ...two.armoury, things: two.armoury.things.map((t) => (t.id === one.thing.id ? { ...t, step: 2 as const } : t)) } };
    const { party } = packFor(g), kits = party.map((p) => ({ who: p.who, weapon: p.kit.weapon.kind, armour: p.kit.armour.kind, made: p.kit })), pack = { seed: 1, party: kits, bag: [] };
    const got = kits.map((_, i) => nextPiece(g, pack, i, 'weapon').made!.weapon!), others = (i: number): (string | undefined)[] => kits.filter((_, j) => j !== i).map((k) => k.made.weapon.id);
    got.forEach((w, i) => { if (w.id) expect(others(i)).not.toContain(w.id); });
    expect(kits.map((k) => k.made.weapon).find((w) => w.kind === 'mace')).toMatchObject({ step: 2, id: one.thing.id });
    const s = sitting(g); expect(s.all('dv-slots')[0]!.words()).toContain('Master'); s.all('dv-big')[0]!.click(); expect(s.at.game.delve.trip!.now.party.map((d) => (d.who.weapon as { id?: string }).id)).toContain(one.thing.id);
  });
  it('is shut the rest of the time, and says why, how deep and what they know', () => {
    const shut: Game = { ...OPEN, delve: { ...OPEN.delve, season: 2, deepest: { floor: 5, season: 1, names: ['Torra', 'Bram', 'Cael'] } } }, s = sitting(shut);
    for (const words of [whyNotDown(shut)!, 'Deepest: floor 5. Torra, Bram and Cael, season 1.', 'What you know', 'Boar']) expect(s.node.words()).toContain(words);
    expect(s.node.words()).not.toContain('Troll'); expect(s.all('dv-big')).toEqual([]);
  });
});

describe('the mound', () => {
  it('stands where nothing is built and no tree grows, and has a lantern for every floor', () => {
    expect(VILLAGE_ROADS[Math.floor(BARROW_AT.gy)]![BARROW_AT.gx]).toBe(','); expect(plotAt(BARROW_AT.gx, Math.floor(BARROW_AT.gy))).toBeFalsy();
    expect(DECOR_PLACEMENTS.filter((d) => Math.abs(d.gx - BARROW_AT.gx) < 1.4 && d.gy > 1.5 && d.gy < 5.8)).toEqual([]);
    expect(new Set(Array.from({ length: BARROW_LANTERNS + 1 }, (_, n) => Buffer.from(barrowHillArt(n).data).toString('base64'))).size).toBe(BARROW_LANTERNS + 1);
  });
  it('is not there until it opens, and lights its lanterns once for whoever is just home', () => {
    let g = FIVE; const b = barrowIn(() => g); expect(b.about()).toEqual([]);
    g = OPEN; expect(b.about()).toHaveLength(1); expect(b.look()).toBe(false);
    g = { ...OPEN, delve: { ...OPEN.delve, deepest: { floor: 3, season: 2, names: [] }, last: { turn: 17, out: 'home', floor: 3, crowns: 1, renown: 1, party: [], hurt: {}, log: [] } } };
    expect(b.look()).toBe(true); const seen = new Set<unknown>(); for (; now < 5000; now += 50) seen.add(b.about()[0]!.image); expect(seen.size).toBe(4); expect(b.look()).toBe(false);
  });
});

describe('in the paper', () => {
  const told = (out: Trip['out'], floor: number, g = below()): string | undefined => {
    const t = g.delve.trip!.now, log = Array.from({ length: floor }, (_, i) => ({ floor: i + 1, door: { foe: 'boar', tell: 'grunt', loot: 'chest', crowns: 10, fierce: 0 }, front: t.party[0]!.who.id, end: 'beaten', crowns: 10, down: [], answer: null, hurt: 0, last: null })) as never;
    const week = nextWeek(step(g, { ...t, floor, pile: 50, at: 'over', out, log })).house; return rankStories({ house: week }).find((s) => s.kind === 'delved')?.on ?? (rankStories({ house: week }).some((s) => s.kind === 'delved') ? 'plain' : undefined);
  };
  it('has a story for a first trip, a record, the Black Door and being carried out, and none for an ordinary one', () => {
    const been = (deep: number): Game => { const g = below(); return { ...g, delve: { ...g.delve, deepest: { floor: deep, season: 1, names: [] }, last: { turn: 3, out: 'home', floor: deep, crowns: 1, renown: 1, party: [], hurt: {}, log: [] } } }; };
    expect(told('home', 1)).toBe('plain'); expect(told('home', 4)).toBe('record'); expect(told('carried', 2)).toBe('carried');
    expect(told('home', 5, been(6))).toBe('below'); expect(told('home', 2, been(3))).toBeUndefined(); expect(told('back', 2)).toBeUndefined();
  });
});
