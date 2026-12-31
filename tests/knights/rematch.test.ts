// These are real, playable weeks. No arranged contracts, results, training gains or kit.
import { describe, expect, it } from 'vitest';
import * as G from '../../src/knights/game';
import { knightIn } from '../../src/knights/house';
import { readHouseFile } from '../../src/knights/ui/houseFile';
import { chapter } from '../../src/labs/knights/story/chapter';
import { aimHigh, pipStory } from '../../src/labs/knights/story/pip';
import { storyLabRequested } from '../../src/labs/knights/route';
import { storySave } from './storyBots';

const book = pipStory();
let page = book.next();
while (!page.done) page = book.next();
const { lists, home, automatic, defense, paper, hill } = page.value;

const pip = (g: G.Game) => knightIn(g.house, 'pip')!;
const running = (g: G.Game) => g.competitions.running!;
const high = (g: G.Game) => G.toMine(G.rideCall(g, 'high').game);
const spot = (g: G.Game) => G.seasonTable(g).findIndex((r) => r.house === g.house.colours) + 1;
const foe = (g: G.Game) => G.riderIn(g, running(g), G.nextJoust(running(g))!.right);

/** Use the same preview as the file picker. A jump into practice also takes a fresh copy. */
async function carry(g: G.Game): Promise<G.Game> {
  const file = await readHouseFile(new Blob([storySave(g)]));
  if (!file.ok) throw new Error(file.message);
  const imported = G.gameFrom(file.change.sections)!;
  expect(G.saveOf(imported)).toEqual(G.saveOf(chapter(g).game));
  return imported;
}

describe('Pip’s rematch on seed 141', () => {
  it('keeps the same riders and draw and pays for both ways of training', () => {
    expect(storyLabRequested('#storylab?story=pip&in')).toBe(true);
    expect(lists.house.week).toBe(4);
    expect(foe(lists).name).toBe('Rohese');
    expect(pip(home).stats.defense).toBe(25);
    expect(home.rivals.rivals[foe(lists).id]).toMatchObject({ met: 1, won: 0 });
    expect(pip(automatic).priority).toBeUndefined();
    expect(pip(automatic).stats).toMatchObject({ defense: 26, speed: 51 });
    expect(pip(defense).stats).toMatchObject({ defense: 27, speed: 50 });
    expect(pip(defense).lesson).toEqual({ turn: 5, stat: 'defense', points: 2 });
    expect(defense.armoury).toEqual(automatic.armoury);
    expect(running(defense).offer).toEqual(running(automatic).offer);
    expect(running(defense).entrants.filter((e) => e.id !== 'pip')).toEqual(running(automatic).entrants.filter((e) => e.id !== 'pip'));
    for (const g of [automatic, defense]) {
      expect(g.house).toMatchObject({ name: 'Briarwood', week: 6, crowns: 70 });
      expect(foe(g).id).toBe(foe(lists).id);
      expect(running(g).calls).toEqual([]);
    }
  });

  it('moves one live semi-final, pays once, then prints the right story and table', async () => {
    for (const [start, trained] of [[automatic, false], [defense, true]] as const) {
      const semi = high(high(start));
      expect(running(semi).bouts[0]).toMatchObject({ winner: 'pip', fallen: foe(lists).id, score: { left: 8, right: 4 } });
      expect(foe(semi).name).toBe('Jocelot');
      const paused = await carry(high(semi));
      expect(running(paused).calls).toEqual(['high']);
      expect(foe(paused)).toEqual(foe(semi));
      const next = G.rideCall(paused, 'high');
      expect(next.joust.score).toEqual({ left: 4, right: trained ? 5 : 7 });
      const paid = await carry(aimHigh(G.toMine(next.game)));
      expect(paid.competitions.running).toBeNull();
      expect(paid.house.crowns).toBe(trained ? 290 : 200);
      expect(paid.competitions.finished.filter((r) => r.id === 's1-w6-lists')).toHaveLength(1);
      expect(pip(paid).record.won).toBe(trained ? 2 : 1);
      if (trained) {
        const { ridden } = paid.competitions, bouts = ridden[ridden.length - 1]!.bouts;
        expect(bouts.find((b) => b.label === 'Semi-final' && b.left === 'pip')).toMatchObject({ winner: 'pip', by: 'sudden death', score: { left: 10, right: 9 }, lame: 'pip' });
        expect(bouts[bouts.length - 1]).toMatchObject({ by: 'walkover', left: 'pip' });
      }
      const monday = await carry(G.nextWeek(paid));
      expect(monday.house).toMatchObject({ week: 7, crowns: trained ? 265 : 175 });
      expect(G.latest(monday)?.lead.headline).toBe(trained ? 'Peace breaks out' : 'Pip dismounts early');
      expect(spot(monday)).toBe(trained ? 5 : 7);
      if (trained) expect(monday.crier).toEqual(paper.crier);
      expect(running(start).calls).toEqual([]);
    }
  });

  it('keeps the record and the real gear over winter, ready to go below with Pip', async () => {
    const spring = await carry(hill);
    expect(spring.house).toMatchObject({ season: 2, week: 5, crowns: 132 });
    expect(G.seasonEnd(spring, 1)).toMatchObject({ place: 8, points: 8 });
    expect(spring.rivals.rivals[foe(lists).id]).toMatchObject({ met: 2, won: 1, settled: 1, last: { season: 1, week: 6 } });
    expect(pip(spring)).toMatchObject({ priority: 'defense', record: { ridden: 4, won: 2, unhorsings: 1 } });
    expect(G.whyNotDown(spring)).toBeNull();
    const down = G.goDown(spring, G.packFor(spring));
    if (!down.ok) throw new Error(down.message);
    const entered = await carry(down.game);
    expect(entered.delve.trip!.now.floor).toBe(1);
    expect(G.packFor(spring).party.map((k) => k.who)).toContain('pip');
    expect(entered.armoury).toEqual(down.game.armoury);
  });
});
