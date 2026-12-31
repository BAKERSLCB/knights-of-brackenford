// One career through all the Monday papers. Replay a few forks from the same saved slots.
import { describe, expect, it, vi } from 'vitest';
import { chapter } from '../../src/labs/knights/story/chapter';
import { storyLabRequested } from '../../src/labs/knights/route';
import * as G from '../../src/knights/game';
import { sellKnight } from '../../src/knights/game/memory';
import { goHome } from '../../src/knights/delve';
import { knightIn } from '../../src/knights/house';
import { decodeSave } from '../../src/knights/save/envelope';
import { storySave } from './storyBots';
import { careerSaves, gooseSave, graveSave } from './storySaves';

function resume(game: G.Game): G.Game {
  const opened = decodeSave(storySave(game), G.CHECKS);
  if (opened.status !== 'ok') throw new Error('Could not reopen the house');
  return G.gameFrom(opened.saved.sections)!;
}

describe('Briarwood, from a short first year to Torra’s retirement', () => {
  const files = careerSaves();

  it('offers the practice book only in testing builds', () => {
    expect(storyLabRequested('#storylab')).toBe(true);
    expect(storyLabRequested('#storylab?in')).toBe(true);
    expect(storyLabRequested('#storylabs')).toBe(false);
    vi.stubEnv('VITE_RELEASE', 'yes');
    try { expect(storyLabRequested('#storylab?in')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });

  it('keeps a practice choice in memory for one visit and refuses writes after closing', () => {
    const { game, book } = chapter(files.home);
    expect(game).not.toBe(files.home);
    expect(game.house.knights).not.toBe(files.home.house.knights);
    const fitted = G.saveOf(G.fitHand(game, 'ladle'));
    expect(book.save(fitted)).toEqual({ ok: true, revision: 2 });
    expect(book.save({ ...fitted, sections: { house: {} } })).toMatchObject({ ok: false, reason: 'invalid' });
    book.close();
    expect(book.save(fitted)).toMatchObject({ ok: false, reason: 'closed' });
    expect(G.atSmith(chapter(files.home).game)?.id).toBe('torra');
  });

  it('lets a house stay quiet through its first winter, or make one promise the following spring', () => {
    const spring = G.nextWeek(resume(files.last));
    expect(spring.house).toMatchObject({ season: 2, week: 1 });
    expect(G.knightOfSeason(spring, 1)).toBeNull();
    const silent = resume(G.speakUp(G.leaveTable(spring), 'quiet'));
    expect(G.sworn(silent)).toBeNull();
    expect(G.speakUp(silent, 'bold')).toBe(silent);
    expect(G.nextWeek(silent).house).toEqual(G.nextWeek(files.spring).house);
    expect(G.sworn(resume(files.boast))).toMatchObject({ kind: 'bold', place: 5 });
  });

  it('pays for the spare horse the wagon suggests, even at a stage where the house has no chariot', () => {
    // Stabling at week eight costs four crowns per horse. The trip includes a fifth for the wagon.
    const paper = files.lists.crier.back.find((p) => p.week === 8 && p.season === 2);
    expect(paper?.crowns).toEqual({ from: 754, to: 642 });
    expect(files.lists.stages.trip?.party).toEqual(['cael', 'pip', 'aldous', 'torra']);
    expect(files.lists.house.crowns).toBe(421);
  });

  it('leaves the same party and ordinary haul intact if they walk away from the crown', () => {
    const wall = resume(files.wall), offer = G.wallIn(wall)!;
    const passed = resume(G.passWall(wall, offer));
    expect(G.reachIn(passed, offer)).toBe(passed);
    expect(passed.delve.trip!.now.party).toEqual(wall.delve.trip!.now.party);
    const home = G.step(passed, goHome(passed.delve.trip!.now)), taken = resume(files.taken);
    expect(G.atSmith(home)).toBeNull();
    expect(knightIn(home.house, 'torra')!.look).toEqual(knightIn(wall.house, 'torra')!.look);
    expect(G.reachIn(taken, offer)).toBe(taken);
    const paid = G.step(taken, goHome(taken.delve.trip!.now));
    expect(paid.house.crowns - home.house.crowns).toBe(500);
    expect(paid.house.renown - home.house.renown).toBe(40);
    expect(G.atSmith(resume(paid))?.id).toBe('torra');
    const fitted = resume(G.fitHand(resume(files.home), 'ladle'));
    expect(fitted.house).toEqual(resume(files.smith).house);
    expect(G.fitHand(fitted, 'hook')).toBe(fitted);
  });

  it('keeps the rider in the draw, in print and in the book, even if she is sold after the final', () => {
    const lists = resume(files.lists), press = resume(files.press), front = G.latest(press)!;
    expect(lists.competitions.running!.entrants.find((k) => k.id === 'torra')).toMatchObject({ house: 'lastlight-teal', fitted: 'ladle' });
    expect(front.lead).toMatchObject({ kind: 'win', knightId: 'torra', portrait: { look: { fitted: 'ladle' } } });
    expect(front.sport).toMatchObject({ kind: 'barb', faces: [{ name: 'Beatrix', house: 'dragon' }] });
    expect(front.sport?.source).toContain('after losing to Torra');
    const sold = G.rivalsOf(press).map((h) => sellKnight(press, 'torra', h.house, 25, 'At the fair')).find((r) => r.ok);
    if (!sold?.ok) throw new Error('No buyer for Torra');
    const moved = resume(sold.game);
    expect(G.latest(moved)).toEqual(front);
    expect(G.careerPage(moved, 'torra')).toMatchObject({ departed: { how: 'sold' }, colours: 'lastlight-teal', figure: { look: { fitted: 'ladle' } } });
    expect(G.rivalsOf(moved).flatMap((h) => h.riders).find((r) => r.id === 'torra')?.look.fitted).toBe('ladle');
  });

  it('settles a skipped Grand and a missed boast once, and never casts a vote on reload', () => {
    const settled = resume(G.nextWeek(resume(files.winter)));
    expect(G.boastResult(settled, 2)).toMatchObject({ kept: false, points: 10, place: 8 });
    expect(G.atLongTable(settled)?.houses[7]).toMatchObject({ name: 'Briarwood', points: 10 });
    expect(settled.house.crowns).toBe(706);
    expect(G.tableScenes(resume(files.bill)).filter((s) => s.kind === 'boast')).toHaveLength(1);
    const vote = resume(files.vote);
    expect(G.knightOfSeason(G.leaveTable(vote), 2)).toBeNull();
    const honour = resume(G.voteFor(vote, 'torra'));
    expect(G.voteFor(honour, 'cael')).toBe(honour);
    expect(G.tableScenes(honour).filter((s) => s.kind === 'farewell')).toHaveLength(2);
    const page = G.careerPage(resume(files.hall), 'torra')!;
    expect(page).toMatchObject({ byname: 'of the Ladle', colours: 'lastlight-teal', awards: [2], departed: { how: 'retired', turn: 30 },
      counted: { starts: 1, firsts: 1, ridden: 3, won: 3 }, figure: { look: { fitted: 'ladle' } } });
    expect(page.years[0]?.starts).toBe(0);
    expect(page.years[1]?.tale).toContain("Champions' Joust");
    expect(G.guestsFor(G.nextWeek(resume(files.hall)), 'torra')).toEqual([]);
  });

  it('prints the true goose ending, and sets everything else aside for a death below', () => {
    for (const win of [true, false]) {
      const g = resume(gooseSave(win));
      expect(G.homeThisWeek(g)[0]?.success).toBe(win);
      expect(G.latest(g)?.lead.headline).toBe(win ? 'Goose appoints itself constable' : 'Goose still at large');
    }
    const grave = resume(graveSave()), paper = G.latest(grave)!;
    expect(paper).toMatchObject({ lead: { kind: 'lostBelow' }, others: [], ads: [] });
    expect(paper.sport).toBeUndefined();
    expect(G.guestsFor(grave, 'aldous')).toEqual([]);
    expect(G.atLongTable(grave)).toBeNull();
  });
});
