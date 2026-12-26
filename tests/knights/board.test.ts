import { describe, expect, it } from 'vitest';
import { commission, SCREENS, nextWeek, type Game } from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { mondayBoard } from '../../src/knights/ui/noticeBoard';
import { newStart } from '../../src/labs/knights/stud-review/scenarios';

function board(g: Game) {
  const before = structuredClone(g);
  const { first, later } = mondayBoard(g);
  expect(g).toEqual(before);
  const all = [...first, ...later].map(x => x.text).sort();
  expect(all).toEqual(SCREENS.flatMap(s => s.notice?.(g) || []).sort());
  return first.map(x => x.id);
}

describe('a busy Monday on the village noticeboard', () => {
  it('puts a ripe meadow and the chance to breed ahead of permanent invitations', () => {
    expect(board(newStart('lamb')).slice(0, 3)).toContain('farm');
    expect(board(newStart('tour')).slice(0, 3)).toContain('stud');
    expect(board(newStart('lamb'))).not.toContain('keep');
  });
  it('keeps the court and the larder together before the winter bill', () => {
    const g = nextWeek(newStart('snow'));
    expect(board(g).slice(0, 3)).toContain('court');
  });
  it('keeps a live order visible for both weeks and takes it down on sale', () => {
    const r = commission(newStart('iron'), 'iron');
    if (!r.ok) throw Error(r.message);
    let g = r.game;
    while (g.works.order!.due > turnOf(g.house)) g = nextWeek(g);
    expect(board(g)).toContain('workshop');
    expect(board(nextWeek(g)).slice(0, 4)).toContain('workshop');
    expect(board(nextWeek(nextWeek(g)))).not.toContain('workshop');
  });
  it('leaves opening day unobstructed', () => {
    expect(board(newStart('career'))).toEqual([]);
  });
});
