// Going straight on: when it is offered, what it means, the week in tents, and what an empty house comes home to.
import { describe, expect, it, vi } from 'vitest';
import {
  atCourt, boardNow, buildRoom, doingNow, doWith, couldCome, jobsNow, farOffers, howFar, sendFor, sitOut, scoutText, toScout, camped, campOpen, canGoOn, CHECKS, drilling, drillThem, gameFrom, goingOn, goOn, holdTheRest, inTents, legsBy, menuNow, newGame, nextStop, nextWeek, onTheRoad, onwardFor, partyNow, saveOf, seenToday, stageNow, takeOn,
  tentsBy, undone, whyNotDrill, whyNotGo, type Desk, type Game,
} from '../../src/knights/game';
import { countEmpty, leftOver } from '../../src/knights/game/onward';
import { atHome, turnOf, whereabouts } from '../../src/knights/house';
import { COUNTRY, HOST_QUESTS, isFarOff, questDef } from '../../src/knights/quests';
import { ONWARD_WORDS, STAGES } from '../../src/knights/stages';
import { tiringRoad } from '../../src/knights/road';
import { STAT_IDS } from '../../src/art/knights/roster';
import { tireBy } from '../../src/knights/tourney';
import { goThere } from './onTour';
import { getThere } from './roadBots';
import { whoGoesOn } from '../../src/knights/ui/onward';
import { open as roster } from '../../src/knights/ui/screens/knights';
import * as faces from '../../src/knights/ui/faces';
import { StubNode, stubDocument } from '../ui/stubDom';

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

describe('rest with a ladle', () => {
  const [cook, rider] = two as [string, string], stop = nextStop(over)!;
  const tired = 80 - tiringRoad(howFar(over, stop));
  const game: Game = { ...over, legs: { tiredness: { [rider]: tired, [cook]: tired } }, house: { ...over.house, hurt: {},
    knights: over.house.knights.map((k) => ({ ...k, age: 25, traits: [], look: k.id === cook ? { ...k.look, fitted: 'ladle' } : k.look })) } };
  const unexpected = (): never => { throw new Error('Only looking at the forecast'); };
  const desk = (g: Game): Desk<Game> => ({
    game: () => g, tell: () => {}, set: unexpected, keep: unexpected, saveNow: unexpected, go: unexpected,
    home: unexpected, nextWeek: unexpected, say: unexpected, leave: unexpected,
  });
  it('updates the rest and both routes as soon as the cook changes their mind', () => {
    stubDocument();
    const face = vi.spyOn(faces, 'face').mockImplementation(() => document.createElement('span'));
    try {
      let page: StubNode;
      whoGoesOn(desk(game), (p) => { page = p as unknown as StubNode; }, () => {});
      const card = (id: string) => page.querySelectorAll('.kh-pick')[ids.indexOf(id)]!;
      const rest = () => page.querySelector('.kh-onward-row')!.textContent;
      const tent = tired - 20 >= 55 ? 'tired' : 'fine';
      const route = (home: string) => home === tent ? ONWARD_WORDS.same(home) : ONWARD_WORDS.legs(home, tent);
      expect(rest()).toContain('25 at home');
      expect(card(cook).textContent).toContain(route('fine'));
      expect(card(rider).textContent).toContain(route('tired'));
      card(cook).click();
      expect(rest()).toContain('30 at home including 5 for soup');
      expect(card(rider).textContent).toContain(route('fine'));
      card(cook).click();
      expect(card(rider).textContent).toContain(route('tired'));
      const hurt = { ...game, house: { ...game.house, hurt: { [cook]: turnOf(game.house) + 2 } } };
      expect(onwardFor(hurt, [])!.soup).toBe(0);
      expect(legsBy(hurt, rider, stop, []).home).toBe('tired');
    } finally { face.mockRestore(); vi.unstubAllGlobals(); }
  });
  it('gives the same time to recover on the knight’s page as an actual week at home', () => {
    stubDocument();
    const face = vi.spyOn(faces, 'face').mockImplementation(() => document.createElement('span'));
    try {
      for (const away of [true, false]) {
        const g = getThere(nextWeek(must(goOn(game, away ? [cook] : []))));
        // Hobb also brings one pie to the most tired knight at home. Give it to the third.
        const home = { ...g, legs: { tiredness: { [rider]: 80, [ids[2]!]: 100 } } };
        const page = roster(desk(home), rider);
        expect(page.node.textContent).toContain((away ? '2 weeks' : '1 week') + ' at home would put that right.');
        page.close?.();
        expect(nextWeek(home).legs.tiredness[rider]).toBe(away ? 55 : 50);
      }
    } finally { face.mockRestore(); vi.unstubAllGlobals(); }
  });
});

describe('the week in tents', () => {
  it('has a row of its own on the village’s notice, and isn’t put with what would keep: it is only this week', () => {
    const { rows, later } = boardNow(there);
    expect(rows).toContainEqual({ screen: 'stage', text: ONWARD_WORDS.title }); expect(later.map((r) => r.screen)).not.toContain('stage');
  });
  it('puts them by the next host with what is left on the wagon, and keeps them there for the stage', () => {
    expect(camped(inTheField)).toBe(true);
    expect(tentsBy(inTheField)!.week).toBe(inTheField.house.week + 1);
    expect(inTheField.stages.trip!.cargo).not.toContain('feast');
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
  it('teaches whoever stays in camp as much as a week at home', () => {
    const young = { ...there, house: { ...there.house, hurt: {}, owed: 0, knights: there.house.knights.map((k) => ({ ...k, age: 22 })) } }, learnt = (g: Game): string[] => nextWeek(g).house.lastWeek!.lines.filter((l) => l.text === ONWARD_WORDS.practised || l.text.includes(ONWARD_WORDS.practised)).map((l) => l.knightId!);
    const [a, b] = two as [string, string], xp = (g: Game, id: string): number => { const k = g.house.knights.find((o) => o.id === id)!; return k.xp + 1000 * STAT_IDS.reduce((n, s) => n + k.stats[s], 0); };
    const next = nextWeek(young), busy = nextWeek(must(doWith(young, a, { what: 'scout', event: toScout(young)[0]!.event.id })));
    expect(xp(next, a)).toBeGreaterThan(xp(young, a));
    expect(xp(busy, a)).toBe(xp(young, a));
    expect(xp(busy, b)).toBe(xp(next, b));
    expect(learnt(busy)).not.toContain(a);
  });
  it('pays whoever has nothing better to do', () => {
    const well = { ...there, house: { ...there.house, hurt: {} } }, [a] = two as [string], jobs = (g: Game): number | undefined => nextWeek(g).house.lastWeek!.lines.find((l) => l.text === ONWARD_WORDS.jobs)?.crowns;
    expect(jobsNow(well)).toBe(2 * STAGES.tents.jobs);
    expect(jobs(well)).toBe(2 * STAGES.tents.jobs);
    const [offer] = farOffers(well), busy = must(doWith(well, a, { what: 'quest', id: offer!.id }));
    expect(jobsNow(busy)).toBe(STAGES.tents.jobs);
    expect(jobs(busy)).toBe(STAGES.tents.jobs);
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

describe('what there is to do', () => {
  const fit = { ...there, house: { ...there.house, hurt: {} } }, [a, b] = two as [string, string], [first, second] = farOffers(fit);
  it('has two quests in every country, and nobody at home ever hears of them', () => {
    const all = Object.values(COUNTRY).flat();
    expect(new Set(all).size).toBe(14);
    expect(all.sort()).toEqual(Object.keys(HOST_QUESTS).sort());
    for (const id of all) { expect(questDef(id).weeks).toBe(1); expect(questDef(id).party[1]).toBeLessThanOrEqual(3); expect(questDef(id).success).not.toBe(questDef(id).failure); }
    for (let g = newGame({ seed: 5, name: 'B', colours: YOURS }); g.house.season < 4; g = nextWeek(g)) { expect(g.quests.offers.some((o) => isFarOff(o.questId))).toBe(false); expect(farOffers(g)).toEqual([]); }
    expect(farOffers(fit)).toHaveLength(2);
  });
  it('changes nothing until the week ends, and lets nobody do two things', () => {
    let g = must(doWith(fit, a, { what: 'quest', id: first!.id }));
    expect(doingNow(g, a)).toEqual({ what: 'quest', id: first!.id });
    expect(g.house).toEqual(fit.house);
    g = must(doWith(g, a, { what: 'drill' }));
    expect(g.stages.trip!.week).toBeUndefined();
    expect(drilling(g)).toEqual([a]);
    g = must(doWith(g, a, { what: 'quest', id: second!.id }));
    expect(drilling(g)).toEqual([]);
    expect(saved(g).stages.trip!.week).toEqual(g.stages.trip!.week);
    expect(doWith(g, 'nobody', { what: 'drill' }).ok).toBe(false);
  });
  it('brings them back to camp for the stage, hurt or not, and the host has heard', () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed < 40 && seen.size < 2; seed++) {
      const start = { ...fit, quests: { ...fit.quests, seed } }, g = must(doWith(start, a, { what: 'quest', id: first!.id })), next = nextWeek(g), plain = nextWeek(start), back = next.quests.news.find((n) => n.kind === 'returned')!;
      if (back.kind !== 'returned') throw new Error('nobody came back');
      seen.add(back.success);
      const host = stageNow(next)!.host!, feel = (x: Game): number => x.neighbours.neighbours.find((n) => n.house === host)!.feeling;
      expect(Math.sign(feel(next) - feel(plain))).toBe(Math.abs(feel(plain)) >= 5 ? Math.sign(feel(next) - feel(plain)) : back.success ? 1 : -1);
      expect(whereabouts(next.house, a)).toMatchObject({ at: 'busy', errand: { id: stageNow(next)!.id } });
      expect((next.house.hurt[a] ?? 0) > turnOf(next.house)).toBe(!back.success);
      expect(partyNow(next).map((k) => k.id)).toEqual(two);
    }
    expect(seen.size).toBe(2);
  });
  it('tells whoever watches the locals what the host is sending, and leaves the evening free', () => {
    const w = toScout(fit)[0]!, g = must(doWith(fit, b, { what: 'scout', event: w.event.id })), next = nextWeek(g);
    expect(next.stages.trip!.scouted).toMatchObject({ what: 'watched', event: w.event.id });
    expect(scoutText(next)).toBeTruthy();
    expect(campOpen(next)).toBe(true);
    // They have the week for nothing else.
    expect(next.legs.tiredness[b] ?? 0).toBe(g.legs.tiredness[b] ?? 0);
  });
});

describe('sending home for more', () => {
  it('brings whoever is free over by road, until the first event starts', () => {
    const stage = nextWeek(there), free = couldCome(stage), k = free[0]!, came = must(sendFor(stage, [k.id], 'x'));
    expect(free.map((o) => o.id)).toEqual(atHome(stage.house).map((o) => o.id));
    expect(partyNow(came).map((o) => o.id)).toContain(k.id);
    expect(whereabouts(came.house, k.id).at).toBe('busy');
    expect(came.legs.tiredness[k.id] ?? 0).toBe(tireBy(stage.legs.tiredness[k.id], tiringRoad(howFar(stage, stageNow(stage)!))));
    expect(sendFor(stage, two, 'x').ok).toBe(false);
    expect(couldCome(sitOut(stage))).toEqual([]);
    expect(couldCome(goThere(over.house.week === stage.house.week ? over : weeks(over, (g) => !!stageNow(g) && g.house.week > over.house.week)))).toEqual([]);
  });
});

describe('while they are away', () => {
  it('keeps whoever is looking for work waiting at the gate until you are back', () => {
    const last = { ...there, hiring: { ...there.hiring, candidates: there.hiring.candidates.map((c) => ({ ...c, weeksLeft: 1 })) } }, next = nextWeek(last);
    expect(last.hiring.candidates.length).toBeGreaterThan(0);
    expect(next.hiring.candidates.map((c) => c.recruit.id)).toEqual(expect.arrayContaining(last.hiring.candidates.map((c) => c.recruit.id)));
    expect(next.hiring.candidates.filter((c) => last.hiring.candidates.some((o) => o.recruit.id === c.recruit.id)).every((c) => c.weeksLeft === 1)).toBe(true);
  });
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
