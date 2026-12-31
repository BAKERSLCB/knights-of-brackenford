// The sporting column, checked against two tours' actual draws, rather than against the column writer.
import { describe, expect, it } from 'vitest';
import { telltalesOf } from '../../src/art/knights';
import { CRIER, printCrier, sporting, type Column, type Edition, type SportsDesk } from '../../src/knights/crier';
import { canEnter, CHECKS, enterCompetition, finish, forecastOf, gameFrom, heldToday, houseOfRider, houseThen, isOver, latest, leaveThemToIt, newGame, nextUp, nextWeek, rivalsOf, saveOf, seasonTable, sellKnight, sitOut, whyNot, type Game } from '../../src/knights/game';
import { printed } from '../../src/knights/game/crier';
import { turnOf } from '../../src/knights/house';
import { storyFigure } from '../../src/knights/postcard/moments';
import { countsForPlume, type StageResult } from '../../src/knights/stages';
import { isPassing, type Competition } from '../../src/knights/tourney';
import { counted } from '../../src/utils/count';
import { ordinal } from '../../src/utils/ordinal';
import { setOut } from './onTour';

interface Day { before: Game; after: Game; paper: Edition; lists?: Competition }

/** This house only enters the joust. Keep both the draw as it finished and the edition sold next morning. */
function tour(): Day[] {
  let g = newGame({ seed: 7, name: 'House of Pies', colours: 'dragon' });
  const days: Day[] = [];
  while (g.house.season <= 2) {
    g = setOut(g);
    for (let o = nextUp(g); o; o = nextUp(g)) {
      const id = g.house.knights.find((k) => whyNot(g, o!, k.id) === null)?.id;
      const done = id && countsForPlume({ offer: o }) && canEnter(g, o) ? enterCompetition(g, o.id, [id]) : null;
      if (!done?.ok) { g = sitOut(g); continue; }
      g = done.game;
      while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
      g = finish(g).game;
    }
    const before = g, lists = heldToday(g).find(countsForPlume);
    g = nextWeek(g);
    days.push({ before, after: g, paper: latest(g)!, ...(lists ? { lists } : {}) });
  }
  return days;
}

const days = tour(), day = (kind: Column['kind']): Day => days.find((d) => d.paper.sport?.kind === kind)!;
const reload = (g: Game): Game => gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)))!;
const name = (g: Game, house: Game['house']['colours']): string => houseThen(g, house, turnOf(g.house));

describe('the sporting press', () => {
  it('shares the small ads, leaves the opening and quiet weeks alone and never repeats a column in the back issues', () => {
    const kinds = new Set<string>();
    for (const { before, after, paper, lists } of days) {
      const { sport, week, season, lead, others, ads, id } = paper;
      expect(others.length).toBeLessThanOrEqual(CRIER.others);
      expect(ads.length + Number(!!sport)).toBe(CRIER.ads);
      expect(paper.crowns).toEqual(after.house.lastWeek!.crowns);
      expect(paper.renown).toEqual(after.house.lastWeek!.renown);
      if (!sport) continue;
      expect(season === 1 && week <= 4, id).toBe(false);
      expect(lead.kind).not.toBe('quiet');
      expect(lists && isOver(lists), id).toBe(true);
      expect(before.crier.back.every((p) => p.sport?.kind !== sport.kind), id).toBe(true);
      expect(after.crier.back.length).toBeLessThanOrEqual(CRIER.memory);
      expect(latest(reload(after))).toEqual(paper);
      if (season === 2) kinds.add(sport.kind);
      for (const face of sport.faces) {
        const e = lists!.entrants.find((r) => r.id === face.id)!;
        expect(isPassing(e)).toBe(false);
        expect(face).toMatchObject({ name: e.name, house: e.house });
        expect(face.figure.traits ?? []).toEqual(telltalesOf(e));
        expect(Object.keys(face.figure).every((k) => ['look', 'mount', 'traits'].includes(k))).toBe(true);
        expect(`${sport.text} ${sport.source}`).toContain(name(before, e.house));
      }
    }
    expect(kinds).toEqual(new Set(['forecast', 'barb', 'form', 'team', 'rumour']));
  });

  it('quotes what Wat actually wrote, and separates places on form from places in the clerk’s table', () => {
    const first = day('forecast'), prediction = forecastOf(first.before)!;
    expect(first.paper.sport!.text).toBe(`“${prediction.line}”`);
    expect(first.paper.sport!.source).toContain(ordinal(seasonTable(first.before).find((r) => r.house === first.before.house.colours)!.place));
    for (const { before, paper: { sport } } of days) {
      if (sport?.kind !== 'form') continue;
      const table = seasonTable(before), side = table.find((r) => sport.text.startsWith(name(before, r.house)))!;
      const wins = (without: number) => {
        const stages = before.stages.results.slice(0, before.stages.results.length - without).slice(-2);
        return (house: typeof side.house) => stages.flatMap((s) => s.events).filter((e) => e.house === house).length;
      };
      const rank = (count: ReturnType<typeof wins>): number => table.filter((r) => count(r.house) > count(side.house)).length + 1;
      expect(rank(wins(0))).toBeLessThan(rank(wins(1)));
      expect(sport.text).toContain(ordinal(rank(wins(0))));
      expect(sport.text).toContain(ordinal(rank(wins(1))));
      expect(sport.source).toContain(counted(wins(0)(side.house), 'event win'));
      expect(sport.source).toContain(`Officially ${ordinal(side.place)}.`);
    }
  });

  it('picks the two actual joust finalists for the team and names the rival who actually faced our knight', () => {
    for (const { paper, lists } of days) {
      const s = paper.sport;
      if (s?.kind === 'team') {
        const last = lists!.bouts[lists!.bouts.length - 1]!;
        expect(last.by).not.toBe('walkover');
        expect(s.faces.map((f) => f.id).sort()).toEqual([last.left, last.right].sort());
        for (const f of s.faces) expect(s.text).toContain(f.name);
      }
      if (s?.kind === 'barb') {
        const rival = s.faces[0]!, b = lists!.bouts.find((x) => [x.left, x.right].includes(rival.id) && lists!.mine.some((id) => id === x.left || id === x.right))!;
        expect(b.by).not.toBe('walkover');
        expect(s.source).toContain(b.winner === rival.id ? 'after beating' : 'after losing to');
        expect(s.source).toContain(lists!.entrants.find((e) => lists!.mine.includes(e.id))!.name);
      }
    }
  });

  it('marks speculation about the winner and the house they beat, and leaves out a completed sale', () => {
    const { before, after, lists, paper: { sport } } = day('rumour'), last = lists!.bouts[lists!.bouts.length - 1]!;
    const winner = lists!.entrants.find((e) => e.id === last.winner)!, lost = lists!.entrants.find((e) => e.id !== last.winner && [last.left, last.right].includes(e.id))!;
    expect(sport!.title).toBe('Transfer rumour');
    expect(sport!.text).toContain(name(before, lost.house));
    expect(sport!.faces[0]!.id).toBe(winner.id);
    expect(sport!.text).toContain(winner.name);
    expect(sport!.text).toContain('?');
    const press = { ...after, crier: before.crier, competitions: before.competitions, stages: before.stages };
    const turn = turnOf(before.house), sale = { turn, what: 'sold' as const, from: winner.house, house: lost.house, who: { id: winner.id, title: winner.name }, crowns: 147 };
    const report = latest(printed({ ...press, houses: { ...press.houses, moves: [sale] } }))!;
    expect(report.sport?.kind).not.toBe('rumour');
    expect(report.elsewhere?.join(' ')).toContain(winner.name);
    const secret = { house: lost.house, people: [lost.id] }, ours = { house: before.house.colours, people: [] };
    const whispered: Game = { ...press,
      memory: { ...press.memory, facts: [...press.memory.facts, { turn, what: 'tricked', by: secret, to: ours, weight: -2, knows: [secret] },
        { turn, what: 'caught', by: ours, to: secret, weight: -1, knows: [ours] }] },
      bids: { ...press.bids, open: [{ turn, id: 'torra', house: lost.house, crowns: 23991, more: 28419 }], asked: { turn, house: winner.house, id: winner.id } },
    };
    expect(latest(printed(whispered))).toEqual(latest(printed(press)));
  });

  it('keeps a knight on the page after they really are sold, even across a reload', () => {
    const { after, paper } = days.find((d) => d.paper.lead.kind === 'win' && d.paper.lead.portrait)!;
    const id = paper.lead.knightId!, to = rivalsOf(after)[0]!.house, picture = storyFigure(after, paper.lead)!;
    const sold = sellKnight(after, id, to, 160, 'A fair price.');
    if (!sold.ok) throw new Error(sold.message);
    const g = reload(sold.game);
    expect(houseOfRider(g, id)).toBe(to);
    expect(latest(g)).toEqual(paper);
    expect(storyFigure(g, latest(g)!.lead)).toEqual(picture);
    expect(CHECKS.crier!(g.crier)).toBeNull();
    const { sport: _, ...old } = paper, { portrait: __, ...lead } = old.lead;
    expect(CHECKS.crier!({ back: [{ ...old, lead }] })).toBeNull();
    expect(storyFigure(after, lead)?.look).toEqual(picture.look);
  });
});

describe('the editor', () => {
  const houses = [{ house: 'dragon', name: 'Pies' }, { house: 'emerald', name: 'Grubb' }, { house: 'lastlight-teal', name: 'Strake' }] as const;
  const stage = (week: number, i: number): StageResult => ({
    id: String(week), done: true, week, host: 'dragon', events: [{ id: String(week), competition: 'lists', house: houses[i]!.house, points: { [houses[i]!.house]: 10 } }],
  });
  const desk: SportsDesk = { season: 2, week: 6, results: [stage(2, 0), stage(4, 0), stage(6, 2)], houses, moved: [], forecast: null };

  it('only counts completed stages and keeps equal form even when the points table splits the tie', () => {
    const piece = sporting(desk, [])!;
    expect(piece.kind).toBe('form');
    expect(piece.text).toBe(`Strake climb from joint ${ordinal(2)} to joint ${ordinal(1)}.`);
    expect(piece.source).toContain('1 event win in the last 2 stages');
    expect(piece.source).toContain(`Officially ${ordinal(2)}.`);
    expect(sporting({ ...desk, results: [...desk.results, stage(8, 1)] }, [])).toEqual(piece);
    expect(sporting({ ...desk, results: [] }, [])).toBeNull();
    expect(sporting({ ...desk, results: [{ ...stage(6, 1), done: false }] }, [])).toBeNull();
    expect(sporting({ ...desk, results: [stage(2, 0), stage(4, 0), stage(6, 0)] }, [])).toBeNull();
  });

  it('quotes the saved prediction after the first result, never another year’s', () => {
    const forecast = { season: 2, place: 6, line: 'Sixth. Nice hats. No spine.' };
    const opening = { ...desk, week: 2, results: [stage(2, 0)], forecast };
    expect(sporting(opening, [])).toMatchObject({ kind: 'forecast', text: `“${forecast.line}”` });
    expect(sporting({ ...opening, season: 3 }, [])).toBeNull();
    expect(sporting({ ...opening, forecast: null }, [])).toBeNull();
  });

  it('leaves the quiet and the grieving alone, and keeps every account', () => {
    const { after: { house }, paper: { sport } } = day('team');
    const issue = (what?: string) => printCrier({ house: { ...house, owed: 0, lastWeek: { ...house.lastWeek!, lines: what ? [{ what, text: 'Something happened.', told: { name: 'Rose' } }] : [] } }, sport: sport!, elsewhere: ['A sale.'] })!;
    expect(issue().lead.kind).toBe('quiet');
    for (const what of [undefined, 'lostBelow', 'leftBelow', 'horse', 'fell']) {
      const paper = issue(what);
      expect(paper.sport).toBeUndefined();
      expect(paper.crowns).toEqual(house.lastWeek!.crowns);
      expect(paper.renown).toEqual(house.lastWeek!.renown);
    }
    expect(issue('lostBelow')).toMatchObject({ lead: { kind: 'lostBelow' }, ads: [], others: [] });
    expect(issue('lostBelow').elsewhere).toBeUndefined();
  });

  it('mentions the ladle only for the rider who really used one and won a joust, once in the run of back issues', () => {
    const { lists: c, after: { house } } = days.find((d) => d.paper.lead.kind === 'win' && d.lists)!;
    const winner = c!.bouts[c!.bouts.length - 1]!.winner;
    const paper = (id: string, back: Edition[] = []) => printCrier({ house: { ...house, lastWeek: { ...house.lastWeek!, lines: [] } }, back,
      competitions: [{ ...c!, entrants: c!.entrants.map((e) => e.id === id ? { ...e, fitted: 'ladle' as const } : e) }] })!;
    const win = paper(winner);
    expect(win.lead).toMatchObject({ kind: 'win', knightId: winner, line: 'win.ladle' });
    expect(paper(winner, [win]).lead.line).not.toBe('win.ladle');
    expect(paper(c!.entrants.find((e) => e.id !== winner)!.id).lead.line).not.toBe('win.ladle');
  });
});
