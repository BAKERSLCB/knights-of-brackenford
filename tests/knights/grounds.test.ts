// Your showground: what each part costs and allows, the land it takes from families, and what an older house is given.
import { describe, expect, it } from 'vitest';
import { groundsArt, livery, PLOTS, SITE_SPOTS, siteParts, TENT_SPOTS } from '../../src/art/knights';
import { FAMILY_IDS } from '../../src/knights/families';
import {
  buildSite, canHold, CHECKS, freePlots, gameFrom, groundsPrice, isLastField, moveField, newGame, nextWeek, openGrazing, plotsFor, saveOf, sceneAt, settle, siteReady, sitesToBuild, stillNeeds, whyNotBuild, whyNotMoveSite, yourStage, type Game,
} from '../../src/knights/game';
import { groundsFromBefore } from '../../src/knights/game/grounds';
import { GROUNDS, GROUNDS_WORDS, SITE_IDS, SITES, SITE_TEXT, type SiteId } from '../../src/knights/grounds';
import { movePlot, turnOf } from '../../src/knights/house';
import { groundsIn } from '../../src/knights/ui/daily';

const again = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
const without = (g: Game): Game => { const { grounds: _, ...old } = saveOf(g).sections; return gameFrom(JSON.parse(JSON.stringify(old)) as Record<string, unknown>)!; };
/** The first morning of a second season, with money. */
const base = ((): Game => { const g = newGame({ seed: 5, name: 'Grounds Test', colours: 'lastlight-teal' }), next = nextWeek({ ...g, house: { ...g.house, week: 12 } }); return { ...next, house: { ...next.house, crowns: 5000 } }; })();
const build = (g: Game, ...ids: SiteId[]): Game => ids.reduce((now, id) => { const done = buildSite(now, id); if (!done.ok) throw new Error(`${id}: ${done.message}`); return done.game; }, g);
const winLand = (g: Game, n: number): Game => ({ ...g, house: Array.from({ length: n }).reduce<Game['house']>((h) => movePlot(h, { from: 'wild', to: 'you', why: 'quest' }).house, g.house) });

describe('building one', () => {
  it('has nothing in a new house, and opens when hosting does', () => {
    const g = newGame({ seed: 5, name: 'Grounds Test', colours: 'lastlight-teal' });
    expect(g.grounds).toEqual({ built: {}, at: {} }); expect(whyNotBuild(g, 'lists')).toBe(GROUNDS_WORDS.no.early);
    expect(whyNotBuild(base, 'lists')).toBeNull(); expect(stillNeeds(base)).toEqual(['field', 'lists']);
  });
  it('takes the price once, a week to go up, and is there after a reload', () => {
    for (const id of sitesToBuild()) {
      const start = id === 'grandstand' ? build(base, 'stands') : base, g = build(start, id);
      expect(start.house.crowns - g.house.crowns, id).toBe(groundsPrice(start, id));
      expect(siteReady(g, id), id).toBe(false); expect(siteReady(g, id, turnOf(g.house) + GROUNDS.weeks), id).toBe(true);
      expect(whyNotBuild(g, id), id).toBe(GROUNDS_WORDS.no.going);
      expect(CHECKS['grounds']!(saveOf(g).sections['grounds']), id).toBeNull(); expect(again(g).grounds, id).toEqual(g.grounds);
    }
    expect(siteReady(nextWeek(build(base, 'lists')), 'lists')).toBe(true);
  });
  it('is half price when the town has the building for it', () => {
    for (const id of SITE_IDS) {
      const { crowns, half } = SITES[id], town = { ...base, village: { ...base.village, buildings: half ? [...base.village.buildings, { uid: 99, id: half, gx: 0, gy: 0 }] : base.village.buildings } };
      expect(groundsPrice(base, id), id).toBe(crowns); expect(groundsPrice(town, id), id).toBe(half ? crowns / 2 : crowns);
    }
  });
  it('says what stops it', () => {
    expect(whyNotBuild({ ...base, house: { ...base.house, crowns: SITES.lists.crowns - 20 } }, 'lists')).toBe(GROUNDS_WORDS.no.poor(20));
    expect(whyNotBuild(base, 'grandstand')).toBe('Needs the stands first');
    // Nobody races yet, so there is no track to buy.
    expect(sitesToBuild()).not.toContain('track'); expect(whyNotBuild(base, 'track')).toBe(GROUNDS_WORDS.no.chariots);
  });
  it('says which events there is somewhere for', () => {
    const next = turnOf(base.house) + 1, g = build(base, 'butts', 'ring');
    for (const e of ['popinjay', 'hats', 'melee'] as const) { expect(canHold(base, e)).toBe(false); expect(canHold(g, e)).toBe(false); expect(canHold(g, e, next)).toBe(true); }
    for (const e of ['pies', 'poetry', 'dragons'] as const) expect(canHold(base, e)).toBe(true);
    expect(canHold(g, 'castle', next)).toBe(false);
  });
});

describe('the land it stands on', () => {
  it('keeps every family and old knight off its plot', () => {
    expect(openGrazing(base)).toEqual(['damp']);
    const g = build(base, 'field');
    expect(g.grounds.at.field).toBe('damp'); expect(freePlots(g)).not.toContain('damp');
    for (const id of FAMILY_IDS) { expect(plotsFor(g, id), id).not.toContain('damp'); if (id !== 'hobb') expect(settle(g, id, 'damp'), id).toBe(g); }
  });
  it('leaves a family that is there already, and says who it is', () => {
    const lived = settle(base, 'harrow', 'damp');
    expect(whyNotBuild(lived, 'field')).toMatch(/Damp Meadow/); expect(whyNotBuild(lived, 'field')).toMatch(/Harrow/); expect(buildSite(lived, 'field').ok).toBe(false);
    expect(again(lived).families).toEqual(lived.families);
    // Everything else can still be bought, and waits.
    expect(whyNotBuild(lived, 'lists')).toBeNull();
  });
  it('warns before the only plot for a field is given away', () => {
    expect(isLastField(base, 'damp')).toBe(true); expect(isLastField(base, 'crooked')).toBe(false); expect(isLastField(build(base, 'field'), 'damp')).toBe(false); expect(isLastField(winLand(base, 2), 'damp')).toBe(false);
    const asks = { ...base, families: { ...base.families, here: [...base.families.here, { id: 'harrow' as const, since: 1, plot: null }] } }, { answers } = sceneAt(asks, { matter: 'askPlot', who: 'harrow', since: turnOf(base.house), until: turnOf(base.house) } as unknown as Parameters<typeof sceneAt>[1]);
    expect(answers[0]!.more).toContain(GROUNDS_WORDS.last);
  });
  it('can be moved for nothing, but not with everybody camped on it', () => {
    const g = winLand(build(base, 'field'), 2), done = moveField(g, 'field', 'duck');
    expect(openGrazing(g)).toEqual(['duck']); if (!done.ok) throw new Error(done.message);
    expect(done.game.grounds.at.field).toBe('duck'); expect(done.game.house.crowns).toBe(g.house.crowns); expect(freePlots(done.game)).toContain('damp');
    expect(whyNotMoveSite(g, 'field', 'damp')).toBe(GROUNDS_WORDS.no.here); expect(whyNotMoveSite(g, 'field', 'rows')).toBe(GROUNDS_WORDS.no.plot);
    const there = { ...g, house: { ...g.house, week: yourStage(g)!.week } };
    expect(whyNotMoveSite(there, 'field', 'duck')).toBe(GROUNDS_WORDS.no.stage);
  });
  it('goes if the plot does, and the rest waits in the barn', () => {
    const g = nextWeek(build(base, 'field', 'lists')), lost = nextWeek({ ...g, house: movePlot(g.house, { from: 'you', to: 'emerald', why: 'quest', plot: 'damp' }).house });
    expect(lost.grounds).toEqual({ built: { lists: g.grounds.built.lists }, at: {} }); expect(CHECKS['grounds']!(lost.grounds)).toBeNull();
    expect(lost.house.lastWeek!.lines.some((l) => l.text === GROUNDS_WORDS.lost('camping field', 'Damp Meadow'))).toBe(true);
  });
  it('falls down when it is stormed, and is cheap to put back up', () => {
    const up = { ...base.grounds, built: { castle: 1 } }, plain = { ...base, grounds: up }, stop = yourStage(plain), week = stop!.week;
    const day: Game = { ...plain, house: { ...plain.house, week }, competitions: { ...plain.competitions, calendar: plain.competitions.calendar.map((o) => (o === stop!.events[0] ? { ...o, competition: 'castle' as const } : o)) } };
    const after = nextWeek(day); expect(after.grounds.fallen).toBe(true); expect(canHold(after, 'castle')).toBe(false); expect(groundsPrice(after, 'castle')).toBe(GROUNDS.again);
    const back = nextWeek(build(after, 'castle')); expect(back.grounds.fallen).toBeUndefined(); expect(canHold(back, 'castle')).toBe(true);
  });
});

describe('a house from before there were any', () => {
  it('has lists, what its events are held on, and a field where there is room', () => {
    const { grounds } = without(base), events = yourStage(base)!.events.map((o) => o.competition);
    expect(grounds.at.field).toBe('damp'); expect(grounds.built.field).toBeDefined(); expect(grounds.built.lists).toBeDefined();
    for (const e of events) expect(canHold(without(base), e), e).toBe(true);
  });
  it('goes by the last two it held, or has asked for', () => {
    const booked: Game['hosting']['booked'] = { event: 'lists', events: ['castle', 'pies'], purse: 'proper', gate: 'fair', extra: 'none', offerId: 'x', season: 2, week: 5 };
    expect(groundsFromBefore({ ...base, hosting: { ...base.hosting, booked } }).grounds.built).toEqual({ field: 13, lists: 13, castle: 13 });
    const held = [{ ...booked, events: ['melee', 'hats'] }] as unknown as Game['hosting']['held'];
    expect(groundsFromBefore({ ...base, hosting: { ...base.hosting, held } }).grounds.built).toEqual({ field: 13, lists: 13, ring: 13, butts: 13 });
  });
  it('has no field while a family is on the only grazing, and keeps the family', () => {
    const lived = without(settle(base, 'harrow', 'damp'));
    expect(lived.grounds.at).toEqual({}); expect(lived.grounds.built.lists).toBeDefined(); expect(lived.families.here.find((s) => s.id === 'harrow')!.plot).toBe('damp'); expect(stillNeeds(lived)).toEqual(['field']);
  });
  it('gets nothing early if it hasn’t held one', () => { expect(without(newGame({ seed: 5, name: 'Grounds Test', colours: 'lastlight-teal' })).grounds).toEqual({ built: {}, at: {} }); });
});

describe('what it looks like', () => {
  it('gives everything its own tiles, inside the plot', () => {
    const spots = [...(['castle', 'stands', 'lists', 'butts', 'ring', 'kitchens'] as const).map((id) => SITE_SPOTS[id]), ...TENT_SPOTS.map(([x, y]) => ({ x, y, w: 1, h: 1 }))], tiles = spots.flatMap(({ x, y, w, h }) => Array.from({ length: w * h }, (_, i) => `${x + (i % w)},${y + Math.floor(i / w)}`));
    expect(new Set(tiles).size).toBe(tiles.length); expect(tiles).toHaveLength(25);
    for (const p of Object.values(PLOTS)) if (p.ground === 'grazing') expect([p.w, p.h]).toEqual([5, 5]);
  });
  it('draws every part of it, going up and up', () => {
    const c = livery('lastlight-teal'), bare = groundsArt(c, []).data;
    for (const site of SITE_IDS) for (const building of [false, true]) if (!(site === 'grandstand' && building)) expect(Buffer.compare(Buffer.from(groundsArt(c, [{ site, building }]).data), Buffer.from(bare)), site).not.toBe(0);
    expect(siteParts([{ site: 'stands', building: false }, { site: 'grandstand', building: false }])).toHaveLength(1);
  });
  it('is on the plot in the village, and nowhere without a field', () => {
    expect(groundsIn(base)).toEqual([]); expect(groundsIn(build(base, 'lists'))).toEqual([]);
    expect(groundsIn(build(base, 'field', 'lists'))).toEqual([{ plot: 'damp', house: 'lastlight-teal', sites: [{ site: 'field', building: true }, { site: 'lists', building: true }] }]);
  });
  it('has words for every part', () => { for (const id of SITE_IDS) for (const text of Object.values(SITE_TEXT[id])) expect(text.length, id).toBeGreaterThan(3); });
});
