// Losing your own house: how many warnings there are, what goes and what waits, what stops, and every way back.
import { describe, expect, it } from 'vitest';
import { SEAT as T, SEAT_WORDS as W, type SlipId } from '../../src/knights/seat';
import {
  atCourt, buildRoom, canEnter, CHECKS, claimsOpen, duesAt, enterCompetition, finish, freeKnights, freePlots, gameFrom, givenBack, homeOf, isOver, leaveThemToIt, newGame, nextWeek, raceIn, saveOf, SCREENS, seatOffer, slipsNow, softerBy, topple, turnedOut, undone, whyNoFeast,
  whyNoTourney, whyNotRide, wouldFollow, rivalsOf, type Game,
} from '../../src/knights/game';
import { seatRidden } from '../../src/knights/game/seat';
import { bedsIn, buildAt, HOUSE, movePlot, turnOf, weeksIn } from '../../src/knights/house';
import { plotsOf } from '../../src/knights/land';
import type { Competition } from '../../src/knights/tourney';

const YOURS = 'lastlight-teal';
const rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000, owed: 0 } });
const lastWeek = (g: Game): Game => { while (g.house.week < weeksIn(g.house)) g = nextWeek(rich(g)); return g; };
const skipTo = (g: Game, season: number): Game => { while (g.house.season < season) g = nextWeek(rich(g)); return g; };
const eve4 = lastWeek(skipTo(newGame({ seed: 7, name: 'Brackenford', colours: YOURS }), 4));
/** Nothing has gone wrong this season but what a test says. Nobody here ever rides, so they are always last. */
const with_ = (g: Game, why: readonly SlipId[], step: Game['seat']['step'] = g.seat.step): Game => {
  const turn = turnOf(g.house);
  return { ...g, trouble: { ...g.trouble, past: (['raided', 'risen'] as const).flatMap((id) => (why.includes(id) ? [{ turn, what: id === 'raided' ? 'raid' : 'uprising', good: false } as unknown as Game['trouble']['past'][number]] : [])) }, seat: { ...g.seat, step, owing: why.includes('owed') ? T.owing : 0 }, claims: { ...g.claims, theirs: why.includes('land') ? { house: rivalsOf(g)[0]!.house, why: 'hedge', plot: 'hobb', heard: turn - 10, rides: turn - 8, ended: 'lost' } : null } };
};
const said = (g: Game): string => g.house.lastWeek!.lines.map((l) => l.text).join('\n');
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const must = <X,>(done: { ok: true; game: X } | { ok: false; message: string }): X => { if (!done.ok) throw new Error(done.message); return done.game; };
/** Three families settled, three plots more, two rooms, and four knights. */
const full: Game = (() => {
  let { house } = eve4; for (let i = 0; i < 3; i++) house = movePlot(house, { from: 'wild', to: 'you', why: 'quest' }).house;
  const [, a, b] = plotsOf(house.land, 'you'), base = house.knights[0]!;
  return { ...eve4, house: { ...house, knights: [...house.knights, ...['x1', 'x2', 'x3'].map((id, i) => ({ ...base, id, name: id, title: `Sir ${id}`, loyalty: { ...base.loyalty, now: 5 + i } }))] }, keep: { ...eve4.keep, rooms: ['infirmary' as never].filter(() => false) },
    families: { ...eve4.families, here: [{ id: 'hobb', since: 1, plot: 'hobb', settled: 1 }, { id: 'tull', since: 3, plot: a!, settled: 20 }, { id: 'reed', since: 3, plot: b!, settled: 20 }].filter((s, i, all) => all.findIndex((o) => o.plot === s.plot) === i) as Game['families']['here'], gone: [] } };
})();
const out = turnedOut(full, ['owed', 'last']);
const at = (g: Game, season: number, week: number): Game => { while (g.house.season < season || g.house.week < week) g = nextWeek({ ...g, house: { ...g.house, crowns: Math.max(300, g.house.crowns), owed: 0 } }); return g; };
const barn = at(out, 5, T.joust.week);

describe('the way down', () => {
  it('needs two things to go wrong in one season, and gives two whole seasons of warnings', () => {
    expect(nextWeek(with_(eve4, ['last'])).seat.step).toBe('steady');
    const one = nextWeek(with_(eve4, ['last', 'owed'])); expect(one.seat).toMatchObject({ step: 'stretched', why: ['owed', 'last'], owing: 0 }); expect(said(one)).toContain('Your house is stretched');
    const two = nextWeek(with_(lastWeek(one), ['risen', 'land'])); expect(two.seat.step).toBe('shaky'); expect(said(two)).toContain('One more bad season and you lose the keep'); expect(two.house.turnedOut).toBeUndefined();
    const three = nextWeek(with_(lastWeek(two), ['last', 'owed'])); expect(three.house.turnedOut).toBe(true); expect(three.house.season - one.house.season).toBe(2); expect(said(three)).toContain('You have lost the keep');
    saved(three);
  });
  it('clears your name for any other season, and never happens before the end of season four', () => {
    expect(nextWeek(with_(eve4, ['last'], 'shaky')).seat.step).toBe('steady');
    const soon = with_({ ...lastWeek(skipTo(newGame({ seed: 7, name: 'B', colours: YOURS }), 2)) }, ['last', 'owed'], 'shaky'), held = nextWeek(soon);
    expect(held.house.turnedOut).toBeUndefined(); expect(held.seat.step).toBe('shaky'); expect(said(held)).toContain('still shaky');
  });
  it('never costs anybody the keep for bad luck alone, however much of it there is', () => {
    const g = nextWeek(with_(eve4, ['last', 'land', 'raided'], 'shaky')); expect(slipsNow(with_(eve4, ['last', 'land', 'raided']))).toHaveLength(3);
    expect(g.house.turnedOut).toBeUndefined(); expect(g.seat).toMatchObject({ step: 'steady', why: [] });
  });
  it('counts weeks of owing wages, and says what has gone wrong before the season is over', () => {
    let g = newGame({ seed: 7, name: 'B', colours: YOURS }); g = { ...g, house: { ...g.house, crowns: 0, owed: 50 } };
    expect(nextWeek(g).seat.owing).toBe(1); expect(slipsNow(with_(eve4, ['owed', 'land']))).toEqual(expect.arrayContaining(['owed', 'land']));
  });
});

describe('the barn', () => {
  it('takes the most loyal three and whichever family is fond of you, and keeps everything else as it was', () => {
    const kept = wouldFollow(full).map((k) => k.id); expect(out.house.knights.map((k) => k.id).sort()).toEqual([...kept].sort()); expect(kept).toHaveLength(T.knights);
    expect(freeKnights(out).length).toBe(freeKnights(full).length + full.house.knights.length - T.knights);
    const { away } = out.seat; expect([...away!.families.map((s) => s.id), ...out.families.here.map((s) => s.id)].sort()).toEqual(full.families.here.map((s) => s.id).sort());
    expect(plotsOf(out.house.land, 'you')).toEqual(plotsOf(full.house.land, 'you')); expect(out.house.owed).toBe(0); expect(out.house.crowns).toBeGreaterThanOrEqual(T.pocket);
    expect(bedsIn(out.house)).toBe(HOUSE.barn); saved(out);
  });
  it('stops the rent, the dues, the harvest, claims, feasts and building until you are back', () => {
    expect(duesAt(out)).toBe(0); expect(freePlots(out)).toEqual([]); expect(claimsOpen(out)).toBe(false); expect(whyNoFeast(out)).toBe(W.no.feast); expect(whyNoTourney(out)).toBe(W.no.keep);
    expect(buildAt(rich(out), 'field', 12, 12)).toMatchObject({ ok: false, message: W.no.build }); expect(buildRoom(rich(out), 'costumes')).toMatchObject({ ok: false, message: W.no.keep });
    const week = nextWeek(barn); expect(week.house.lastWeek!.lines.some((l) => /Rent|dues|harvest/i.test(l.text))).toBe(false); expect(week.estate.store).toBe(barn.estate.store);
    expect(SCREENS.find((s) => s.id === 'seat')!.notice!(out)).toBe(W.notice.away);
  });
  it('is somewhere you can go on playing: a season and a half of it, saved every few weeks', () => {
    let g = out; for (let i = 0; i < 27; i++) { g = nextWeek({ ...g, house: { ...g.house, crowns: Math.max(100, g.house.crowns) } }); expect(g.house.knights.length).toBeGreaterThan(0); expect(raceIn(g)).toBeDefined(); expect(atCourt(g).every((v) => !['askPlot', 'askWork', 'landClaim'].includes(v.matter))).toBe(true); if (i % 6 === 0) g = saved(g); }
  });
  it('gains you no land if a house you pushed falls', () => {
    const house = rivalsOf(out)[1]!.house, g = topple({ ...out, claims: { ...out.claims, took: [{ house, turn: turnOf(out.house) - 5 }] } }, house); expect(plotsOf(g.house.land, 'you')).toEqual(plotsOf(out.house.land, 'you'));
  });
});

describe('the way back', () => {
  const ridden = (g: Game, won: boolean): Game => { const offer = seatOffer(g)!, me = g.house.knights[0]!.id; return seatRidden(g, { offer, mine: [me], bouts: [{ winner: won ? me : 'x' }] } as unknown as Competition); };
  it('opens in week nine of the season after, once a season, against somebody who gets softer', () => {
    expect(whyNotRide(at(out, 5, 3))).toBe(W.away.no.week(T.joust.week)); expect(whyNotRide(barn)).toBeNull(); expect(softerBy(barn)).toBe(T.joust.softer);
    const lost = ridden(barn, false); expect(whyNotRide(lost)).toBe(W.away.no.done); expect(seatOffer(lost)).toBeNull(); expect(lost.house.turnedOut).toBe(true);
    const next = at(lost, 6, T.joust.week); expect(seatOffer(next)).not.toBeNull(); expect(softerBy(next)).toBe(2 * T.joust.softer);
  });
  it('gives everything back when your champion wins: families, cottages, rooms and all', () => {
    const home = ridden(barn, true);
    expect(home.house.turnedOut).toBeUndefined(); expect(home.seat).toMatchObject({ step: 'steady', away: null, back: { how: 'won' } });
    for (const s of full.families.here) expect(homeOf(home, s.id), s.id).toBe(s.plot);
    expect(home.keep.rooms).toEqual(full.keep.rooms); expect(duesAt(home)).toBeGreaterThanOrEqual(0); saved(home); expect(() => nextWeek(home)).not.toThrow();
    // Nobody tries again for a while.
    expect(nextWeek(with_(lastWeek(home), ['last', 'owed'], 'shaky')).house.turnedOut).toBeUndefined();
  });
  it('can be ridden for from the ordinary entry page, to the prize-giving', () => {
    const me = barn.house.knights.find((k) => !barn.house.hurt[k.id])!.id, offer = seatOffer(barn)!; expect(canEnter(barn, offer)).toBe(true);
    let g = must(enterCompetition(barn, offer.id, [me])); if (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    const done = finish(g).game; expect(done.seat.away === null || done.seat.away.tried.includes(5)).toBe(true); saved(done);
  });
  it('comes anyway after three seasons, so it is never the end', () => {
    expect(givenBack(barn)).toBe(4 + T.gives);
    const g = at(out, 4 + T.gives + 1, 1); expect(g.house.turnedOut).toBeUndefined(); expect(g.seat.back).toMatchObject({ how: 'given' }); expect(said(g)).toContain('given you your keep back');
  });
  it('reminds you in the last week of a season if nobody has ridden', () => {
    const g = { ...at(out, 5, 18) }; if (g.house.week === weeksIn(g.house) && !g.competitions.running) expect(JSON.stringify(undone(g))).toMatch(/ridden for your keep|set off|event/);
  });
});
