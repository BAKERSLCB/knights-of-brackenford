// Raids and uprisings: when they come, that nobody is ever surprised by either and nobody dies, who stands and who stays indoors, what is
// left afterwards, and that it is all saved.
import { describe, expect, it } from 'vitest';
import { GATE_ALT, gateFilm, RAID_ALT, raidFilm, type GateMood, type RaidMood } from '../../src/art/knights/trouble';
import {
  answerAtCourt, asSeen, atTheGate, barrelCosts, bestParty, cantPay, CHECKS, concernThisWeek, couldTalk, duesAt, faceThem, gameFrom, harvestNow, hireWatch, lootAt, moodOf, newGame, nextWeek, raidPrice, payers, payRaiders, planFor, raidComing, raidStory, raidToday,
  raidWeek, rebuildPlot, ruinOn, saveOf, SCREENS, setOffWith, sidesFor, soreNow, stageNow, standBarrel, strikeLeft, toRebuild, troubleIn, undone, unrestNow, uprisingStory, waitingAtCourt, whyNoBarrel, type Game,
} from '../../src/knights/game';
import { FAMILIES, FAMILY_IDS, type FamilyId } from '../../src/knights/families';
import { hearOfRaid } from '../../src/knights/game/raids';
import { atHome, turnOf } from '../../src/knights/house';
import { PLOT_NAMES, type PlotId } from '../../src/knights/land';
import { LOOT_IDS, RAID_WORDS, RAIDS, UNREST, UNREST_WORDS, type Raid, type TroubleState } from '../../src/knights/trouble';
import { comfortProblems } from '../../src/knights/ui/rules';
import { TROUBLE_CSS } from '../../src/knights/ui/trouble';
import { signedForGood } from './forGood';
import { survey } from './troubleBots';

const YOURS = 'lastlight-teal';
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const start = (seed = 7): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: YOURS }));
const until = (g: Game, stop: (g: Game) => boolean): Game => { for (let i = 0; i < 80 && !stop(g); i++) g = nextWeek(g); return g; };
const troubled = (g: Game, by: Partial<TroubleState>): Game => ({ ...g, trouble: { ...g.trouble, ...by } });
/** These families live here, on whatever land there is, and are owed or owe this much feeling. */
function living(g: Game, homes: Readonly<Partial<Record<FamilyId, PlotId>>>, felt = 0, dues: Game['estate']['dues'] = 'fair'): Game {
  const plots = { ...g.house.land.plots };
  for (const p of Object.values(homes)) plots[p] = { owner: 'you', since: 1, why: 'quest' };
  const turn = turnOf(g.house), here = Object.entries(homes).map(([id, plot]) => ({ id: id as FamilyId, since: 1, plot, settled: Math.max(1, turn - 24) }));
  return { ...g, house: { ...g.house, crowns: 900, renown: 100, owed: 0, land: { ...g.house.land, plots } }, families: { ...g.families, here, gone: [] }, estate: { ...g.estate, felt, dues }, memory: { ...g.memory, facts: g.memory.facts.filter((f) => !f.to.people.some((p) => (FAMILY_IDS as readonly string[]).includes(p))) } };
}
const HOMES = { tull: 'rows', vane: 'crooked', sallow: 'damp', crabb: 'tilt', pike: 'nettle' } as const;
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
/** The second season, in a week with somebody else's stage, before anybody has set off. */
const base = until(start(), (g) => g.house.season === 2), away = until(base, (g) => { const s = stageNow(g); return !!s?.host && s.host !== YOURS && g.house.week > 4; });
const raided = (plot: PlotId = 'rows', by: Partial<Raid> = {}, g = living(away, HOMES)): Game => troubled(g, { raid: { turn: turnOf(g.house), plot, by: null, size: 10, plan: 'stand', watch: false, ...by } });
const allHome = (g: Game): Game => must(setOffWith(g, 'home'));

describe('when raiders come', () => {
  it('is never in the first season, at most once in any other, and always in a week when everybody is at somebody else’s tourney', () => {
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++) {
      let g = start(seed);
      const days: { season: number; turn: number }[] = [];
      for (let i = 0; i < 48; i++, g = nextWeek(g)) {
        const { raid } = g.trouble;
        if (!raid || raid.turn !== turnOf(g.house)) continue;
        const stop = stageNow(g)!;
        expect(stop.host).not.toBe(YOURS); expect(stop.host).not.toBeNull(); expect(g.house.season).toBeGreaterThanOrEqual(RAIDS.from); expect(raid.done).toBeUndefined();
        days.push({ season: g.house.season, turn: raid.turn }); seen++;
      }
      expect(new Set(days.map((d) => d.season)).size).toBe(days.length);
    }
    expect(seen).toBeGreaterThan(3);
  }, 60_000);
  it('is told two weeks before, in the news, and is on the village’s notice until it is over', () => {
    let g = until(base, (o) => raidWeek(o) === null || o.house.week === raidWeek(o)! - 2);
    for (let seed = 8; raidWeek(g) === null; seed++) g = until(start(seed), (o) => o.house.season === 2 && (raidWeek(o) === null || o.house.week === raidWeek(o)! - 2));
    const notice = (o: Game): string | null => SCREENS.find((s) => s.id === 'raid')!.notice!(o);
    expect(raidComing(g)).toBeNull(); expect(notice(g)).toBeNull();
    const told = nextWeek(g), day = nextWeek(told);
    expect(told.house.lastWeek!.lines.some((l) => l.text.includes('Raiders, next week'))).toBe(true);
    expect(notice(told)).toContain('Raiders are coming'); expect(stageNow(day)).not.toBeNull(); expect(raidToday(day)).not.toBeNull(); expect(notice(day)).toContain('this week');
    expect(raidToday(nextWeek(day))).toBeNull(); expect(nextWeek(day).trouble.raid!.done).toBeDefined();
  });
  it('is never for a plot another house has claimed, or one too new to have anything on it', () => {
    let g = until(base, (o) => raidWeek(o) !== null && o.house.week === raidWeek(o)! - 2);
    g = living(g, { tull: 'rows', pike: 'nettle' });
    const heard = (o: Game): PlotId | null => hearOfRaid(o).trouble.raid?.plot ?? null, turn = turnOf(g.house);
    const claimed = (plot: PlotId): Game => ({ ...g, claims: { ...g.claims, theirs: { house: g.houses.houses[0]!.house, why: 'back', plot, heard: turn, rides: turn + 1, ended: null } } });
    expect(heard(claimed('rows'))).toBe('nettle'); expect(heard(claimed('nettle'))).toBe('rows');
    const fresh = (plot: PlotId): Game => ({ ...g, house: { ...g.house, land: { ...g.house.land, plots: { ...g.house.land.plots, [plot]: { owner: 'you', since: turn, why: 'claim' } } } } });
    expect(heard(fresh('rows'))).toBe('nettle'); expect(heard(fresh('nettle'))).toBe('rows');
  });
  it('is instead of whatever else would have gone wrong at home', () => {
    const usual = until(living(away, HOMES), (o) => concernThisWeek(o) !== null && !!stageNow(o)?.host && stageNow(o)!.host !== YOURS), g = raided('rows', {}, usual);
    expect(concernThisWeek(g)).toBeNull();
    const off = must(setOffWith(g, 'wagon', ['joust'], bestParty(g, stageNow(g)!, 'wagon', ['joust'])));
    expect(off.stages.trip!.home).toBeUndefined();
  });
});

describe('who stands against them', () => {
  it('is whoever stays at home, so taking somebody to the tourney costs a pair of hands', () => {
    const g = raided(), raid = raidToday(g)!, all = sidesFor(g, raid), [k] = atHome(g.house), less = sidesFor(g, raid, [k!.id]);
    expect(less.total).toBe(all.total - all.ours.find((h) => h.id === k!.id)!.hands); expect(less.chance).toBeLessThan(all.chance);
  });
  it('is every family that is happy enough, and nobody who is Grumbling or worse', () => {
    const glad = raided(), cross = raided('rows', {}, living(away, HOMES, -24, 'heavy')), hands = (g: Game): number[] => sidesFor(g, raidToday(g)!).ours.filter((h) => h.kind === 'family').map((h) => h.hands);
    expect(hands(glad).every((n) => n > 0)).toBe(true); expect(hands(cross).every((n) => n === 0)).toBe(true); expect(hands(cross)).toHaveLength(5);
    for (const h of sidesFor(cross, raidToday(cross)!).ours) if (h.kind === 'family') expect(h.note).toMatch(/indoors/);
  });
  it('is one or two more with the Vanes, and four more with a watch', () => {
    const g = raided(), of = (o: Game): number => sidesFor(o, raidToday(o)!).total, watch = must(hireWatch(g));
    expect(sidesFor(g, raidToday(g)!).ours.find((h) => h.id === 'vane')!.note).toBe(RAID_WORDS.vanes);
    expect(of(watch) - of(g)).toBe(RAIDS.watch); expect(watch.house.crowns).toBeLessThan(g.house.crowns); expect(hireWatch(watch).ok).toBe(false);
  });
});

describe('how it goes', () => {
  /** The same raid with other dice, until it goes this way. */
  const going = (good: boolean, plot: PlotId = 'rows', by: Partial<Raid> = {}, g0 = living(away, HOMES)): { before: Game; after: Game } => {
    for (let seed = 1; seed < 200; seed++) { const before = raided(plot, by, { ...g0, house: { ...g0.house, seed } }), after = allHome(before); if (after.trouble.raid!.done!.good === good) return { before, after }; }
    throw new Error('never');
  };
  it('does what the page said if you see them off, and everybody who came is glad', () => {
    const { before, after } = going(true);
    expect(after.trouble.ruins).toEqual({}); expect(after.trouble.raid!.done).toMatchObject({ how: 'stand', crowns: RAIDS.won.crowns, renown: RAIDS.won.renown });
    for (const id of ['tull', 'vane'] as const) expect(moodOf(after, id).now).toBeGreaterThan(moodOf(before, id).now);
    expect(raidStory(after, after.trouble.raid!).join(' ')).not.toMatch(/[{}]|undefined/); saved(after);
  });
  it('finds out whose they were only by beating them, and is paid not to say', () => {
    const [n] = away.neighbours.neighbours, won = going(true, 'rows', { by: n!.house }).after, lost = going(false, 'rows', { by: n!.house, size: 40 }).after;
    expect(won.trouble.raid!.done!.crowns).toBe(RAIDS.won.crowns + RAIDS.won.hush); expect(raidStory(won, won.trouble.raid!).join(' ')).toContain('glove'); expect(raidStory(lost, lost.trouble.raid!).join(' ')).not.toContain('glove');
  });
  it('burns the crop if they get to it: no harvest there this year and no dues, until it is put right or the year ends', () => {
    const { before, after } = going(false, 'rows', { size: 40 });
    expect(lootAt(before, 'rows')).toBe('crop'); expect(ruinOn(after, 'rows')).toMatchObject({ loot: 'crop' });
    expect(harvestNow(after).plots).toBeLessThan(harvestNow(before).plots); expect(cantPay(after, 'tull')).toBe('ruined'); expect(payers(after)).not.toContain('tull'); expect(duesAt(after)).toBe(duesAt(before) - 5);
    expect(moodOf(after, 'tull').now).toBeLessThan(moodOf(before, 'tull').now); expect(toRebuild(after)).toEqual(['rows']); expect(troubleIn(after, 2)).toEqual({ raids: 1, uprisings: 0 });
    const right = must(rebuildPlot(after, 'rows'));
    expect(after.house.crowns - right.house.crowns).toBe(RAIDS.mends); expect(payers(right)).toContain('tull'); expect(harvestNow(right).plots).toBe(harvestNow(after).plots); expect(moodOf(right, 'tull').now).toBeGreaterThan(moodOf(after, 'tull').now); expect(rebuildPlot(right, 'rows').ok).toBe(false);
    expect(until(after, (g) => g.house.season === 3).trouble.ruins).toEqual({}); saved(after); saved(right);
  });
  it('drives animals off grazing, takes logs from timber, and takes grain once the harvest is in', () => {
    const late = until(away, (g) => g.house.week > 14 && !!stageNow(g)?.host && stageNow(g)!.host !== YOURS), g = { ...living(late, HOMES), estate: { ...late.estate, store: 30 } };
    expect(['damp', 'crooked', 'rows'].map((p) => lootAt(g, p as PlotId))).toEqual(['herd', 'logs', 'grain']);
    const { after } = going(false, 'rows', { size: 40 }, g);
    expect(after.trouble.raid!.done!.sacks).toBe(-RAIDS.sacks); expect(after.estate.store).toBe(30 - RAIDS.sacks);
  });
  it('never kills anybody, or loses anybody for longer than it says', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = raided('rows', { size: 40 }), after = allHome({ ...g, house: { ...g.house, seed } }), { done } = after.trouble.raid!;
      expect(after.house.knights.map((k) => k.id)).toEqual(g.house.knights.map((k) => k.id)); expect(after.families.here).toEqual(g.families.here);
      expect(Object.keys(after.house.hurt).filter((id) => !(id in g.house.hurt))).toEqual(done!.hurt ? [done!.who] : []);
    }
  });
  it('is a small, certain loss if everything is hidden, and nothing at all if they are paid, but there are more of them next year', () => {
    const hid = allHome(must(planFor(raided(), 'hide')));
    expect(hid.trouble.raid!.done).toMatchObject({ how: 'hide', crowns: RAIDS.hid.crowns, renown: RAIDS.hid.renown }); expect(hid.trouble.ruins).toEqual({}); expect(troubleIn(hid, 2).raids).toBe(0);
    const g = raided(), paid = must(payRaiders(g));
    expect(g.house.crowns - paid.house.crowns).toBe(raidPrice(g)); expect(raidToday(paid)).toBeNull(); expect(paid.trouble.paid).toBe(true); expect(payRaiders(paid).ok).toBe(false);
    for (let seed = 1; seed < 30; seed++) expect(raidWeek({ ...paid, house: { ...paid.house, seed } })).not.toBeNull();
    expect(payRaiders({ ...g, house: { ...g.house, crowns: 3 } }).ok).toBe(false); saved(hid); saved(paid);
  });
  it('comes whether you took the wagon, went alone or stayed at home, and once', () => {
    const g = raided(), one = [atHome(g.house)[0]!.id];
    for (const how of ['wagon', 'alone', 'home'] as const) { const next = nextWeek(must(setOffWith(g, how, ['joust'], how === 'home' ? undefined : one))); expect(next.trouble.past.filter((p) => p.what === 'raid')).toHaveLength(1); }
    expect(nextWeek(g).trouble.raid!.done).toBeDefined(); expect(nextWeek(nextWeek(g)).trouble.raid?.turn).not.toBe(turnOf(g.house));
  });
});

describe('an uprising', () => {
  const cruel = living(base, HOMES, -24, 'heavy'), quiet = living(base, HOMES);
  /** Nothing is ever put right: heavy dues for ever, and nobody at court. */
  const suffer = (g: Game): Game => { const next = nextWeek(g); return { ...next, estate: { ...next.estate, felt: -24, dues: 'heavy', warned: Object.fromEntries(FAMILY_IDS.map((id) => [id, turnOf(next.house)])) } }; };
  function toTheGate(): Game[] { const all = [cruel]; for (let i = 0; i < 40 && !atTheGate(all[all.length - 1]!); i++) all.push(suffer(all[all.length - 1]!)); return all; }
  const weeks = toTheGate(), day = weeks[weeks.length - 1]!;

  it('needs a crowd, and more than half of it unhappy', () => {
    expect(soreNow(cruel).length).toBe(5); expect(soreNow(quiet)).toEqual([]);
    expect(nextWeek(cruel).trouble.anger).toBe(1); expect(nextWeek(quiet).trouble.anger).toBe(0);
    const two = living(base, { tull: 'rows', pike: 'nettle' }, -24, 'heavy'); expect(nextWeek(two).trouble.anger).toBe(0);
  });
  it('is never a surprise: every step is in the news, somebody names the day to your face, and it is on the notice for weeks', () => {
    expect(atTheGate(day)).not.toBeNull();
    const steps = weeks.map((g) => unrestNow(g).step), said = (text: string): number => weeks.findIndex((g) => g.house.lastWeek?.lines.some((l) => l.text === text));
    expect([1, 2, 3].map((n) => said(UNREST_WORDS.began[n]!))).toEqual([1, 2, 3].map((n) => steps.indexOf(n)));
    const court = weeks.findIndex((g) => waitingAtCourt(g).some((v) => v.matter === 'demands')), last = weeks.length - 1, { told, on } = day.trouble.uprising!;
    expect(court).toBeGreaterThan(steps.indexOf(2)); expect(last - court).toBeGreaterThanOrEqual(UNREST.notice); expect(on - told).toBe(UNREST.notice); expect(last).toBeGreaterThanOrEqual(UNREST.steps[2]! + UNREST.notice);
    const notice = SCREENS.find((s) => s.id === 'uprising')!.notice!;
    for (const g of weeks.slice(-UNREST.notice)) expect(notice(g)).toMatch(/march|gate/);
    expect(undone(day).some((u) => u.screen === 'uprising')).toBe(true);
  });
  it('doesn’t happen if most of them feel better by the day, or if somebody meets them halfway at court', () => {
    const told = weeks[weeks.length - 2]!, better = nextWeek({ ...living(told, HOMES), trouble: told.trouble });
    expect(atTheGate(better)).toBeNull(); expect(better.trouble.uprising).toBeNull(); expect(better.house.lastWeek!.lines.some((l) => l.text === UNREST_WORDS.off)).toBe(true);
    const asked = weeks.find((g) => waitingAtCourt(g).some((v) => v.matter === 'demands'))!, visit = waitingAtCourt(asked).find((v) => v.matter === 'demands')!, after = [0, 1, 2].map((i) => must(answerAtCourt(asked, visit, i)));
    expect(after.map((g) => g.trouble.uprising?.on ?? null)).toEqual([null, null, turnOf(asked.house) + UNREST.notice]); expect(after[0]!.estate.dues).toBe('light'); expect(after[0]!.trouble.anger).toBe(asked.trouble.anger - UNREST.promised);
  });
  it('can be calmed with a barrel, but not every week', () => {
    const g = weeks[5]!, after = must(standBarrel(g));
    expect(after.trouble.anger).toBe(Math.max(0, g.trouble.anger - UNREST.barrel.calms)); expect(g.house.crowns - after.house.crowns).toBe(barrelCosts(g)); expect(whyNoBarrel(after)).toContain('last one'); expect(moodOf(after, 'tull').now).toBeGreaterThanOrEqual(moodOf(g, 'tull').now); expect(whyNoBarrel(quiet)).toBe(UNREST_WORDS.barrelNone);
  });
  it('ends as you were told: giving in, talking either way, shutting the gates, or never coming out', () => {
    const g: Game = { ...day, estate: { ...day.estate, store: 30 }, house: { ...day.house, crowns: 200, renown: 50 } }, best = couldTalk(g)[0]!, mood = (o: Game): number => moodOf(o, 'pike').now;
    const gave = must(faceThem(g, 'giveIn')), shut = must(faceThem(g, 'shut')), left = nextWeek(g);
    expect(gave.estate.dues).toBe('light'); expect(gave.trouble.anger).toBe(0); expect(gave.house.crowns).toBeLessThan(200); expect(mood(gave)).toBeGreaterThanOrEqual(mood(g));
    expect(shut.house.renown).toBe(50 + UNREST.shut.renown); expect(strikeLeft(shut)).toBe(UNREST.shut.strike); expect(payers(shut)).toEqual([]); expect(shut.estate.store).toBe(30);
    expect(left.trouble.uprising!.done).toMatchObject({ how: 'nobody', good: false }); expect(left.trouble.uprising!.done!.sacks).toBeLessThan(0);
    const talks = Array.from({ length: 60 }, (_, seed) => must(faceThem({ ...g, house: { ...g.house, seed } }, 'talk', best)));
    for (const good of [true, false]) { const t = talks.find((o) => o.trouble.uprising!.done!.good === good)!; expect(t.house.renown - 50).toBe(UNREST.talk[good ? 'good' : 'bad'].renown); expect(t.estate.store < 30).toBe(!good); expect(uprisingStory(t, t.trouble.uprising!)).not.toMatch(/[{}]/); saved(t); }
    for (const o of [gave, shut, left]) { expect(o.house.knights).toHaveLength(g.house.knights.length); expect(o.families.here.length).toBe(g.families.here.length); expect(atTheGate(o)).toBeNull(); expect(troubleIn(o, day.house.season).uprisings).toBe(1); saved(o); }
    expect(faceThem(gave, 'shut').ok).toBe(false); expect(faceThem(g, 'talk').ok).toBe(false);
    expect(until(shut, (o) => strikeLeft(o) === 0).trouble.strike).toBeGreaterThan(0);
  });
});

it('happens to nobody who looks after their land, and to somebody who never does, but never without weeks of warning', async () => {
  const [kind, cruel] = [await survey(1, 5, 'sensible'), await survey(1, 5, 'cruel')];
  expect(kind.marched).toBe(0); expect(cruel.marched).toBeGreaterThan(0); expect(kind.surprises + cruel.surprises).toBe(0); expect(kind.raids).toBeGreaterThan(0);
}, 120_000);

describe('the save, the words and the pictures', () => {
  it('opens a house from before there was any trouble, and turns away nonsense', () => {
    const { trouble: _, ...before } = JSON.parse(JSON.stringify(saveOf(away))).sections as Record<string, unknown>, g = gameFrom(before)!;
    expect(g.trouble).toMatchObject({ raid: null, anger: 0, uprising: null }); expect(() => nextWeek(g)).not.toThrow();
    for (const bad of [{ raid: { plot: 'moon' } }, { anger: -1 }, { ruins: { rows: 1 } }, { uprising: { by: 'nobody' } }, { past: [{}] }]) expect(CHECKS.trouble!({ ...away.trouble, ...bad })).not.toBeNull();
    saved(raided());
  });
  it('fits on a phone, and never says anybody dies', () => {
    const texts: string[] = [], walk = (v: unknown): void => { if (typeof v === 'string') texts.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(RAID_WORDS); walk(UNREST_WORDS);
    for (const t of texts) { expect(t.length, t).toBeLessThanOrEqual(210); expect(t).not.toMatch(/\b(kill|killed|dies|died|dead)\b/i); }
    for (const plot of Object.keys(PLOT_NAMES)) expect(RAID_WORDS.notice(plot).length).toBeLessThan(45);
    expect(comfortProblems(TROUBLE_CSS)).toEqual([]);
  });
  it('has a picture for everything they can take and every way it can end', () => {
    const cast = { who: atHome(away.house).slice(0, 3).map((k) => asSeen(away, k)), house: YOURS, people: (['tull', 'vane', 'pike'] as const).map((id) => FAMILIES[id].souls[0]!.look) } as const, seen = new Set<string>();
    const look = (f: ReturnType<typeof gateFilm>): void => { seen.add(Buffer.from(f.still.data).toString('base64')); expect(Buffer.from(f.frame!(900).data).equals(Buffer.from(f.still.data))).toBe(false); };
    for (const loot of LOOT_IDS) for (const mood of ['now', 'good', 'bad'] as const) look(raidFilm(loot, mood, cast));
    look(raidFilm('crop', 'hid', cast)); for (const mood of Object.keys(GATE_ALT) as GateMood[]) look(gateFilm(mood, cast));
    expect(seen.size).toBe(LOOT_IDS.length * 3 + 1 + 4); expect(Object.keys(RAID_ALT) as RaidMood[]).toHaveLength(4);
    // Nobody at home, and nobody to help.
    expect(() => { raidFilm('herd', 'bad', { ...cast, who: [], people: [] }); gateFilm('shut', { ...cast, who: [] }); }).not.toThrow();
  });
});
