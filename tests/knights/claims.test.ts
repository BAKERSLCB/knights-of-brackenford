// Claims on land: who can claim what and why, the joust for it, what comes with the land, and what they do back.
import { describe, expect, it } from 'vitest';
import { CLAIMS, CLAIM_WORDS } from '../../src/knights/claims';
import {
  againstYou, atCourt, cameOf, canEnter, CHECKS, chances, claimable, claimChance, claimOffers, claimOn, defence, duesAt, enterCompetition, finish, freePlots, gameFrom, giveUp, harvestNow, isOver, leaveThemToIt, mouthsIn, moodOf, newGame, nextWeek, offerIn, payers, payOff,
  raceIn, ridersNow, rivalsOf, saveOf, SCREENS, undone, waryBy, waryNow, whyNoHelp, whyNotClaim, wouldCome, type Game,
} from '../../src/knights/game';
import { claimRidden } from '../../src/knights/game/claims';
import { movePlot, startOf, turnOf } from '../../src/knights/house';
import { LAND, plotsHeld, plotsOf, type PlotId } from '../../src/knights/land';
import { involving } from '../../src/knights/memory';
import { neighbourAt } from '../../src/knights/neighbours';
import { numbersOf, rating, textOf, type Competition } from '../../src/knights/tourney';
import { fortunesOf } from '../../src/knights/ui/rivalFortunes';
import { HOUSES, type HouseId } from '../../src/art/knights/palette';

const YOURS = 'lastlight-teal';
const skipTo = (seed: number, season: number, week = 1): Game => { let g = newGame({ seed, name: 'Brackenford', colours: YOURS }); while (g.house.season < season || g.house.week < week) g = nextWeek(g); return g; };
const later = (g: Game, weeks: number): Game => (weeks > 0 ? later(nextWeek(g), weeks - 1) : g);
const base = skipTo(7, 3), HOUSE = rivalsOf(base)[2]!.house, rich = (g: Game): Game => ({ ...g, house: { ...g.house, crowns: 5000, renown: 100, owed: 0 } });
/** You had five times the points of this house last season, and nobody has claimed anything. */
const beaten = (g: Game, house: HouseId = HOUSE): Game => ({ ...rich(g), claims: { ...g.claims, mine: null, theirs: null }, stages: { ...g.stages, past: [...g.stages.past.filter((p) => p.season !== g.house.season - 1), { season: g.house.season - 1, table: rivalsOf(g).map((h) => ({ house: h.house, points: h.house === house ? 10 : 900 })).concat({ house: YOURS, points: 50 }) }] } });
const ready = beaten(base), ME = base.house.knights[0]!.id;
const result = (g: Game, house: HouseId, won: boolean): Game => { const offer = claimOffers(g).find((o) => o.claim!.house === house)!, me = g.house.knights[0]!.id; return claimRidden(g, { offer, mine: [me], bouts: [{ winner: won ? me : 'x' }] } as unknown as Competition); };
const won = result(ready, HOUSE, true);
const give = (g: Game, n: number): Game => { let { house } = g; for (let i = 0; i < n; i++) house = movePlot(house, { from: 'wild', to: 'you', why: 'quest' }).house; return { ...g, house }; };
const claimed = (g: Game, house: HouseId = HOUSE, plot: PlotId = 'rows'): Game => ({ ...g, claims: { ...g.claims, theirs: { house, why: 'hedge', plot, heard: turnOf(g.house), rides: turnOf(g.house) + 2, ended: null } } });
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };

describe('claiming land', () => {
  it('waits for season three, the first week, and a reason', () => {
    expect(whyNotClaim(beaten(skipTo(7, 2)), HOUSE)).toBe(CLAIM_WORDS.no.early(CLAIMS.from));
    expect(whyNotClaim(ready, HOUSE)).toBeNull(); expect(whyNotClaim({ ...ready, house: { ...ready.house, week: 2 } }, HOUSE)).toBe(CLAIM_WORDS.no.week);
    const others = claimable(ready).filter((c) => c.house !== HOUSE);
    // One more at most, who has moved a hedge.
    expect(others.filter((c) => !c.shut).length).toBeLessThanOrEqual(1); expect(others.some((c) => c.says === CLAIM_WORDS.no.reason)).toBe(true);
  });
  it('lets a family who left you be a reason, and brings them back with the land', () => {
    const g: Game = { ...ready, stages: { ...ready.stages, past: [] }, families: { ...ready.families, here: ready.families.here.filter((s) => s.id !== 'tull'), gone: [{ id: 'tull', since: 5, left: 20, to: HOUSE, why: 'unhappy' }] } };
    expect(claimable(g).find((c) => c.house === HOUSE)).toMatchObject({ shut: false, brings: 'The Tulls' });
    const back = result(g, HOUSE, true);
    expect(back.families.gone).toEqual([]); expect(back.families.here.find((s) => s.id === 'tull')).toMatchObject({ plot: 'rows' });
    expect(result(g, HOUSE, false).families).toBe(g.families);
  });
  it('is never from a house on three plots, and only once a season', () => {
    const poor: Game = { ...ready, house: { ...ready.house, land: { ...ready.house.land, away: { ...ready.house.land.away, [HOUSE]: CLAIMS.least } } } };
    expect(whyNotClaim(poor, HOUSE)).toBe(CLAIM_WORDS.no.least(3));
    for (const g of [won, result(ready, HOUSE, false)]) { expect(claimable(g).every((c) => c.says === CLAIM_WORDS.no.done)).toBe(true); expect(claimOffers(g)).toEqual([]); }
  });
  it('leaves alone whatever your showground stands on, and nothing can be built on land that is still new', () => {
    const g = give(ready, 3), asked = (x: Game): PlotId | null => { for (let seed = 1; seed < 200; seed++) { const now = againstYou(nextWeek({ ...x, house: { ...x.house, seed, week: 18, season: 2 } })); if (now) return now.plot; } return null; };
    const at = asked(g)!; expect(at).not.toBeNull();
    expect(asked({ ...g, grounds: { ...g.grounds, at: { field: at } } })).not.toBe(at);
    expect(freePlots(won)).not.toContain('rows');
  });
  it('says at the prize-giving who has the land, and what it did to your renown', () => {
    const offer = claimOn(ready, HOUSE)!, c = (won_: boolean): Competition => ({ offer, mine: [ME], bouts: [{ winner: won_ ? ME : 'x' }] } as unknown as Competition);
    expect(cameOf(won, c(true))).toEqual({ won: true, says: CLAIM_WORDS.mine.won(HOUSES[HOUSE].name, 'the Long Rows'), renown: 0 });
    expect(cameOf(result(ready, HOUSE, false), c(false))).toMatchObject({ won: false, renown: CLAIMS.lost });
  });
  it('is refused when you have all twelve and they have none of yours', () => {
    const full = give(ready, LAND.order.length);
    expect(plotsOf(full.house.land, 'you')).toHaveLength(12); expect(whyNotClaim(full, HOUSE)).toBe(CLAIM_WORDS.no.full);
  });
  it('is one joust against the best they have, and moves exactly one plot', () => {
    const offer = claimOn(ready, HOUSE)!, best = [...ridersNow(ready).find((h) => h.house === HOUSE)!.riders].sort((a, b) => rating(b) - rating(a))[0]!;
    expect(offerIn(ready, offer.id)).toEqual(offer); expect(numbersOf(offer)).toMatchObject({ riders: 2, fee: CLAIMS.cost }); expect(textOf(offer).title).toContain('the Long Rows'); expect(canEnter(ready, offer)).toBe(true);
    expect(chances(ready, offer, [ME], 20)).not.toBeNull();
    let g = must(enterCompetition(ready, offer.id, [ME]));
    expect(g.house.crowns).toBe(ready.house.crowns - CLAIMS.cost); expect(g.competitions.running!.entrants.map((e) => e.id)).toContain(best.id);
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    const { game: over, result: r } = finish(saved(g)), took = r.finishes[0]!.place === 1;
    expect(over.claims.mine).toMatchObject({ house: HOUSE, won: took });
    expect(plotsOf(over.house.land, 'you')).toHaveLength(took ? 4 : 3); expect(plotsHeld(over.house.land, HOUSE)).toBe(took ? 4 : 5);
    // It is nobody's stage, and counts for no points.
    expect(raceIn(over)).toEqual(raceIn(ready)); saved(nextWeek(over));
  });
  it('is finished for you if you walk out of it', () => {
    const g = nextWeek(must(enterCompetition(ready, claimOn(ready, HOUSE)!.id, [ME])));
    expect(g.claims.mine?.house).toBe(HOUSE);
  });
  it('costs renown to lose, but never more than there is', () => {
    expect(result(ready, HOUSE, false).house.renown).toBe(ready.house.renown + CLAIMS.lost);
    expect(result({ ...ready, house: { ...ready.house, renown: 2 } }, HOUSE, false).house.renown).toBe(0);
  });
  it('is never forgotten by the lord who lost', () => {
    const facts = (g: Game): string[] => involving(g.memory, { house: HOUSE }, { house: YOURS }).map((f) => f.what);
    expect(facts(won)).toContain('landTaken'); expect(neighbourAt(won.neighbours, HOUSE)!.feeling).toBeLessThan(neighbourAt(ready.neighbours, HOUSE)!.feeling);
    // As long as that lord is still there: a house that falls gets a new one, who starts afresh.
    let old = won; for (let i = 0; i < 60; i++) old = nextWeek({ ...old, falls: { ...old.falls, at: {}, woes: [] } });
    expect(facts(old)).toContain('landTaken'); expect(fortunesOf(old, { house: HOUSE }).sore).toBe('Not forgotten: you took the Long Rows from the house of ' + rivalName(old) + ', in one joust. Season 3, week 1.');
    expect(fortunesOf(old, { house: rivalsOf(old)[0]!.house }).sore).toBeNull();
  });
});
const rivalName = (g: Game): string => claimable(g).find((c) => c.house === HOUSE)!.name;

describe('land you have just won', () => {
  const who = won.families.here.find((s) => s.plot === 'rows')?.id;
  it('comes with whoever lives there, Grumbling', () => {
    expect(who).toBe(wouldCome(ready, HOUSE, 'rows')); expect(who).toBeDefined(); expect(moodOf(won, who!).word).toBe('grumbling');
  });
  it('brings nothing at all for two seasons, and then does', () => {
    const until = (season: number): Game => ({ ...won, house: { ...won.house, season, week: 5 } });
    for (const season of [3, 4]) {
      const g = until(season), without: Game = { ...g, families: { ...g.families, here: g.families.here.filter((s) => s.id !== who) } };
      expect(payers(g)).not.toContain(who); expect(duesAt(g)).toBe(duesAt(without)); expect(mouthsIn(g)).toBe(mouthsIn(without)); expect(harvestNow(g)).toEqual(harvestNow(without)); expect(whyNoHelp(g, who!)).toContain('season 5');
    }
    const now = until(5);
    expect(payers(now)).toContain(who); expect(mouthsIn(now)).toBeGreaterThan(mouthsIn(until(4)));
  });
  it('can’t be given to anybody else meanwhile', () => {
    const empty: Game = { ...won, families: { ...won.families, here: won.families.here.filter((s) => s.id !== who) } };
    expect(freePlots(empty)).not.toContain('rows'); expect(freePlots({ ...empty, house: { ...empty.house, season: 5 } })).toContain('rows');
  });
});

describe('the other houses', () => {
  it('are wary for four seasons, ride harder, and claim more', () => {
    expect(waryNow(ready)).toBeNull(); expect(waryNow(won)).toEqual({ plots: 1, harder: 1, until: 7 });
    const strength = (g: Game): number => ridersNow(g).flatMap((h) => h.riders).reduce((n, r) => n + rating(r), 0);
    expect(strength(won)).toBeGreaterThan(strength(ready)); expect(claimChance(won)).toBeGreaterThan(claimChance(give(ready, 1)));
    expect(waryBy({ ...won, house: { ...won.house, season: 6 } })).toBe(1); expect(waryBy({ ...won, house: { ...won.house, season: 7 } })).toBe(0);
  });
  it('claim yours two weeks before they come, and never below three plots or what you started with', () => {
    let seen = 0;
    for (let season = 3; season < 60; season++) {
      const g = nextWeek({ ...give(ready, 1), house: { ...give(ready, 1).house, season, week: 18 } }), a = againstYou(g), none = nextWeek({ ...ready, house: { ...ready.house, season, week: 18 } });
      expect(againstYou(none)).toBeNull();
      if (!a) continue;
      seen++; expect(a).toMatchObject({ plot: 'rows', heard: startOf(g.house, season + 1), rides: startOf(g.house, season + 1) + 2 }); expect(defence(g)).toBeNull();
      expect(atCourt(g).map((v) => v.matter)).toContain('landClaim'); saved(g);
    }
    expect(seen).toBeGreaterThan(1); expect(seen).toBeLessThan(20);
  });
  const theirs = claimed(give(ready, 1)), due = later(theirs, 2);
  it('meet your champion in week three, and say so before the week can end', () => {
    const offer = defence(due)!;
    expect(due.house.week).toBe(3); expect(numbersOf(offer).fee).toBe(0); expect(undone(due)).toContainEqual(expect.objectContaining({ screen: 'claims' }));
    expect(SCREENS.find((s) => s.id === 'claims')!.notice!(due)).toContain('are here about your land');
    const kept = result(due, HOUSE, true), lost = result(due, HOUSE, false);
    expect(plotsOf(kept.house.land, 'you')).toHaveLength(4); expect(againstYou(kept)).toBeNull(); expect(undone(kept).some((u) => u.screen === 'claims')).toBe(false);
    expect(lost.house.land.plots.rows).toMatchObject({ owner: HOUSE, why: 'claim' }); expect(involving(lost.memory, { house: HOUSE }).some((f) => f.what === 'landLost')).toBe(true);
  });
  it('take it if nobody turns up, unless everybody is in bed', () => {
    expect(nextWeek(due).house.land.plots.rows.owner).toBe(HOUSE);
    const ill: Game = { ...due, house: { ...due.house, busy: {}, hurt: Object.fromEntries(due.house.knights.map((k) => [k.id, turnOf(due.house) + 3])) } }, after = nextWeek(ill);
    expect(after.house.land.plots.rows.owner).toBe('you'); expect(after.claims.theirs?.ended).toBe('lapsed');
  });
  it('can be paid, or given it, and then nothing more comes of it', () => {
    const paid = must(payOff(theirs)), gave = must(giveUp(theirs));
    expect(paid.house.crowns).toBe(theirs.house.crowns - CLAIMS.payOff); expect(paid.house.land.plots.rows.owner).toBe('you'); expect(gave.house.land.plots.rows.owner).toBe(HOUSE);
    for (const g of [paid, gave]) { expect(againstYou(later(g, 2))).toBeNull(); expect(payOff(g).ok).toBe(false); expect(giveUp(g).ok).toBe(false); }
    expect(payOff({ ...theirs, house: { ...theirs.house, crowns: 5 } }).ok).toBe(false);
  });
  it('can have their land taken straight back', () => {
    const lost = result(due, HOUSE, false), next = beaten({ ...lost, house: { ...lost.house, season: 4, week: 1 } }), back = result(next, HOUSE, true);
    expect(back.house.land.plots.rows.owner).toBe('you'); expect(plotsHeld(back.house.land, HOUSE)).toBe(plotsHeld(next.house.land, HOUSE) - 1);
  });
});
