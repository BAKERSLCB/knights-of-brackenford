// The wheelwright has five samples. The stage still has one eight-space wagon.
import { describe, expect, it, vi } from 'vitest';
import { coachArt } from '../../src/art/knights/road/carriage';
import { departureArt } from '../../src/art/knights/road/wagon';
import { placeName, saveOf, stageKits, whyNotGo } from '../../src/knights/game';
import { packFor, spaceFor, STAGES } from '../../src/knights/stages';
import { CARGO_IDS, type CargoId, type Stop } from '../../src/knights/tourney';
import { missedEvents } from '../../src/knights/ui/departure';
import { comfortProblems } from '../../src/knights/ui/rules';
import { wagonLabRequested } from '../../src/labs/knights/route';
import { chapter } from '../../src/labs/knights/story/chapter';
import { announced, buy, inventory, loadFor, quote, RACER, ROW, sampleDays, sampleLoad, SAMPLES, start } from '../../src/labs/knights/wagon/state';
import { WORKSHOP_CSS } from '../../src/labs/knights/wagon/style';

/** Count legal subsets, and those where adding one more item requires leaving another behind. */
function count(items: readonly CargoId[], room: number): [number, number] {
  let legal = 0, full = 0;
  for (let set = 0; set < 2 ** items.length; set++) {
    const cargo = items.filter((_, i) => set & (1 << i)), left = room - spaceFor(cargo);
    if (left < 0) continue;
    legal++;
    if (items.every((id) => cargo.includes(id) || STAGES.spaces[id] > left)) full++;
  }
  return [legal, full];
}

describe('the wheelwright', () => {
  const { game, stops: { bows, race } } = sampleDays();

  it('opens only at its own testing address', () => {
    for (const hash of ['#wagonlab', '#wagonlab?in', '#wagonlab?week=6']) expect(wagonLabRequested(hash)).toBe(true);
    for (const hash of ['#house', '#wagonlabs', '#house?week=6']) expect(wagonLabRequested(hash)).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(wagonLabRequested('#wagonlab?week=6')).toBe(false); }
    finally { vi.unstubAllEnvs(); }
    expect(comfortProblems(WORKSHOP_CSS)).toEqual([]);
  });

  it('reopens Lady Marrowfat’s week in a checked, disposable copy with the actual eight-space rule', () => {
    const story = chapter(game);
    expect(story.game).not.toBe(game);
    expect(story.game.house.week).toBe(6);
    expect(placeName(story.game, bows)).toBe('Lady Marrowfat’s stage');
    expect(loadFor(bows, 'household')).toEqual(packFor(stageKits(story.game, bows).kits));
    expect(whyNotGo(story.game, 'wagon', loadFor(bows, 'household'))).toBeNull();
    expect(whyNotGo(story.game, 'wagon', loadFor(bows, 'tournament'))).toContain('too many');
    story.book.close();
    expect(story.book.save(saveOf(story.game)).ok).toBe(false);
    expect(chapter(game).game.house.crowns).toBe(game.house.crowns);
  });

  it('shows the purse before a trade, respects the cart reserve and refuses downgrades', () => {
    const initial = start(game);
    expect(initial).toEqual({ own: 'household', crowns: 293, reserve: false });
    expect(quote(initial, 'borrowed')).toBeNull();
    expect(buy(initial, 'borrowed')).toBe(initial);
    expect(quote(initial, 'tournament')).toEqual({ price: 110, left: 183, short: 0 });
    const saving = { ...initial, reserve: true };
    const trial = buy(saving, 'tournament');
    expect(trial.crowns).toBeGreaterThanOrEqual(RACER);
    expect(quote(trial, 'noble')).toEqual({ price: 100, left: 83, short: 7 });
    expect(buy(trial, 'noble')).toBe(trial);
    expect(buy(trial, 'household')).toBe(trial);
    const upgraded = buy({ ...trial, reserve: false }, 'royal');
    expect(upgraded).toEqual(buy(initial, 'royal'));
    expect(upgraded.crowns).toBe(13);
    expect(start(game)).toEqual(initial);
    expect(STAGES.wagon).toBe(8);
  });

  it('keeps a custom load and adds only what really fits in the larger sample', () => {
    const swap = loadFor(bows, 'household').map((id) => id === 'smith' ? 'armour' : id);
    const edits = new Map([['household' as const, swap]]);
    const bigger = sampleLoad(bows, 'tournament', edits);
    expect(spaceFor(swap)).toBe(8);
    expect(spaceFor(bigger)).toBe(10);
    expect(bigger).toEqual([...swap, 'smith']);
    expect(sampleLoad(bows, 'noble', edits)).toContain('feast');
    expect(sampleLoad(bows, 'household', edits)).toBe(swap);
    expect(sampleLoad(bows, 'borrowed', edits)).toEqual(loadFor(bows, 'borrowed'));
    for (let mask = 0; mask < 2 ** CARGO_IDS.length; mask++) {
      const cargo = CARGO_IDS.filter((_, i) => (mask & (1 << i)) !== 0);
      if (spaceFor(cargo) > 8) continue;
      const next = sampleLoad(bows, 'tournament', new Map([['household', cargo]]));
      expect(next).toEqual(expect.arrayContaining(cargo));
      expect(spaceFor(next)).toBeLessThanOrEqual(10);
    }
  });

  it('tests the actual load on the other programme before repacking it', () => {
    const original = loadFor(bows, 'household');
    expect(missedEvents(bows, original)).toEqual([]);
    expect(missedEvents(race, original)).toEqual(['The Chariot Race', 'The Beast Pen']);
    expect(missedEvents(race, loadFor(race, 'borrowed'))).toEqual(['The Chariot Race']);
    expect(missedEvents(race, loadFor(race, 'household'))).toEqual([]);
    expect(loadFor(race, 'household')).not.toContain('smith');
    expect(loadFor(race, 'tournament')).toContain('smith');
    expect(loadFor(race, 'noble')).toContain('horse');
    expect(loadFor(bows, 'tournament')).toContain('feast');
    for (const stop of [bows, race]) {
      expect(ROW.map((id) => spaceFor(loadFor(stop, id)))).toEqual([4, 8, 10, 12, 15]);
      const full = loadFor(stop, 'royal');
      expect(new Set(full)).toEqual(new Set(CARGO_IDS));
      expect(missedEvents(race, full)).toEqual([]);
      expect(missedEvents(bows, full)).toEqual([]);
    }
  });

  it('measures the point at which the choice disappears on each day', () => {
    const supplies = [...STAGES.next, 'feast'] as const;
    const choices = (stop: Stop) => ROW.map((id) => count(supplies, SAMPLES[id].capacity - spaceFor([...announced(stop)])));
    expect(inventory).toBe(15);
    expect(ROW.map((id) => count(CARGO_IDS, SAMPLES[id].capacity))).toEqual([[71, 35], [327, 72], [441, 54], [497, 27], [512, 1]]);
    expect(choices(bows)).toEqual([[4, 3], [28, 5], [32, 1], [32, 1], [32, 1]]);
    expect(choices(race)).toEqual([[0, 0], [4, 3], [16, 7], [28, 5], [32, 1]]);
  });

  it('uses the original house wagon and paints the other four differently with identical loads', () => {
    const cargo = loadFor(bows, 'borrowed');
    const drawings = ROW.map((id) => coachArt(id, game.house.colours, cargo, 'cross').data);
    const house = departureArt(game.house.colours, cargo, 'cross').data;
    expect(drawings[1].every((value, i) => value === house[i])).toBe(true);
    for (const [i, art] of drawings.entries()) for (const other of drawings.slice(i + 1)) {
      expect(art.some((value, j) => value !== other[j])).toBe(true);
    }
    const complete = coachArt('royal', game.house.colours, CARGO_IDS, 'cross').data;
    for (const id of CARGO_IDS) {
      const oneLess = coachArt('royal', game.house.colours, CARGO_IDS.filter((c) => c !== id), 'cross').data;
      expect(complete.some((value, j) => value !== oneLess[j]), id).toBe(true);
    }
  });
});
