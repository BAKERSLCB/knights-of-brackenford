// One knight against a beast (src/knights/beasts): that it always ends and always ends the same way, that nothing you can choose is simply
// better, that looking at the beast is worth more than any one favourite, and that what is said about a bite is what decided it.
import { describe, expect, it } from 'vitest';
import {
  actAtWork, BEAST_KINDS, BEAST_MOODS, beastArmour, beastAtWork, beastHelp, beastName, BEASTS_TUNING as T, beastStance, beastWeapon, endText, faceBeast, faceRound, HELPS, prowling, STANCES, startBeast,
  type Beast, type BeastFight, type BeastSetup,
} from '../../src/knights/beasts';
import { PAIR_ARMOURS, PAIR_WEAPONS } from '../../src/knights/pairs';
import { ALL_BEASTS, bestOf, CHOICES, HUNTS, hunt, hunter, ofKind, share, table } from './beastsBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
/** Every beast and every way of facing it, in turn. */
const some = (n: number): BeastFight[] => seeds(n).map((s) => hunt(s, ALL_BEASTS[s % 12]!, HUNTS[(s * 37) % HUNTS.length]!));
const setup = (seed: number, more: Partial<BeastSetup> = {}): BeastSetup => ({ seed, beast: { kind: 'wolves', mood: 'jumpy', fierce: 55 }, who: hunter(HUNTS[5]!), plan: { stance: 'stand', help: 'net' }, ...more });

describe('a beast fight', () => {
  it('always ends, one way or another, and says so', () => {
    const ways = new Set<string>();
    for (const f of some(600)) {
      const { won, by } = f.verdict!; ways.add(by);
      expect(f.rounds.length).toBeLessThanOrEqual(T.rounds); expect(endText(f)).toBeTruthy(); expect(() => faceRound(f)).toThrow(/over/);
      expect(won).toBe(by === 'killed' || by === 'fled'); expect(f.health === 0).toBe(by === 'mauled');
      if (won) expect(prowling(f)).toEqual([]);
      if (by === 'fled') expect(f.pack.filter((a) => a.gone)).toHaveLength(1);
      expect(f.wind).toBeGreaterThanOrEqual(0); expect(f.wind).toBeLessThanOrEqual(100);
    }
    expect([...ways].sort()).toEqual(['fled', 'killed', 'mauled', 'time']);
  });

  it('is the same for the same seed and choices, even out of a save in the middle', () => {
    for (const seed of seeds(40)) {
      let f = startBeast(setup(seed));
      while (!f.verdict) { const was = JSON.stringify(f), next = faceRound(f); expect(JSON.stringify(f)).toBe(was); f = JSON.parse(JSON.stringify(next)) as BeastFight; }
      expect(f).toEqual(JSON.parse(JSON.stringify(faceBeast(setup(seed)))));
    }
    expect(faceBeast(setup(1)).rounds).not.toEqual(faceBeast(setup(2)).rounds);
  });

  it('turns away anything it cannot use', () => {
    expect(() => startBeast(setup(1.5))).toThrow(/whole-number/);
    expect(() => startBeast(setup(1, { beast: { kind: 'hen' as 'boar', mood: 'young', fierce: 55 } }))).toThrow(/No such beast/);
    expect(() => startBeast(setup(1, { who: { ...hunter(HUNTS[0]!), weapon: { kind: 'pole' as 'sword' } } }))).toThrow(/with that/);
    expect(() => startBeast(setup(1, { plan: { stance: 'hide' as 'stand', help: 'net' } }))).toThrow(/tell them/);
  });

  it('adds up: every bite and blow comes off whoever it hit, and nothing held bites', () => {
    for (const f of some(400)) {
      const start = startBeast(f), left = start.pack.map((a) => a.health), held = start.pack.map(() => 0); let health = start.health;
      for (const r of f.rounds) {
        for (const a of r.acts) {
          if (a.is === 'help') { expect(r.number).toBe(T.helps); expect(f.plan.help).not.toBe('torch'); held[a.on] = a.holds; }
          if (a.is === 'lunge') { expect(held[a.by]).toBe(0); expect(left[a.by]).toBeGreaterThan(0); health = Math.max(0, health - a.hurt); expect(a.left).toBe(health); expect(a.floored).toBe(!health); }
          if (a.is === 'strike') { expect(left[a.on]).toBeGreaterThan(0); left[a.on] = Math.max(0, left[a.on]! - a.hurt); expect(a.left).toBe(left[a.on]); expect(a.killed).toBe(!left[a.on]); }
        }
        held.forEach((n, i) => { if (n) held[i] = n - 1; });
        // Somebody always comes, unless every one of them is busy.
        expect(r.acts.length).toBeGreaterThan(0);
      }
      expect(health).toBe(f.health); expect(left).toEqual(f.pack.map((a) => a.health));
    }
  });

  it('only lets a boar run on to a spear that is standing still for it', () => {
    let set = 0;
    for (const f of some(1200)) for (const r of f.rounds) for (const a of r.acts) if (a.is === 'strike' && a.set) { set++; expect([f.beast.kind, f.who.weapon.kind, f.plan.stance]).toEqual(['boar', 'spear', 'stand']); }
    expect(set).toBeGreaterThan(5);
  });
});

describe('fairness', () => {
  const all = ALL_BEASTS.map((b) => table(b, 100));
  it('is about even for an ordinary knight, whatever comes through the gate', () => {
    for (const t of all) { expect(t.mean, beastName(t.beast)).toBeGreaterThan(0.43); expect(t.mean, beastName(t.beast)).toBeLessThan(0.58); expect(t.rounds).toBeLessThan(11); expect(t.time).toBeLessThan(0.15); }
  });
  it('has nothing in it that is simply better', () => {
    for (const c of CHOICES) { expect(share(all, c), c).toBeGreaterThan(0.46); expect(share(all, c), c).toBeLessThan(0.54); }
  });
  it('gives each kind something it hates and something it doesn’t mind', () => {
    const wins = (kind: Beast['kind'], what: string): number => share(ofKind(all, kind), what);
    expect(wins('boar', 'spear')).toBeGreaterThan(wins('wolves', 'spear') + 0.05); expect(wins('wolves', 'torch')).toBeGreaterThan(wins('boar', 'torch') + 0.05);
    expect(wins('bear', 'meat')).toBeGreaterThan(wins('boar', 'meat') + 0.03); expect(wins('wolves', 'stand')).toBeGreaterThan(wins('bear', 'stand') + 0.05);
  });
  it('is won by looking at what is in there, not by one good build', () => {
    const { one, answers } = bestOf(all);
    expect(one).toBeLessThan(0.63); expect(answers).toBeGreaterThan(one + 0.1);
    for (const t of all) { expect(Math.max(...t.rates), beastName(t.beast)).toBeLessThan(0.92); expect(Math.min(...t.rates), beastName(t.beast)).toBeGreaterThan(0.07); }
  });
  it('still goes to a better knight more often, with a nudge from better gear', () => {
    const mean = (who: Parameters<typeof table>[2]): number => ALL_BEASTS.reduce((n, b) => n + table(b, 12, who).mean, 0) / 12;
    const ten = mean({ level: 65 }), twenty = mean({ level: 75 }), master = mean({ step: 2 });
    expect(ten).toBeGreaterThan(0.64); expect(ten).toBeLessThan(0.75); expect(twenty).toBeGreaterThan(0.79); expect(twenty).toBeLessThan(0.9);
    expect(master).toBeGreaterThan(0.55); expect(master).toBeLessThan(0.65); expect(mean({ hurt: 3 })).toBeLessThan(0.4);
    for (const stat of ['strength', 'melee', 'defense', 'speed'] as const) expect(mean({ more: { [stat]: 75 } }), stat).toBeGreaterThan(0.54);
  });
});

describe('what is said about it', () => {
  it('names only a choice they made, and is glad of it when it helped', () => {
    let acts = 0, said = 0;
    for (const f of some(600)) for (const r of f.rounds) for (const a of r.acts) {
      if (a.is === 'help' || a.is === 'flee') continue;
      acts++; const w = actAtWork(f, a);
      expect(!!w).toBe(!!a.because); if (!w) continue;
      said++; expect(w.good).toBe(a.is === 'strike' ? a.hurt > 0 : !a.hurt || a.turned); expect(w.short.length).toBeLessThanOrEqual(16); expect(w.long).not.toMatch(/undefined|null/);
      if (a.because === 'shield') expect(f.who.weapon.kind).toBe('sword');
      if (a.because === 'help' && a.is === 'lunge') expect(f.plan.help).toBe('torch');
      if (a.because === 'help' && a.is === 'strike') expect(f.plan.help).not.toBe('torch');
      if (a.is === 'lunge' && a.turned) expect(f.who.armour.kind).not.toBe('light');
    }
    expect(said / acts).toBeGreaterThan(0.25);
  });
  it('lists each thing once at the end, with how often', () => {
    for (const f of some(100)) { const list = beastAtWork(f); expect(new Set(list.map((x) => x.long)).size).toBe(list.length); expect(list.every((x) => x.times > 0)).toBe(true); }
  });
  it('says what each choice does to this beast before it is made, off the numbers', () => {
    for (const kind of BEAST_KINDS) for (const mood of BEAST_MOODS) {
      const b: Beast = { kind, mood, fierce: 55 }, k = T.kinds[kind], m = T.moods[mood];
      for (const text of [...PAIR_WEAPONS.map((w) => beastWeapon(b, w)), ...PAIR_ARMOURS.map((a) => beastArmour(b, a)), ...STANCES.map((s) => beastStance(b, s)), ...HELPS.map((h) => beastHelp(b, h))]) { expect(text).toMatch(/[.]$/); expect(text).not.toMatch(/undefined|NaN| {2}/); }
      for (const w of PAIR_WEAPONS) { const by = k.fit[w] + (m.fit?.[w] ?? 0); expect(/more often/.test(beastWeapon(b, w))).toBe(by >= 0.03); expect(/less often/.test(beastWeapon(b, w))).toBe(by <= -0.03); }
      expect(beastHelp(b, 'net')).toContain(k.takes.net + (m.net ?? 0) >= 0.95 ? 'Nearly always' : `${Math.round((k.takes.net + (m.net ?? 0)) * 10)} times in 10`);
      if (k.holds.meat + (m.eats ?? 0) > 1) expect(beastHelp(b, 'meat')).toContain(`${k.holds.meat + (m.eats ?? 0)} rounds`);
    }
  });
});
