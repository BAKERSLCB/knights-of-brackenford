// The beast fight as something to watch (src/knights/beasts/screen): the film tells the fight the rules decided, every animal can be drawn
// in every pose it takes, calm motion tells the same one, and the screen decides nothing. Also the address of `#beastlab`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BEAST_SIZE, BEAST_STILL, beastArt } from '../../src/art/knights/beasts';
import { BEAST_KINDS, BEAST_MOODS, beastAtWork, endText, type BeastFight } from '../../src/knights/beasts';
import { beastAt, filmBeast, knightAt, openBeast, type BeastFilm, type BeastScreen, type BeastScreenOptions } from '../../src/knights/beasts/screen';
import { ANIMAL, beastPace, PEN, thrownAt } from '../../src/knights/beasts/screen/film';
import { kitted } from '../../src/knights/pairs/screen';
import { fightForHunt, hashForHunt, huntFromHash, shuffledHunt, someone, type Hunt } from '../../src/labs/knights/beasts/state';
import { StubNode, stubDocument } from '../ui/stubDom';

const filmed = (h: Hunt): { f: BeastFight; film: BeastFilm } => { const f = fightForHunt(h); return { f, film: filmBeast(f, kitted(someone(h.who), f.who)) }; };
const some = Array.from({ length: 60 }, (_, i) => shuffledHunt(i + 1));
const find = (want: (f: BeastFight) => boolean): Hunt => { for (let s = 1; s < 6000; s++) { const h = shuffledHunt(s); if (want(fightForHunt(h))) return h; } throw new Error('No such fight'); };

describe('the animals', () => {
  it('are drawn whole in every pose, and look like what they are like', () => {
    for (const kind of BEAST_KINDS) {
      const plain = beastArt(ANIMAL[kind], BEAST_STILL), looks = new Set([plain, ...BEAST_MOODS.map((m) => beastArt(ANIMAL[kind], BEAST_STILL, m))].map((b) => Buffer.from(b.data).toString('base64')));
      expect(looks.size).toBe(5);
      for (const p of [{}, { pitch: -46, reach: 1, jaw: 1 }, { pitch: -26, reach: 1, y: -15 }, { dead: 1, bloody: 1 }, { gait: 0.3, amp: 1 }, { nod: 34 }]) {
        const b = beastArt(ANIMAL[kind], { ...BEAST_STILL, ...p }), at = (x: number, y: number): number => b.data[(y * b.w + x) * 4 + 3]!;
        expect([b.w, b.h]).toEqual([BEAST_SIZE.w, BEAST_SIZE.h]);
        // Nothing is cut off by the edge of the picture.
        for (let x = 0; x < b.w; x++) expect(at(x, 0) + at(x, b.h - 1)).toBe(0);
        for (let y = 0; y < b.h; y++) expect(at(0, y) + at(b.w - 1, y)).toBe(0);
      }
    }
  });
});

describe('the film', () => {
  it('shows every bite and blow where it lands, in order, and ends as the rules left it', () => {
    for (const h of some) {
      const { f, film } = filmed(h), acts = f.rounds.flatMap((r) => r.acts), bites = acts.flatMap((a) => (a.is === 'lunge' ? [a] : [])), blows = acts.flatMap((a) => (a.is === 'strike' ? [a] : []));
      const seen = film.cues.filter((c) => ['miss', 'shield', 'turned', 'bite', 'maul', 'floor'].includes(c.noise)), hits = film.cues.filter((c) => ['swing', 'cut', 'deep', 'kill'].includes(c.noise));
      expect(seen).toHaveLength(bites.length); expect(hits.map((c) => c.on)).toEqual(blows.map((a) => a.on));
      bites.forEach((a, i) => {
        const { at } = seen[i]!, k = knightAt(film, at), b = beastAt(film, a.by, at);
        expect(k.health).toBe(a.hurt ? a.left : k.health); expect(k.as).toMatchObject({ is: 'clash', attacking: false }); expect(b.dir).toBe(-k.dir);
        expect((b.x - k.x) * k.dir).toBeGreaterThan(20); expect(Math.abs(b.x - k.x)).toBeLessThan(90); expect(seen[i]!.noise === 'floor').toBe(a.floored);
      });
      blows.forEach((a, i) => {
        const { at } = hits[i]!, k = knightAt(film, at), b = beastAt(film, a.on, at);
        expect(k.as).toMatchObject({ is: 'clash', attacking: true, ms: 0 }); expect(b.health).toBe(a.left); expect(b.down).toBe(a.killed); expect(Math.sign(b.x - k.x)).toBe(k.dir); expect(Math.abs(b.x - k.x)).toBeLessThan(125);
      });
      const k = knightAt(film, film.length); expect(k.health).toBe(f.health); expect(k.down).toBe(!f.health); expect(k.wind).toBeCloseTo(f.wind, 5);
      f.pack.forEach((a, i) => { const b = beastAt(film, i, film.length); expect([b.health, b.down, b.there]).toEqual([a.health, a.health === 0, !a.gone]); expect(b.roped).toBe(!f.verdict!.won && a.health > 0); });
      expect(k.as.is === 'cheer').toBe(f.verdict!.won);
    }
  });
  it('lasts about as long as it should, stays in the pen, and never jumps across it', () => {
    const lengths: number[] = [];
    for (const h of some) {
      const { f, film } = filmed(h); lengths.push(film.length / 1000);
      let was = [knightAt(film, 1660), ...f.pack.map((_, i) => beastAt(film, i, 1660))];
      for (let t = 1680; t < film.length; t += 20) {
        const now = [knightAt(film, t), ...f.pack.map((_, i) => beastAt(film, i, t))];
        now.forEach((b, i) => { if (i === 0 || (b as ReturnType<typeof beastAt>).there) { expect(Math.hypot(b.x - was[i]!.x, b.y - was[i]!.y)).toBeLessThan(26); if (!film.pack[i - 1] || film.pack[i - 1]!.gone === Infinity) expect(Math.abs(b.x)).toBeLessThan(PEN.half); expect(b.x).toBeGreaterThan(-152); } });
        was = now;
      }
    }
    lengths.sort((a, b) => a - b); expect(lengths[30]).toBeGreaterThan(14); expect(lengths[30]).toBeLessThan(28); expect(lengths[59]).toBeLessThan(42);
  });
  it('holds something in the net or at the meat for as long as the rules did, and shows it when it doesn’t work', () => {
    for (const help of ['net', 'meat'] as const) for (const works of [true, false]) {
      const { f, film } = filmed(find((x) => x.plan.help === help && x.rounds.some((r) => r.acts.some((a) => a.is === 'help' && a.holds > 0 === works)))), on = f.rounds[1]!.acts.find((a) => a.is === 'help')!, land = film.thrown!.land;
      expect(film.thrown!.what).toBe(help); expect(thrownAt(film.thrown!, land).over).toBe(1);
      expect(beastAt(film, on.is === 'help' ? on.on : 0, land + 320).held).toBe(works ? help : null);
      if (!works) expect(film.pack.every((b) => !b.held.length)).toBe(true);
    }
    expect(some.filter((h) => h.help === 'torch').every((h) => filmed(h).film.torch && !filmed(h).film.thrown)).toBe(true);
  });
  it('stands a bear up, and sends the last wolf over the fence', () => {
    const bear = filmed(find((f) => f.beast.kind === 'bear')).film, rush = bear.cues.find((c) => c.noise === 'charge')!;
    expect(beastAt(bear, 0, rush.at + 340).rearing).toBe(true);
    const { film } = filmed(find((f) => f.verdict!.by === 'fled')), i = film.pack.findIndex((b) => b.gone < Infinity);
    expect(beastAt(film, i, film.pack[i]!.gone - 20).x).toBeGreaterThan(PEN.half); expect(beastAt(film, i, film.pack[i]!.gone).there).toBe(false);
  });
  it('names each choice where it mattered, green or red, and nothing the list at the end leaves out', () => {
    for (const h of some) {
      const { f, film } = filmed(h), told = new Set(beastAtWork(f).map((w) => `${w.short} ${w.good}`)), said = film.pops.filter((p) => p.text !== 'Down!');
      for (const p of said) expect(told).toContain(`${p.text} ${p.tone === 'good'}`);
      expect(new Set(said.map((p) => `${p.text} ${p.tone === 'good'}`)).size).toBe(told.size);
    }
  });
  it('never says the same thing twice in one fight', () => { for (const h of some) { const { lines } = filmed(h).film; expect(new Set(lines.map((l) => l.text)).size).toBe(lines.length); } });
  it('tells the same fight in calm motion, cutting between stances', () => {
    for (const h of some.slice(0, 12)) {
      const { f, film } = filmed(h); let cuts = 0, moves = 0, last = '', was = '';
      for (let t = 0; t < film.length; t += 50) {
        const all = (calm: boolean) => [knightAt(film, t, calm), ...f.pack.map((_, i) => beastAt(film, i, t, calm))], live = all(false), held = all(true);
        held.forEach((b, i) => { expect([b.health, b.down, b.dir]).toEqual([live[i]!.health, live[i]!.down, live[i]!.dir]); });
        const a = JSON.stringify(live), c = JSON.stringify(held); if (a !== was) moves++; if (c !== last) cuts++; was = a; last = c;
      }
      expect(cuts).toBeLessThan(moves * 0.5);
    }
  });
  it('is the same film every time, and slows where it hurts', () => {
    const h = find((f) => f.verdict!.by === 'mauled'), { film } = filmed(h); expect(filmed(h).film).toEqual(film);
    expect(beastPace(film, film.cues.find((c) => c.noise === 'floor')!.at + 5)).toBeLessThan(0.3); expect(beastPace(film, 100)).toBe(1);
  });
});

describe('the lab', () => {
  it('carries all of it in the address, and ignores nonsense', () => {
    for (const h of some.slice(0, 20)) expect(huntFromHash(hashForHunt(h), 1)).toEqual(h);
    const usual = huntFromHash('', 9);
    for (const bad of ['who=nobody', 'with=pole.mail.stand.net', 'with=sword.mail', 'beast=hen.hungry.55', 'beast=boar.hungry.5000', 'seed=-4']) expect(huntFromHash(`#beastlab?${bad}`, 9)).toEqual(usual);
  });
});

// ── The screen ───────────────────────────────────────────────────────────────
const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
describe('the screen', () => {
  let frames: ((now: number) => void)[] = [], now = 0, open: BeastScreen[] = [];
  beforeEach(() => {
    stubDocument(); frames = []; now = 0; open = [];
    vi.spyOn(StubNode.prototype, 'getContext').mockReturnValue(ctx as never);
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('Image', class {});
    vi.stubGlobal('window', { devicePixelRatio: 1, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('requestAnimationFrame', (f: (n: number) => void) => frames.push(f));
    vi.stubGlobal('cancelAnimationFrame', () => { frames = []; });
  });
  afterEach(() => { for (const s of open) s.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const hunt = find((f) => f.beast.kind === 'wolves' && f.verdict!.won);
  const show = (o: Partial<BeastScreenOptions> = {}): BeastScreen => { const s = openBeast(document.body, { fight: fightForHunt(hunt), figure: someone(hunt.who), endings: [{ label: 'Leave', act: () => {} }, { label: 'Continue', act: () => {} }], ...o }); open.push(s); return s; };
  const node = (s: BeastScreen): StubNode => s.root as unknown as StubNode;
  const press = (s: BeastScreen, label: string): void => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label)!.click();
  const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
  const toEnd = (s: BeastScreen): number => { const from = now; for (let i = 0; s.phase() !== 'after' && i < 90; i++) run(1000); return now - from; };

  it('plays it, then says how it ended and what the choices did, and hands back the very same fight', () => {
    const fight = fightForHunt(hunt), before = JSON.stringify(fight); let given: BeastFight | null = null;
    const s = show({ fight, occasion: 'Behind the kitchens', endings: [{ label: 'Continue', act: (f) => { given = f; } }] });
    expect(node(s).words()).toContain('Behind the kitchens'); press(s, 'Continue'); expect(given).toBeNull();
    toEnd(s); expect(s.phase()).toBe('after'); expect(node(s).querySelector('.pf-verdict')!.textContent).toBe(endText(fight));
    for (const w of beastAtWork(fight)) expect(node(s).querySelector('.pf-told')!.words()).toContain(w.long);
    press(s, 'Continue'); expect(given).toBe(fight); expect(JSON.stringify(fight)).toBe(before);
    press(s, 'Replay'); expect(s.phase()).toBe('fight');
  });
  it('goes at one, two and six times, and holds when it is paused or covered', () => {
    const told: number[] = [], s = show({ onSpeed: (x) => told.push(x) }), slow = toEnd(s);
    press(s, 'Replay'); press(s, '1×'); press(s, '2×'); expect(told).toEqual([2, 6]); expect(toEnd(s)).toBeLessThan(slow / 3); press(s, '6×');
    press(s, 'Replay'); press(s, 'Pause'); run(60_000); expect(s.phase()).toBe('fight'); press(s, 'Play'); s.pause(true); run(60_000); expect(s.phase()).toBe('fight'); s.pause(false); toEnd(s); expect(s.phase()).toBe('after');
  });
  it('takes another fight, and refuses one that is not over or somebody it has never seen', () => {
    const s = show(), next = shuffledHunt(8); s.load({ fight: fightForHunt(next), figure: someone(next.who) }); toEnd(s);
    expect(node(s).querySelector('.pf-verdict')!.textContent).toBe(endText(fightForHunt(next)));
    const fight = fightForHunt(hunt); s.close(); open = [];
    expect(() => show({ fight: { ...fight, verdict: null } })).toThrow(/over/); expect(() => show({ figure: undefined as never })).toThrow(/looks like/);
    expect(() => show({ fight: { ...fight, who: { ...fight.who, house: 'beige' } } })).toThrow(/beige/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
  });
});
