// A rematch in an unedited house. There is only one purse, one clock and one allowance of lessons.
import { describe, expect, it } from 'vitest';
import * as G from '../../src/knights/game';
import * as H from '../../src/knights/house';
import { DAY, offerOf, openSpots, VILLAGE, type VillageEvent } from '../../src/knights/village';
import { rematch } from '../../src/labs/knights/story/rematch';
import { signedForGood } from './forGood';
import { storySave } from './storyBots';

function must(r: { ok: true; game: G.Game } | { ok: false; message: string }): G.Game {
  if (!r.ok) throw new Error(r.message);
  return r.game;
}
const { lists, home, training, returnMatch } = rematch();
const pip = (g: G.Game) => H.knightIn(g.house, 'pip')!;
const restored = (g: G.Game): G.Game => G.gameFrom(JSON.parse(storySave(g)).sections)!;
const change = (g: G.Game, more: Partial<H.HouseKnight>): G.Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => k.id === 'pip' ? { ...k, ...more } : k) } });
const steer = (g: G.Game, which: Parameters<typeof H.setPriority>[2] = 'defense') => H.setPriority(g, 'pip', which);
const uid = home.village.buildings.find((b) => b.id === 'tiltyard')!.uid;
const pipAt = (g: G.Game, steps = DAY) => H.passTime(g, steps).events.filter((e): e is Extract<VillageEvent, { kind: 'leave' }> => e.kind === 'leave' && e.resident === 'pip');
const tally = (g: G.Game) => Object.values(pip(g).stats).reduce((a, b) => a + b) * H.TRAINING.perPoint
  + pip(g).xp + Object.values(g.village.practice.pip ?? {}).reduce((a, b) => a + b, 0) * H.LESSON_XP;

function ride(g: G.Game) {
  const travelling = must(G.setOffWith(g, 'alone', [], ['pip']));
  return G.toMine(must(G.enterCompetition(travelling, G.nextUp(travelling)!.id, ['pip'])));
}

describe('the first yard visit', () => {
  it('offers nothing until week five. A house without instructions opens on automatic', () => {
    expect(H.canPrioritise(lists.house, pip(lists))).toBe(false);
    expect(steer(lists)).toBe(lists);
    const old = restored(home);
    expect(H.canPrioritise(old.house, pip(old))).toBe(true);
    expect(pip(old)).not.toHaveProperty('priority');
    expect(steer(old, null)).toBe(old);
    expect(steer(steer(old), null)).toEqual(old);
    expect(G.nextWeek(old)).toEqual(G.nextWeek(home));
  });

  it('puts Pip back opposite Rohese, after exchanging a Speed point for a Defense point', () => {
    expect(home.rivals.grudges).toContainEqual(expect.objectContaining({ by: 'pip', on: 'rival-1-2', why: 'grass' }));
    expect(G.grudgesNow(home).find((g) => g.yours.id === 'pip')?.rival.name).toBe('Rohese');
    const auto = G.nextWeek(home), watched = H.passTime(training, DAY).game;
    expect(pip(home).stats).toMatchObject({ defense: 25, speed: 50, melee: 30 });
    expect(pip(auto).stats).toEqual({ strength: 32, defense: 26, speed: 51, melee: 32, archery: 35, piety: 40 });
    expect(pip(returnMatch).stats).toEqual({ ...pip(auto).stats, defense: 27, speed: 50 });
    expect(pip(returnMatch).priority).toBe('defense');
    expect(pip(returnMatch).lesson).toEqual({ stat: 'defense', turn: 5, points: 2 });
    for (const stat of ['strength', null] as const) expect(pip(restored(steer(returnMatch, stat))).lesson).toEqual(pip(returnMatch).lesson);
    expect(H.trainingRate(home.house, 'pip')).toBe(1.5625); // Takes Notes and a Mother Hen at home.
    expect(watched.house.taught?.pip).toBe(H.passTime(home, DAY).game.house.taught?.pip);
    expect(watched.house.taught?.pip).toBe(VILLAGE.lessonsPerDay * 1.5625 * H.LESSON_XP);
    expect(tally(auto)).toBe(tally(returnMatch));
    expect(auto.house.crowns).toBe(70);
    expect(returnMatch.house.crowns).toBe(auto.house.crowns);
    expect(returnMatch.village.rng).toBe(auto.village.rng);
    // The point of Speed already counts on the walk back from the yard.
    const course = (g: G.Game) => g.village.residents.map(({ id, energy, doing }) => ({ id, energy, doing }));
    expect(course(returnMatch)).toEqual(course(auto));
    expect(returnMatch.house.knights.filter((k) => k.id !== 'pip')).toEqual(auto.house.knights.filter((k) => k.id !== 'pip'));
    for (const g of [auto, returnMatch]) expect(G.nextJoust(ride(g).competitions.running!)).toMatchObject({ left: 'pip', right: 'rival-1-2' });
    // Same rider, same stats, different instructions for the next training day. Same dice and calls.
    const pass = (g: G.Game) => G.rideCall(ride(g), 'high').joust;
    expect(pass(returnMatch)).toEqual(pass(steer(returnMatch, null)));
  });

  it('really changes yards, leaving field work alone and later lessons to the ordinary draw', () => {
    const { home: free, training: asked } = rematch(103);
    const visits = (g: G.Game) => pipAt(g).map((e) => g.village.buildings.find((b) => b.uid === e.building)!.id);
    expect(visits(free).slice(0, 2)).toEqual(['field', 'pellYard']);
    expect(visits(asked).slice(0, 2)).toEqual(['field', 'tiltyard']);
    expect(pipAt(asked)[0]).toEqual(pipAt(free)[0]);
    const [first, second, third] = pipAt(training);
    expect(first.gains.lessons).toEqual({ defense: 3.125 });
    expect(second.gains.lessons).toEqual({ melee: 3.125 });
    expect(third.gains.lessons).toEqual({ defense: 1.5625, speed: 1.5625 });
    for (const stat of ['melee', 'strength'] as const) {
      const visit = pipAt(steer(training, stat))[0];
      expect(visit.gains.lessons).toEqual({ [stat]: 3.125 });
      expect(pip(training).priority).toBe('defense');
    }
  });

  it('can redirect to the butts once built. A part lesson is saved without claiming a point', () => {
    const spare = must(H.takeDown(home, uid)), spot = openSpots(H.villageOf(spare), 'archeryButts')[0];
    const made = H.buildAt(spare, 'archeryButts', spot.x, spot.y);
    if (!made.ok) throw new Error(made.message);
    const choice = steer(made.game, 'archery');
    const visit = pipAt(choice).find((e) => e.gains.lessons)!;
    expect(visit.building).toBe(made.uid);
    expect(visit.gains.lessons).toEqual({ archery: H.trainingRate(choice.house, 'pip') });
    expect(visit.gains.stats).toBeUndefined();
    let g = choice;
    while (!g.house.taught?.pip && H.weekPart(g) < 1) g = H.passTime(g, 10).game;
    expect(restored(g).village.practice.pip.archery).toBe(visit.gains.lessons!.archery);
    expect(pip(g).lesson).toBeUndefined();
  });

  it('can be watched, reloaded on either side of a gain or skipped. No second first lesson', () => {
    const atYard = restored(H.passTime(restored(training), 110).game);
    expect(atYard.village.residents.find((r) => r.id === 'pip')?.doing).toMatchObject({ kind: 'use', at: uid });
    expect(H.waitingToTrain(atYard, pip(atYard), 'melee')).toMatch(/tiltyard/);
    expect(H.waitingToTrain(atYard, pip(atYard), 'defense')).toBeNull();
    const earned = restored(H.passTime(atYard, 90).game);
    expect(pip(earned).lesson).toEqual({ stat: 'defense', turn: 5, points: 1 });
    expect(pip(earned).stats.defense).toBe(26);
    expect(earned.house.taught?.pip).toBe(3.125 * H.LESSON_XP);
    expect(steer(earned)).toBe(earned);
    expect(H.waitingToTrain(earned, pip(earned))).toMatch(/already/);
    const changed = steer(steer(earned, 'strength'));
    expect(changed.village).toBe(earned.village);
    expect(pipAt(changed)).toEqual(pipAt(earned));
    for (const once of [atYard, earned, H.passTime(earned, DAY).game]) expect(G.nextWeek(once)).toEqual(returnMatch);
  });

  it('checks the optional choice and dated gain when reading the house', () => {
    for (const bad of [{ priority: null }, { priority: 'speed' }, { lesson: { stat: 'defense', turn: 5, points: -1 } }, { lesson: { stat: 'melee', points: 1 } }]) {
      const house = { ...home.house, knights: [{ ...pip(home), ...bad }] };
      expect(G.CHECKS.house!(house)).toBeTruthy();
    }
  });
});

describe('the ordinary rules still count', () => {
  it('keeps the instruction over winter, and stops teaching at the birthday or the ceiling', () => {
    const long = signedForGood(returnMatch);
    let winter = { ...long, house: { ...long.house, crowns: 2000 } };
    while (winter.house.week !== H.weeksIn(winter.house)) winter = G.nextWeek(winter);
    const spring = restored(G.nextWeek(winter));
    expect(spring.house.season).toBe(2);
    expect(pip(spring).priority).toBe('defense');
    expect(pip(spring).age).toBe(18);
    const old = G.nextWeek(change(winter, { age: 27 }));
    expect(H.canPrioritise(old.house, pip(old))).toBe(false);
    expect(pipAt(old).some((e) => !!e.gains.lessons)).toBe(false);
    expect(steer(steer(old, null))).toEqual(steer(old, null));
    const close = change(training, { ceilings: { ...pip(training).ceilings, defense: 26 } });
    const nearly = H.passTime(close, 200).game, full = steer(nearly, null);
    expect(pip(nearly).stats.defense).toBe(26);
    expect(nearly.village.practice.pip.speed).toBe(1.125);
    expect(H.whyNotPriority(full, pip(full), 'defense')).toMatch(/limit/);
    expect(steer(full)).toBe(full);
    expect(H.canPrioritise(home.house, H.knightIn(home.house, 'torra')!)).toBe(false);
  });

  it('leaves no instruction on a sold rider, a returning rider or another knight on retirement', () => {
    const sale = G.rivalsOf(returnMatch).map((h) => G.sellKnight(returnMatch, 'pip', h.house, 10, 'At the fair')).find((r) => r.ok);
    if (!sale?.ok) throw new Error('No buyer');
    const sold = restored(sale.game);
    expect(pip(sold)).toBeUndefined();
    expect(G.formerKnight(sold, 'pip')).not.toHaveProperty('priority');
    expect(steer(sold)).toBe(sold);
    const back = restored(G.welcomeBack(sold, 'pip'));
    expect(pip(back).stats).toEqual(pip(returnMatch).stats);
    expect(pip(back)).not.toHaveProperty('priority');
    expect(pip(back)).not.toHaveProperty('lesson');
    const winter = signedForGood({ ...returnMatch, house: { ...returnMatch.house, week: 12 } });
    const retired = restored(G.nextWeek({ ...winter, ageing: { ...winter.ageing, notices: { pip: 12 } } }));
    expect(pip(retired)).toBeUndefined();
    expect(retired.house.knights.every((k) => !k.priority)).toBe(true);
    expect(H.villageOf(retired).residents.some((r) => r.id === 'pip')).toBe(false);
  });

  it('offers no missing or shut yard, falls back to normal visits if it closes and remembers the choice', () => {
    expect(steer(home, 'archery')).toBe(home);
    expect(H.whyNotPriority(home, pip(home), 'archery')).toMatch(/120 crowns/);
    const yardless = must(H.takeDown(training, uid));
    const shut = { ...training, village: { ...training.village, shut: [{ uid, why: 'Mending a rail' }] } };
    const occupied = { ...training, village: { ...training.village, runs: [{ uid, by: 'Milly', visits: 2 }] } };
    for (const g of [yardless, shut, occupied]) {
      const auto = steer(g, null);
      expect(steer(auto)).toBe(auto);
      expect(H.whyNotPriority(g, pip(g), 'defense')).toBeTruthy();
      const step = H.passTime(g, DAY).game;
      expect(pip(step).priority).toBe('defense');
      expect(steer(step, null)).toEqual(H.passTime(auto, DAY).game);
    }
    // A dragon can singe the yard between weeks with somebody still inside. Never turn
    // this old visit into a directed one or credit it to a closed yard.
    const already = H.passTime(training, 120).game;
    const singed = { ...already, village: { ...already.village, shut: shut.village.shut } };
    const ordinary = H.passTime(steer(singed, null), 80).game;
    expect(steer(H.passTime(singed, 80).game, null)).toEqual(ordinary);
    const open = { ...shut, village: training.village };
    expect(pipAt(open)[0].gains.stats).toEqual({ defense: 1 });
    const end = H.passTime(training, DAY).game;
    expect(H.waitingToTrain(end, pip(end))).toBeTruthy();
  });

  it('leaves a full yard alone and never asks a tired knight to pay for a visit they cannot make', () => {
    const v = H.villageOf(training), places = offerOf(v, uid).places;
    const full = training.village.residents.slice(0, places).map((r) => ({ ...r, doing: { kind: 'use' as const, at: uid, left: DAY, total: DAY } }));
    expect(full.length).toBe(places);
    const blocked = { ...training, village: { ...training.village, residents: full } };
    expect(pipAt(blocked).every((e) => e.building !== uid)).toBe(true);
    expect(pipAt(blocked)).toEqual(pipAt(steer(blocked, null)));
    const first = H.passTime(training, 1).game;
    const residents = first.village.residents.map((r) => r.id === 'pip' ? { ...r, energy: 0 } : r);
    const tired = { ...first, village: { ...first.village, residents } };
    const rest = H.passTime(tired, 50).game;
    expect(rest.village).toEqual(H.passTime(steer(tired, null), 50).game.village);
    expect(rest.house.taught?.pip).toBeUndefined();
  });

  it('counts no lessons during injury, a duty, a quest, a lie-in or a week of unpaid wages', () => {
    const hurt = H.hurt(training.house, 'pip', 2, 'A bad landing');
    const duty = H.giveDuty(hurt, training.duties, 'pip', { job: 'tavern' });
    const sent = H.send(training.house, ['pip'], { id: 'road', kind: 'quest', title: 'On the road' });
    if (!duty.ok || !sent.ok) throw new Error('Pip could not go');
    const asleep = change(training, { traits: ['heavy-sleeper'] });
    let seed = 0;
    while (!H.overslept({ ...asleep.house, seed }, 'pip')) seed++;
    const games = [
      { ...training, house: hurt, duties: duty.duties },
      { ...training, house: sent.house },
      { ...asleep, house: { ...asleep.house, seed } },
      { ...training, house: { ...training.house, owed: 2 } },
    ];
    for (const g of games) {
      expect(H.waitingToTrain(g, pip(g))).toBeTruthy();
      expect(pipAt(g).some((e) => !!e.gains.lessons)).toBe(false);
      const next = G.nextWeek(g);
      expect(pip(next).stats).toEqual(pip(g).stats);
      expect(pip(next).priority).toBe('defense');
      expect(steer(next, null)).toEqual(G.nextWeek(steer(g, null)));
    }
  });
});
