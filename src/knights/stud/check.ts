import { HABITS } from '../armoury/horseWords';
import { COAT_KIND } from '../armoury/tuning';
import { STUD as T } from './tuning';
import { TRACKS, type Page } from './types';

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const track = (v: unknown): boolean => TRACKS.some(k => k === v);
export function isPage(v: unknown): v is Page {
  if (!record(v) || !text(v.id) || !text(v.name) || !text(v.coat) || !Object.prototype.hasOwnProperty.call(COAT_KIND, v.coat)
    || !text(v.habit) || !Object.prototype.hasOwnProperty.call(HABITS, v.habit) || (v.sex !== 'mare' && v.sex !== 'stallion') || !track(v.gift)) return false;
  const { ability, parents, lessons, best, foster } = v;
  if (!record(ability) || !TRACKS.every(k => count(ability[k]) && ability[k] > 0 && ability[k] <= T.cap)
    || TRACKS.reduce((sum, k) => sum + Number(ability[k]), 0) > T.total) return false;
  if (parents !== undefined && (!Array.isArray(parents) || parents.length !== 2 || !parents.every(text)
    || parents.includes(v.id) || parents[0] === parents[1] || !count(v.born))) return false;
  if (v.giftFrom !== undefined && (!text(v.giftFrom) || !Array.isArray(parents) || !parents.includes(v.giftFrom))) return false;
  if (v.born !== undefined && !count(v.born)) return false;
  if (v.foaledAs !== undefined && !text(v.foaledAs)) return false;
  if (foster !== undefined && !(record(foster) && text(foster.id) && text(foster.name))) return false;
  if (v.ground !== undefined && !track(v.ground)) return false;
  if (!Array.isArray(lessons) || lessons.length > T.lessons || !lessons.every(o => record(o) && track(o.track) && count(o.turn) && text(o.rider) && text(o.name))
    || TRACKS.some(k => lessons.filter(l => l.track === k).length > T.perTrack)) return false;
  if (v.focus !== undefined && (!track(v.focus) || !lessons.some(l => l.track === v.focus))) return false;
  return count(v.starts) && count(v.cups) && v.cups <= v.starts &&
    (best === undefined || (record(best) && count(best.turn) && text(best.rider) && text(best.title)));
}

/** Parents are filed before their descendants. The topological order rules out cycles, even in very old saves. */
export function checkBook(v: unknown): string | null {
  if (!record(v) || !Array.isArray(v.pages)) return 'The stud book is unreadable';
  const seen = new Map<string, Page>();
  const legitimate = (p: Page) => !p.parents || (seen.get(p.parents[0])?.sex === 'mare' && seen.get(p.parents[1])?.sex === 'stallion');
  for (const p of v.pages) {
    if (!isPage(p) || seen.has(p.id) || !legitimate(p)) return 'A page of the stud book is wrong';
    seen.set(p.id,p);
  }
  const p = v.plan;
  if (p !== null && !(record(p) && count(p.due) && count(p.fee) && isPage(p.foal) && p.foal.parents &&
    p.foal.born === p.due && !seen.has(p.foal.id) && legitimate(p.foal))) return 'The foaling date or parents are missing';
  return null;
}
