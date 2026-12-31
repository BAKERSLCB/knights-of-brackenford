import { describe, expect, it } from 'vitest';
import type { HouseId } from '../../src/art/knights';
import { DELIVERY, pigeonPost } from '../../src/art/knights/pigeon';
import { PIGEON, tableNews } from '../../src/knights/crier';
import * as G from '../../src/knights/game';
import { leftThere } from '../../src/knights/game/below';
import { knightIn } from '../../src/knights/house';
import type { EventResult, StageResult } from '../../src/knights/stages';
import { lordLook } from '../../src/knights/ui/lordFaces';
import { resultsFor } from '../../src/knights/ui/results';
import { RESULTS_CSS } from '../../src/knights/ui/resultsStyle';
import { comfortProblems } from '../../src/knights/ui/rules';
import { pigeonWeek } from '../../src/labs/knights/story/results';
import { storySave } from './storyBots';

const houses = ['lastlight-teal', 'silverwind', 'dragon'] as const;
const [ours, other, third] = houses;
const stage = (week: number, house: HouseId, points: EventResult['points']): StageResult => ({
  id: String(week), week, host: other, done: true, events: [{ id: 'lists', competition: 'lists', house, points }],
});
const must = (r: { ok: true; game: G.Game } | { ok: false; message: string }) => {
  if (!r.ok) throw new Error(r.message);
  return r.game;
};

describe('The last pigeon in the Crier', () => {
  const before = pigeonWeek(), after = G.nextWeek(before);
  it('shows the two real Calendar rows at each end of a week away from the lists', () => {
    const news = resultsFor(after)!;
    expect(before.house).toMatchObject({ week: 6, crowns: 337 });
    expect(after.house).toMatchObject({ week: 7, crowns: 312 });
    expect(news).toMatchObject({ missed: 2, events: 2, crossed: true, urgent: false, who: 'hedge',
      quote: 'Past you. Mind the hedge.', us: { was: { place: 5, points: 1 }, now: { place: 8, points: 1 } },
      them: { was: { place: 7, points: 1 }, now: { place: 3, points: 13 } } });
    for (const { now, was } of [news.us, news.them]) {
      expect(was).toEqual(G.seasonTable(before).find((r) => r.house === now.house));
      expect(now).toEqual(G.seasonTable(after).find((r) => r.house === now.house));
    }
    const stayed = G.nextWeek(must(G.setOffWith(before, 'home')));
    expect(resultsFor(stayed)).toEqual(news);
    expect(stayed.house.crowns).toBe(after.house.crowns);
  });

  it('counts only the event missed if Pip goes on his own', () => {
    const alone = must(G.setOffWith(before, 'alone', [], ['pip']));
    let game = G.toMine(must(G.enterCompetition(alone, G.nextUp(alone)!.id, ['pip'])));
    while (!G.isOver(game.competitions.running!)) game = G.leaveThemToIt(game);
    const paper = G.nextWeek(G.finish(game).game);
    expect(resultsFor(paper)).toMatchObject({ missed: 1, events: 2 });
    expect(resultsFor(paper)!.us.now).toEqual(G.seasonTable(paper).find((r) => r.house === ours));
  });

  it('can be read and reopened without writing to a slot or changing the next week', () => {
    const slot = storySave(after);
    const { sections } = JSON.parse(slot), reopened = G.gameFrom(sections)!;
    expect(resultsFor(reopened)).toEqual(resultsFor(after));
    expect(storySave(after)).toBe(slot);
    // Loading supplies old defaults first, so the keys of 'house' can be in a different order.
    expect(JSON.parse(storySave(reopened)).sections).toEqual(sections);
    expect(G.undone(reopened)).toEqual(G.undone(after));
    expect(JSON.parse(storySave(G.nextWeek(reopened))).sections).toEqual(JSON.parse(storySave(G.nextWeek(after))).sections);
  });

  it('leaves the first four weeks, weeks at home, late papers and season honours alone', () => {
    let game = G.newGame({ seed: 141, name: 'Briarwood', colours: ours });
    for (let week = 1; week <= 4; week++) {
      game = G.nextWeek(game);
      expect(resultsFor(game)).toBeNull();
    }
    expect(resultsFor(before)).toBeNull();
    expect(resultsFor(G.nextWeek(after))).toBeNull();
    expect(resultsFor({ ...after, crier: before.crier })).toBeNull();
    expect(resultsFor({ ...after, stages: before.stages })).toBeNull();
    while (game.house.season === 1) game = G.nextWeek(game);
    expect(G.atLongTable(game)).toBeTruthy();
    expect(resultsFor(game)).toBeNull();
    expect(resultsFor(G.leaveTable(game))).toBeNull();
  });

  it('yields the lead to expiring decisions and stays away from a loss or rescue', () => {
    const urgent = G.nextWeek(G.nextWeek(after));
    expect(G.undone(urgent).length).toBeGreaterThan(0);
    expect(resultsFor(urgent)?.urgent).toBe(true);
    for (const what of ['lostBelow', 'leftBelow', 'fetched', 'horse', 'fell', 'hand'] as const) {
      const week = after.house.lastWeek!;
      const lastWeek = { ...week, lines: [...week.lines, { what, text: 'A serious matter' }] };
      expect(resultsFor({ ...after, house: { ...after.house, lastWeek } })).toBeNull();
    }
    const head = G.packFor(after).party[0]!;
    const who = G.asDelver(after, knightIn(after.house, head.who)!, head.kit);
    const missing = leftThere(after, { who, floor: 5, foe: 'troll', tell: 'ceiling' }, G.nextHomeTurn(after)!);
    expect(resultsFor(missing)).toBeNull();
  });
});

describe('What the clerk will say', () => {
  const opening = stage(2, other, { [ours]: 7, [other]: 10, [third]: 0 });
  it('invents neither a place on the first table nor a result before the end', () => {
    expect(tableNews(houses, [opening], 2)).toMatchObject({ us: { was: null }, them: { was: null }, crossed: false });
    expect(tableNews(houses, [], 2)).toBeNull();
    expect(tableNews(houses, [opening], 3)).toBeNull();
    expect(tableNews(houses, [{ ...opening, done: false }], 2)).toBeNull();
    expect(tableNews(houses, [{ ...opening, events: [] }], 2)).toBeNull();
    expect(tableNews(houses, [{ ...opening, host: null }], 2)).toBeNull();
    expect(tableNews(houses, [opening, stage(4, other, {})], 4)).toBeNull();
    expect(tableNews(houses, [stage(2, other, { [other]: 0 })], 2)).toBeNull();
  });

  it('distinguishes the clerk from a win on equal points, even on a change of place', () => {
    const clerk = tableNews(houses, [opening, stage(4, ours, { [ours]: 10, [other]: 7 })], 4)!;
    expect(clerk).toMatchObject({ crossed: true, tie: 'clerk', us: { now: { place: 1, points: 17 } } });
    expect(PIGEON.reply('hedge', clerk).quote).toMatch(/clerk/);
    const wins = tableNews(houses, [opening, stage(4, third, { [ours]: 4, [other]: 1, [third]: 10 })], 4)!;
    expect(wins).toMatchObject({ crossed: false, tie: 'wins', them: { now: { place: 1, points: 11 } } });
    expect(PIGEON.reply('hedge', wins).quote).toMatch(/our wins/);
  });

  it('names the actual house we passed and leaves a real zero alone', () => {
    const up = tableNews(houses, [opening, stage(4, ours, { [ours]: 10, [other]: 4 })], 4)!;
    expect(up).toMatchObject({ crossed: true, them: { now: { house: other } } });
    expect(PIGEON.reply('hedge', up).quote).toMatch(/stop you/);
    const same = tableNews(houses, [opening, stage(4, other, { [ours]: 0, [other]: 10 })], 4)!;
    expect(same).toMatchObject({ missed: 0, crossed: false });
    expect(PIGEON.reply('hedge', same).quote).toMatch(/Still/);
    expect(PIGEON.place(same.us.was!.place, same.us.now.place)).toBe('Still 2nd');
  });

  it('lets a neighbour who fell a place look sorry about it, even if still ahead', () => {
    const first = stage(2, other, { [ours]: 1, [other]: 10, [third]: 7 });
    const second = stage(4, third, { [ours]: 1, [other]: 1, [third]: 10 });
    const news = tableNews(houses, [first, second], 4)!;
    expect(PIGEON.reply('hedge', news)).toEqual({ pleased: false, quote: 'Down to 2nd? Count again.' });
  });

  it('keeps the same woodcut after a flight, a skip and a quiet arrival', () => {
    expect(comfortProblems(RESULTS_CSS)).toEqual([]);
    const draw = () => pigeonPost(lordLook('hedge'), other, true);
    const once = draw(), end = draw()(DELIVERY.end).data;
    for (const ms of [0, DELIVERY.land, DELIVERY.drop, DELIVERY.read]) {
      expect(once(ms).data.every((n, i) => n === end[i])).toBe(false);
      expect(once(DELIVERY.end).data.every((n, i) => n === end[i])).toBe(true);
    }
  });
});
