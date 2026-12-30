// The pairs fight as something to watch (src/knights/pairs/screen): the film tells the fight the rules
// decided, everybody is drawn with what they brought, calm motion tells the same one, and the screen
// decides nothing. Also the address of `#pairslab`.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNIGHT_IDS, KNIGHTS } from '../../src/art/knights';
import { combatPose } from '../../src/art/knights/combatPose';
import { choicesAtWork, PAIR_ARMOURS, PAIR_WEAPONS, verdictText, type PairsFight } from '../../src/knights/pairs';
import { filmPairs, kitted, manAt, openPairs, type PairsScreen, type PairsScreenOptions } from '../../src/knights/pairs/screen';
import { heldAt, looseAt, paceAt, type Film } from '../../src/knights/pairs/screen/film';
import { poseFor } from '../../src/knights/pairs/screen/poses';
import { boutFromHash, fightFor, figuresFor, hashFor, shuffled, type Bout } from '../../src/labs/knights/pairs/state';
import { StubNode, stubDocument } from '../ui/stubDom';

const dressed = (b: Bout, f: PairsFight) => { const all = figuresFor(b); return Object.fromEntries(f.men.map((m) => [m.who.id, kitted(all[m.who.id]!, m.who)])); };
const filmed = (b: Bout, straight = false): { f: PairsFight; film: Film } => { const f = fightFor(b); return { f, film: filmPairs(f, dressed(b, f), { straight }) }; };
const some = Array.from({ length: 40 }, (_, i) => shuffled(i + 1));
/** Somebody has to have been fetched, left, kicked and given up for, or these prove nothing. */
const find = (want: (f: PairsFight) => boolean): Bout => { for (let s = 1; s < 4000; s++) { const b = shuffled(s); if (want(fightFor(b))) return b; } throw new Error('No such fight'); };

describe('what they look like', () => {
  it('puts every weapon and armour on all eight and on strangers, with a shield only behind a sword', () => {
    const folk = [...KNIGHT_IDS.map((id) => KNIGHTS[id]), ...Object.values(figuresFor(find((f) => f.men.every((m) => m.who.id.startsWith('r') || true))))];
    for (const who of folk) for (const weapon of PAIR_WEAPONS) for (const armour of PAIR_ARMOURS) {
      const { look } = kitted(who, { weapon: { kind: weapon }, armour: { kind: armour, step: 2 } });
      expect(look.armour).toBe(armour); expect(look.made).toEqual({ armour: 2 }); expect(!!look.shield).toBe(weapon === 'sword');
      if (weapon === 'sword') expect(['broadsword', 'longsword', 'shortsword']).toContain(look.weapon); else expect(look.weapon).toBe(weapon);
    }
    expect(KNIGHTS.torra.look.shield).toBe('tower');
  });
  it('holds itself differently hurt, tired, hauling, looking back and giving up', () => {
    const who = kitted(KNIGHTS.iri, { weapon: { kind: 'mace' }, armour: { kind: 'mail' } }), fresh = { is: 'guard', beat: 0, tired: false, hurt: 0 } as const;
    const all = [fresh, { ...fresh, hurt: 2 }, { ...fresh, tired: true }, { is: 'heave', pull: 0 }, { is: 'look' }, { is: 'roar', frame: 0 }, { is: 'yield', down: 1 }, { is: 'kick', out: 1 }] as const;
    expect(new Set(all.map((b) => JSON.stringify(poseFor(who, b)))).size).toBe(all.length);
    expect(poseFor(who, { is: 'clash', move: 'parry', attacking: true, ms: 0 })).toEqual(combatPose(who, 'parry', true, 0));
  });
});

describe('the film', () => {
  it('shows every blow where it lands, in order, and ends with everybody as the rules left them', () => {
    for (const b of some) {
      const { f, film } = filmed(b), blows = f.exchanges.flatMap((x) => x.blows), hits = film.cues.filter((c) => ['miss', 'shield', 'parry', 'turned', 'hit', 'hard', 'floor'].includes(c.noise));
      expect(hits.map((c) => c.id)).toEqual(blows.map((x) => x.on));
      hits.forEach((c, i) => {
        const x = blows[i]!, by = f.men.findIndex((m) => m.who.id === x.by), on = f.men.findIndex((m) => m.who.id === x.on), a = manAt(film, by, c.at), d = manAt(film, on, c.at);
        expect(a.as).toMatchObject({ is: 'clash', attacking: true, ms: 0 }); expect(d.as).toMatchObject({ is: 'clash', attacking: false });
        // Face to face, at arm's length.
        expect(a.dir).toBe(-d.dir); expect((d.x - a.x) * a.dir).toBeGreaterThan(20); expect(Math.abs(d.x - a.x)).toBeLessThan(135);
        expect(d.health).toBe(x.hurt ? x.left : d.health); expect(c.noise === 'floor').toBe(x.floored);
      });
      f.men.forEach((m, i) => { const at = manAt(film, i, film.length); expect(at.health).toBe(m.health); expect(at.down).toBe(m.health <= 0); expect(at.wind).toBeCloseTo(m.wind, 5); });
    }
  });
  it('lasts about as long as it should, and never lets anybody leave the field or jump across it', () => {
    const lengths: number[] = [];
    for (const b of some) {
      const { f, film } = filmed(b); lengths.push(film.length / 1000);
      let last = f.men.map((_, i) => manAt(film, i, 1500));
      for (let t = 1520; t < film.length; t += 20) {
        const now = f.men.map((_, i) => manAt(film, i, t));
        now.forEach((k, i) => { expect(Math.abs(k.x)).toBeLessThan(200); expect(Math.hypot(k.x - last[i]!.x, k.y - last[i]!.y)).toBeLessThan(26); });
        last = now;
      }
    }
    const middle = lengths.sort((a, b) => a - b)[20]!;
    expect(middle).toBeGreaterThan(14); expect(middle).toBeLessThan(28);
  });
  it('shows somebody going back: over them, empty-handed, and then up without a helmet or down again', () => {
    for (const up of [true, false]) {
      const { f, film } = filmed(find((x) => x.exchanges.some((e) => e.fetches.some((g) => g.up === up)))), g = f.exchanges.flatMap((x) => x.fetches).find((x) => x.up === up)!, by = f.men.findIndex((m) => m.who.id === g.by), on = f.men.findIndex((m) => m.who.id === g.on);
      const haul = film.tracks[by]!.acts.find((a) => a.is === 'heave' && (!up || film.tracks[on]!.acts.some((r) => r.is === 'rise' && r.from > a.from && r.from < a.to)))!, during = manAt(film, by, haul.from + 200);
      expect(during.empty).toBe(true); expect(Math.abs(during.x - manAt(film, on, haul.from + 200).x)).toBeLessThan(45);
      expect(film.loose.some((l) => l.what === 'planted' && l.id === g.by && l.at === haul.from)).toBe(true);
      const after = manAt(film, on, haul.to + 20); expect(after.down).toBe(!up); expect(after.bare).toBe(true);
      if (up) expect(after.empty).toBe(false);
    }
  });
  it('shows somebody leaving them, kicking them and giving up, each its own way', () => {
    const left = filmed(find((f) => f.exchanges.some((x) => x.did.left === 'leave' && x.blows.length > 0)));
    const acts = left.film.tracks.flatMap((k) => k.acts), look = acts.findIndex((a) => a.is === 'look' && acts.some((r) => r.is === 'roar' && r.from === a.to));
    expect(look).toBeGreaterThanOrEqual(0);
    const kicked = filmed(find((f) => f.exchanges.some((x) => x.boots.length > 0)));
    expect(kicked.film.cues.filter((c) => c.noise === 'kick')).toHaveLength(kicked.f.exchanges.flatMap((x) => x.boots).length);
    const quit = filmed(find((f) => f.verdict!.by === 'yield')), who = quit.film.tracks.findIndex((k) => k.acts.some((a) => a.is === 'yield')), end = manAt(quit.film, who, quit.film.length);
    expect(quit.f.men[who]!.side).not.toBe(quit.f.verdict!.winner); expect(end.empty).toBe(true); expect(end.as).toEqual({ is: 'yield', down: 1 });
  });
  it('names each choice where it mattered, green or red, and nothing the list at the end leaves out', () => {
    for (const b of some.slice(0, 15)) {
      const { f, film } = filmed(b), told = new Set(choicesAtWork(f, 'left').map((w) => `${w.short} ${w.good}`)), said = film.pops.filter((p) => p.tone !== 'plain' && p.text !== 'Down!');
      for (const p of said) expect(told).toContain(`${p.text} ${p.tone === 'good'}`);
    }
  });
  it('tells the same fight in calm motion, cutting between stances and slowing for nothing', () => {
    const { f, film } = filmed(some[2]!);
    let cuts = 0, moves = 0, last = '', was = '';
    for (let t = 0; t < film.length; t += 50) {
      f.men.forEach((_, i) => { const a = manAt(film, i, t), h = heldAt(film, i, t); expect([h.health, h.down, h.bare, h.empty, h.dir]).toEqual([a.health, a.down, a.bare, a.empty, a.dir]); if (h.as.is === 'clash') expect(h.as.ms).toBe(0); expect(h.as.is).not.toBe('run'); });
      const now = JSON.stringify(f.men.map((_, i) => { const h = heldAt(film, i, t); return [h.x, h.y, h.as]; })); if (now !== last) cuts++; last = now;
      const live = JSON.stringify(f.men.map((_, i) => { const a = manAt(film, i, t); return [a.x, a.y, a.as]; })); if (live !== was) moves++; was = live;
    }
    expect(cuts).toBeLessThan(moves * 0.45);
  });
  it('is the same film every time, slows where it hurts, and lets things come to rest', () => {
    const b = some[4]!; expect(filmed(b).film).toEqual(filmed(b).film);
    const { film } = filmed(b), hard = film.cues.find((c) => c.noise === 'floor')!;
    expect(paceAt(film, hard.at + 5)).toBeLessThan(0.3); expect(paceAt(film, 100)).toBe(1);
    for (const l of film.loose) expect(looseAt(l, l.at + 5000)).toEqual(looseAt(l, l.at + 9000));
  });
  it('has a goose now and then, but never when it is asked to be straight', () => {
    const geese = Array.from({ length: 150 }, (_, i) => shuffled(i + 1)).filter((b) => filmed(b).film.goose);
    expect(geese.length).toBeGreaterThan(6); expect(geese.length).toBeLessThan(35);
    for (const b of geese) expect(filmed(b, true).film.goose).toBeNull();
  });
  it('films one against one as well', () => {
    const { f, film } = filmed(boutFromHash('#pairslab?left=pip.sword.light&right=bram.axe.plate&seed=5', 1));
    expect(f.men).toHaveLength(2); expect(manAt(film, f.men.findIndex((m) => m.side !== f.verdict!.winner), film.length).as.is).not.toBe('cheer');
  });
});

describe('the lab', () => {
  it('carries both sides, their orders and the seed in the address, and ignores nonsense', () => {
    for (const b of some.slice(0, 10)) expect(boutFromHash(hashFor(b), 1)).toEqual(b);
    const usual = boutFromHash('', 9);
    for (const bad of ['left=nobody.sword.mail', 'left=torra.pole.mail', 'left=torra.sword.mail,torra.axe.mail', 'left=bram.sword.mail', 'orders=run.away', 'seed=-4', 'left=pip.sword.mail,cael.sword.mail,iri.sword.mail']) expect(boutFromHash(`#pairslab?${bad}`, 9)).toEqual(usual);
  });
});

// ── The screen ───────────────────────────────────────────────────────────────
const ctx = new Proxy({}, { get: (_t, k) => (k === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => undefined), set: () => true });
describe('the screen', () => {
  let frames: ((now: number) => void)[] = [], now = 0, open: PairsScreen[] = [];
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
  const bout = shuffled(7);
  const show = (o: Partial<PairsScreenOptions> = {}): PairsScreen => { const s = openPairs(document.body, { fight: fightFor(bout), figures: figuresFor(bout), endings: [{ label: 'Leave', act: () => {} }, { label: 'Continue', act: () => {} }], ...o }); open.push(s); return s; };
  const node = (s: PairsScreen): StubNode => s.root as unknown as StubNode;
  const press = (s: PairsScreen, label: string): void => node(s).all().find((n) => n.tagName === 'BUTTON' && n.textContent === label)!.click();
  // Real frames are far shorter. The film's own clock runs on whatever it is given.
  const run = (ms: number): void => { for (const end = now + ms; now < end;) { now += 100; frames.splice(0).forEach((f) => f(now)); } };
  const toEnd = (s: PairsScreen): number => { const from = now; for (let i = 0; s.phase() !== 'after' && i < 90; i++) run(1000); return now - from; };

  it('plays it, then says who won and what the choices did, and hands back the very same fight', () => {
    const fight = fightFor(bout), before = JSON.stringify(fight); let given: PairsFight | null = null;
    const s = show({ fight, occasion: 'The first round', endings: [{ label: 'Continue', act: (f) => { given = f; } }] });
    expect(node(s).words()).toContain('The first round'); press(s, 'Continue'); expect(given).toBeNull();
    toEnd(s); expect(s.phase()).toBe('after');
    expect(node(s).querySelector('.pf-verdict')!.textContent).toBe(verdictText(fight));
    for (const w of choicesAtWork(fight, 'left')) expect(node(s).querySelector('.pf-told')!.words()).toContain(w.long);
    press(s, 'Continue'); expect(given).toBe(fight); expect(JSON.stringify(fight)).toBe(before);
    press(s, 'Replay'); expect(s.phase()).toBe('fight');
  });
  it('goes at one, two and six times, and holds when it is paused or covered', () => {
    const told: number[] = [], s = show({ onSpeed: (x) => told.push(x) }), slow = toEnd(s);
    press(s, 'Replay'); press(s, '1×'); press(s, '2×'); expect(told).toEqual([2, 6]);
    expect(toEnd(s)).toBeLessThan(slow / 3); press(s, '6×'); expect(told).toEqual([2, 6, 1]);
    press(s, 'Replay'); press(s, 'Pause'); run(60_000); expect(s.phase()).toBe('fight'); press(s, 'Play'); s.pause(true); run(60_000); expect(s.phase()).toBe('fight'); s.pause(false); toEnd(s); expect(s.phase()).toBe('after');
  });
  it('takes another fight, and refuses one that is not over or somebody it has never seen', () => {
    const s = show(), next = shuffled(8); s.load({ fight: fightFor(next), figures: figuresFor(next) }); toEnd(s);
    expect(node(s).querySelector('.pf-verdict')!.textContent).toBe(verdictText(fightFor(next)));
    const fight = fightFor(bout); s.close(); open = [];
    expect(() => show({ fight: { ...fight, verdict: null } })).toThrow(/over/);
    expect(() => show({ figures: {} })).toThrow(/looks like/);
    expect(() => show({ fight: { ...fight, men: fight.men.map((m) => ({ ...m, who: { ...m.who, house: 'beige' } })) } })).toThrow(/beige/);
    expect((document.body as unknown as StubNode).childNodes).toHaveLength(0);
  });
});
