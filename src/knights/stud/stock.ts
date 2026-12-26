import { habitOf } from '../armoury/horses';
import { COAT_KIND } from '../armoury/tuning';
import type { HorseSelf } from '../armoury/types';
import { branch } from '../people/roll';
import { STUD as T } from './tuning';
import { TRACKS, type Page } from './types';

/** The same horse has the same papers in the dealer's stall and at home, even in a ten-season-old save. */
export function founder(id: string, h: HorseSelf): Page {
  const { name, coat } = h, dice = branch(0, 'stud ' + name + ' ' + coat);
  const sex = name === 'Bramble' ? 'stallion' : name === 'Pudding' ? 'mare' : dice.pick(['mare','stallion'] as const);
  const kind = COAT_KIND[coat], ability = { ...T.base[kind] };
  const best = TRACKS.find(k => ability[k] === T.cap)!;
  const gift = ['Bramble','Pudding'].includes(name) || dice.next() < 0.5 ? best : dice.pick(TRACKS);
  if (gift !== best) { ability[best]--; ability[gift]++; }
  return { id, name, coat, habit: habitOf(h), sex, gift, ability, lessons: [], starts: 0, cups: 0 };
}

/** Same visitors every year. Their IDs are permanent, even if another dealer uses one of the names. */
export const visitors: readonly Page[] = [
  { ...founder('visitor-willow', { name: 'Willow', coat: 'roan', since: 1, habit: 'shadow' }), sex: 'mare', gift: 'nerve' },
  { ...founder('visitor-finch', { name: 'Copper Finch', coat: 'chestnut', since: 1, habit: 'drums' }), sex: 'stallion', gift: 'pace' },
  { ...founder('visitor-oak', { name: 'Black Oak', coat: 'black', since: 1, habit: 'biter' }), sex: 'stallion', gift: 'balance' },
  { ...founder('visitor-pippin', { name: 'Pippin', coat: 'palomino', since: 1, habit: 'sleeper' }), sex: 'stallion', gift: 'nerve' },
];

/** Walk each line once. Direct ancestors never qualify. Shared grandparents rule out first cousins. */
export function related(book: readonly Page[], a: Page, b: Page): boolean {
  const byId = new Map(book.map(p => [p.id, p]));
  const tree = (start: Page) => {
    const distance = new Map([[start.id, 0]]), queue: Page[] = [start];
    for (const p of queue) for (const id of p.parents ?? []) {
      if (distance.has(id)) continue;
      distance.set(id, distance.get(p.id)! + 1);
      const parent = byId.get(id);
      if (parent) queue.push(parent);
    }
    return distance;
  };
  const dam = tree(a), sire = tree(b);
  if (dam.has(b.id) || sire.has(a.id)) return true;
  return [...dam].some(([id, depth]) => depth <= T.close && (sire.get(id) ?? Infinity) <= T.close);
}

/** Preserve the insertion order. A child's parents must already be in the book. */
export const filed = (pages: readonly Page[], next: Page): readonly Page[] =>
  pages.some(p => p.id === next.id) ? pages.map(p => p.id === next.id ? next : p) : [...pages, next];
