// The hole under Barrow Hill as a page of the house game: real knights and their real gear, nothing seen before it is saved, picked up
// where it was left, and shut the rest of the time. Also the mound in the village.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BARROW_AT, BARROW_LANTERNS, barrowHillArt, DECOR_PLACEMENTS, plotAt, VILLAGE_ROADS } from '../../src/art/knights';
import { add } from '../../src/knights/armoury';
import { rankStories } from '../../src/knights/crier';
import { answer, answers, canGoDeeper, deeper, DELVE_TUNING, doorsOf, fallen, FETCH, goHome, HAND, homeWith, isBelow, lastFloor, leave, LEAVE, openDoor, standing, type Trip } from '../../src/knights/delve';
import { HUSH } from '../../src/knights/delve/screen';
import { atSmith, fetchNow, fetchWeek, gameFrom, goDown, goFetch, haveRead, mayLeave, nextWeek, newGame, packFor, reachIn, saveOf, step, wallIn, whyNotDown, whyNotFetch, type Desk, type Game, type OpenScreen } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { barrowIn } from '../../src/knights/ui/barrow';
import { NOT_FORGOTTEN } from '../../src/knights/ui/delveFarewell';
import { nextPiece, open } from '../../src/knights/ui/screens/delve';
import { StubNode, stubDocument } from '../ui/stubDom';
import { signedForGood } from './forGood';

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
function sitting(from: Game, about?: string) {
  const at = { game: from, full: false, saves: 0, home: 0 };
  const desk = { game: () => at.game, keep: (g: Game) => { at.game = g; }, set: (g: Game) => { at.game = g; }, saveNow: () => { if (!at.full) at.saves++; return !at.full; }, tell: () => {}, say: () => {}, home: () => { at.home++; }, go: () => {} } as unknown as Desk<Game>;
  const page = open(desk, about); opened.push(page);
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
  it('shows the cost before choosing a door, then marks exactly who would ring the heavy bell', () => {
    const g = below(), t = g.delve.trip!.now;
    const resume = (now: Trip) => sitting({ ...g, delve: { ...g.delve, trip: { before: now, now } } });
    const ready = resume({ ...t, seed: 35, bag: ['net'] }), spent = resume({ ...t, seed: 35, bag: [] });
    expect(ready.all('dv-door')[0]!.words()).toContain('Net kept · Easier');
    expect(spent.all('dv-door')[0]!.words()).toContain('No net · Fiercer');
    expect(spent.all('dv-door')[1]!.words()).toContain('Quiet');
    const s = resume({ ...t, seed: 317, party: t.party.map((p, i) => i ? p : { ...p, health: DELVE_TUNING.bell.lift - 1 }) });
    const heavy = s.all('dv-door')[1]!;
    expect(heavy.words()).toContain(`${DELVE_TUNING.bell.lift}+ ♥ or fiercer`);
    heavy.click();
    expect(s.all('dv-first').map((n) => n.words().includes('Rings!'))).toEqual([true, false, false]);
    s.all('dv-door')[0]!.click();
    expect(s.all('dv-first').some((n) => n.words().includes('Rings!'))).toBe(false);
    expect(s.at.saves).toBe(0);
  });
  it('brings an unknown clue back on the other door next season, even after a full phone and a reload', () => {
    const reload = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)))!;
    let g = signedForGood(newGame({ seed: 3, name: 'Juniper', colours: 'lastlight-teal' }));
    while (turnOf(g.house) < 17) g = nextWeek(g);
    const clue = 'A rattle in step with you.', fact = 'skeletons.saw.skeletons.2', s = sitting(g), begin = s.all('dv-big')[0]!;
    begin.click(); begin.click();
    const unseen = s.all('dv-door')[1]!;
    expect(unseen.words()).toContain(clue); expect(unseen.words()).not.toContain('Skeletons');
    unseen.click(); expect(s.all('dv-ask')[0]!.words()).toContain('Nobody knows');
    const first = s.all('dv-first')[0]!;
    first.click(); first.click(); expect(s.at.saves).toBe(2); s.until(() => s.dock().length > 0);
    const hold = s.all('is-hold')[0]!, before = s.at.game;
    s.at.full = true; hold.click();
    expect(s.at.game).toBe(before); expect(before.delve.facts).not.toContain(fact);
    s.at.full = false; hold.click(); hold.click();
    const stairs = reload(s.at.game), reloaded = sitting(stairs);
    expect(stairs.delve.facts.filter((x) => x === fact)).toHaveLength(1);
    expect(stairs.delve.trip!.now.pile).toBe(23);
    const home = last(reloaded.dock());
    home.click(); home.click();
    expect(reloaded.at.saves).toBe(1); expect(reloaded.at.game.house.crowns).toBe(stairs.house.crowns + 23);
    g = reload(reloaded.at.game);
    expect(sitting(g).all('kh-hole-notes')[0]!.words()).toContain(clue);
    while (g.house.season < 3) g = nextWeek(g);
    const later = sitting(reload(g));
    later.all('dv-big')[0]!.click();
    const recognised = later.all('dv-door')[0]!.words();
    for (const text of [clue, 'Skeletons', 'No mace']) expect(recognised).toContain(text);
    expect(later.all('dv-door')[1]!.words()).toContain('✓ Sword');
    last(later.all('dv-notes-button')).click();
    expect(later.all('dv-notes')[0]!.words()).toContain(clue);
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

/** Real trips, blow for blow, until one of them is as wanted. */
function play(from: Game, want: (t: Trip) => boolean, say = 'hold'): Game {
  for (let seed = 1; seed < 900; seed++) {
    const t0 = { ...from.delve.trip!.now, seed }; let g: Game = { ...from, delve: { ...from.delve, trip: { before: t0, now: t0 } } };
    for (let i = 0; i < 40; i++) {
      const t = g.delve.trip?.now; if (!t || t.at === 'over') break; if (want(t)) return g;
      if (t.at === 'stairs' && !canGoDeeper(t)) break;
      // Try the quiet route as well as a fixed side. The party set out with an empty bag.
      const which = seed % 2 && !t.fetch && t.at === 'doors' ? (doorsOf(t)[0].bell ? 1 : 0) : ((seed >> 1) % 2) as 0 | 1;
      const up = standing(t); g = step(g, t.at === 'doors' ? openDoor(t, which, up[(seed + t.floor) % up.length]!.who.id) : t.at === 'fight' ? answer(t, answers(t).find((a) => a.is === say) ?? { is: 'hold' }) : deeper(t));
    }
  }
  throw new Error('It never happened');
}
const plain = (n: StubNode): string => n.words().replace(/\s+/g, ' ').trim();
const trip = (g: Game): Trip => g.delve.trip!.now, buttonsIn = (n: StubNode): StubNode[] => n.all().filter((b) => b.tagName === 'BUTTON');
const STAIRS = play(below(), (t) => t.at === 'stairs' && isBelow(t) && fallen(t).length === 1), WHO = fallen(trip(STAIRS))[0]!.who, MAY = mayLeave(STAIRS, trip(STAIRS))!;
const LEFT = step(STAIRS, leave(trip(STAIRS), WHO.id)), HOME = step(LEFT, goHome(trip(LEFT))), WEEK = ((): Game => { let g = HOME; while (!fetchNow(g)) g = nextWeek(g); return { ...g, house: { ...g.house, hurt: {} } }; })();
const going = ((): Game => { const d = goFetch(WEEK, packFor(WEEK)); if (!d.ok) throw new Error(d.message); return d.game; })(), atEnd = (t: Trip): boolean => t.floor === lastFloor(t);

describe('the hand on the stairs and at home', () => {
  const atWall = play(below(), (t) => !!t.wall), offer = wallIn(atWall)!, held = reachIn(atWall, offer);
  const name = trip(atWall).party.find((d) => d.who.id === offer.who)!.who.name;
  const inspect = () => {
    const s = sitting(atWall), [picture] = buttonsIn(s.all('dv-wall')[0]!);
    expect(picture!.textContent).toBe(''); expect(picture!.attrs['aria-label']).toBe(HAND.glint);
    picture!.click();
    const [safe, reach] = buttonsIn(s.all('dv-trade')[0]!);
    expect(plain(safe!)).toBe(HAND.leave);
    expect(reach!.words()).toContain(HAND.reach); expect(reach!.words()).toContain(name);
    expect(reach!.words()).toContain('−4 health'); expect(reach!.words()).toContain('500 crowns · 40 renown');
    expect(reach!.className).not.toContain('pf-go');
    return { ...s, safe: safe!, reach: reach! };
  };
  it('is harmless to look at, pass by or refuse, even after a double tap', () => {
    const s = inspect();
    s.reach.click(); s.run(HUSH - 100); s.reach.click(); expect(s.at.game).toBe(atWall);
    s.run(100); s.safe.click(); expect(wallIn(s.at.game)).toBeNull(); expect(trip(s.at.game).party).toEqual(trip(atWall).party);
    expect(buttonsIn(s.all('dv-wall')[0]!)).toHaveLength(0);
    s.reach.click(); s.run(2000);
    expect(s.at.game.delve.hand!.taken).toEqual([]); expect(s.all('dv-worth')).toHaveLength(0);
  });
  it('saves before the snap, sits down, shows the changed health and gets home just once', () => {
    const s = inspect(); s.run(HUSH); s.at.full = true; s.reach.click(); s.run(2000);
    expect(s.at.game).toBe(atWall); expect(s.all('dv-worth')).toHaveLength(0);
    s.at.full = false; s.reach.click(); s.reach.click(); expect(s.at.saves).toBe(1);
    expect(s.at.game).toEqual(held); s.run(900); expect(s.all('dv-worth')).toHaveLength(0);
    s.run(800); const shown = s.all('dv-worth')[0]!;
    expect(shown.words()).toContain(HAND.after(name)); buttonsIn(shown)[0]!.click();
    const life = trip(held).party.find((d) => d.who.id === offer.who)!.health;
    expect(s.all('pf-man').some((bar) => bar.attrs['aria-label'] === `${name}: ${life} left`)).toBe(true);
    expect(buttonsIn(s.all('dv-wall')[0]!)).toHaveLength(0);
    last(s.dock()).click(); s.until(s.ended);
    expect(s.all('dv-got')[0]!.words()).toContain(HAND.treasure.crown);
    expect(atSmith(s.at.game)?.id).toBe(offer.who);
  });
  it('resumes past the price and previews all three at home without fitting until a save succeeds', () => {
    const s = sitting(held);
    expect(buttonsIn(s.all('dv-wall')[0]!)).toHaveLength(0);
    last(s.dock()).click(); s.until(s.ended);
    const g = s.at.game, at = sitting(g), choices = at.all('kh-fit');
    expect(choices).toHaveLength(3);
    for (const c of choices) { c.click(); expect(c.attrs['aria-pressed']).toBe('true'); expect(at.at.game).toBe(g); }
    const commit = buttonsIn(at.all('kh-fit-confirm')[0]!)[0]!;
    expect(commit.words()).toContain(HAND.fit.ladle); expect(commit.words()).toContain(HAND.keep);
    at.at.full = true; commit.click(); expect(at.at.game).toBe(g);
    at.at.full = false; commit.click(); commit.click(); expect(at.at.saves).toBe(1);
    expect(at.at.game.house.knights.find((k) => k.id === offer.who)!.look.fitted).toBe('ladle');
    expect(atSmith(at.at.game)).toBeNull();
  });
});

describe('somebody down, past the Black Door', () => {
  const said = (s: ReturnType<typeof sitting>, at: string): StubNode | undefined => s.dock().find((b) => plain(b).startsWith(at)), card = (s: ReturnType<typeof sitting>): StubNode => s.all('dv-leaving')[0]!;
  const asks = (s: ReturnType<typeof sitting>): StubNode[] => buttonsIn(s.all('dv-card')[0]!);
  it('says what carrying costs on the way past the door, every time, and never before it or after it', () => {
    for (const floor of [DELVE_TUNING.black - 1, DELVE_TUNING.black, DELVE_TUNING.black + 1]) {
      const s = sitting(play(below(), (t) => t.at === 'stairs' && t.floor === floor && canGoDeeper(t))), on = s.all('dv-deeper')[0]!.words();
      expect(on.includes(LEAVE.costs)).toBe(floor === DELVE_TUNING.black); expect(on.includes('The Black Door')).toBe(floor === DELVE_TUNING.black);
    }
    expect(DELVE_TUNING.carry, LEAVE.costs).toBe(0.5);
  });
  it('is offered home with half of it or home without them, and leaving is never the gold one', () => {
    const s = sitting(STAIRS), t = trip(STAIRS); expect(said(s, 'Deeper')).toBeDefined(); expect(said(s, LEAVE.home(WHO.name))!.words()).toContain(LEAVE.crowns(homeWith(t)));
    const go = said(s, LEAVE.leave(WHO.name))!; expect(go.words()).toContain(LEAVE.crowns(t.pile)); expect(go.className).toContain('dv-dim'); expect(go.className).not.toContain('pf-go');
    // A house too small to lose anybody is never asked.
    const small = sitting({ ...STAIRS, house: { ...STAIRS.house, knights: STAIRS.house.knights.slice(0, 3) } }); expect(said(small, LEAVE.leave(WHO.name))).toBeUndefined(); expect(said(small, 'Home, carrying')).toBeDefined();
  });
  it('asks first, and takes no answer for half a second, however often it is tapped', () => {
    const s = sitting(STAIRS); expect(card(s).hidden).toBe(true); said(s, LEAVE.leave(WHO.name))!.click(); expect(card(s).hidden).toBe(false);
    const words = card(s).words().replace(/\s+/g, ' '); for (const w of [LEAVE.ask(WHO.name), LEAVE.week(fetchWeek(HOME, HOME.delve.below!)), LEAVE.crowns(homeWith(trip(STAIRS))), LEAVE.crowns(trip(STAIRS).pile)]) expect(words).toContain(w);
    expect(words.includes(LEAVE.last)).toBe(MAY.last); expect(asks(s).map((b) => b.className).join(' ')).not.toContain('pf-go');
    for (const b of asks(s)) { expect(b.disabled).toBe(true); b.click(); b.disabled = false; b.click(); } s.all('dv-shut')[0]!.click(); s.run(HUSH - 100); for (const b of asks(s)) b.click(); expect(s.at.game).toBe(STAIRS); expect(card(s).hidden).toBe(false);
    s.run(300); expect(asks(s).every((b) => !b.disabled)).toBe(true); s.all('dv-shut')[0]!.click(); expect(card(s).hidden).toBe(true); expect(s.at.game).toBe(STAIRS);
  });
  const leaveThem = (s: ReturnType<typeof sitting>): void => { said(s, LEAVE.leave(WHO.name))!.click(); s.run(HUSH + 200); asks(s)[1]!.click(); };
  it('carries them home from the card as well', () => {
    const s = sitting(STAIRS); said(s, LEAVE.leave(WHO.name))!.click(); s.run(HUSH + 200); asks(s)[0]!.click(); expect(s.at.game.delve.below).toBeNull(); expect(s.at.game.delve.last).toMatchObject({ out: 'home', crowns: homeWith(trip(STAIRS)) });
    expect(s.at.game.delve.depths!.now.trips.find((t) => t.house === STAIRS.house.colours)).toMatchObject({ out: 'home', floor: trip(STAIRS).floor });
  });
  it('says they will miss the Grand Tourney when they will', () => {
    let g = OPEN, seen = false; while (g.house.week < 17 && !seen) {
      g = nextWeek(g); const late: Game = { ...STAIRS, house: { ...STAIRS.house, week: g.house.week } }, may = mayLeave(late, trip(STAIRS)); if (!may?.last) continue; seen = true;
      const s = sitting(late); said(s, LEAVE.leave(WHO.name))!.click(); expect(card(s).words()).toContain(LEAVE.last);
    }
    expect(seen).toBe(true);
  });
  it('is saved before it is seen, holds still for two seconds, and then is the stairs with both hands free', () => {
    const s = sitting(STAIRS); s.at.full = true; leaveThem(s); expect(s.at.game).toBe(STAIRS); expect(s.all('pf-man')).toHaveLength(3); s.at.full = false; if (card(s).hidden) leaveThem(s); else asks(s)[1]!.click();
    expect(s.at.game.delve.below).toMatchObject({ who: { id: WHO.id }, floor: trip(STAIRS).floor }); expect(s.all('pf-man')).toHaveLength(2); expect(card(s).hidden).toBe(true);
    s.run(1500); expect(s.dock()).toEqual([]); s.run(1000); expect(s.dock().length).toBeGreaterThan(1);
    const dock = s.all('dv-dock')[0]!.words().replace(/\s+/g, ' '); expect(dock).toContain(LEAVE.fetch(fetchWeek(HOME, HOME.delve.below!))); expect(dock).toContain(`Home, with ${trip(STAIRS).pile} crowns`); expect(said(s, 'Leave')).toBeUndefined();
  });
  it('is as they left it when it is opened again, and ends with who is still down there', () => {
    const s = sitting(LEFT); expect(s.dock().length).toBeGreaterThan(1); expect(s.all('pf-man')).toHaveLength(2); last(s.dock()).click(); s.until(s.ended);
    const end = s.all('is-real')[0]!.words(); expect(end).toContain(LEAVE.fetch(fetchWeek(HOME, HOME.delve.below!))); expect(end).toContain('walked out.'); expect(s.all('dv-dark').length).toBeGreaterThan(0); expect(s.at.game.delve.trip).toBeNull();
    expect(end).not.toMatch(/Golden shovel|hill record/i);
    expect(s.at.game.delve.depths!.now.trips.find((t) => t.house === LEFT.house.colours)).toMatchObject({ out: 'left' });
    const on = sitting(step(LEFT, deeper(trip(LEFT)))); expect(on.doors()).toBe(true); expect(on.all('dv-first')).toHaveLength(2);
  });
});

describe('going back for them', () => {
  const words = (s: ReturnType<typeof sitting>): string => s.node.words().replace(/\s+/g, ' ');
  it('is shut until the week, with their face, and shut if nobody can stand', () => {
    const s = sitting(HOME); expect(words(s)).toContain(whyNotFetch(HOME)); expect(words(s)).toContain(LEAVE.where(HOME.delve.below!.floor, HOME.delve.below!.foe)); expect(s.all('dv-dark')).toHaveLength(1); expect(s.all('dv-big')).toEqual([]);
    const turn = turnOf(WEEK.house), none = { ...WEEK, house: { ...WEEK.house, hurt: Object.fromEntries(WEEK.house.knights.map((k) => [k.id, turn + 3])) } }; expect(words(sitting(none))).toContain(FETCH.stands);
  });
  it('packs for one, two or three, with what they shout and nothing about crowns or goats', () => {
    const s = sitting(WEEK), shout = `“${FETCH.still(WEEK.delve.below!.foe)}”`, folk = (on: boolean): StubNode[] => s.all('dv-folk')[0]!.all().filter((n) => n.getAttribute('aria-pressed') === String(on)), slots = (): number => s.all('dv-slot').length;
    expect(words(s)).toContain(shout); expect(words(s)).toContain(FETCH.go(WHO.name)); expect(words(s)).not.toContain('The goatherd'); expect(slots()).toBe(3);
    folk(true)[0]!.click(); folk(true)[0]!.click(); expect(slots()).toBe(1); expect(s.all('dv-empty')).toHaveLength(2); folk(true)[0]!.click(); expect(slots()).toBe(1);
    folk(false)[0]!.click(); expect(slots()).toBe(2); folk(true)[0]!.click(); s.all('dv-big')[0]!.click(); expect(s.at.saves).toBe(1); expect(trip(s.at.game)).toMatchObject({ fetch: { who: { id: WHO.id } }, at: 'doors' }); expect(trip(s.at.game).party).toHaveLength(1); expect(s.doors()).toBe(true);
  });
  it('never brings the same piece of gear twice for somebody who is asked along', () => {
    const s = sitting(WEEK), folk = (on: boolean): StubNode => s.all('dv-folk')[0]!.all().find((n) => n.getAttribute('aria-pressed') === String(on))!; folk(true).click(); folk(false).click(); s.all('dv-big')[0]!.click();
    const ids = trip(s.at.game).party.flatMap((d) => [(d.who.weapon as { id?: string }).id, (d.who.armour as { id?: string }).id]).filter(Boolean); expect(new Set(ids).size).toBe(ids.length);
  });
  it('shows no crowns on the doors, and only calls out what is behind the last two', () => {
    const early = play(going, (t) => t.at === 'doors' && !atEnd(t)), end = play(going, (t) => t.at === 'doors' && atEnd(t));
    for (const g of [early, end]) { const s = sitting(g); for (const p of s.all('dv-prize')) expect(p.words()).not.toMatch(/\d/); expect(s.all('dv-pile')[0]!.hidden).toBe(true); }
    const names = doorsOf(trip(end)).map((d) => `“${FETCH.here(d.foe)}”`), s = sitting(end); s.all('dv-door').forEach((d, i) => expect(d.words()).toContain(names[i])); expect(words(s)).toContain(FETCH.behind(WHO.name)); expect(sitting(early).all('dv-named')).toEqual([]);
  });
  it('is deeper or home without them on the way, and never leaves anybody', () => {
    const s = sitting(play(going, (t) => t.at === 'stairs' && !atEnd(t) && canGoDeeper(t) && fallen(t).length === 1)), all = s.dock().map(plain); expect(all.some((w) => w.startsWith('Deeper'))).toBe(true); expect(all.some((w) => w.startsWith(FETCH.without(WHO.name)))).toBe(true); expect(all.join()).not.toMatch(/Leave|crowns/);
    last(s.dock()).click(); s.until(s.ended); expect(s.at.game.delve.below).toMatchObject({ who: { id: WHO.id } }); expect(words(s)).toContain(FETCH.down(WHO.name));
  });
  it('has one more answer at the end of it: they get up, even with somebody else down', () => {
    for (const down of [0, 1]) {
      const g = play(going, (t) => t.at === 'fight' && atEnd(t) && fallen(t).length === down), s = sitting(g); s.until(() => s.dock().length > 0); const up = s.all('is-up'); expect(up).toHaveLength(1); expect(up[0]!.words()).toContain(FETCH.up(WHO.name));
      up[0]!.click(); expect(s.at.game).toEqual(step(g, answer(trip(g), { is: 'swap', to: WHO.id }))); expect(s.all('pf-man').length).toBe(trip(g).party.length);
    }
  });
  it('is one way home when it is won, with them in the middle', () => {
    const g = play(going, (t) => t.at === 'stairs' && atEnd(t)), s = sitting(g); expect(s.dock()).toHaveLength(1); expect(s.dock()[0]!.words()).toContain(FETCH.home(WHO.name)); expect(s.all('dv-dock')[0]!.words()).toContain(FETCH.kept);
    s.dock()[0]!.click(); expect(s.at.game.delve.below).toBeNull(); s.until(s.ended); const us = s.all('dv-us')[0]!.children; expect(us.findIndex((n) => n.className.includes('is-got'))).toBe(Math.ceil((us.length - 1) / 2)); expect(s.all('is-real')[0]!.words()).not.toContain(FETCH.again);
    expect(s.at.game.delve.depths).toEqual(g.delve.depths);
    expect(s.all('is-real')[0]!.words()).not.toMatch(/Golden shovel|hill record/i);
  });
  it('says so when it is lost, and goes again if anybody can', () => {
    const g = play(going, (t) => t.at === 'fight' && atEnd(t) && answer(t, { is: 'hold' }).at === 'over'), s = sitting(g); s.until(() => s.dock().length > 0); s.dock().find((b) => b.className.includes('is-hold'))!.click(); s.until(s.ended);
    expect(s.at.game.delve).toMatchObject({ trip: null, below: { who: { id: WHO.id }, tries: 1 } }); expect(words(s)).toContain(FETCH.down(WHO.name)); expect(s.all('dv-dark').length).toBeGreaterThan(0);
    const again = buttonsIn(s.all('is-real')[0]!); expect(whyNotFetch(s.at.game)).toBeNull(); expect(again.map(plain)).toEqual(['Home', FETCH.again]);
    last(again).click(); expect(words(s)).toContain(FETCH.go(WHO.name)); expect(s.all('dv-big')).toHaveLength(1);
    // And when that was everybody, it says who will bring them.
    const only = { ...WEEK, house: { ...WEEK.house, hurt: Object.fromEntries(WEEK.house.knights.filter((k) => k.id !== WHO.id).slice(1).map((k) => [k.id, turnOf(WEEK.house) + 3])) } }, one = goFetch(only, packFor(only)); if (!one.ok) throw new Error(one.message);
    const alone = sitting(play(one.game, (t) => t.at === 'fight' && answer(t, { is: 'hold' }).at === 'over')); alone.until(() => alone.dock().length > 0); alone.dock().find((b) => b.className.includes('is-hold'))!.click(); alone.until(alone.ended); expect(words(alone)).toContain(FETCH.stands); expect(words(alone)).not.toContain(FETCH.again);
  });
});

describe('not forgotten', () => {
  it('is at the bottom of the page, and the stone opens it even when the hole is open', () => {
    const gone = nextWeek(WEEK), read = haveRead(gone, WHO.id); expect(sitting(read).node.words()).toContain('Not forgotten');
    const free: Game = { ...OPEN, delve: { ...OPEN.delve, graves: read.delve.graves! } }, s = sitting(free, NOT_FORGOTTEN); expect(s.all('dv-big')).toEqual([]); expect(s.node.words()).toContain('Not forgotten'); expect(s.node.words()).toContain('Down we go');
    expect(sitting(free).all('dv-big')).toHaveLength(1);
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
