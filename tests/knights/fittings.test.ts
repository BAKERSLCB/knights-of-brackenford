// Barrow Hill, the hand, and what the smith can do about it.
import { describe, expect, it } from 'vitest';
import type { PixelBuffer } from '../../src/art/pixel';
import { barrowHillArt, figureFrame, figureKey, fittingOver, KNIGHTS, portraitArt, type Figure } from '../../src/art/knights';
import { archerFrame } from '../../src/art/knights/archer';
import { Brush } from '../../src/art/knights/brush';
import { crewFrame } from '../../src/art/knights/chariots/crew';
import { combatArt } from '../../src/art/knights/combatArt';
import { trudgeFrame } from '../../src/art/knights/village/trudge';
import { drawFighter, drawSeveredArm } from '../../src/art/knights/injury';
import { drawIsoRider } from '../../src/art/knights/iso/rider';
import { SIZES } from '../../src/art/knights/sprite';
import { livery } from '../../src/art/knights/palette';
import { poseAt } from '../../src/art/knights/pose';
import { FITTINGS, type Fitting } from '../../src/art/knights/roster';
import { printCrier } from '../../src/knights/crier';
import { couldLeave, deeper, delver, DELVE_HOUSE_TUNING, DELVE_TUNING, doorsOf, goHome, HAND, homeWith, openDoor, renownFor, TREASURES, turnBack, type Trip } from '../../src/knights/delve';
import { asDelver, atSmith, CHECKS, enterCompetition, fitHand, gameFrom, goDown, loreOf, newGame, nextWeek, onThisWeek, packFor, passWall, reachIn, rivalsOf, saveOf, seedOf, sellKnight, step, undone, wallIn, type Game } from '../../src/knights/game';
import { afterTheWeek } from '../../src/knights/game/legs';
import { giveXp, knightIn, nameOffers, overallOf, type HouseKnight } from '../../src/knights/house';
import { OLD_FOOT } from '../../src/knights/pairs';
import { poseFor } from '../../src/knights/pairs/screen/poses';
import { workArt } from '../../src/knights/siege/screen/poses';
import { asFitted, FITTING as F, fittedStats, HOOK, makeRecruit } from '../../src/knights/people';
import { branch, chance } from '../../src/knights/people/roll';
import { restedBy, SPORTS, type Entrant } from '../../src/knights/tourney';
import { turnsUp } from '../../src/knights/tourney/field';
import { bagFor, playOut, THINKS } from './delvePlay';
import { walls } from './fittingBots';
import { barrow, PLANS } from './gameBots';

const T = DELVE_HOUSE_TUNING.wall, floor = DELVE_TUNING.black + 1;
const OPEN = ((): Game => {
  const first = newGame({ seed: 7, name: 'Soup', colours: 'lastlight-teal', knights: ['torra', 'pip', 'aldous', 'bram', 'cael'] as never });
  let g = first;
  while (g.house.season < 2 || g.house.week < 5) g = nextWeek(g);
  const knights = first.house.knights.map((k) => ({ ...k, age: 21, loyalty: { ...k.loyalty, now: 40 } }));
  return { ...g, house: { ...g.house, hurt: {}, knights } };
})();
const trip = (g: Game): Trip => g.delve.trip!.now;
const down = (g: Game): Game => { const d = goDown(g, packFor(g)); if (!d.ok) throw new Error(d.message); return d.game; };
const door = down(OPEN), [front, second, third] = trip(door).party.map((p) => p.who.id) as [string, string, string];
const who = (g: Game, id = front): HouseKnight => knightIn(g.house, id)!;
const change = (g: Game, update: Partial<HouseKnight>, id = front): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => k.id === id ? { ...k, ...update } : k) } });
const reload = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as { sections: Record<string, unknown> };
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
/** Won this floor with these people. The last to fight is deliberately not the one who went first. */
function won(g = door, led = front, at = floor): Trip {
  const t = trip(g);
  return { ...t, floor: at, pile: 200, at: 'stairs', log: [{
    floor: at, door: doorsOf({ ...t, floor: at })[0], front: led, end: 'beaten', crowns: 80, down: [], answer: null, hurt: 0, last: third, rushed: false,
  }] };
}
const hurt = (t: Trip, health: number, who = front): Trip => ({ ...t, party: t.party.map((d) => d.who.id === who ? { ...d, health } : d) });
const take = (g: Game): Game => reachIn(g, wallIn(g)!);
const home = (g: Game): Game => step(g, goHome(trip(g)));
const stairs = step(door, won()), paid = take(stairs), pending = home(paid);
function again(g: Game, seed: number): Game {
  const season = g.house.season + 1, t = { ...trip(door), seed };
  return { ...g, house: { ...g.house, season }, delve: { ...g.delve, season, trip: { before: t, now: t } } };
}

describe('a hole in the wall', () => {
  it('takes no hand in 3,000 trips without the button', { timeout: 120000 }, () => {
    const { offered, lost } = walls(334, 3000);
    expect(lost).toBe(0); expect(offered / 334).toBeGreaterThanOrEqual(1); expect(offered / 334).toBeLessThanOrEqual(3);
  });
  it('leaves an unattended career unchanged and only takes a treasure for the plan that opts in', () => {
    for (let seed = 1; seed < 100; seed++) {
      const g = { ...OPEN, house: { ...OPEN.house, seed } }, passed = barrow(g, PLANS.sensible);
      if (!passed.delve.hand) continue;
      const down = goDown(g, { ...packFor(g), bag: bagFor(seedOf(g)) });
      if (!down.ok) throw new Error(down.message);
      // As before the wall, with nothing between setting off and coming home.
      const { trip: final } = playOut(trip(down.game), THINKS, undefined, loreOf(down.game.delve)), old = step(down.game, final);
      const { hand, ...rest } = passed.delve;
      expect(hand.taken).toEqual([]); expect({ ...passed, delve: rest }).toEqual(old);
      const traded = barrow(g, PLANS.trades);
      expect(traded.delve.hand?.taken).toEqual(['crown']);
      expect(traded.house.knights.filter((k) => k.look.fitted === 'hook')).toHaveLength(1);
      return;
    }
    throw new Error('The sensible house never saw a wall');
  });
  it('asks only the adult who led this floor, below the Black Door, still standing with more than four health', () => {
    expect(wallIn(stairs)).toEqual({ floor, what: 'crown', who: front });
    expect(wallIn(step(door, won(door, second)))?.who).toBe(second);
    expect(wallIn(step(door, won(door, front, floor - 1)))).toBeNull();
    expect(wallIn(step(door, hurt(won(), 4)))).toBeNull();
    expect(wallIn(step(change(door, { age: 18 }), hurt(won(), 5)))?.who).toBe(front);
    for (const age of [8, 16, 17]) expect(wallIn(step(change(door, { age }), won()))).toBeNull();
    for (const fitted of FITTINGS) expect(wallIn(step(change(door, { look: { ...who(door).look, fitted } }), won()))).toBeNull();
    const left = { who: trip(door).party[2]!.who, floor, foe: 'goose' as const, tell: 'goose.1' };
    for (const t of [hurt(won(), 0, second), { ...won(), fetch: left }, { ...won(), left }]) expect(wallIn(step(door, t))).toBeNull();
    expect(wallIn(step(door, { ...won(), at: 'doors' }))).toBeNull();
    const out = step(door, hurt(won(), 4));
    expect(wallIn(step(out, won()))).toBeNull(); // even if the stairs are bandaged up
  });
  it('only ever accepts the current offer, and spends the offer when refused or walked past', () => {
    const offer = wallIn(stairs)!;
    expect(reachIn(stairs, { ...offer, who: second })).toBe(stairs);
    expect(step(stairs, { ...trip(stairs), wall: { ...offer, taken: true } })).toBe(stairs);
    expect(step(paid, goHome(trip(stairs)))).toBe(paid);
    expect(step(paid, { ...goHome(trip(paid)), party: trip(paid).party.slice(1) })).toBe(paid);
    const refused = reload(passWall(stairs, offer));
    expect(refused.delve.hand?.taken).toEqual([]); expect(wallIn(refused)).toBeNull();
    expect(reachIn(refused, offer)).toBe(refused);
    for (const g of [stairs, refused]) {
      const lower = step(g, deeper(trip(g)));
      expect(wallIn(step(lower, won(lower, second, floor + 1)))).toBeNull();
      const week = nextWeek(g);
      expect(who(week).look).toEqual(who(g).look); expect(week.delve.hand?.taken).toEqual([]);
    }
  });
  it('rolls on the wall dice only on the first win below, and keeps all three treasures in order across seasons and reloads', () => {
    let g = stairs, seed = 1;
    while (!chance(branch(seed, 'wall'), T.chance)) seed++;
    for (const [i, id] of [front, second, third].entries()) {
      const what = TREASURES[i]!;
      expect(wallIn(g)).toMatchObject({ what, who: id });
      const done = home(take(g));
      expect(done.house.crowns - g.house.crowns).toBe(200 + T[what].crowns);
      expect(done.house.renown - g.house.renown).toBe(renownFor(floor) + T[what].renown);
      const next = again(reload(fitHand(done, FITTINGS[i]!)), seed);
      expect(wallIn(step(next, won(next, id)))).toBeNull();
      g = step(next, won(next, [second, third, 'nobody'][i]!));
    }
    expect(g.delve.hand?.taken).toEqual(TREASURES);
    const fresh = change(g, { look: who(door).look });
    const fourth = again(fresh, seed);
    expect(wallIn(step(fourth, won(fourth)))).toBeNull();
    let other = seed;
    while (chance(branch(other, 'wall'), T.chance)) other++;
    const back = again(home(stairs), other), missed = step(back, won(back)), lower = step(missed, deeper(trip(missed)));
    expect(wallIn(missed)).toBeNull(); expect(wallIn(step(lower, won(lower, second, floor + 1)))).toBeNull();
    const lucky = again(home(stairs), seed);
    expect(wallIn(step(lucky, won(lucky)))?.what).toBe('crown');
  });
  it('reads a trip from before there was a wall and rejects invented treasure, extra hands or a bad fitting', () => {
    const old = reload(door);
    expect(old.delve.hand).toBeUndefined(); expect(wallIn(step(old, won(old)))).toEqual(wallIn(stairs));
    for (const taken of [['cat'], ['crown', 'crown'], [...TREASURES, 'rings']]) expect(CHECKS.delve!({ ...OPEN.delve, hand: { season: 2, taken } })).not.toBeNull();
    expect(CHECKS.delve!({ ...paid.delve, hand: stairs.delve.hand })).not.toBeNull();
    expect(CHECKS.house!({ ...OPEN.house, knights: [{ ...who(OPEN), look: { ...who(OPEN).look, fitted: 'spoon' } }] })).not.toBeNull();
  });
});

describe('the other hand', () => {
  it('pays four health once, even across a save, and pays no crowns until they are out', () => {
    expect(delver(trip(paid), front).health).toBe(delver(trip(stairs), front).health - 4);
    expect(who(paid).look.bandaged).toBe(true);
    expect(wallIn(reload(paid))).toBeNull(); expect(take(paid)).toBe(paid);
    expect(paid.house.crowns).toBe(stairs.house.crowns);
    expect(fitHand(paid, 'ladle')).toBe(paid);
    expect(couldLeave(hurt(trip(paid), 0, second))).toBeNull();
  });
  it('keeps the treasure separate on every exit, even if somebody must be carried or nobody walks', () => {
    const t = trip(paid), carrying = hurt(t, 0, front);
    expect(homeWith(carrying)).toBeLessThan(t.pile);
    const carried: Trip = { ...t, party: t.party.map((d) => ({ ...d, health: 0 })), out: 'carried', at: 'over' };
    for (const exit of [goHome(t), goHome(carrying), carried, turnBack(deeper(t))]) {
      const g = reload(step(reload(paid), exit)), earned = exit.out === 'home';
      expect(g.house.crowns - paid.house.crowns).toBe(T.crown.crowns + (earned ? exit.pile : 0));
      expect(g.house.renown - paid.house.renown).toBe(T.crown.renown + (earned ? renownFor(floor) : 0));
      expect(g.delve.last?.treasure).toBe('crown'); expect(atSmith(g)?.id).toBe(front);
      expect(step(g, exit)).toBe(g);
    }
  });
  it('turns back from the doors, a fight or the stairs as the week ends and defaults to the hook only after a trade', () => {
    const doors = deeper(trip(paid)), there = step(paid, doors);
    const fight = doors.party.flatMap((p) => ([0, 1] as const).map((d) => openDoor(doors, d, p.who.id))).find((t) => t.at === 'fight')!;
    expect(fight).toBeDefined();
    expect(undone(there)[0]?.cost).toContain('keep the treasure and lose the haul');
    for (const g of [paid, there, step(there, fight), pending]) {
      expect(undone(g).some((x) => x.cost.endsWith(HAND.fallback))).toBe(true);
      const after = reload(nextWeek(reload(g)));
      expect(after.delve.last?.treasure).toBe('crown');
      expect(after.house.lastWeek?.lines.filter((l) => l.what === 'hand')).toHaveLength(1);
      expect(who(after).look.fitted).toBe('hook'); expect(atSmith(after)).toBeNull();
      expect(knightIn(nextWeek(after).house, front)?.deeds?.hook).toBe(1);
    }
  });
  it('tells the Crier what the knight actually brought home', () => {
    const paper = printCrier({ house: nextWeek(pending).house })!;
    expect([paper.lead, ...paper.others].find((s) => s.kind === 'hand')).toMatchObject({
      headline: `${who(pending).name} is a hand down and a crown up`, under: 'They say it was the bad one.',
    });
  });

  it.each(FITTINGS)('fits %s for good, with one name, one change to stats and ceilings, XP and loyalty', (fitted) => {
    const before = change(reload(pending), { xp: 0 }), k = who(before), g = fitHand(before, fitted), ready = who(g);
    expect(atSmith(before)?.id).toBe(front); expect(atSmith(g)).toBeNull();
    const stats = fittedStats(k.stats), ceilings = fittedStats(k.ceilings);
    expect(stats.defense).toBe(k.stats.defense + F.defense); expect(stats.piety).toBe(k.stats.piety + F.piety);
    // XP is spent immediately, whenever enough of it pays for a stat point.
    const taught = knightIn(giveXp(change(before, { stats, ceilings }).house, front, T.xp, HAND.training, 'fitting'), front)!;
    expect(ready.stats).toEqual(taught.stats); expect(ready.ceilings).toEqual(ceilings);
    expect(ready.xp).toBe(taught.xp); expect(ready.loyalty.now - k.loyalty.now).toBe(10);
    expect(ready.look.fitted).toBe(fitted); expect(ready.look.bandaged).toBeUndefined();
    expect(nameOffers(g.house).find((o) => o.knightId === front)).toMatchObject({ id: fitted, name: { hook: 'the Hooked', iron: 'Ironhand', ladle: 'of the Ladle' }[fitted] });
    const twice = reload(reload(g));
    expect(who(twice)).toEqual(ready);
    for (const other of FITTINGS) expect(fitHand(twice, other)).toBe(twice);
  });
  it('lowers a veteran’s recorded peak by any loss in rating so the hand never counts as ageing', () => {
    const stats = { strength: 55, speed: 55, defense: 55, piety: 55, melee: 55, archery: 55 };
    const g = change(pending, { age: 40, order: 'Crusader', stats }), old = overallOf(who(g));
    const changed = fitHand({ ...g, ageing: { ...g.ageing, best: { [front]: old + 3 } } }, 'hook');
    expect(overallOf(who(changed))).toBeLessThan(old);
    expect(changed.ageing.best[front]).toBe(overallOf(who(changed)) + 3);
  });
});

describe('a working hand', () => {
  it('stops the first unhorsing, not the second, and starts afresh at the next joust', () => {
    const make = (id: string, house: Entrant['house'], n: number): Entrant => ({ id, house, name: id, order: 'Crusader', stats: { strength: n, speed: n, defense: n, piety: n, melee: n, archery: n } });
    const left: Entrant = { ...make('Torra', 'emerald', 35), fitted: 'hook' }, right = make('Pip', 'dragon', 80);
    const joust = (seed: number) => {
      let m = SPORTS.joust.start(seed, [left, right]);
      while (!m.verdict) m = SPORTS.joust.play(m);
      return m;
    };
    for (let seed = 1; seed < 500; seed++) {
      const m = joust(seed), saved = m.passes.filter((p) => p.fired.some((f) => f.id === HOOK.id));
      if (!saved.length || m.passes[m.passes.length - 1]!.fallen !== 'left') continue;
      expect(saved).toHaveLength(1); expect(saved[0]!.strikes.right.outcome).toBe('crack');
      expect(m.condition.left.used).toContain(HOOK.id);
      expect(SPORTS.joust.result(m)!.after?.used?.[left.id] ?? []).not.toContain(HOOK.id);
      expect(joust(seed).condition.left.used).toContain(HOOK.id);
      return;
    }
    throw new Error('Nobody could unhorse Torra twice');
  });
  it('counts the hook speed once in a real calendar joust, including the ones without a sport in their row', () => {
    const base = newGame({ seed: 7, name: 'Soup', colours: 'lastlight-teal' }), id = 'torra';
    const g = change(base, { look: { ...who(base, id).look, fitted: 'hook' } }, id);
    const entrant = (game: Game) => {
      const entry = enterCompetition(game, onThisWeek(game)[0]!.id, [id]);
      if (!entry.ok) throw new Error(entry.message);
      return reload(entry.game).competitions.running!.entrants.find((r) => r.id === id)!;
    };
    expect(entrant(g)).toMatchObject({ fitted: 'hook', stats: { speed: entrant(base).stats.speed + F.hook.speed } });
    expect(who(g, id).stats).toEqual(who(base, id).stats);
  });
  it('changes only the right stats, once on the day, and also works down the hole', () => {
    const iron = fitHand(pending, 'iron'), k = who(iron), s = k.stats;
    const hit = { ...s, strength: s.strength + F.iron.strength, speed: s.speed + F.iron.speed };
    for (const sport of ['foot', 'pairs', 'castle', 'melee', 'beasts', 'delve'] as const) expect(asFitted(sport, s, k.look)).toEqual(hit);
    for (const sport of ['joust', 'chariots', 'popinjay'] as const) expect(asFitted(sport, s, k.look)).toBe(s);
    expect(asDelver({ ...iron, legs: { tiredness: {} } }, k, OLD_FOOT).stats).toEqual(hit);
    expect(asFitted('popinjay', s, { fitted: 'hook' })).toEqual({ ...s, archery: s.archery + F.hook.archery });
    expect(asFitted('joust', s, { fitted: 'hook' }).speed).toBe(s.speed + F.hook.speed);
    for (const sport of ['joust', 'foot', 'delve'] as const) expect(asFitted(sport, s, { fitted: 'ladle' }).strength).toBe(s.strength + F.ladle.strength);
    expect(asFitted('foot', s, k.look)).toEqual(hit);
    expect(fittedStats({ ...s, defense: 5, piety: 97 })).toMatchObject({ defense: 5, piety: 99 });
  });
  it.each(FITTINGS)('keeps the %s and its effect when the knight changes house', (fitted) => {
    const g = fitHand(pending, fitted), h = rivalsOf(g)[0]!.house, free = (game: Game): Game => ({ ...game, house: { ...game.house, busy: {} } });
    expect(sellKnight(free(pending), front, h, 12, 'Sold').ok).toBe(false);
    const gone = sellKnight(free(g), front, h, 12, 'Sold');
    if (!gone.ok) throw new Error(gone.message);
    const r = rivalsOf(reload(gone.game)).flatMap((o) => o.riders).find((o) => o.id === front)!;
    expect(r.look.fitted).toBe(fitted);
    for (const sport of ['foot', 'joust', 'popinjay'] as const) expect(turnsUp(r, sport)).toMatchObject({ fitted, stats: asFitted(sport, who(g).stats, r.look) });
  });
  it('serves one pot of soup to those at home, even with two ladles, yours and theirs', () => {
    const cooks = (g: Game, id: string) => change(g, { look: { ...who(g, id).look, fitted: 'ladle' } }, id);
    const one = cooks(OPEN, front), two = cooks(one, second), rival = rivalsOf(one)[0]!;
    const foreign = { ...rival, riders: rival.riders.map((r) => ({ ...r, look: { ...r.look, fitted: 'ladle' as const } })) };
    const guest = foreign.riders[0]!, legs = { tiredness: { [front]: 70, [second]: 70, [third]: 70, [guest.id]: 70 } };
    const after = (g: Game, tents: string[] = [], watching: string[] = []) => afterTheWeek(legs, g.house, [foreign], [], [], new Set(), new Set(tents), watching).tiredness;
    const normal = after(OPEN)[third]!;
    expect(after(one)[third]).toBe(normal - 5); expect(after(two)[third]).toBe(normal - 5);
    expect(after(one, [front])[third]).toBe(normal); expect(after(one, [], [front])[third]).toBe(normal);
    expect(after(one, [third])[third]).toBe(after(OPEN, [third])[third]);
    expect(after(one, [], [third])[third]).toBe(70);
    const busy = { ...one, house: { ...one.house, busy: { [third]: { kind: 'court' as const, title: 'At court', id: 'court', freeFrom: 99 } } } };
    expect(after(busy)[third]).toBe(normal);
    expect(after(one)[guest.id]).toBe(restedBy(70, guest.age, -5));
  });
});

describe('the shield wrist', () => {
  const fitted = (k: Figure, f: Fitting): Figure => ({ ...k, look: { ...k.look, fitted: f } });
  const different = (a: PixelBuffer, b: PixelBuffer): number[] => {
    const xs = [];
    for (let i = 0; i < a.w * a.h; i++) if (a.data.slice(i * 4, i * 4 + 4).some((v, n) => v !== b.data[i * 4 + n])) xs.push(i % a.w);
    return xs;
  };
  const hired = makeRecruit(100, { tier: 'solid' });
  it('shows all three on a different portrait and with a different cache key, for a named and a hired knight', () => {
    for (const k of [KNIGHTS.torra, hired]) {
      expect(new Set(FITTINGS.map((f) => figureKey(fitted(k, f)))).size).toBe(3);
      const portraits = FITTINGS.map((f) => {
        const { look } = fitted(k, f);
        return look.face ? portraitArt({ ...look, face: look.face }, 'emerald') : fittingOver(look);
      });
      for (let i = 0; i < 3; i++) expect(different(portraits[i]!, portraits[(i + 1) % 3]!).length).toBeGreaterThan(55);
    }
  });
  it.each(FITTINGS)('puts the %s beyond the shield on foot, in profile and both ways in the saddle', (f) => {
    for (const k of [KNIGHTS.torra, hired]) {
      for (const mode of ['foot', 'mounted'] as const) {
        const draw = (person: Figure) => figureFrame(person, { house: 'dragon', state: 'idle', frame: 0, mode });
        const xs = different(draw(k), draw(fitted(k, f)));
        expect(xs.length, mode).toBeGreaterThan(10);
        expect(Math.min(...xs)).toBeGreaterThan(SIZES[mode].x);
      }
      for (const heading of ['toward', 'away'] as const) {
        const draw = (person: Figure) => {
          const b = new Brush(240, 180, 120, 150);
          drawIsoRider(b, heading, person, livery('dragon'), 'idle', 0, poseAt('idle', 0, true));
          return b.out;
        };
        const xs = different(draw(k), draw(fitted(k, f)));
        expect(xs.length, heading).toBeGreaterThan(10);
        expect(heading === 'toward' ? Math.min(...xs) > 120 : Math.max(...xs) < 120).toBe(true);
      }
    }
  });
  it('can be seen in the village, driving a chariot, at the popinjay and the castle, and in the guard shared by pairs, pen and hole', () => {
    const scenes: Record<string, (k: Figure) => PixelBuffer> = {
      village: (k) => trudgeFrame(k, 'dragon', 2, false, true),
      chariot: (k) => crewFrame(k, 'dragon', { act: 'drive', frame: 0, holds: null }),
      shield: (k) => crewFrame(k, 'dragon', { act: 'ready', frame: 0, holds: { kind: 'shield' } }),
      popinjay: (k) => archerFrame(k, { house: 'dragon', draw: 3, aim: 22, nocked: true }),
      castle: (k) => workArt(k, 'dragon', { kind: 'ram', reach: 5, back: false, brace: true }),
      guard: (k) => combatArt(k, 'dragon', poseFor(k, { is: 'guard', beat: 0, tired: false, hurt: 0 })),
    };
    for (const [place, draw] of Object.entries(scenes)) for (const k of [KNIGHTS.torra, KNIGHTS.bram, hired]) {
      const ordinary = draw(k);
      for (const f of FITTINGS) expect(different(ordinary, draw(fitted(k, f))).length, place + ' ' + f).toBeGreaterThan(10);
    }
  });
  it('leaves the temporary melee injury on the weapon side and the new fitting on the other', () => {
    const k = KNIGHTS.torra, pose = poseAt('idle', 0, false);
    for (const state of ['severed', 'lost', 'rearmed'] as const) {
      const draw = (who: Figure) => {
        const b = new Brush(180, 130, 90, 95);
        if (state === 'severed') drawSeveredArm(b, who, 'dragon', pose); else drawFighter(b, who, 'dragon', pose, state);
        return b.out;
      };
      const xs = different(draw(k), draw(fitted(k, 'hook')));
      if (state === 'severed') expect(xs).toHaveLength(0); else expect(xs.length).toBeGreaterThan(10);
    }
  });
  it('keeps the cat on the mound in winter too', () => {
    for (const season of ['summer', 'snow'] as const) expect(different(barrowHillArt(6, season), barrowHillArt(6, season, undefined, true)).length).toBeGreaterThan(120);
  });
});
