import { describe, it, expect } from 'vitest';
import * as G from '../../src/knights/game';
import { currentRace, raceNote, stakes, resultNote } from '../../src/knights/game/road';
import { racePay, pointsShort, type Offer, type CompetitionId } from '../../src/knights/tourney';
import { lastMonday } from './lastMonday';

const start = lastMonday();
const corbert = G.raceIn(start).find(r => r.name === 'Corbert' && r.yours)!.id;
function run(comp: CompetitionId, knight = corbert) {
  const offer = G.onThisWeek(start).find(o => o.competition === comp)!;
  const e = G.enterCompetition(start, offer.id, [knight]);
  if (!e.ok) throw Error(e.message);
  let g = e.game;
  while (!G.isOver(g.competitions.running!)) g = G.leaveThemToIt(g);
  const c = g.competitions.running!;
  const f = G.finish(g);
  return { offer, c, g: f.game, next: G.nextWeek(f.game) };
}

describe('the week before the Grand Tourney', () => {
  const goose = run('goose');
  it('publishes actual points for the day, including shorter draws, house matches and other sports', () => {
    const pay = (competition: CompetitionId) => racePay({ ...goose.offer, competition });
    expect(pay('goose')).toEqual({ ride: 1, first: 3, best: 3 });
    expect(pay('heavies')).toEqual({ ride: 1, first: 5, best: 19 });
    expect(pay('pigfair')?.best).toBe(6);
    expect(pay('quarterday')?.best).toBe(28);
    expect(pay('banners')?.best).toBe(7);
    expect(pay('bridge')?.best).toBe(31);
    expect(pay('ogre')?.best).toBe(55);
    expect(pay('cheese')?.best).toBe(19);
    expect(pay('pies')).toEqual({ ride: 1, bronze: 5, silver: 11, best: 19 });
    expect(pay('grand')).toBeUndefined();
    expect(racePay({ ...goose.offer, hosted: { title:'Own',pitch:'',level:80,prizes:[] } })).toBeUndefined();
    expect(stakes({ ...goose.offer, week: 1 })).toBeUndefined();
    expect(stakes({ ...goose.offer, week: 12 })).toBeUndefined();
    expect(stakes(goose.offer)).toContain('3 to win');
  });

  it('shows the provisional table after a ride without settling the missing events or adding the score twice', () => {
    expect(pointsShort(currentRace(start), corbert)).toBe(2);
    expect(raceNote(start, goose.offer, currentRace(start), corbert)).toContain('2 short');
    expect(raceNote(start, goose.offer, currentRace(start), 'torra')).toContain('in for now');
    const { g, c, next } = goose;
    const before = structuredClone(g);
    expect(G.raceIn(g).find(r => r.id === corbert)!.points).toBe(33);
    expect(currentRace(g).find(r => r.id === corbert)).toMatchObject({ points: 36, through: true });
    expect(resultNote(g, c, corbert)).toContain('+3');
    expect(resultNote(g, c, corbert)).toContain('36');
    expect(g).toEqual(before);
    expect(currentRace(next).find(r => r.id === corbert)).toMatchObject({ points: 36, place: 7, through: true });
    expect(G.raceIn(next)[7]!.points).toBe(36);
    const grand = G.onThisWeek(next).find(o => o.competition === 'grand')!;
    expect(raceNote(next, grand, currentRace(next), corbert)).toContain('tie');
    expect(G.whyNotEnter(next, grand, [corbert])).toBeNull();
  });

  it('a larger points haul can still cost the place through injury', () => {
    const { next, g, c } = run('heavies');
    expect(resultNote(g, c, corbert)).toContain('+11');
    const grand = G.onThisWeek(next).find(o => o.competition === 'grand')!;
    expect(G.raceIn(next).find(r => r.id === corbert)).toMatchObject({ points: 44, through: true });
    expect(G.whyNotEnter(next, grand, [corbert])).toBeTruthy();
  });

  it('distinguishes a local hero from a qualifier and from a knight not invited', () => {
    const next = G.nextWeek(start);
    const o: Offer = G.onThisWeek(next).find(o => o.competition === 'grand')!;
    expect(raceNote(next, o, currentRace(next), corbert)).not.toContain('hero');
    const noPoints = { ...next, circuit: { ...next.circuit, points: {} } };
    expect(raceNote(noPoints, o, currentRace(noPoints), corbert)).toContain('hero');
  });
});
