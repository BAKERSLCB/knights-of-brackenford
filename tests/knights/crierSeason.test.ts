// The paper and the walk home, from inside a whole game: quests that came back, who won what, and the day the season is yours.
import { describe, expect, it } from 'vitest';
import type { Edition, Story, StoryKind } from '../../src/knights/crier';
import { gameFrom, holdTheRest, latest, nextWeek, ridesIn, saveOf, seasonEnd, setOff, stageNow, type Game, type Ride } from '../../src/knights/game';
import { note, turnOf, weeksIn } from '../../src/knights/house';
import { play, PLANS } from './gameBots';

interface Monday { game: Game; paper: Edition; stories: Story[] }
const has = (m: Monday, ...kinds: StoryKind[]): boolean => m.stories.some((s) => kinds.includes(s.kind));
/** Every Monday of three seasons in two houses, and the Monday of a third season's Grand Tourney. */
const mondays: Monday[] = [];
let grand: Game | null = null;
const read = (game: Game): Game => {
  const paper = latest(game);
  if (paper) mondays.push({ game, paper, stories: [paper.lead, ...paper.others] });
  if (game.house.season === 3 && game.house.week === weeksIn(game.house)) grand ??= game;
  return game;
};
for (const seed of [7, 11]) read(play(seed, 3, PLANS.sensible, undefined, undefined, { after: () => {}, week: read }).game);
const ends = mondays.filter(({ game: { house } }) => house.week === 1), lines = (m: Monday) => m.game.house.lastWeek!.lines;

describe('three seasons of papers', () => {
  it('writes up every quest that came home, unless there were three better stories', () => {
    const home = mondays.filter(({ game }) => game.quests.news.some((n) => n.kind === 'returned'));
    expect(home.length).toBeGreaterThan(10);
    for (const m of home) expect(has(m, 'questWon', 'questLost') || m.stories.length === 3, m.paper.id).toBe(true);
    expect(home.filter((m) => has(m, 'questWon', 'questLost')).length).toBeGreaterThan(home.length / 2);
  });
  it('says who won the season at the end of every one', () => {
    expect(ends).toHaveLength(6);
    for (const m of ends) {
      const end = seasonEnd(m.game, m.paper.season)!, won = end.place === 1, line = lines(m).find((l) => l.what === (won ? 'champions' : 'season'))!;
      expect(has(m, won ? 'champions' : 'season'), m.paper.id).toBe(true);
      expect(JSON.stringify(m.stories)).toContain(won ? m.game.house.name : line.told!.champion);
    }
  });
  it('has a line in the books for the best house at every stage and for the gold plume, and prints both when there is room', () => {
    const stages = mondays.filter((m) => lines(m).some((l) => l.what === 'stage' || l.what === 'stageWon'));
    expect(stages.length).toBeGreaterThan(20);
    for (const m of stages) expect(has(m, 'stage', 'stageWon') || m.stories.length === 3, m.paper.id).toBe(true);
    expect(stages.some((m) => has(m, 'stage', 'stageWon'))).toBe(true);
    for (const m of ends) expect(lines(m).some((l) => l.what === 'plume' || l.what === 'plumeWon'), m.paper.id).toBe(true);
    expect(ends.some((m) => has(m, 'plume', 'plumeWon'))).toBe(true);
  });
  it('never says the same thing twice in one paper, counts one of anything wrong, or stops twice', () => {
    for (const { paper: { id }, stories } of mondays) {
      expect(new Set(stories.map((s) => s.headline)).size, id).toBe(stories.length);
      for (const s of stories) expect(`${s.headline} ${s.under}`, id).not.toMatch(/\b1 (crowns|jousts|wins|sacks|weeks|points|challengers)\b|\.\.|[{}]|undefined/);
    }
  });
});

describe('the season is yours', () => {
  /** The last week of the third season, with this much of a lead, and the wagon at the Grand Tourney with nobody in anything. */
  const over = (lead: number): Game => {
    const { stages, house } = grand!, results = stages.results.map((r, i) => (i ? r : { ...r, events: r.events.map((e, n) => (n ? e : { ...e, points: { ...e.points, [house.colours]: lead } })) }));
    const off = setOff({ ...grand!, stages: { ...stages, results } }, 'home');
    if (!off.ok) throw new Error(off.message);
    return holdTheRest(off.game);
  };
  const won = over(900), lost = over(0);
  /** A bad day at the joust, on top. */
  const beaten = (g: Game): Game => { const o = g.competitions.calendar.find((c) => c.competition === 'grand')!; return { ...g, competitions: { ...g.competitions, finished: [{ id: o.id, week: o.week, crowns: 0, renown: 0, hurts: [], finishes: [{ knightId: g.house.knights[0]!.id, place: 8, for: '' }] }] } }; };

  const home = (g: Game): Ride[] => ridesIn(g).filter((r) => r.party.mood !== 'out');

  it('comes home to a parade with the cup, however the day went', () => {
    expect(stageNow(won)?.host).toBeNull();
    const sorry = home(beaten(lost)); expect(sorry.some((r) => r.party.mood === 'lost')).toBe(true); expect(sorry.some((r) => r.party.title)).toBe(false);
    // A quest can also come home on the last morning. Its riders keep their own arrival,
    // then the cup replaces every other tourney procession, even a lost joust.
    const arrivals = home(beaten(won));
    const quests = won.quests.news.filter((n) => n.kind === 'returned');
    const rides = arrivals.slice(quests.length);
    for (const [i, trip] of quests.entries()) {
      expect(arrivals[i]!.key).toBe(`quest/${turnOf(won.house)}/${trip.questId}`);
      expect(arrivals[i]!.party.knights).toEqual(trip.party.map((k) => k.id));
    }
    expect(rides).toMatchObject([{ key: 'title/3', party: { mood: 'won', title: true, cargo: 'seasoncup' } }]);
    // The whole house, but for whoever is away on a quest.
    const away = won.quests.out.flatMap((e) => e.party.map((k) => k.id)), here = won.house.knights.filter((k) => !away.includes(k.id));
    expect(away.length).toBeGreaterThan(0); expect([...rides[0]!.party.knights].sort()).toEqual(here.map((k) => k.id).sort());
    // Whoever lost a horse that day would sooner not.
    const [sad] = here;
    const parade = home({ ...won, house: note(won.house, { what: 'horse', knightId: sad!.id, text: '' }) }).find((r) => r.party.title)!;
    expect(parade.party.knights).not.toContain(sad!.id);
    expect(ridesIn(nextWeek(won)).filter((r) => r.party.title)).toEqual([]);
  });
  it('is the first thing in the paper, whatever else happened', () => {
    const eve = { ...won, house: note({ ...won.house, owed: 40 }, { what: 'horse', text: 'Biscuit has died' }, { what: 'fell', text: 'A house fell.' }) };
    expect(latest(nextWeek(eve))!.lead).toMatchObject({ kind: 'champions' });
    expect(seasonEnd(nextWeek(won), 3)).toMatchObject({ place: 1, champion: won.house.colours });
    const other = nextWeek(lost), end = seasonEnd(other, 3)!;
    expect(end.place).toBeGreaterThan(1);
    expect([latest(other)!.lead, ...latest(other)!.others].map((s) => s.kind)).toContain('season');
  });
  it('says nothing about a season from before anybody counted, or one that isn’t over', () => {
    expect(seasonEnd(grand!)).toBeNull();
    const old = saveOf(nextWeek(won)).sections as Record<string, { past?: unknown }>;
    const back = gameFrom({ ...old, stages: { ...old.stages, past: [] } })!;
    expect(seasonEnd(back, 3)).toBeNull();
    expect(latest(back)!.lead.kind).toBe('champions');
  });
});
