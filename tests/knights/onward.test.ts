// Going straight on: when it is offered, what it means, the week in tents, and what an empty house comes home to.
import { describe, expect, it } from 'vitest';
import {
  atCourt, buildRoom, camped, campOpen, canGoOn, CHECKS, drilling, drillThem, gameFrom, goingOn, goOn, holdTheRest, inTents, legsBy, menuNow, newGame, nextStop, nextWeek, onTheRoad, onwardFor, partyNow, saveOf, seenToday, stageNow, takeOn,
  tentsBy, undone, whyNotDrill, whyNotGo, type Game,
} from '../../src/knights/game';
import { countEmpty, leftOver } from '../../src/knights/game/onward';
import { atHome, turnOf, whereabouts } from '../../src/knights/house';
import { ONWARD_WORDS, STAGES } from '../../src/knights/stages';
import { goThere } from './onTour';
import { getThere } from './roadBots';

const must = (d: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!d.ok) throw new Error(d.message); return d.game; };
const weeks = (game: Game, until: (g: Game) => boolean): Game => { let g = game; while (!until(g)) g = nextWeek(g); return g; };
const YOURS = 'lastlight-teal';
/** The first stage of season two that can be gone on from, all over. */
const over = ((): Game => holdTheRest(goThere(weeks(newGame({ seed: 11, name: 'B', colours: YOURS }), (g) => g.house.season === 2 && !!stageNow(g) && stageNow(g)!.host !== YOURS && !!nextStop(g) && atHome(g.house).length > 2))))();
const ids = partyNow(over).map((k) => k.id), two = ids.slice(0, 2);
const inTheField = nextWeek(must(goOn(over, two))), there = getThere(inTheField);
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}

describe('home, or straight on', () => {
  it('is asked once everything is over, and never on the way to your own place or before week 12', () => {
    expect(canGoOn(over)).toBe(true);
    expect(canGoOn({ ...over, stages: { ...over.stages, trip: { ...over.stages.trip!, how: 'alone' } } })).toBe(false);
    for (let g = newGame({ seed: 3, name: 'B', colours: YOURS }); g.house.season < 3; g = nextWeek(g)) {
      const next = nextStop(g);
      if (next) { expect(next.host).not.toBe(YOURS); expect(next.week).toBe(g.house.week + 2); expect(g.house.season > 1 || g.house.week >= STAGES.tents.from).toBe(true); }
    }
  });
  it('can be changed until the week ends, and nobody going on is everybody going home', () => {
    const g = must(goOn(over, two));
    expect(goingOn(g)).toEqual(two);
    expect(goingOn(must(goOn(g, [])))).toEqual([]);
    expect(nextWeek(must(goOn(g, []))).stages.trip).toBeNull();
    expect(goOn(over, ['nobody']).ok).toBe(false);
  });
  it('says what it means for these people on this trip', () => {
    const o = onwardFor(over, two)!, all = onwardFor(over, over.house.knights.map((k) => k.id))!;
    expect(o.supper).toBe(2 * STAGES.tents.supper);
    expect(o.cargo).toEqual(leftOver(over.stages.trip!.cargo));
    expect(all.empty).toBe(true);
    expect(legsBy(over, two[0]!, o.stop)).toHaveProperty('tents');
  });
});

describe('the week in tents', () => {
  it('puts them by the next host with what is left on the wagon, and keeps them there for the stage', () => {
    expect(camped(inTheField)).toBe(true);
    expect(tentsBy(inTheField)!.week).toBe(inTheField.house.week + 1);
    expect(inTheField.stages.trip!.cargo).not.toContain('goods');
    for (const id of two) expect(whereabouts(inTheField.house, id).at).toBe('busy');
    for (const id of ids.slice(2)) if (!(inTheField.house.hurt[id]! > turnOf(inTheField.house))) expect(whereabouts(inTheField.house, id).at).toBe('home');
    const stage = nextWeek(there);
    expect(stage.stages.trip).toMatchObject({ stage: stageNow(stage)!.id, camped: true, party: two });
    expect(onTheRoad(stage)).toBe(false);
    expect(campOpen(stage)).toBe(true);
    expect(whyNotGo(stage, 'wagon')).not.toBeNull();
    const after = nextWeek(holdTheRest(stage));
    expect(after.stages.trip).toBeNull();
    for (const id of two) expect(whereabouts(after.house, id).at).not.toBe('busy');
  });
  it('opens in the field again from a save', () => {
    const back = saved(inTheField);
    expect(tentsBy(back)).toEqual(tentsBy(inTheField));
    expect(partyNow(back).map((k) => k.id)).toEqual(two);
    const { on: _, camped: __, ...old } = over.stages.trip!;
    expect(CHECKS.stages!({ ...over.stages, trip: old })).toBeNull();
  });
  it('rests them less than a bed does, and lets them train', () => {
    const tiredness = { ...there.legs.tiredness, [two[0]!]: 40, [two[1]!]: 40 }, g = { ...there, legs: { tiredness }, house: { ...there.house, hurt: {}, owed: 0, knights: there.house.knights.map((k) => ({ ...k, age: 25 })) } }, [a, b] = two as [string, string];
    expect(inTents(g).map((k) => k.id)).toEqual(two);
    expect(whyNotDrill(g, a)).toBeNull();
    const hard = drillThem(g, a, true), next = nextWeek(hard);
    expect(drilling(hard)).toEqual([a]);
    expect(next.legs.tiredness[a]).toBe(40 + STAGES.drill.tires);
    expect(next.legs.tiredness[b]).toBe(40 - 25 + STAGES.tents.less);
  });
  it('costs supper, and the land is minded that week too', () => {
    const lines = nextWeek(there).house.lastWeek!.lines;
    expect(lines.find((l) => l.text === ONWARD_WORDS.supper)?.crowns).toBe(-2 * STAGES.tents.supper);
    expect(there.stages.trip!.home).toBeDefined();
    expect(nextWeek(there).stages.trip!.home!.done).toBeUndefined();
  });
  it('sends them home if they are left standing on the road', () => {
    const stuck: Game = { ...inTheField, stages: { ...inTheField.stages, trip: { ...inTheField.stages.trip!, road: { what: 'wheel' } } } };
    expect(undone(stuck)[0]).toMatchObject({ screen: 'road' });
    const next = nextWeek(stuck);
    expect(next.stages.trip).toBeNull();
    for (const id of two) expect(whereabouts(next.house, id).at).not.toBe('busy');
  });
  it('mends the hurt a week slower without a healer', () => {
    const turn = turnOf(over.house), with_ = (cargo: Game['stages']['trip'] extends infer _ ? readonly ('joust' | 'healer')[] : never): number => {
      const g = must(goOn({ ...over, house: { ...over.house, hurt: { [two[0]!]: turn + 4 } }, stages: { ...over.stages, trip: { ...over.stages.trip!, cargo } } }, two));
      return nextWeek(g).house.hurt[two[0]!]!;
    };
    expect(with_(['joust']) - with_(['joust', 'healer'])).toBe(STAGES.tents.slower);
  });
});

describe('while they are away', () => {
  it('keeps the court, hiring and the rooms shut, and lets nobody go for good without being seen', () => {
    const menu = menuNow(inTheField).flatMap((g) => g.places);
    for (const s of ['hiring', 'keep']) expect(menu.find((p) => p.screen === s)!.shut?.why).toMatch(/until you are home/);
    expect(buildRoom({ ...inTheField, house: { ...inTheField.house, crowns: 9999 } }, 'library').ok).toBe(false);
    for (const c of inTheField.hiring.candidates) expect(takeOn(inTheField, c.recruit.id).ok).toBe(false);
    expect(seenToday(inTheField)).toEqual(atCourt(inTheField));
    // Anybody whose last week it is gets an answer, in a field if need be.
    expect(inTheField.court.waiting.filter((v) => v.until <= turnOf(inTheField.house)).length).toBe(seenToday(inTheField).length);
  });
  it('notices when nobody has been home for four weeks', () => {
    const away: Game = { ...over, house: { ...over.house, busy: Object.fromEntries(over.house.knights.map((k) => [k.id, { kind: 'competition' as const, id: 'x', title: 'x', freeFrom: turnOf(over.house) + 9 }])) } };
    let g = away;
    for (let i = 0; i < STAGES.tents.empty; i++) g = countEmpty(g);
    expect(g.stages.empty).toBe(STAGES.tents.empty);
    expect(g.memory.facts.filter((f) => f.what === 'unminded').length - away.memory.facts.filter((f) => f.what === 'unminded').length).toBe(away.families.here.length ? 1 : 0);
    expect(countEmpty({ ...g, house: { ...g.house, busy: {} } }).stages.empty).toBeUndefined();
  });
});
