// What the results page makes of a loss and of a triumph: the beaten knight's line, with a reason only when it is true, and what counts as a new
// move or a new name.
import { describe, expect, it } from 'vitest';
import { callEdge, other, simulateJoust, type CallPlan, type Jouster, type JoustMatch } from '../../src/match/joust';
import { honoursSince, newGame } from '../../src/knights/game';
import { knightIn, nameOffers, type HouseState } from '../../src/knights/house';
import { ANYBODY, ENDINGS, excuseFor, EXCUSES, lessonText, TRAITS } from '../../src/knights/people';
import { enter, lessonOf, LESSONS, rideOut, rivalHouses } from '../../src/knights/tourney';
import { beatenWords } from '../../src/knights/ui/beaten';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const rider = (id: string, level = 50): Jouster => ({ id, name: id, house: 'dragon', stats: { strength: level, speed: level, defense: level, melee: level, nerve: level } });
const joust = (seed: number, plan?: { left?: CallPlan; right?: CallPlan }): JoustMatch => simulateJoust({ seed, left: rider('Ann'), right: rider('Bo') }, plan ?? {});

describe('why they lost', () => {
  it('is only ever something that happened', () => {
    const seen = new Set<string>();
    for (const seed of seeds(400)) {
      const m = joust(seed), l = lessonOf(m), { winner } = m.verdict!, loser = other(winner);
      if (!l) continue;
      seen.add(l.what);
      const beat = m.passes.filter((p) => callEdge(p.calls[winner], p.calls[loser]) > 0);
      if (l.what === 'they-repeat') { expect(m.passes.every((p) => p.calls[winner] === l.call)).toBe(true); expect(l.times).toBe(m.passes.length); expect(beat.length).toBeGreaterThan(1); }
      else if (l.what === 'you-repeat') { expect(m.passes.every((p) => p.calls[loser] === l.call)).toBe(true); expect(beat.length).toBeGreaterThan(1); }
      else if (l.what === 'called') expect(beat.some((p) => p.calls[loser] === l.call)).toBe(true);
      else expect(m.passes.some((p) => p.reasons.some((r) => r.kind === l.what && r.favours === winner))).toBe(true);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });
  it('notices a rival who did the same thing every time, and it working', () => {
    const lost = seeds(200).map((s) => joust(s, { left: () => 'spur', right: () => 'brace' })).filter((m) => m.verdict!.winner === 'right' && m.passes.length === 3);
    expect(lost.length).toBeGreaterThan(5);
    for (const m of lost) expect(lessonText(lessonOf(m)!)).toBe('They set the shield three times. I noticed after the third.');
  });
  it('is kept with the bout, for one of yours who lost it and nobody else', () => {
    let kept = 0;
    for (const seed of seeds(30)) {
      const g = newGame({ seed, name: 'Test', colours: 'dragon' }), k = g.house.knights[0]!, entry = enter({ id: `t${seed}`, competition: 'pigfair', season: 1, week: 1, seed }, { house: 'dragon', crowns: 500, renown: 50 }, [{ ...k, house: 'dragon' }], rivalHouses(seed, 1, 'dragon'));
      if (!entry.ok) throw new Error(entry.message);
      for (const b of rideOut(entry.competition).bouts) { const lost = (b.left === k.id || b.right === k.id) && b.winner !== k.id; if (b.lesson) { kept++; expect(lost).toBe(true); expect(LESSONS).toContain(b.lesson.what); } }
    }
    expect(kept).toBeGreaterThan(3);
  });
});

describe('what they say about it', () => {
  it('is theirs if they have one, the same every time, and never about something that didn’t happen', () => {
    expect(excuseFor(5, { id: 'pip', traits: ['lucky-socks'] }, 'points')).toBe(excuseFor(5, { id: 'pip', traits: ['lucky-socks'] }, 'points'));
    const said = (traits: string[], how: (typeof ENDINGS)[number]): Set<string> => new Set(seeds(80).map((s) => excuseFor(s, { id: 'pip', traits }, how)));
    expect(said(['lucky-socks'], 'points')).toContain('Somebody washed the socks.'); expect(said([], 'points')).not.toContain('Somebody washed the socks.');
    // This one is about mud, and they stayed on.
    expect(said(['loose-stirrups'], 'fell').size).toBe(ANYBODY.fell.length + 1); expect([...said(['loose-stirrups'], 'points')].every((s) => ANYBODY.points.includes(s))).toBe(true);
  });
  it('is written for traits there are, and short', () => {
    const ids = TRAITS.map((t) => t.id) as string[];
    for (const [id, lines] of Object.entries(EXCUSES)) { expect(ids, id).toContain(id); for (const { say } of lines) expect(say.length, say).toBeLessThanOrEqual(70); }
    for (const how of ENDINGS) expect(ANYBODY[how].length).toBeGreaterThan(1);
  });
  it('is said by one of them, and nobody complains about coming first', () => {
    const g = newGame({ seed: 4, name: 'Test', colours: 'dragon' }), k = g.house.knights[0]!;
    for (const seed of seeds(12)) {
      const entry = enter({ id: 't', competition: 'pigfair', season: 1, week: 1, seed }, { house: 'dragon', crowns: 500, renown: 50 }, [{ ...k, house: 'dragon' }], rivalHouses(seed, 1, 'dragon')); if (!entry.ok) throw new Error(entry.message);
      const c = rideOut(entry.competition), won = c.bouts[c.bouts.length - 1]!.winner === k.id, words = beatenWords(g, c, { finishes: [{ knightId: k.id, place: won ? 1 : 2, for: '' }] });
      if (won) expect(words).toBeNull(); else { expect(words!.id).toBe(k.id); expect(words!.says).toMatch(/^“.+”$/); }
    }
  });
});

describe('who has become somebody', () => {
  const { house } = newGame({ seed: 4, name: 'Test', colours: 'dragon' }), [a, b] = house.knights as [HouseState['knights'][number], HouseState['knights'][number]];
  const as = (h: HouseState, id: string, more: object): HouseState => ({ ...h, knights: h.knights.map((k) => (k.id === id ? { ...k, ...more } : k)) });
  it('is anybody with a move they hadn’t got, then anybody with a name nobody had asked about', () => {
    const named = as(house, a.id, { record: { ridden: 60, won: 60, unhorsings: 60 }, namesAnswered: [] }), after = as(named, a.id, { move: 'encore' });
    expect(nameOffers(named).some((o) => o.knightId === a.id)).toBe(true);
    expect(honoursSince(house, after, [a.id]).map((h) => h.what)).toEqual(['move', 'name']);
    expect(honoursSince(house, after, [b.id])).toEqual([]); expect(honoursSince(after, after, [a.id, b.id])).toEqual([]);
    expect(honoursSince(named, after, [a.id]).map((h) => h.what)).toEqual(['move']); expect(knightIn(after, a.id)!.move).toBe('encore');
  });
});
