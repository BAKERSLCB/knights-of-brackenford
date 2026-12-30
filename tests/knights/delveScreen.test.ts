// The hole under Barrow Hill as something to watch (src/knights/delve/screen, src/art/knights/delve): the film tells the floor the rules
// decided, answering a question never changes what was already seen, everything down there can be drawn, and the screen decides nothing.
// Also the address of `#delvelab`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crowdArt, doorArt, FOE_SIZE, FOE_STILL, foeArt, lootArt, passageArt, pileArt, roomArt, type FoeArtKind } from '../../src/art/knights/delve';
import { answer, answers, canGoDeeper, deeper, DELVE_TUNING, FOES, goHome, holeOf, LOOTS, openDoor, standing, startTrip, type DelveAct, type Trip, type Which } from '../../src/knights/delve';
import { foeAt, delvePace, filmFloor, FOE_ART, HALL, lootAt, manAt, type DelveFilm } from '../../src/knights/delve/screen/film';
import { newLore, openDelve, type DelveScreen, type DelveScreenOptions } from '../../src/knights/delve/screen';
import { hashForPacking, nextSeed, packingFromHash, someone } from '../../src/labs/knights/delve/state';
import { KNIGHT_IDS } from '../../src/art/knights';
import { StubNode, stubDocument } from '../ui/stubDom';
import { party, USUAL } from './delveBots';

/** The usual three, who look like Torra, Bram and Pip. */
const looks = (id: string) => someone((['torra', 'bram', 'pip'] as const)[USUAL.findIndex((_, i) => party(USUAL)[i]!.id === id)]!);
interface Shot { before: Trip; asked: Trip | null; now: Trip; film: DelveFilm }
/** Every floor of a lot of trips, always giving the same sort of answer. */
const shots = (say: 'hold' | 'swap' | 'use', seeds: number, bag: Parameters<typeof startTrip>[0]['bag'] = ['net', 'meat'], level = 55): Shot[] => Array.from({ length: seeds }, (_, s) => {
  let t = startTrip({ seed: s + 1, party: party(USUAL, level), bag }); const all: Shot[] = [];
  while (t.at !== 'over') {
    const before = t, up = standing(t); let now = openDoor(t, (s % 2) as Which, up[s % up.length]!.who.id), asked: Trip | null = null;
    if (now.at === 'fight') { asked = now; const a = answers(now); now = answer(now, a.find((x) => x.is === say) ?? a[0]!); }
    all.push({ before, asked, now, film: filmFloor(before, now, looks) }); t = now.at === 'over' ? now : canGoDeeper(now) ? deeper(now) : goHome(now);
  }
  return all;
}).flat();
const some = [...shots('hold', 10), ...shots('swap', 10), ...shots('use', 10)];

describe('the art', () => {
  it('draws everything down there whole, in every pose', () => {
    for (const kind of Object.values(FOE_ART) as FoeArtKind[]) {
      const seen = new Set<string>();
      for (const p of [{}, { gait: 0.3, amp: 1 }, { snap: 1 }, { up: 1 }, { hurt: true, bloody: 0.7 }, { dead: 1, bloody: 1 }, { blink: true }]) {
        const b = foeArt(kind, { ...FOE_STILL, ...p }), at = (x: number, y: number): number => b.data[(y * b.w + x) * 4 + 3]!; seen.add(Buffer.from(b.data).toString('base64'));
        expect([b.w, b.h]).toEqual([FOE_SIZE.w, FOE_SIZE.h]);
        for (let x = 0; x < b.w; x++) expect(at(x, 0) + at(x, b.h - 1), `${kind} ${JSON.stringify(p)}`).toBe(0);
        for (let y = 0; y < b.h; y++) expect(at(0, y) + at(b.w - 1, y), `${kind} ${JSON.stringify(p)}`).toBe(0);
      }
      expect(seen.size, kind).toBeGreaterThan(3);
    }
  });
  it('gives each of them a room of its own, and puts everybody in the stand but behind the Black Door', () => {
    const look = (b: { data: Uint8ClampedArray | Uint8Array }): string => Buffer.from(b.data).toString('base64'), full = (b: { data: ArrayLike<number> }): number => { let n = 0; for (let i = 3; i < b.data.length; i += 4) if (b.data[i]) n++; return n; };
    expect(new Set(FOES.map((f) => look(roomArt(FOE_ART[f])))).size).toBe(FOES.length);
    expect(look(passageArt(true))).not.toBe(look(passageArt(false))); expect(look(doorArt(true))).not.toBe(look(doorArt(false))); expect(new Set(LOOTS.map((l) => look(lootArt(l)))).size).toBe(LOOTS.length);
    expect(full(crowdArt(0, true))).toBeLessThan(full(crowdArt(0, false)) / 10); expect(full(crowdArt(0, true))).toBeGreaterThan(0);
    const piles = [6, 30, 80, 200].map((n) => full(pileArt(n, 0))); expect(piles).toEqual([...piles].sort((a, b) => a - b)); expect(new Set(piles).size).toBe(4); expect(full(pileArt(30, 2))).toBeGreaterThan(piles[1]!);
  });
});

describe('the film', () => {
  it('shows every bite and blow where it lands, and ends as the rules left it', () => {
    for (const { before, now, film } of some) {
      const acts = now.fight!.rounds.flatMap((r) => r.acts), of = <K extends DelveAct['is']>(is: K) => acts.filter((a): a is Extract<DelveAct, { is: K }> => a.is === is), bites = of('bite'), blows = of('blow');
      const seen = film.cues.filter((c) => ['miss', 'shield', 'bite', 'maul', 'floor'].includes(c.noise)), hits = film.cues.filter((c) => ['swing', 'cut', 'deep', 'kill'].includes(c.noise));
      expect(seen).toHaveLength(bites.length); expect(hits.map((c) => c.on)).toEqual(blows.map((a) => a.on));
      bites.forEach((a, i) => { const c = seen[i]!, k = manAt(film, String(c.on), c.at), b = foeAt(film, a.by, c.at); if (a.hurt) expect(k.health).toBe(a.left); expect(c.noise === 'floor').toBe(a.floored); expect((b.x - k.x) * k.dir).toBeGreaterThan(8); expect(Math.abs(b.x - k.x)).toBeLessThan(125); });
      blows.forEach((a, i) => { const c = hits[i]!, b = foeAt(film, a.on, c.at); expect(b.health).toBe(a.left); expect(b.down && a.hurt === 0).toBe(false); });
      for (const d of now.party) {
        const k = manAt(film, d.who.id, film.length), supper = now.log.length > before.log.length && now.log[now.log.length - 1]!.door.loot === 'supper' && now.fight!.end === 'beaten';
        // Supper comes after the film.
        if (!supper) expect(k.health).toBe(d.health); expect(k.down).toBe(d.health === 0);
      }
      expect(film.won !== null).toBe(now.fight!.end === 'beaten'); expect(film.bearers).toHaveLength(now.fight!.end === 'lost' ? 3 : 0); expect(film.asks).toBeNull();
      if (film.won) { const l = lootAt(film, film.won.land - 1); expect(Math.hypot(l.x - HALL.pile[0], l.y - HALL.pile[1])).toBeLessThan(12); }
    }
  });
  it('stops where the question is, and shows the very same thing up to there once it is answered', () => {
    let n = 0;
    for (const { before, asked, now, film } of some) {
      if (!asked) continue; n++;
      const half = filmFloor(before, asked, looks), at = half.asks!; expect(at).toBe(half.length); expect(manAt(half, asked.fight!.front, at).health).toBe(asked.party.find((d) => d.who.id === asked.fight!.front)!.health);
      for (let t = 0; t < at; t += 90) {
        for (const d of now.party) expect(manAt(film, d.who.id, t)).toEqual(manAt(half, d.who.id, t)); half.pack.forEach((_, i) => expect(foeAt(film, i, t)).toEqual(foeAt(half, i, t))); expect(delvePace(film, t)).toBe(delvePace(half, t));
      }
      expect(film.cues.filter((c) => c.at < at)).toEqual(half.cues.filter((c) => c.at < at));
    }
    expect(n).toBeGreaterThan(20);
  });
  it('keeps everybody in the room, and nobody jumps across it', () => {
    for (const { now, film } of some.filter((_, i) => i % 3 === 0)) {
      const all = (t: number) => [...now.party.map((d) => manAt(film, d.who.id, t)), ...film.pack.map((_, i) => foeAt(film, i, t))]; let was = all(0);
      for (let t = 20; t < film.settled; t += 20) {
        const at = all(t); at.forEach((b, i) => { if ('there' in b && !b.there) return; const lifted = 'by' in b && (b.by !== null || (was[i] as typeof b).by !== null); if (!lifted) expect(Math.hypot(b.x - was[i]!.x, b.y - was[i]!.y), `at ${t}`).toBeLessThan(30); });
        was = at;
      }
    }
  });
  it('lasts long enough to watch and not so long as to mind, and hurries up as it goes on', () => {
    const took = (f: DelveFilm): number => { let t = 0, real = 0; const end = f.length; while (t < end) { t += 20 * delvePace(f, t); real += 20; } return real / 1000; }, all = some.map((s) => took(s.film)).sort((a, b) => a - b);
    const mid = all[all.length >> 1]!; expect(mid).toBeGreaterThan(10); expect(mid).toBeLessThan(24); expect(all[all.length - 1]).toBeLessThan(42);
    const long = some.find((s) => s.now.fight!.rounds.length > 9)!.film, late = long.tempo[long.tempo.length - 2]!; expect(delvePace(long, 100)).toBe(1); expect(late.rate).toBeGreaterThan(1.4); expect(delvePace(long, long.length)).toBe(1);
    const cue = some.flatMap((s) => s.film.cues.filter((c) => c.noise === 'floor').map((c) => delvePace(s.film, c.at + 5))); expect(cue.length).toBeGreaterThan(5); for (const p of cue) expect(p).toBeLessThan(0.3);
  });
  it('tells the same floor in calm motion, cutting between stances', () => {
    for (const { now, film } of some.slice(0, 8)) {
      let cuts = 0, moves = 0, last = '', was = '';
      for (let t = 0; t < film.length; t += 50) {
        const all = (calm: boolean) => [...now.party.map((d) => manAt(film, d.who.id, t, calm)), ...film.pack.map((_, i) => foeAt(film, i, t, calm))], live = all(false), held = all(true);
        held.forEach((b, i) => expect([b.health, b.down]).toEqual([live[i]!.health, live[i]!.down])); const a = JSON.stringify(live), c = JSON.stringify(held); if (a !== was) moves++; if (c !== last) cuts++; was = a; last = c;
      }
      expect(cuts).toBeLessThan(moves * 0.5);
    }
  });
});

describe('the lab', () => {
  it('carries all of it in the address, and ignores nonsense', () => {
    const p = packingFromHash('#delvelab?party=iri.spear.light_bram.axe.plate_osric.sword.mail&bag=meat.torch&seed=31', 1);
    expect(p).toEqual({ seed: 31, bag: ['meat', 'torch'], party: [{ who: 'iri', weapon: 'spear', armour: 'light' }, { who: 'bram', weapon: 'axe', armour: 'plate' }, { who: 'osric', weapon: 'sword', armour: 'mail' }] });
    expect(packingFromHash(hashForPacking(p), 1)).toEqual(p); expect(packingFromHash(hashForPacking({ ...p, bag: [] }), 1).bag).toEqual([]);
    const usual = packingFromHash('', 9); expect(usual.seed).toBe(9);
    for (const bad of ['party=iri.spear.light', 'party=iri.spear.light_iri.axe.plate_osric.sword.mail', 'party=iri.pole.light_bram.axe.plate_osric.sword.mail', 'party=nobody.spear.light_bram.axe.plate_osric.sword.mail', 'bag=net.meat.torch', 'seed=-4', 'seed=1.5']) expect(packingFromHash(`#delvelab?${bad}`, 9)).toEqual(usual);
  });
});

// ── The screen ───────────────────────────────────────────────────────────────
const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
describe('the screen', () => {
  let frames: ((now: number) => void)[] = [], now = 0, open: DelveScreen[] = [];
  beforeEach(() => {
    stubDocument(); frames = []; now = 0; open = [];
    vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('window', { devicePixelRatio: 1, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
    vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  });
  afterEach(() => { for (const s of open) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const folk = KNIGHT_IDS.map((id) => { const p = someone(id); return { id, name: p.name, figure: p, stats: p.stats }; });
  const show = (seed = 12, o: Partial<DelveScreenOptions> = {}): DelveScreen => { const s = openDelve(document.body, { folk, pack: packingFromHash('', seed), house: 'lastlight-teal', lore: newLore(), nextSeed, ...o }); open.push(s); return s; };
  const node = (s: DelveScreen): StubNode => s.root as unknown as StubNode, buttons = (s: DelveScreen, cls: string): StubNode[] => node(s).all().filter((n) => n.tagName === 'BUTTON' && n.className.split(' ').includes(cls));
  const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
  const until = (s: DelveScreen, ...want: string[]): void => { for (let i = 0; !want.includes(s.stage()) && i < 90; i++) run(500); expect(want).toContain(s.stage()); };
  const dock = (s: DelveScreen): StubNode[] => node(s).querySelector('.dv-dock')!.all().filter((n) => n.tagName === 'BUTTON');
  const go = (s: DelveScreen): void => { buttons(s, 'dv-big')[0]!.click(); };
  /** One floor: that door, that knight, holding if it asks. */
  const floor = (s: DelveScreen, door = 0, first = 0): void => { buttons(s, 'dv-door')[door]!.click(); buttons(s, 'dv-first')[first]!.click(); until(s, 'ask', 'stairs', 'end'); if (s.stage() === 'ask') { dock(s)[0]!.click(); until(s, 'stairs', 'end'); } };

  it('packs, asks for a door before it asks for a knight, and goes home with the pile', () => {
    const packed: unknown[] = [], s = show(12, { onPack: (p) => packed.push(p) }); expect(s.stage()).toBe('pack');
    node(s).all().find((n) => n.tagName === 'BUTTON' && n.getAttribute('data-at') === 'arm0')!.click(); expect(s.packing().party[0]!.weapon).not.toBe('sword'); expect(packed).toHaveLength(1);
    go(s); expect(s.stage()).toBe('doors'); expect(buttons(s, 'dv-first').every((b) => b.disabled)).toBe(true); buttons(s, 'dv-first')[0]!.click(); run(3000); expect(s.stage()).toBe('doors');
    floor(s); expect(s.stage()).toBe('stairs'); const { pile } = s.trip()!, home = dock(s)[dock(s).length - 1]!; expect(home.words()).toContain(`Home, with ${pile} crowns`);
    home.click(); until(s, 'end'); expect(s.trip()).toMatchObject({ out: 'home', pile }); expect(node(s).words()).toContain(`${pile}`);
  });
  it('is the same trip twice for the same taps, and the rules agree with it', () => {
    const play = (): Trip => { const s = show(7); go(s); for (let i = 0; i < 6 && s.stage() === 'doors'; i++) { const up = buttons(s, 'dv-first').findIndex((_, j) => s.trip()!.party[j]!.health > 0); floor(s, i % 2, up); const on = buttons(s, 'dv-deeper')[0]; if (s.stage() === 'stairs' && on) on.click(); } return s.trip()!; };
    const a = play(); expect(play()).toEqual(a); expect(a.log.length).toBeGreaterThan(1);
  });
  it('tells them what a thing was only once they have met it', () => {
    const lore = newLore(), s = show(12, { lore }); go(s); expect(node(s).words()).not.toMatch(/▲|▼/); expect(lore.met.size).toBe(0);
    floor(s); const { foe, tell } = s.trip()!.log[0]!.door; expect([...lore.met]).toEqual([foe]); expect([...lore.tells]).toEqual([tell]); expect(lore.trips).toBe(1);
    s.load({ ...s.packing() }); go(s); expect(buttons(s, 'dv-door')[0]!.words()).toMatch(new RegExp(foe.slice(0, 4), 'i'));
  });
  it('says when a clue could be something they have not met as well', () => {
    let seed = 1; while (!holeOf(seed)[0]!.some((d) => d.tell === 'grunt')) seed++;
    const lore = newLore(), s = show(seed, { lore }), board = (): string => buttons(s, 'dv-door')[holeOf(seed)[0]!.findIndex((d) => d.tell === 'grunt')]!.words(); lore.tells.add('grunt'); lore.met.add('troll');
    go(s); expect(board()).toMatch(/Troll.*or not/s);
    lore.met.add('boar'); s.load(s.packing()); go(s); expect(board()).toMatch(/Boar/); expect(board()).toMatch(/Troll/); expect(board()).not.toMatch(/or not/);
  });
  it('only asks about swapping when there is somebody to swap to', () => {
    const asked = new Set<boolean>();
    for (let seed = 1; seed < 40 && asked.size < 2; seed++) {
      const s = show(seed); go(s);
      while (s.stage() === 'doors') {
        const up = s.trip()!.party.findIndex((d) => d.health > 0); buttons(s, 'dv-door')[0]!.click(); buttons(s, 'dv-first')[up]!.click(); until(s, 'ask', 'stairs', 'end');
        if (s.stage() === 'ask') { const can = answers(s.trip()!).some((a) => a.is === 'swap'), words = node(s).querySelector('.dv-q')!.words(); asked.add(can); expect(words.includes('or swap?')).toBe(can); dock(s)[0]!.click(); until(s, 'stairs', 'end'); }
        if (s.stage() === 'stairs') buttons(s, 'dv-deeper')[0]?.click();
      }
      s.close(); open = [];
    }
    expect(asked.size).toBe(2);
  });
  it('takes away the way down once two of them have to be carried', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = show(seed); go(s);
      for (let i = 0; i < DELVE_TUNING.floors && s.stage() === 'doors'; i++) { floor(s, 0, s.trip()!.party.findIndex((d) => d.health > 0)); if (s.stage() === 'stairs' && buttons(s, 'dv-deeper')[0]) buttons(s, 'dv-deeper')[0]!.click(); }
      if (s.stage() === 'stairs') { expect(s.trip()!.party.filter((d) => d.health <= 0)).toHaveLength(2); expect(dock(s)[dock(s).length - 1]!.words()).toContain('Home'); return; }
      s.close(); open = [];
    }
    throw new Error('Nobody ever got that far');
  });
  it('refuses somebody nobody knows', () => { const p = packingFromHash('', 1); expect(() => show(1, { pack: { ...p, party: [{ ...p.party[0]!, who: 'nobody' }, ...p.party.slice(1)] } })).toThrow(/nobody/); });
});
