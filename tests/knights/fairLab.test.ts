import { afterEach, describe, expect, it, vi } from 'vitest';
import { entry, firstDraw, fromHash, hashFor, nextDraw, notesFor, type Book } from '../../src/labs/knights/fair/book';
import { trials } from '../../src/labs/knights/fair/events';
import { fairLabRequested } from '../../src/labs/knights/route';

describe('the practice grounds', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('stay behind the lab gate', () => {
    for (const hash of ['#fairlab', '#fairlab?event=hunt&seed=9']) expect(fairLabRequested(hash)).toBe(true);
    expect(fairLabRequested('#fairlabs')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    expect(fairLabRequested('#fairlab?event=pig')).toBe(false);
  });
  it('accepts shareable draws and refuses malformed event names or seeds', () => {
    expect(fromHash('#fairlab?event=hunt')).toEqual({ event: 'hunt', seed: 9 });
    expect(fromHash('#fairlab?event=castle&seed=0')).toEqual({ event: 'castle', seed: 55 });
    expect(fromHash(hashFor('race', 72))).toEqual({ event: 'race', seed: 72 });
    expect(fromHash('#fairlab?event=__proto__&seed=-9')).toEqual({ seed: 11 });
    expect(fromHash('#fairlab?event=melee&seed=123abc')).toEqual({ event: 'melee', seed: 11 });
    expect(nextDraw(99_999_999)).toBe(1);
  });
  it('offers two opening draws with a chance to turn each result', () => {
    for (const t of trials) {
      const opening = firstDraw(t.id);
      expect(t.fresh(opening - 1)).toBe(opening);
      expect(t.fresh(opening)).toBe(opening + 1);
      expect(t.fresh(99_999_999)).toBe(1);
    }
  });
  it('skips forced finishes when choosing a new contest and still honours a shared draw', () => {
    const archery = trials.find((t) => t.id === 'archery')!;
    expect(archery.fresh(13)).toBe(15);
    expect(archery.fresh(25)).toBe(28);
    expect(fromHash(hashFor('archery', 14))).toEqual({ event: 'archery', seed: 14 });
  });
  it('distinguishes opening the notebook mid-turn from leaving the field', () => {
    const book: Book = {};
    const run = { seed: 9, calls: ['Cut through'], active: true };
    entry(book, 'hunt').runs.push(run);
    expect(notesFor(book)).toContain('Draw 9 · Cut through · In play');
    run.active = false;
    expect(notesFor(book)).toContain('Draw 9 · Cut through · Left early');
  });
  it('keeps the calls of each run beside the verdict without using a save slot', () => {
    const book: Book = {};
    entry(book, 'castle');
    expect(notesFor(book)).toBe('');
    const note = entry(book, 'pig');
    note.verdict = 'Keep'; note.note = 'The ears!';
    note.runs.push({ seed: 2, calls: ['Duck'] }, { seed: 2, calls: ['Left', 'Catch'], finish: 'Pip wins' });
    expect(notesFor(book)).toBe('The Greased Pig · Keep · The ears!\nDraw 2 · Duck · Left early\nDraw 2 · Left → Catch · Pip wins');
  });
});
