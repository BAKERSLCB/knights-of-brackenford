// The ground a stage is ridden on, and whatever else is odd about the host's place: what each does, who is told, and who takes notice.
import { describe, expect, it } from 'vitest';
import { CHECKS, choicesFor, enterCompetition, gameFrom, isOver, isThere, leaveThemToIt, newGame, nextUp, nextWeek, rivalsOf, saveOf, setOff, stablingFor, stageNow, tourOf, whyNot, type Game } from '../../src/knights/game';
import { theyArrive } from '../../src/knights/game/road';
import { atHome } from '../../src/knights/house';
import { choose } from '../../src/knights/houses/gear';
import { edgeOf, OLD_SET } from '../../src/knights/armoury';
import { STYLE_IDS } from '../../src/knights/rivals';
import { blindDay, isFinal } from '../../src/knights/tourney/tent';
import { groundEffects, placeOf, sunEffects } from '../../src/knights/tourney/ground';
import { enter, GROUND_IDS, GROUNDS, groundOf, groundOn, placeNotes, PLACE_NUMBERS, QUIRKS, rideOut, rivalHouses, settle, suitsGround, tourCalendar, underfoot, type Competition, type GroundId, type Offer, type QuirkId } from '../../src/knights/tourney';
import { groundWords } from '../../src/knights/ui/ground';
import { ALL_KITS } from './gearBots';
import { worthOn } from './groundBots';
import { goThere, readyFor } from './onTour';
import { flat, RICH, seeds, team } from './tourneyBots';

const YOURS = 'lastlight-teal';
const json = <X>(v: X): X => JSON.parse(JSON.stringify(v)) as X;
const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: YOURS });
const atStage = (seed = 7): Game => { let g = start(seed); while (!stageNow(g)) g = nextWeek(g); return g; };
/** This week's stage, with this ground and this oddity about the place. */
const held = (g: Game, { ground, quirk }: { ground?: GroundId; quirk?: QuirkId }): Game => { const { id } = stageNow(g)!; return { ...g, competitions: { ...g.competitions, calendar: g.competitions.calendar.map((o) => (o.stage?.id === id ? { ...o, ...(ground ? { ground } : {}), stage: { id: o.stage.id, host: o.stage.host, no: o.stage.no, of: o.stage.of, ...(quirk ? { quirk } : {}) } } : o)) } }; };
const stage = (seed: number, more: Partial<Offer> = {}, quirk?: QuirkId): Offer => ({ id: 's2-w5-lists', competition: 'lists', season: 2, week: 5, seed: seed * 7919, ...more, stage: { id: 's2-w5', host: rivalHouses(seed, 1, YOURS)[0]!.house, no: 1, of: 1, ...(quirk ? { quirk } : {}) } });
function lists(seed: number, offer = stage(seed)): Competition {
  const e = enter(offer, RICH, [flat('ann', 55)], rivalHouses(seed, 1, YOURS));
  if (!e.ok) throw new Error(e.message);
  return { ...e.competition, entrants: e.competition.entrants.map((x, i) => ({ ...x, kit: ALL_KITS[(i * 97 + seed * 31) % ALL_KITS.length]! })) };
}

describe('what the ground does', () => {
  it('is nothing at all when it is firm, or an old save says nothing', () => {
    for (const kind of ['heavy', 'steady', 'fast'] as const) { expect(groundOn('firm', { kind })).toEqual({ dodge: 0, tire: 1 }); expect(groundEffects({}, { kit: { horse: { kind } } })).toEqual([]); }
    expect(groundOf({})).toBe('firm'); expect(groundOf({ ground: 'custard' as GroundId })).toBe('firm'); expect(groundEffects({ ground: 'mud' }, {})).toEqual([]);
  });
  it('does what each one says', () => {
    expect(groundOn('fast', { kind: 'fast' }).dodge).toBeGreaterThan(0); expect(groundOn('fast', { kind: 'heavy' })).toEqual({ dodge: 0, tire: 2 });
    for (const step of [0, 1, 2] as const) for (const g of ['soft', 'mud'] as const) expect(groundOn(g, { kind: 'fast', step }).dodge).toBeLessThan(0);
    expect(groundOn('soft', { kind: 'fast' }).tire).toBe(1); expect(groundOn('mud', { kind: 'fast' }).tire).toBe(2);
    for (const g of GROUND_IDS) expect(groundOn(g, { kind: 'steady' })).toEqual({ dodge: 0, tire: 1 });
    // Everybody it touches has something to say about it.
    for (const ground of GROUND_IDS) for (const kind of ['heavy', 'steady', 'fast'] as const) for (const e of groundEffects({ ground }, { kit: { horse: { kind } } })) expect(e.line).toContain('{name}');
  });
  it.each(['fast', 'soft', 'mud'] as const)('makes the right horse worth 2 to 4 in a hundred, and never more than 6: %s', (ground) => {
    const [good] = GROUNDS[ground].good, [bad] = GROUNDS[ground].bad, right = worthOn(ground, good!, 5000), wrong = worthOn(ground, bad!, 5000), face = worthOn(ground, good!, 5000, bad);
    expect(right.won - wrong.won).toBeGreaterThan(1.4); expect(right.won - wrong.won).toBeLessThan(4.6);
    for (const x of [right, wrong, face]) expect(Math.abs(x.more)).toBeLessThan(6);
  }, 60_000);
  it('is counted in the guess rivals and the squire go by', () => {
    const on = (horse: 'fast' | 'heavy') => ({ ...OLD_SET, horse: { kind: horse } });
    expect(edgeOf(on('fast'), OLD_SET, 'fast')).toBeGreaterThan(edgeOf(on('fast'), OLD_SET)); expect(edgeOf(on('fast'), OLD_SET, 'mud')).toBeLessThan(edgeOf(on('fast'), OLD_SET));
  });
});

describe('an old save', () => {
  // Ridden on main before there was any ground, and written down. Written again from the same rides when a right call was made worth more.
  const WAS = ['9-3l 0-5r 2-3r 1-9r 2-10r 6-4l 2-8r', '4-6r 3-6r 4-10r 8-6l 6-4l 4-6r 2-5r', '2-8r 3-8r 8-4l 4-3l 8-4l 5-7r 3-4r', '5-4l 8-5l 5-0l 9-3l 8-0l 6-7r 6-3l'];
  const told = (c: ReturnType<typeof lists>): string => c.bouts.map((b) => `${b.score.left}-${b.score.right}${b.winner === b.left ? 'l' : 'r'}`).join(' ');
  it('rides its jousts exactly as it would have', () => { expect(seeds(4).map((s) => told(rideOut(json(lists(s)))))).toEqual(WAS); });
  it('opens with a calendar that says nothing of the ground, and carries on', () => {
    const g = goThere(atStage()), { sections } = json(saveOf({ ...g, competitions: { ...g.competitions, calendar: g.competitions.calendar.map(({ ground: _, stage: s, ...o }) => ({ ...o, ...(s ? { stage: (({ quirk: __, ...rest }) => rest)(s) } : {}) })) } })) as ReturnType<typeof saveOf>;
    for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
    let old = gameFrom(sections)!;
    expect(groundWords(old, stageNow(old)!)).toBe('Firm ground');
    for (let i = 0; i < 12; i++) old = nextWeek(old);
    expect(old.house.season).toBe(2); expect(old.competitions.calendar.some((o) => o.ground)).toBe(true);
  });
  it('keeps the ground in a new one', () => { const g = held(atStage(), { ground: 'mud', quirk: 'rough' }), { sections } = json(saveOf(g)) as ReturnType<typeof saveOf>; expect(gameFrom(sections)!.competitions.calendar).toEqual(g.competitions.calendar); });
});

describe('whose ground is whose', () => {
  const years = seeds(40).map((seed) => { const rivals = rivalHouses(seed, 1, YOURS); return { seed, rivals, at: (season: number, style: string, copiedGround?: GroundId) => { const { house } = rivals.find((r) => r.style === style)!; return tourCalendar(seed, season, { yours: YOURS, rivals, ...(copiedGround ? { copiedGround } : {}) }).filter((o) => o.stage?.host === house); } }; });
  const grounds = (offers: readonly Offer[]): GroundId[] => [...new Set(offers.map(groundOf))];
  it('is the same for every event of a stage, and the same every year for most of them', () => {
    for (const { at } of years.slice(0, 10)) for (const [style, ground] of [['soup', 'firm'], ['cows', 'mud'], ['noon', 'firm'], ['bills', 'fast'], ['blunt', 'fast']] as const) for (const season of [2, 3]) expect(grounds(at(season, style)), style).toEqual([ground]);
  });
  it('is whatever yours was, for whoever copies you', () => { for (const g of GROUND_IDS) expect(grounds(years[0]!.at(2, 'hedge', g))).toEqual([g]); expect(grounds(years[0]!.at(2, 'hedge'))).toEqual(['firm']); });
  it('is anything at all where nobody will say, and different from year to year', () => {
    const all = years.flatMap(({ at }) => [2, 3, 4].map((s) => grounds(at(s, 'moon')))); for (const one of all) expect(one).toHaveLength(1);
    for (const g of GROUND_IDS) expect(all.filter(([x]) => x === g).length).toBeGreaterThan(all.length / 8);
    expect(placeOf('moon', { seed: 3, season: 2, host: 'emerald' })).toEqual(placeOf('moon', { seed: 3, season: 2, host: 'emerald' }));
  });
  it('is firm at the Grand Tourney', () => { for (const { seed, rivals } of years.slice(0, 5)) for (const o of tourCalendar(seed, 2, { yours: YOURS, rivals }).filter((x) => x.stage && !x.stage.host)) expect(groundOf(o)).toBe('firm'); });
});

describe('who is told', () => {
  it('says it everywhere, but for a host who won’t, until you are there', () => {
    for (const ground of GROUND_IDS) {
      const o = stage(1, { ground }), secret = stage(1, { ground }, 'untold');
      expect(placeNotes(o, false)).toEqual([{ name: GROUNDS[ground].name, rule: GROUNDS[ground].rule }]); expect(placeNotes(secret, true)[0]!.name).toBe(GROUNDS[ground].name);
      // The same words whatever it is, so nothing gives it away.
      for (const event of [undefined, 'joust'] as const) expect(placeNotes(secret, false, event)).toEqual([{ name: QUIRKS.untold.name, rule: QUIRKS.untold.rule }]);
    }
  });
  it('counts as there once the road is behind you, and not from home', () => {
    const g = held(atStage(), { ground: 'mud', quirk: 'untold' }), stop = stageNow(g)!, home = setOff(g, 'home', []);
    expect(isThere(g, stop)).toBe(false); expect(groundWords(g, stop)).toBe('Ground unknown');
    if (!home.ok) throw new Error(home.message);
    expect(groundWords(home.game, stop)).toBe('Ground unknown'); expect(groundWords(goThere(g), stop)).toBe('Deep mud');
  });
  it('says nothing of the ground to a melee, a castle or an archer', () => {
    for (const ground of GROUND_IDS) expect(placeNotes(stage(1, { ground }), true, 'other')).toEqual([]);
    expect(placeNotes(stage(1, { ground: 'fast' }, 'rough'), true, 'other').map((n) => n.name)).toEqual([QUIRKS.rough.name]);
    const fight = (ground?: GroundId) => { const { id: _, ...o } = stage(3, { competition: 'melee', ...(ground ? { ground } : {}) }), e = enter({ id: 'x', ...o }, RICH, team('melee', 4, 50), rivalHouses(3, 1, YOURS)); if (!e.ok) throw new Error(e.message); return settle(rideOut(e.competition)); };
    expect(fight('mud')).toEqual(fight());
  });
  it('tells you beside each horse, for a joust', () => {
    const g = goThere(held(atStage(), { ground: 'mud' })), id = g.house.knights[0]!.id, joust = stageNow(g)!.events.find((o) => o.competition === 'lists')!;
    for (const c of choicesFor(g, joust, [id], {}, id, 'horse')) { const does = suitsGround('mud', c.kind), said = c.notes.filter((n) => n.text.endsWith('deep mud')); expect(said.map((n) => n.tone)).toEqual(does ? [does] : []); }
    expect(choicesFor(g, joust, [id], {}, id, 'horse').length).toBeGreaterThan(0);
  });
});

describe('the rest of the place', () => {
  it('has the sun in everybody’s eyes for the final and nothing before it', () => {
    let c = lists(2, stage(2, {}, 'sun')), finals = 0;
    expect(isFinal(c)).toBe(false); expect(blindDay(c)).toBe(false); expect(underfoot(c.offer, false)).toBeUndefined();
    c = rideOut(c); expect(c.bouts).toHaveLength(7);
    for (let n = 0; n < 7; n++) if (isFinal({ ...c, bouts: c.bouts.slice(0, n) })) { finals++; expect(n).toBe(6); expect(blindDay({ ...c, bouts: c.bouts.slice(0, n) })).toBe(true); }
    expect(finals).toBe(1); expect(sunEffects(stage(1), true)).toEqual([]); expect(underfoot(c.offer, true)).toBe('sun');
  });
  it('makes about one hurt in four last a week longer where the crowd is rough, and never touches the rest', () => {
    let hurts = 0, longer = 0;
    for (const seed of seeds(900)) {
      const calm = settle(rideOut(lists(seed))), rough = settle(rideOut(lists(seed, stage(seed, {}, 'rough'))));
      calm.hurts.forEach((h, i) => { const more = rough.hurts[i]!.weeks - h.weeks; expect([0, PLACE_NUMBERS.rough.weeks]).toContain(more); hurts++; longer += more ? 1 : 0; });
    }
    expect(hurts).toBeGreaterThan(80); expect(longer / hurts).toBeGreaterThan(0.12); expect(longer / hurts).toBeLessThan(0.4);
  }, 60_000);
  it('charges for every horse you bring, the spare as well, says so first, and never stops anybody going', () => {
    const g = held(atStage(), { quirk: 'stabling' }), stop = stageNow(g)!, go = atHome(g.house).slice(0, 2).map((k) => k.id), bill = stablingFor(g, stop, ['horse', 'joust'], go);
    expect(bill).toBe(3 * PLACE_NUMBERS.stabling); expect(stablingFor(g, stop, ['joust'], go)).toBe(2 * PLACE_NUMBERS.stabling);
    const paid = (from: Game): number => { const on = setOff(from, 'wagon', ['horse', 'joust'], go); if (!on.ok) throw new Error(on.message); return on.game.house.crowns; };
    expect(paid(held(atStage(), {})) - paid(g)).toBe(bill);
    expect(paid({ ...g, house: { ...g.house, crowns: 5 } })).toBe(0); expect(stablingFor(g, stageNow(held(g, {}))!, ['horse'], go)).toBe(0);
  });
  it('charges the others too, as far as their purse goes, and never the host', () => {
    const plain = theyArrive(held(atStage(), {})), g = theyArrive(held(atStage(), { quirk: 'stabling' })), { host } = stageNow(g)!;
    for (const h of rivalsOf(g)) expect(plain.houses.books[h.house]!.purse - g.houses.books[h.house]!.purse).toBe(h.house === host ? 0 : Math.min(plain.houses.books[h.house]!.purse, h.riders.length * PLACE_NUMBERS.stabling));
  });
});

describe('the rival houses', () => {
  it('pick a horse for the ground when they have one, and never for a ground nobody has told them', () => {
    let good = { firm: 0, mud: 0 }, all = 0;
    const g = nextWeek(start(5));
    for (const h of rivalsOf(g)) {
      const gear = g.houses.books[h.house]!.gear, horse = (ground: GroundId): string[] => { const a = choose(gear, h, 'glory', 5, 6, ground); return h.riders.map((r) => a.things.find((t) => t.id === a.wearing[r.id]?.horse)?.kind ?? OLD_SET.horse.kind); };
      good.firm += horse('firm').filter((k) => k === 'fast').length; good.mud += horse('mud').filter((k) => k === 'fast').length; all += h.riders.length;
    }
    expect(all).toBeGreaterThan(0); expect(good.mud).toBeLessThanOrEqual(good.firm);
    // Next week's stage is somebody who won't say: whatever it really is, they do the same.
    const before = atStage(9), wait = (ground: GroundId, quirk?: QuirkId): string => {
      const next = tourOf(before).find((s) => s.week > before.house.week)!; let x: Game = { ...before, competitions: { ...before.competitions, calendar: before.competitions.calendar.map((o) => (o.stage?.id === next.id ? { ...o, ground, stage: { ...o.stage, ...(quirk ? { quirk } : {}) } } : o)) } };
      while (x.house.week < next.week) x = nextWeek(x);
      return JSON.stringify(rivalsOf(x).map((h) => x.houses.books[h.house]!.gear.armoury.wearing));
    };
    expect(wait('mud', 'untold')).toBe(wait('fast', 'untold'));
  });
  it('covers every sort of host', () => { for (const s of STYLE_IDS) expect(GROUND_IDS).toContain(placeOf(s, { seed: 1, season: 2, host: 'emerald' }).ground ?? 'firm'); });
});

describe('your odds', () => {
  it('are for the ground you are about to ride on, all the way through the page', () => {
    const g = readyFor(held(atStage(), { ground: 'mud' }), 'lists'), joust = nextUp(g)!, on = enterCompetition(g, joust.id, [g.house.knights.find((k) => !whyNot(g, joust, k.id))!.id]);
    if (!on.ok) throw new Error(on.message);
    let x = on.game; expect(x.competitions.running!.offer.ground).toBe('mud');
    while (!isOver(x.competitions.running!)) x = leaveThemToIt(x);
    expect(x.competitions.running!.bouts).toHaveLength(7);
  });
});
