// Somebody nobody went back for: their page comes before the paper, once, and they are never forgotten after it. And while they could still be
// fetched, the village says so every week.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { barrowHillArt, bareheaded, HOUSE_IDS, KNIGHT_IDS, KNIGHTS, knightStoneArt } from '../../src/art/knights';
import { BOOKS, REMEMBERED } from '../../src/knights/delve';
import { boardNow, CHECKS, gameFrom, haveRead, newGame, nextWeek, remembered, saveOf, unread, type Game, type Grave } from '../../src/knights/game';
import { graveOf } from '../../src/knights/game/below';
import { knightIn, turnOf } from '../../src/knights/house';
import { TRAITS } from '../../src/knights/people';
import { HouseSaves } from '../../src/knights/save';
import { barrowIn, BARROW, STONE } from '../../src/knights/ui/barrow';
import { farewell, likenessOf, notForgotten } from '../../src/knights/ui/delveFarewell';
import { openGame } from '../../src/knights/ui/shell';
import { closeTopMost } from '../../src/ui/back';
import { installLocks } from '../helpers/writerLocks';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/ui/town', () => ({ townPicture: () => ({ node: new StubNode('div'), draw: () => {}, stage: {
  setHouse: () => {}, setWeek: () => {}, setLand: () => {}, setRuins: () => {}, setHomes: () => {}, setTime: () => {}, follow: () => {}, cover: () => {}, reveal: () => {}, pop: () => {}, popHome: () => {}, portrait: () => null, centreTile: () => ({ x: 5, y: 5 }),
} }) }));
/** Everybody whose portrait was asked for. */
const faced = vi.hoisted(() => [] as unknown[]);
const drawn = vi.hoisted(() => ({ canvases: [] as { w: number; h: number }[], calm: false }));
vi.mock('../../src/knights/joust/canvas', async (real) => ({ ...await real<object>(), toCanvas: (buf: { w: number; h: number }) => { drawn.canvases.push(buf); return new StubNode('canvas'); } }));
vi.mock('../../src/knights/ui/motion', async (real) => ({ ...await real<object>(), isCalm: () => drawn.calm }));
vi.mock('../../src/knights/ui/homecoming', () => ({ homecomings: () => ({ node: new StubNode('div'), look: () => {}, frame: () => {}, stop: () => {} }) }));
vi.mock('../../src/knights/ui/settings', () => ({ settings: () => ({ textSize: 'normal', muted: true, buzz: true }), changeSettings: () => {}, canBuzz: () => true, houseAudio: () => ({ feel: () => {}, playSfx: () => {} }), wordyTells: () => false }));
vi.mock('../../src/knights/ui/faces', () => ({ face: (who: unknown) => { faced.push(who); return new StubNode('span', '[face]'); }, statIcon: () => new StubNode('span'), crowns: (n: number) => new StubNode('span', String(n)) }));
vi.mock('../../src/knights/ui/fixture', () => ({ fixtureCard: () => new StubNode('button') }));

const START = nextWeek(newGame({ seed: 7, name: 'House Test', colours: 'lastlight-teal' })), WHO = START.house.knights[1]!;
const graveFor = (more: Partial<Grave> = {}): Grave => ({ ...graveOf(START, WHO), ...more });
/** Somebody with no name but their own, who never won a thing. */
const plainly = (more: Partial<Grave>): Grave => { const { byname: _b, best: _w, ...rest } = graveFor(); return { ...rest, ...more }; };
const withGraves = (g: Game, ...graves: Grave[]): Game => ({ ...g, delve: { ...g.delve, graves } });
const words = (n: HTMLElement | null): string => (n as unknown as StubNode | null)?.textContent ?? '';
/** What a save can come back with where somebody's face should be. */
const BROKEN: readonly unknown[] = [undefined, null, {}, { look: null }, { look: {} }, { look: { head: 'gone' } }, { look: { face: {} } }, { look: { face: 7 }, traits: 3 }];

beforeEach(() => { stubDocument(); drawn.canvases.length = 0; drawn.calm = false; });

describe('the page', () => {
  it('is who they were, and then the one fact', () => {
    const g = withGraves(START), text = words(farewell(g, graveFor({ title: 'Bram Oakley', name: 'Bram', byname: 'the Late Riser', seasons: 3, best: 'Won at Quarter-Day.', line: 'Never once shut a gate.' }), () => {}));
    const said = ['Bram Oakley', 'Bram the Late Riser', 'Three seasons with the house. Won at Quarter-Day. Never once shut a gate.', 'Nobody went back for them.', 'Go on'].map((s) => text.indexOf(s));
    expect(said.every((at) => at >= 0)).toBe(true); expect([...said].sort((a, b) => a - b)).toEqual(said);
    const plain = words(farewell(g, plainly({ seasons: 1, line: 'Never once shut a gate.' }), () => {}));
    expect(plain).toContain('One season with the house. Never once shut a gate.'); expect(plain).not.toMatch(/undefined|NaN|  /);
  });
  it('shows them with nothing on their head', () => {
    for (const id of KNIGHT_IDS) { faced.length = 0; expect(words(likenessOf({ figure: KNIGHTS[id] }, 'lastlight-teal', 48)), id).toBe('[face]'); expect(faced).toEqual([bareheaded(KNIGHTS[id])]); }
  });
  it('is a stone with their name when nobody knows what they looked like', () => {
    for (const figure of BROKEN) {
      const g = withGraves(START, graveFor({ figure: figure as Grave['figure'], seasons: undefined as never, title: undefined as never })), before = drawn.canvases.length, node = farewell(g, unread(g)!, () => {});
      // A face that is there but in bits is for the drawing to find out, and that is mocked here.
      if (!(figure as { look?: { face?: unknown } } | null)?.look?.face) { expect(drawn.canvases.length, JSON.stringify(figure)).toBe(before + 1); expect(words(node)).not.toContain('[face]'); }
      expect(words(node)).toContain(WHO.name); expect(words(node)).toContain('Nobody went back for them.'); expect(words(node)).not.toMatch(/undefined|NaN/); expect(words(notForgotten(g))).toContain(WHO.name);
    }
  });
});

describe('not forgotten', () => {
  it('is nothing until there is somebody, and then everybody, oldest first', () => {
    const { graves: _, ...before } = START.delve; expect(notForgotten(START)).toBeNull(); expect(notForgotten({ ...START, delve: before })).toBeNull();
    const text = words(notForgotten(withGraves(START, plainly({ id: 'a', name: 'Ada', seasons: 2, line: 'One line.', seen: true }), graveFor({ id: 'b', name: 'Bo', byname: 'the Tall', seasons: 14, line: 'Another line.' }))));
    expect(text).toMatch(/Not forgotten.*Ada.*2 seasons.*One line\..*Bo the Tall.*14 seasons.*Another line\./);
  });
  it('has something to say about most sorts of people, about them alive', () => {
    const lines = Object.entries(REMEMBERED.traits), ids = TRAITS.map((t) => t.id);
    expect(lines.length).toBeGreaterThanOrEqual(25); for (const [id] of lines) expect(ids).toContain(id);
    expect(new Set(lines.map(([, l]) => l)).size).toBe(lines.length);
    for (const l of [...lines.map(([, line]) => line), REMEMBERED.anybody, REMEMBERED.nobody]) { expect(l).toMatch(/^[A-Z].*\.$/); expect(l.length).toBeLessThan(70); expect(l).not.toMatch(/\b(dead|die[sd]?|killed|grave|fell|last breath|hole|he|she|his|her)\b/i); }
    // Nothing at all is said for these: every true line about them is about how it went.
    for (const id of ['heavy-sleeper', 'glass-jaw', 'daredevil', 'wobbly-knees', 'geese', 'good-nose', 'no-direction', 'lucky-socks']) expect(REMEMBERED.traits[id]).toBeUndefined();
    expect(graveOf(START, { ...WHO, traits: ['daredevil', 'rusty'] }).line).toBe(REMEMBERED.traits.rusty); expect(graveOf(START, { ...WHO, traits: [] }).line).toBe(REMEMBERED.anybody);
  });
});

describe('the hill', () => {
  const OPEN: Game = (() => { let g = START; while (turnOf(g.house) < 24) g = nextWeek(g); return g; })();
  const who = knightIn(OPEN.house, OPEN.house.knights[0]!.id)!, down: Game = { ...OPEN, delve: { ...OPEN.delve, below: { who: { id: who.id, name: who.name } as never, floor: 5, foe: 'troll', tell: 'x', since: 23, until: 26, tries: 0 } } };
  const about = (g: Game): string[] => barrowIn(() => g).about().map((x) => x.id);
  it('has one stone beside it, for good, however many there are', () => {
    expect(about(OPEN)).toEqual([BARROW]); expect(about(withGraves(OPEN, graveFor({ seen: true })))).toEqual([STONE, BARROW]); expect(about(withGraves(OPEN, graveFor(), graveFor({ id: 'b' })))).toEqual([STONE, BARROW]);
  });
  it('has a stone in every house’s colours', () => {
    const all = HOUSE_IDS.map((h) => knightStoneArt(h).data.join()); expect(new Set(all).size).toBe(HOUSE_IDS.length);
  });
  it('keeps a lantern in the doorway while somebody is down there, which blinks unless it has been asked not to', () => {
    const [dark, burning, low] = [undefined, 'burning', 'low'].map((d) => barrowHillArt(3, 'summer', d as 'low').data.join()); expect(new Set([dark, burning, low]).size).toBe(3);
    const looks = (g: Game): number => { const hill = barrowIn(() => g), seen = new Set<unknown>(), now = vi.spyOn(performance, 'now'); for (let ms = 0; ms < 5000; ms += 100) { now.mockReturnValue(ms); seen.add(hill.about()[0]!.image); } now.mockRestore(); return seen.size; };
    expect(looks(OPEN)).toBe(1); expect(looks(down)).toBe(2); drawn.calm = true; expect(looks(down)).toBe(1);
  });
  it('is the first thing on the notice every week until they are out', () => {
    const { rows, later } = boardNow(down); expect(rows[0]).toEqual({ screen: 'delve', text: BOOKS.still(who.name) }); expect(later.some((r) => r.screen === 'delve')).toBe(false);
    expect(boardNow(OPEN).rows.some((r) => r.text === BOOKS.still(who.name))).toBe(false);
  });
});

describe('on Monday', () => {
  const kept = new Map<string, string>(), storage = { getItem: (k: string) => kept.get(k) ?? null, removeItem: (k: string) => { kept.delete(k); }, setItem: (k: string, v: string) => { kept.set(k, v); } }, saves = (): HouseSaves => new HouseSaves({ checks: CHECKS, storage: () => storage });
  beforeEach(() => {
    kept.clear(); installLocks();
    Object.assign(document, { visibilityState: 'visible', addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {}, setTimeout, clearTimeout, location: { reload: () => {} }, devicePixelRatio: 1 });
    for (const name of ['addEventListener', 'removeEventListener', 'cancelAnimationFrame', 'requestAnimationFrame']) vi.stubGlobal(name, () => 0);
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  async function house(first: Game) {
    const made = await saves().start(1, saveOf(first)); if (!made.ok) throw new Error(made.message);
    const host = new StubNode('div'); (document.body as unknown as StubNode).appendChild(host);
    openGame(host as never, made.house, first, () => { host.remove(); });
    const over = (): string => host.querySelector('.kh-over')!.textContent, tap = (text: string): void => { host.all().find((n) => n.tagName === 'BUTTON' && n.textContent.includes(text))!.click(); };
    const stored = (): Game => { const all = [...kept].filter(([k]) => k.startsWith('brackenford-save-1-')).flatMap(([, v]) => { const s = JSON.parse(v) as { sections?: Record<string, unknown>; savedAt?: number; rev?: number }; return s.sections ? [gameFrom(s.sections)!] : []; }); return all.sort((a, b) => turnOf(b.house) - turnOf(a.house) || remembered(b).filter((g) => g.seen).length - remembered(a).filter((g) => g.seen).length)[0]!; };
    return { host, over, tap, stored };
  }
  it('comes before the paper, after a reload too, and is only read once', async () => {
    const lost = withGraves(START, graveFor()), { over, tap, stored, host } = await house(lost);
    expect(over()).toContain('Nobody went back for them.'); expect(over()).not.toContain('Crier');
    // Nobody else says anything, and Back doesn't turn the page.
    expect(host.querySelector('.kh-steward')!.className).not.toContain('is-on'); closeTopMost(); expect(over()).toContain('Nobody went back for them.'); expect(unread(stored())).not.toBeNull();
    tap('Go on'); await vi.waitFor(() => expect(over()).toContain('Crier'), 20_000);
    expect(over()).not.toContain('Nobody went back'); expect(unread(stored())).toBeNull(); expect(remembered(stored())).toHaveLength(1);
  }, 30_000);
  it('comes as the week turns, however the week is ended', async () => {
    const id = WHO.id, due: Game = { ...START, delve: { ...START.delve, below: { who: { id, name: WHO.name, house: 'lastlight-teal', stats: WHO.stats, weapon: { kind: 'sword', step: 0 }, armour: { kind: 'light', step: 0 } } as never, floor: 5, foe: 'troll', tell: 'x', since: 1, until: turnOf(START.house), tries: 0 } } };
    const { host, over, tap, stored } = await house(due);
    expect(over()).toBe(''); tap('Next week'); expect(host.querySelector('.kh-undone')!.textContent).toContain(BOOKS.still(WHO.name)); tap('End the week anyway');
    expect(over()).toContain(WHO.title); expect(over()).toContain('Nobody went back for them.'); expect(turnOf(stored().house)).toBe(turnOf(START.house) + 1); expect(unread(stored())?.id).toBe(id);
    tap('Go on'); await vi.waitFor(() => expect(over()).toContain(`${WHO.name} did not come back up`), 20_000);
  }, 30_000);
  it('comes one page each, and never again', async () => {
    const { over, tap, stored } = await house(withGraves(START, graveFor({ id: 'a', title: 'Ada Stone' }), graveFor({ id: 'b', title: 'Bo Hill' })));
    expect(over()).toContain('Ada Stone'); tap('Go on'); expect(over()).toContain('Bo Hill'); tap('Go on'); await vi.waitFor(() => expect(over()).toContain('Crier'), 20_000);
    expect(haveRead(stored(), 'nobody').delve).toEqual(stored().delve);
    const read = stored(); kept.clear(); installLocks(); expect((await house(read)).over()).toBe('');
  }, 30_000);
});
