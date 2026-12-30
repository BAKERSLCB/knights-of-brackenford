// Chariots as an event of the tour: the heats, the final, the points, and picking a day up again. The race itself is in chariots.test.ts.
import { describe, expect, it } from 'vitest';
import { HOUSE_IDS } from '../../src/art/knights/palette';
import { asBehind, asDriver, plainBuild } from '../../src/knights/chariots';
import {
  currentBout, enter, HOST_EVENTS, housePoints, isOver, nextRace, outlook, placings, playCall, refusal, rideNext, rideOut, rideWithout, rivalHouses, settle, skipToMine, stageOffers, SPORT_IDS, tourCalendar,
  type Competition, type Entrant, type Offer,
} from '../../src/knights/tourney';

const YOU = HOUSE_IDS[0]!, BUILD = plainBuild('racer', 'steady', 'ram', 'pole', 'inside');
const offerFor = (seed: number): Offer => stageOffers(seed, 2, 4, HOUSE_IDS[1]!, ['chariots', 'lists'])[0]!;
const who = (stat = 50): Entrant[] => ['a', 'b'].map((id, i) => ({ id, name: `Knight ${id}`, house: YOU, order: 'Squire', stats: { strength: stat, speed: stat, defense: stat, melee: stat, piety: stat, charisma: stat, archery: stat }, ...(i ? {} : { chariot: { build: BUILD } }) }) as unknown as Entrant);
const rivals = (seed: number) => rivalHouses(seed, 2, YOU);
function start(seed: number, stat?: number): Competition { const e = enter(offerFor(seed), { house: YOU, crowns: 0, renown: 0 }, who(stat), rivals(seed)); if (!e.ok) throw new Error(e.message); return e.competition; }
const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

describe('a day of chariots', () => {
  it('is two heats of four and a final, with yours in one heat', () => {
    for (const seed of seeds) {
      const c = start(seed); expect(c.entrants).toHaveLength(16); expect(new Set(c.entrants.map((e) => e.house)).size).toBe(8);
      const over = rideOut(c), [one, two, final] = over.races!; expect([one!.label, two!.label]).toEqual(['First heat', 'Second heat']); expect(one!.carts).toHaveLength(4); expect(two!.carts).toHaveLength(4);
      if (final) for (const x of final.carts) expect([one, two].some((h) => h!.places.slice(0, 2).some((p) => h!.carts[p]!.house === x.house))).toBe(true);
      expect([one, two].filter((h) => h!.carts.some((x) => x.house === YOU))).toHaveLength(1);
    }
  });
  it('gives out the same points every time, to all eight houses, with or without you', () => {
    for (const seed of seeds) {
      for (const over of [rideOut(start(seed)), rideWithout(offerFor(seed), rivals(seed), YOU)!]) {
        const points = Object.values(housePoints(over, placings(over))).sort((a, b) => b! - a!); expect(points).toEqual([10, 7, 5, 3, 2, 1, 1, 0]);
      }
    }
  });
  it('puts anybody from the final above anybody who wasn’t in it', () => {
    for (const seed of seeds) { const over = rideOut(start(seed)), final = over.races![2]; if (!final) continue; const at = (h: string): number => placings(over).find((p) => over.entrants.find((e) => e.id === p.id)!.house === h)!.place; for (const x of final.carts) expect(at(x.house)).toBeLessThanOrEqual(final.carts.length); }
  });
  it('is the same day wherever you close the game', () => {
    for (const seed of seeds.slice(0, 25)) {
      const saved = (c: Competition): Competition => JSON.parse(JSON.stringify(c)) as Competition;
      let a = skipToMine(start(seed)), b = skipToMine(saved(start(seed)));
      for (let i = 0; !isOver(a); i++) { const call = (['hunt', 'save'] as const)[i % 2]!; a = skipToMine(playCall(a, call).competition); b = skipToMine(saved(playCall(saved(b), call).competition)); }
      expect(b).toEqual(a); expect(settle(b)).toEqual(settle(a));
    }
  });
  it('takes your orders, and new ones for the final', () => {
    let finals = 0;
    for (const seed of seeds) {
      let c = skipToMine(start(seed, 80)); const { competition, bout } = playCall(c, 'hunt'); expect(bout.sport).toBe('chariots'); c = skipToMine(competition);
      const mine = (r: number): string | undefined => c.races![r]?.carts.find((x) => x.house === YOU)?.orders; expect([mine(0), mine(1)]).toContain('hunt');
      if (nextRace(c)?.yours) { finals++; expect(currentBout(c)!.sport).toBe('chariots'); c = playCall(c, 'save').competition; expect(mine(2)).toBe('save'); expect(isOver(c)).toBe(true); }
    }
    expect(finals).toBeGreaterThan(15);
  });
  it('leaves the smith’s work undone if the smith stayed at home', () => {
    const hull = (camp: readonly ('horse' | 'smith')[]): number => seeds.reduce((n, seed) => { const over = rideOut({ ...start(seed, 80), camp }), x = over.races![2]?.carts.find((k) => k.house === YOU); return n + (x?.hull ?? 0); }, 0);
    expect(hull(['smith'])).toBeGreaterThan(hull(['horse']));
  });
  it('has a crew of two in every cart, picked for the jobs they do, and only the driver has the chariot', () => {
    let right = 0, all = 0;
    for (const seed of seeds.slice(0, 20)) for (const h of HOUSE_IDS.filter((x) => x !== YOU).filter((x) => rivals(seed).some((r) => r.house === x))) {
      const [driver, behind, ...rest] = start(seed).entrants.filter((e) => e.house === h); expect(rest).toHaveLength(0); expect(driver!.chariot).toBeDefined(); expect(behind!.chariot).toBeUndefined();
      all++; if (asDriver(driver!) + asBehind(behind!) >= asDriver(behind!) + asBehind(driver!)) right++;
    }
    // They get it wrong now and then, or nobody would ever beat them.
    expect(right / all).toBeGreaterThan(0.6);
  });
  it('brings whoever is looking for one of yours, however good or bad they are in a chariot', () => {
    for (const seed of seeds.slice(0, 20)) { const [first, ...others] = rivals(seed); for (const r of first!.riders) {
      const cross = { ...first!, riders: first!.riders.map((x) => (x.id === r.id ? { ...x, seeks: 'b' } : x)) }, e = enter(offerFor(seed), { house: YOU, crowns: 0, renown: 0 }, who(), [cross, ...others]);
      expect(e.ok && e.competition.entrants.filter((x) => x.house === first!.house).map((x) => x.id)).toContain(r.id);
    } }
  });
  it('pays the house once, and lets nobody in alone', () => {
    const c = rideOut(start(3)), r = settle(c); expect(r.finishes).toHaveLength(2); expect(r.finishes[0]!.place).toBe(r.finishes[1]!.place); expect(r.crowns).toBeLessThanOrEqual(200);
    expect(refusal(offerFor(3), { house: YOU, crowns: 0, renown: 0 }, who(3).slice(0, 1))).toBe('Choose 2 knights');
  });
  it('gives odds that better knights improve', () => { const p = (stat: number): number => outlook(start(5, stat), 60).points; expect(p(80)).toBeGreaterThan(p(25)); expect(rideNext(start(2)).races).toHaveLength(1); });
});

describe('on the calendar', () => {
  const styles = (seed: number) => rivals(seed).map(({ house, style }) => ({ house, style }));
  it('comes round every season but the first, at the two houses that like it', () => {
    for (const seed of seeds) {
      expect(tourCalendar(seed, 1, { yours: YOU, rivals: styles(seed) }).some((o) => o.competition === 'chariots')).toBe(false);
      const on = tourCalendar(seed, 2, { yours: YOU, rivals: styles(seed) }).filter((o) => o.competition === 'chariots'); expect(on.map((o) => styles(seed).find((r) => r.house === o.stage!.host)!.style).sort()).toEqual(['bills', 'blunt']);
    }
  });
  it('is near the end of the list of what you can hold, with only newer things after it', () => { expect(HOST_EVENTS.slice(HOST_EVENTS.indexOf('chariots'))).toEqual(['chariots', 'foot', 'beasts', 'pairs']); expect(SPORT_IDS).toContain('chariots'); });
});
