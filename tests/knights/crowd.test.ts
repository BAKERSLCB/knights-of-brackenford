// The same knot at the rail before and after a save. They see what the player sees, never the draw or tomorrow's news.
import { describe, expect, it } from 'vitest';
import { Terrace } from '../../src/art/knights/terrace';
import { followingFor, winSong } from '../../src/knights/crowd';
import { enterCompetition, gameFrom, newGame, onThisWeek, rideCall, saveOf, type Game } from '../../src/knights/game';
import type { Line } from '../../src/knights/house';
import type { Fact } from '../../src/knights/memory';
import { currentJoust, type Offer } from '../../src/knights/tourney';
import type { JoustMatch } from '../../src/match/joust';

const YOURS = 'lastlight-teal', THEM = 'lionheart';
function fresh(): Game {
  const g = newGame({ name: 'Three and a Dog', seed: 7, colours: YOURS });
  const enter = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
  if (!enter.ok) throw Error(enter.message);
  return enter.game;
}
const now = (g: Game) => currentJoust(g.competitions.running!)!;
const fans = (g: Game) => followingFor(g, now(g))!;
const veteran = (g: Game): Game => ({
  ...g, house: { ...g.house, knights: g.house.knights.map((k) => k.id !== 'torra' ? k : { ...k, record: { won: 2, unhorsings: 1, ridden: 3 } }) },
});
const at = (g: Game, change: Partial<Offer>): Game => {
  const c = g.competitions.running!;
  return { ...g, competitions: { ...g.competitions, running: { ...c, offer: { ...c.offer, ...change } } } };
};
const reload = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g))).sections)!;
const result = (m: JoustMatch, winner: 'left' | 'right'): JoustMatch => ({ ...m, verdict: { winner, by: 'unhorsing', text: 'Done.' } });

describe('three people and a dog', () => {
  it('brings more people to the same rail for what you won, never for the passing of time', () => {
    const g = fresh(), { house } = g;
    expect(fans(g)).toMatchObject({ house: YOURS, seats: 3, away: false, greeting: null });
    const seasons = Array.from({ length: 4 }, (_, i) => ({ ...house.tally, season: i + 1 }));
    expect(fans({ ...g, house: { ...house, season: 5, seasons } }).seats).toBe(3);
    const earned = (won: number) => fans({ ...g, house: { ...house, season: 5, seasons: seasons.map((s) => ({ ...s, won, ridden: won })) } }).seats;
    expect([earned(1), earned(3), earned(6)]).toEqual([6, 10, 14]);
    const host = { id: 's2-w3', host: YOURS, no: 2, of: 2 } as const;
    const home = fans(at(g, { stage: host })), away = fans(at(g, { stage: { ...host, host: THEM } }));
    expect(away).toEqual({ ...home, away: true });
    const here = new Terrace(home).paint(true, 'idle', 0, 0), there = new Terrace(away).paint(true, 'idle', 0, 0);
    expect(here.data.some((v, i) => v !== there.data[i])).toBe(true);
  });

  it('has no part in the dice, even after saving and reloading between passes', () => {
    const g = fresh(), saved = saveOf(g), watched = fans(g);
    expect(fans(reload(g))).toEqual(watched);
    expect(saveOf(g)).toEqual(saved);
    let plain = g, seen = reload(g);
    for (;;) {
      const a = rideCall(plain, 'high'), b = rideCall(seen, 'high');
      expect(b.joust).toEqual(a.joust);
      if (a.joust.verdict) break;
      plain = a.game; seen = reload(b.game);
      expect(fans(seen)).toEqual(watched);
    }
  });

  it('leaves the field to the riders on private business', () => {
    for (const change of [{ road: 's2-w3' }, { competition: 'grudge' }, { competition: 'stranger' }] as const)
      expect(fans(at(fresh(), change))).toBeNull();
  });

  it('keeps quiet around grief and when both riders are yours', () => {
    const g = veteran(fresh()), m = now(g);
    const sad: Line[] = [{ what: 'horse', at: 'a race', text: 'A horse died.' }, { what: 'lostBelow', text: 'Lost.' }, { what: 'leftBelow', text: 'Still down there.' }];
    for (const line of sad) {
      const quiet = fans({ ...g, house: { ...g.house, diary: { ...g.house.diary, lines: [line] } } });
      expect(quiet).toMatchObject({ quiet: true, greeting: null });
      expect(winSong(quiet, result(m, 'left'))).toBeNull();
    }
    expect(followingFor(g, { ...m, riders: { ...m.riders, right: { ...m.riders.right, house: YOURS } } })).toMatchObject({ quiet: true, greeting: null });
  });
});

describe('the favourite', () => {
  it('checks the current house, entry and starter, even for a champion', () => {
    const g = veteran(fresh()), c = g.competitions.running!, m = now(g);
    expect(fans(g).greeting).toContain('Torra');
    expect(followingFor({ ...g, house: { ...g.house, knights: g.house.knights.filter((k) => k.id !== 'torra') } }, m)).toBeNull();
    expect(followingFor({ ...g, competitions: { ...g.competitions, running: { ...c, mine: [] } } }, m)).toBeNull();
    const swapped = { ...m, riders: { left: m.riders.right, right: m.riders.left } };
    expect(followingFor(g, swapped)).toBeNull();
    expect(winSong(fans(g), result(swapped, 'left'))).toBeNull();
  });

  it('counts a real win in an earlier round today, but never a walkover', () => {
    const g = fresh(), c = g.competitions.running!;
    const round = (by: string) => followingFor({ ...g, competitions: { ...g.competitions, running: { ...c, bouts: [
      { left: 'torra', right: 'other', label: 'Semi', by, score: { left: 0, right: 0 }, winner: 'torra', fallen: null },
    ] } } }, now(g))!;
    expect(round('walkover').greeting).toBeNull();
    expect(round('points').greeting).toContain('One win');
  });

  it('only sings a Grand Tourney memory if it is public and was won in these colours', () => {
    const g = veteran(fresh());
    const fact: Fact = { turn: 1, what: 'won', by: { house: YOURS, people: ['torra'] }, to: { house: YOURS, people: [] }, about: 'grand', weight: 2 };
    const song = (f: Fact) => fans({ ...g, memory: { ...g.memory, facts: [f] } }).greeting;
    expect(song(fact)).toContain('Grand');
    expect(song({ ...fact, knows: [] })).not.toContain('Grand');
    expect(song({ ...fact, by: { house: THEM, people: ['torra'] } })).not.toContain('Grand');
    expect(song({ ...fact, by: { house: YOURS, people: ['somebody'] } })).not.toContain('Grand');
  });

  it('puts a recaptured trophy on the rail for a competitor, never a passenger', () => {
    const g = veteran(fresh());
    const prize: Game = {
      ...g, trophies: { ...g.trophies, last: { stage: 's2-w3', won: 'brick', party: ['torra'] }, at: { brick: { yours: true, won: 2, lost: 1, moves: 3 } } },
      stages: { ...g.stages, results: [{ host: THEM, done: true, id: 's2-w3', week: 3, events: [{ id: 'a', house: YOURS, competition: 'lists', points: {} }] }] },
    };
    expect(fans(prize).trophy).toBeUndefined();
    const ridden = fans({ ...prize, competitions: { ...g.competitions, finished: [{ id: 'a', week: 3, crowns: 12, renown: 2, hurts: [], finishes: [{ knightId: 'torra', place: 1, for: 'First' }] }] } });
    expect(ridden).toMatchObject({ trophy: 'brick', greeting: 'Torra! The Brick is back!' });
    const rail = new Terrace(ridden), first = rail.paint(true, 'cheer', 1, 0), last = rail.paint(true, 'cheer', 3, 0);
    expect(first.data.some((v, i) => v !== last.data[i])).toBe(true);
  });

  it('celebrates beating the plume, a return and a spoon in public only when the rider wins', () => {
    const g = fresh(), m = now(g), group = fans(g), won = result(m, 'left');
    expect(winSong(group, m)).toBeNull();
    expect(winSong({ ...group, againstPlume: true }, won)).toContain('Plume');
    expect(winSong({ ...group, missed: 4 }, won)).toContain('4 weeks');
    expect(winSong({ ...group, ladle: true }, won)).toContain('Soup');
    expect(winSong({ ...group, ladle: true }, result(m, 'right'))).toBeNull();
  });
});
