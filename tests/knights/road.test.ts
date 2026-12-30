// The road: how far it is, what is on it, what each way out does, who goes, and what happens at home meanwhile.
import { describe, expect, it } from 'vitest';
import { ROAD_SCENE_IDS, roadAlt } from '../../src/art/knights/road';
import {
  bestParty, canEnter, CHECKS, concernThisWeek, enterCompetition, finish, gameFrom, howFar, isOver, leaveThemToIt, legsIn, mindedBy, newGame, nextUp, nextWeek, onTheRoad, partyNow, rideOn, rivalsOf, roadFight, roadOffer, roadStory, saveOf,
  setOff, sitOut, stageNow, takeWay, tourOf, undone, wayChance, whyNot, whyNotParty, whyNotWay, type Game,
} from '../../src/knights/game';
import { theyArrive } from '../../src/knights/game/road';
import { atHome } from '../../src/knights/house';
import {
  chanceAt, CONCERN_IDS, CONCERNS, concernFor, farBetween, farTo, FARS, FIGHTS, homeText, isFight, isTrouble, meetings, meetOn, ROAD, tiringRoad, TROUBLE_IDS, TROUBLES, waysOut, wayText, whatText, withCare,
  type MeetId, type TroubleId, type What,
} from '../../src/knights/road';
import { packFor } from '../../src/knights/stages';
import type { CargoId } from '../../src/knights/tourney';

const YOURS = 'lastlight-teal', ALL: readonly CargoId[] = ['joust', 'armour', 'bows', 'healer', 'horse', 'goods'];
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const skipTo = (seed: number, season: number, week: number): Game => { let g = newGame({ seed, name: 'Brackenford', colours: YOURS }); while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
const everybody = (g: Game): string[] => atHome(g.house).map((k) => k.id);
/** On the way to the first stage of season 2, with this in the road and this on the wagon. */
const base = skipTo(7, 2, 3), host = ((): Game => { let g = base; while (!stageNow(g) || stageNow(g)!.host === YOURS) g = nextWeek(g); return g; })();
function facing(what: MeetId, cargo: readonly CargoId[] = ALL, house = rivalsOf(host).map((h) => h.house).find((h) => h !== stageNow(host)!.host)!): Game {
  const g = must(setOff(host, 'wagon', cargo, everybody(host).slice(0, 2))), road = { what, ...(isTrouble(what) && (TROUBLES[what] as { house?: string }).house ? { house } : {}) };
  return { ...g, stages: { ...g.stages, trip: { ...g.stages.trip!, road } } };
}
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}

describe('how far it is', () => {
  const rivals = rivalsOf(host).map((h) => h.house);
  it('is the same every year, with two near, two far and three between', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const fars = rivals.map((h) => farTo(seed, rivals, h));
      expect(FARS.map((f) => fars.filter((x) => x === f).length)).toEqual([2, 3, 2]);
      expect([...rivals].reverse().map((h) => farTo(seed, [...rivals].reverse(), h)).reverse()).toEqual(fars);
    }
  });
  it('is as far there as back, and tires the others as it does you', () => {
    for (const a of rivals) for (const b of rivals) if (a !== b) expect(farBetween(7, rivals, a, b)).toBe(farBetween(7, rivals, b, a));
    for (const h of rivals) expect(farBetween(7, rivals, YOURS, h)).toBe(farTo(7, rivals, h));
    const stop = stageNow(host)!, fresh = { ...host, legs: { tiredness: {} } }, there = theyArrive(fresh);
    for (const h of rivalsOf(host)) for (const r of h.riders) expect(there.legs.tiredness[r.id] ?? 0).toBe(h.house === stop.host ? 0 : tiringRoad(farBetween(host.house.seed, rivals, h.house, stop.host)));
  });
  it('tires whoever goes and nobody else', () => {
    const go = everybody(host).slice(0, 2), fresh = { ...host, legs: { tiredness: {} } }, g = must(setOff(fresh, 'wagon', ALL, go));
    for (const k of host.house.knights) expect(g.legs.tiredness[k.id] ?? 0).toBe(go.includes(k.id) ? tiringRoad(howFar(host, stageNow(host)!)) : 0);
  });
});

describe('what is on it', () => {
  it('starts with a wheel in week 6 and a bridge in week 10, whoever you are', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const g = newGame({ seed, name: 'B', colours: YOURS }), at = (week: number): MeetId => { const stops = tourOf(g); return meetOn({ seed, season: 1, stops, yours: YOURS, renown: 0, cargo: ALL }, stops.find((s) => s.week === week)!.id); };
      expect([4, 6, 8, 10, 12].map(at)).toEqual(['quiet', 'wheel', 'quiet', 'bridge', 'quiet']);
    }
  });
  it('is three troubles, one joust and the Stranger every other year, and never on the way to your own gate', () => {
    const stops = tourOf(host);
    for (let season = 2; season <= 9; season++) {
      const all = meetings(7, season, stops, YOURS);
      expect(Object.values(all).sort()).toEqual(['fight', 'stranger', 'trouble', 'trouble', 'trouble']);
      expect(all[stops.find((s) => s.host === YOURS)!.id]).toBeUndefined();
    }
  });
  it('comes round to every trouble before any comes twice, and to the ogre once anybody has heard of you', () => {
    const stops = tourOf(host), met = (season: number, renown: number, cargo = ALL): MeetId[] => stops.map((s) => meetOn({ seed: 7, season, stops, yours: YOURS, renown, cargo }, s.id));
    const troubles = [2, 3, 4].flatMap((s) => met(s, 200)).filter(isTrouble);
    expect(new Set(troubles).size).toBe(9); expect(troubles).not.toContain('wheel');
    expect(met(3, 200)).toContain('ogre'); expect(met(3, 0)).toContain('bridge'); expect(met(2, 200)).toContain('bridge');
    // Rain is nothing to a wagon with no bows on it.
    for (let season = 2; season < 9; season++) expect(met(season, 200, ['joust'])).not.toContain('rain');
  });
});

describe('what each way out does', () => {
  const EVERY = TROUBLE_IDS.flatMap((id) => waysOut(id).map((way) => [id, way] as const));
  it('always leaves something anybody can do, whatever they brought', () => {
    for (const id of TROUBLE_IDS) { const g = facing(id, ['joust']), poor = { ...g, house: { ...g.house, crowns: 0 } }; expect(waysOut(id).filter((w) => whyNotWay(poor, w) === null).length, id).toBeGreaterThan(0); }
  });
  it('says all of it before you choose, and gives a chance for anything that can go wrong', () => {
    for (const [id, way] of EVERY) {
      const { first, good, bad } = wayText(way, [], 'Rusty Hedge', way.luck);
      expect(`${first}${good}`.length, `${id} ${way.id}`).toBeGreaterThan(0); expect(!!bad).toBe(!!way.bad);
      expect(!!way.bad, `${id} ${way.id}`).toBe(!!(way.takes || way.luck));
      for (const out of [way.good, ...(way.bad ? [way.bad] : [])]) { const { says, ...does } = out; expect(says.length).toBeGreaterThan(20); expect(whatText(does) === '').toBe(Object.values(does).every((v) => v === 0)); }
    }
  });
  it('does what it said and nothing else, both ways', () => {
    const seen = new Set<string>();
    for (const [id, way] of EVERY) for (let seed = 1; seed <= 40 && !(seen.has(`${id} ${way.id} true`) && (!way.bad || seen.has(`${id} ${way.id} false`))); seed++) {
      const at = facing(id, way.with ? [...ALL.slice(0, 3), way.with] : ALL), g = { ...at, house: { ...at.house, seed, crowns: 900, renown: 200 } }, party = partyNow(g), who = party[seed % 2]!.id;
      if (whyNotWay(g, way)) continue;
      const after = must(takeWay(g, way.id, { ...(way.takes ? { who } : {}), ...(way.picks ? { thing: 'goods' } : {}) })), done = after.stages.trip!.road!.done!, w: What = withCare(done.good ? way.good : way.bad!, g.stages.trip!.cargo);
      seen.add(`${id} ${way.id} ${done.good}`);
      expect(after.house.crowns - g.house.crowns, `${id} ${way.id}`).toBe((w.crowns ?? 0) - (way.costs ?? 0));
      expect(after.house.renown - g.house.renown).toBe(w.renown ?? 0);
      expect(g.stages.trip!.cargo.length - after.stages.trip!.cargo.length).toBe(w.loses ? 1 : 0); expect(after.stages.trip!.cargo).toContain('joust');
      for (const k of g.house.knights) expect((after.legs.tiredness[k.id] ?? 0) - (g.legs.tiredness[k.id] ?? 0)).toBe(party.includes(k) ? (w.tires ?? 0) + (k.id === who && way.takes ? w.tiresOne ?? 0 : 0) : 0);
      expect(Object.keys(after.house.hurt).length - Object.keys(g.house.hurt).length).toBe(w.hurts ? 1 : 0);
      expect(nextUp(after)!.stage!.no).toBe(w.late ? 2 : 1); expect(onTheRoad(after)).toBe(false);
      expect(roadStory(after)!.told).not.toMatch(/[{}]/); saved(after);
    }
    for (const [id, way] of EVERY) { expect(seen, `${id} ${way.id}`).toContain(`${id} ${way.id} true`); if (way.bad) expect(seen, `${id} ${way.id}`).toContain(`${id} ${way.id} false`); }
  });
  it('is likelier for whoever is better at it, never certain, and the same if you look twice', () => {
    expect(chanceAt(0)).toBe(ROAD.chance.least); expect(chanceAt(100)).toBe(ROAD.chance.most); expect(chanceAt(60)).toBeGreaterThan(chanceAt(40));
    const g = facing('wheel'), way = TROUBLES.wheel.ways.find((w) => 'takes' in w)!, who = partyNow(g)[0]!.id;
    expect(wayChance(g, way, who)).toBe(chanceAt(partyNow(g)[0]!.stats.strength)); expect(takeWay(g, way.id, { who })).toEqual(takeWay(g, way.id, { who }));
  });
  it('wants somebody who is there, something that is on the wagon, and to be asked once', () => {
    const g = facing('wheel'), left = host.house.knights.find((k) => !g.stages.trip!.party!.includes(k.id))!.id;
    expect(takeWay(g, 'lift').ok).toBe(false); expect(takeWay(g, 'lift', { who: left }).ok).toBe(false); expect(takeWay(g, 'lighten', { thing: 'feast' }).ok).toBe(false); expect(takeWay(g, 'fly').ok).toBe(false);
    expect(takeWay(must(takeWay(g, 'push')), 'push').ok).toBe(false);
  });
  it('is shorter by a week for anybody hurt with a healer there', () => {
    expect(withCare({ hurts: 2 }, ['healer']).hurts).toBe(1); expect(withCare({ hurts: 1 }, ['healer']).hurts).toBe(0); expect(withCare({ hurts: 2 }, []).hurts).toBe(2);
  });
});

describe('a joust in the road', () => {
  const ride = (g: Game, id: string): Game => { let r = must(enterCompetition(g, roadOffer(g)!.id, [id])); while (!isOver(r.competitions.running!)) r = leaveThemToIt(r); return finish(r).game; };
  it('can be ridden by anybody who came, and then the stage goes on', () => {
    for (const what of ['bridge', 'ogre', 'stranger'] as const) {
      const g = facing(what), [a] = partyNow(g), left = host.house.knights.find((k) => !g.stages.trip!.party!.includes(k.id))!;
      expect(roadFight(g)).toBe(what); expect(whyNot(g, roadOffer(g)!, left.id)).not.toBeNull(); expect(canEnter(g, nextUp(g)!)).toBe(false);
      const over = ride({ ...g, house: { ...g.house, renown: 90 } }, a!.id);
      expect(onTheRoad(over)).toBe(false); expect(over.stages.trip!.road!.done).toMatchObject({ way: 'ride', who: a!.id }); expect(roadStory(over)!.told).not.toMatch(/[{}]/);
      expect(over.competitions.calendar.filter((o) => o.road)).toHaveLength(1); expect(nextUp(over)!.stage!.no).toBe(1);
      expect(legsIn(over, a!.id)).not.toBe('fresh'); saved(over);
    }
  });
  it('can always be gone round, for what the page says', () => {
    for (const what of ['bridge', 'ogre', 'stranger'] as const) { const g = facing(what), on = must(rideOn(g)); expect(on.house.crowns).toBe(g.house.crowns - FIGHTS[what].leave.crowns); expect(onTheRoad(on)).toBe(false); expect(rideOn(on).ok).toBe(false); }
    expect(rideOn(facing('wheel')).ok).toBe(false);
    const broke = facing('bridge'); expect(must(rideOn({ ...broke, house: { ...broke.house, crowns: 3 } })).house.crowns).toBe(0);
  });
});

describe('setting off', () => {
  it('waits for you to deal with it, says so before the week ends, and comes to nothing if you never do', () => {
    const g = facing('wheel');
    expect(undone(g)[0]!.screen).toBe('road');
    const after = nextWeek(g); expect(after.stages.trip).toBeNull(); expect(after.house.week).toBe(g.house.week + 1);
    expect(after.stages.results[after.stages.results.length - 1]!.id).toBe(stageNow(host)!.id);
  });
  it('is for whoever you choose: at least one, only people who are free, and one when it is one', () => {
    const [a, b] = everybody(host);
    expect(whyNotParty(host, 'wagon', [a!, b!])).toBeNull(); expect(whyNotParty(host, 'home', [])).toBeNull(); expect(whyNotParty(host, 'alone', [a!])).toBeNull();
    for (const bad of [[], [a!, a!], ['nobody']]) expect(whyNotParty(host, 'wagon', bad)).not.toBeNull();
    expect(whyNotParty(host, 'alone', [a!, b!])).not.toBeNull(); expect(setOff(host, 'wagon', ALL, []).ok).toBe(false);
  });
  it('suggests enough people for everything there is a kit for, and somebody to stay', () => {
    const stop = stageNow(host)!, cargo = packFor(new Set<CargoId>(['joust', 'armour', 'bows'])), party = bestParty(host, stop, 'wagon', cargo);
    expect(party.length).toBeLessThan(everybody(host).length); expect(whyNotParty(host, 'wagon', party)).toBeNull(); expect(bestParty(host, stop, 'alone', ['joust'])).toHaveLength(1);
  });
  it('leaves alone a trip saved before there was a road', () => {
    const g = must(setOff(host, 'wagon', ALL)), { party: _p, road: _r, home: _h, ...trip } = g.stages.trip!, old = saved({ ...g, stages: { ...g.stages, trip } });
    expect(onTheRoad(old)).toBe(false); expect(nextUp(old)).toBeDefined(); expect(nextWeek(old).stages.trip).toBeNull();
  });
});

describe('at home', () => {
  it('is quiet at first, and then something new every time until there is nothing new left', () => {
    expect(concernFor(7, 1, 4)).toBeNull(); expect(concernFor(7, 1, 6)).toBeNull();
    expect(new Set([2, 4, 6, 8, 10, 12, 14, 16, 18].map((w) => concernFor(7, 2, w))).size).toBeGreaterThan(4);
    for (const id of CONCERN_IDS) { expect(homeText(CONCERNS[id].bad).length, id).toBeGreaterThan(0); expect(homeText(CONCERNS[id].good).length, id).toBeGreaterThan(0); }
  });
  it('falls to whoever is best for it of those who stay, and to luck if nobody does', () => {
    const id = concernThisWeek(host)!, all = everybody(host), { takes } = CONCERNS[id], best = [...atHome(host.house)].sort((a, b) => b.stats[takes] - a.stats[takes])[0]!;
    expect(mindedBy(host, id).who!.id).toBe(best.id); expect(mindedBy(host, id, [best.id]).chance).toBeLessThanOrEqual(mindedBy(host, id).chance);
    expect(mindedBy(host, id, all)).toMatchObject({ who: null, chance: ROAD.chance.nobody });
  });
  it('is settled once, when the stage is over, as the page said it would be', () => {
    const went: boolean[] = [];
    for (let seed = 1; seed <= 12; seed++) {
      const g0 = { ...host, house: { ...host.house, seed } }, first = must(setOff(g0, 'wagon', ALL, everybody(g0).slice(0, 2))), { concern } = first.stages.trip!.home!, road = { what: 'quiet' as const, done: { way: 'on', good: true } };
      let g: Game = { ...first, stages: { ...first.stages, trip: { ...first.stages.trip!, road } } };
      while (nextUp(g)) g = sitOut(g);
      const { done } = g.stages.trip!.home!, out = CONCERNS[concern][done!.good ? 'good' : 'bad']; went.push(done!.good);
      const without = ((): Game => { let q: Game = { ...first, stages: { ...first.stages, trip: { ...first.stages.trip!, road } } }; const { home: _, ...trip } = q.stages.trip!; q = { ...q, stages: { ...q.stages, trip } }; while (nextUp(q)) q = sitOut(q); return q; })();
      expect(g.house.crowns - without.house.crowns, concern).toBe(('crowns' in out && out.crowns) || 0); expect(g.house.renown - without.house.renown).toBe(('renown' in out && out.renown) || 0); saved(g);
    }
    expect(new Set(went).size).toBe(2);
  });
});

it('has a picture and words for everything that can be met', () => {
  const met: MeetId[] = [...TROUBLE_IDS, ...(Object.keys(FIGHTS) as (keyof typeof FIGHTS)[])];
  expect([...ROAD_SCENE_IDS].sort()).toEqual([...met].sort());
  for (const id of ROAD_SCENE_IDS) { expect(isFight(id) || isTrouble(id)).toBe(true); expect(roadAlt(id, 'Torra and Pip').length).toBeGreaterThan(10); }
  const _: TroubleId = TROUBLE_IDS[0]!; expect(_).toBeTruthy();
});
