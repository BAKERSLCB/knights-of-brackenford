// tests/knights/growing.test.ts — village children who grow up, and the hard winters that somebody might not see the end of.
import { describe, expect, it } from 'vitest';
import { GROWING, FAMILIES, FAMILY_IDS, type FamilyId } from '../../src/knights/families';
import { HARD, isWinter } from '../../src/knights/estate';
import {
  ageOfSoul, answerAtCourt, atRisk, buyGrain, CHECKS, gameFrom, goneFrom, grewUpAs, halfBread, hardYear, harvestNow, larder, mouthsIn, newGame, nextToAsk, nextWeek, pageIdOf, raisedHere, saveOf, sceneAt, sendHome, soulId, soulsOf,
  undone, waitingAtCourt, whereIs, whyNotHalf, type Game,
} from '../../src/knights/game';
import { turnOf, weekFor } from '../../src/knights/house';
import type { PlotId } from '../../src/knights/land';
import { reminderFor } from '../../src/knights/ui/reminder';
import { resultsFor } from '../../src/knights/ui/results';
import { signedForGood } from './forGood';
import { PLANS, play } from './gameBots';

const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 9000, renown: 100, owed: 0 } });
const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }));
const until = (g: Game, stop: (g: Game) => boolean, each: (g: Game) => Game = rich): Game => { for (let i = 0; i < 400 && !stop(g); i++) g = each(nextWeek(g)); expect(stop(g)).toBe(true); return g; };
const house = (g: Game, homes: Partial<Record<FamilyId, PlotId | null>>): Game => ({ ...g, court: { ...g.court, waiting: [] }, families: { ...g.families, gone: [], here: [...g.families.here.filter((s) => s.id === 'hobb'), ...(Object.entries(homes) as [FamilyId, PlotId | null][]).map(([id, plot]) => ({ id, plot, since: turnOf(g.house) }))] } });
const at8 = until(rich(start()), (g) => g.house.week === 8), tulls = house(at8, { tull: 'crooked' }), TAM = soulId('tull', 2);
const saved = (g: Game): Game => { const { sections } = JSON.parse(JSON.stringify(saveOf(g))) as ReturnType<typeof saveOf>; for (const [name, v] of Object.entries(sections)) expect(CHECKS[name]!(v), name).toBeNull(); return gameFrom(sections)!; };
const named = (g: Game, name: string): ReturnType<typeof soulsOf>[number] | undefined => soulsOf(g, 'tull').find((s) => s.soul.name === name);
const told = (g: Game, text: string): boolean => g.house.lastWeek!.lines.some((l) => l.text.includes(text));
/** Fed, and nobody thinking of leaving. */
const fed = (g: Game): Game => { const r = rich(g); return { ...r, estate: { ...r.estate, store: 500, warned: {} } }; };

describe('a child', () => {
  it('is somebody small with an age, and nobody else is', () => { for (const id of FAMILY_IDS) for (const s of FAMILIES[id].souls) expect(s.grows !== undefined, s.name).toBe(s.look.kid === true); });
  it('is a year older each season, and says so', () => {
    expect(ageOfSoul(tulls, 'tull', 2)).toBe(13); expect(named(tulls, 'Tam Tull')!.soul.job).toMatch(/^Thirteen\. Follows/);
    const next = until(tulls, (g) => g.house.season === 2, fed); expect(ageOfSoul(next, 'tull', 2)).toBe(14); expect(named(next, 'Little Will')!.soul.job).toMatch(/^Six\./);
    expect(ageOfSoul(next, 'tull', 0)).toBeNull();
  });
  it('asks to be a page at fourteen or fifteen, under their own name, and their family minds what you say', () => {
    const g = until(tulls, (o) => o.pages.asking !== null && grewUpAs(o.pages.asking.id) !== null, fed), kid = g.pages.asking!, visit = waitingAtCourt(g).find((v) => v.who === 'page')!;
    expect(kid.title).toBe('Tam Tull'); expect(kid.id).toBe(pageIdOf(TAM)); expect([GROWING.page, GROWING.grown - 1]).toContain(kid.age); expect(kid.look.face!.hairColour).toBe('brown');
    const { answers } = sceneAt(g, visit), yes = answers[0]!, no = answers[answers.length - 1]!; expect(yes.marks![0]).toEqual({ who: ['tull'], did: 'granted' }); expect(no.marks![0]).toEqual({ who: ['tull'], did: 'refused' });
    const mouths = mouthsIn(g), took = answerAtCourt(g, visit, 0), sent = answerAtCourt(g, visit, answers.length - 1); if (!took.ok || !sent.ok) throw new Error('no answer');
    // Taken: gone from the lane, and eating in the keep instead.
    expect(whereIs(took.game, TAM)).toBe('page'); expect(named(took.game, 'Tam Tull')).toBeUndefined(); expect(mouthsIn(took.game)).toBe(mouths); expect(goneFrom(took.game, 'tull')).toEqual(['Tam Tull is a page in your keep.']);
    // Turned down: a pair of hands on the farm, and he never asks again.
    const hand = named(sent.game, 'Tam Tull')!; expect(hand.kid).toBe(false); expect(hand.soul.look.kid).toBeUndefined(); expect(harvestNow(sent.game).hands).toBeGreaterThan(harvestNow(g).hands); expect(nextToAsk(sent.game)).toBeNull();
    expect(named(sendHome(took.game, kid.id), 'Tam Tull')!.kid).toBe(false);
    saved(took.game); saved(sent.game);
    // And in the end he rides, and you can say where he grew up.
    const rides = until(took.game, (o) => raisedHere(o, kid.id) !== undefined, fed);
    expect(whereIs(rides, TAM)).toBe('rides'); expect(rides.house.knights.find((k) => k.id === kid.id)!.title).toBe('Tam Tull'); expect(grewUpAs(kid.id)!.family).toBe('tull'); expect(told(rides, 'Tam Tull is sixteen')).toBe(true); saved(rides);
  });
  it('who never gets to ask is grown at sixteen all the same', () => {
    const g = until({ ...tulls, souls: { ...tulls.souls, met: { tull: -1 as number } } }, (o) => o.house.season === 2, fed);
    expect(named({ ...g, souls: { ...g.souls, met: { tull: -1 as number }, from: -1 } }, 'Tam Tull')!.kid).toBe(false);
  });
  it('starts growing the day an older save is opened, not before', () => {
    const { sections } = JSON.parse(JSON.stringify(saveOf(until(tulls, (g) => g.house.season === 3, fed)))) as ReturnType<typeof saveOf>; delete (sections as Record<string, unknown>).souls;
    const g = gameFrom(sections)!; expect(g.souls.from).toBe(3); expect(ageOfSoul(g, 'tull', 2)).toBe(13);
  });
});

/** The week before Hobb goes quiet, in the first season from the third on that will fail, for this seed. */
function hard(seed: number): Game | null {
  let g = rich(start(seed));
  for (; g.house.season < 9; g = fed(nextWeek(g))) if (hardYear(g)) return g;
  return null;
}
const seeds = [1, 2, 3, 4], found = seeds.map(hard), one = found.find((g): g is Game => g !== null)!;

describe('a hard winter', () => {
  it('is foretold while grain is cheap, never before season three, and the Land page counts on it', () => {
    expect(one).toBeDefined(); expect(one.house.season).toBeGreaterThanOrEqual(HARD.from); expect(one.house.week).toBe(weekFor(one.house, HARD.told)); expect(told(one, 'has stopped complaining')).toBe(true);
    expect(larder(one).coming).toBe(harvestNow(one, 'ruined').sacks); expect(harvestNow(one, 'ruined').sacks).toBeLessThan(harvestNow(one, 'wet').sacks / 2);
  });
  const winter = (year = one): Game => { const g = until(house(year, { tull: 'crooked', cole: null, sallow: null }), (o) => isWinter(o.house), rich); expect(g.estate.harvest!.weather).toBe('ruined'); return { ...g, estate: { ...g.estate, store: 0 } }; };
  const empty = (g: Game): Game => { const n = nextWeek(g); return { ...n, estate: { ...n.estate, store: 0 } }; };
  it('sends a returning player to save a starving villager before the stage', () => {
    const warned = empty(winter(found[seeds.indexOf(2)]!));
    const back = (g: Game) => reminderFor(g, 1, 86_400_001);
    expect(back(warned)).toMatchObject({ care: 'Gran Cole is starving.', next: { screen: 'land' } });
    const half = halfBread(warned);
    if (!half.ok) throw new Error('no bread');
    expect(back(half.game)?.next.screen).toBe('stage');
  });
  it('leaves the sports pigeon out of the paper when a villager dies', () => {
    const warned = empty(winter(found[seeds.indexOf(2)]!)), after = empty(warned);
    expect(told(after, 'Gran Cole died')).toBe(true);
    expect(resultsFor(after)).toBeNull();
  });
  it('takes nobody who wasn’t named the week before, one at most, and never a child', () => {
    const g = winter(); expect(atRisk(g)).toBeNull();
    const warned = empty(g); expect(warned.souls.lost).toEqual([]); expect(atRisk(warned)?.name).toBe('Gran Cole'); expect(told(warned, 'Gran Cole has been giving')).toBe(true); expect(undone(warned).some((u) => u.what === 'Gran Cole is starving' && u.screen === 'land')).toBe(true); saved(warned);
    const after = empty(warned); expect(after.souls.lost.map((l) => l.id)).toEqual(['cole:2']); expect(told(after, 'Gran Cole died')).toBe(true); expect(soulsOf(after, 'cole')).toHaveLength(4); expect(goneFrom(after, 'cole')[0]).toContain('hard winter'); saved(after);
    const spring = until(after, (o) => o.house.season > g.house.season, (o) => ({ ...o, estate: { ...o.estate, store: 0 } })); expect(spring.souls.lost).toHaveLength(1);
  });
  it('can always be got through: with grain, or with half bread and no crowns at all', () => {
    const warned = empty(winter()), bought = buyGrain(rich(warned), larder(warned).short), poor = { ...warned, house: { ...warned.house, crowns: 0 } }, half = halfBread(poor);
    if (!bought.ok || !half.ok) throw new Error('no way out');
    for (const g of [bought.game, half.game]) { expect(atRisk(g)).toBeNull(); expect(nextWeek(g).souls.lost).toEqual([]); }
    expect(whyNotHalf(half.game)).not.toBeNull(); expect(half.game.house.knights.every((k, i) => k.loyalty.now < poor.house.knights[i]!.loyalty.now || k.loyalty.now === 0)).toBe(true); saved(half.game);
    expect(until(half.game, (o) => o.house.season > poor.house.season, (o) => ({ ...o, estate: { ...o.estate, store: 0 } })).souls.lost).toEqual([]);
  });
  it('is the only kind anybody dies in: an empty barn after an ordinary harvest is hunger, and no more', () => {
    const g = house(until(rich(start(3)), (o) => isWinter(o.house), fed), { cole: null }); let n: Game = { ...g, estate: { ...g.estate, store: 0 } };
    while (n.house.season === g.house.season) n = empty(n);
    expect(n.souls.lost).toEqual([]); expect(whyNotHalf(g)).not.toBeNull();
  });
  it('has a list of people who are grown, live with others, and don’t speak for their family', () => {
    for (const id of HARD.frail) { const [family, n] = id.split(':') as [FamilyId, string], f = FAMILIES[family], s = f.souls[Number(n)]!; expect(s.grows, id).toBeUndefined(); expect(f.souls.length, id).toBeGreaterThan(1); expect(f.head, id).not.toBe(s.name); }
  });
});

it('a sensible house of eight seasons loses nobody, and has raised somebody off its own land', () => {
  const games = [12, 13, 14, 15].map((s) => play(s, 8, PLANS.sensible).game);
  expect(games.flatMap((g) => g.souls.lost)).toEqual([]);
  expect(games.flatMap((g) => g.pages.raised).some((r) => grewUpAs(r.id))).toBe(true);
}, 180_000);
