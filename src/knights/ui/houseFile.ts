// One house file is one ordinary save. The slot, both revision numbers and the lock belong to
// the device reading it. Check the house before showing the player anything from the file.
import { CHECKS, gameFrom, saveOf } from '../game';
import { HOUSE, weeksIn, type HouseState } from '../house';
import { ORDERS } from '../people';
import { decodeSave, type HouseChange, type HouseSummary } from '../save';

/** A phone has room for only a few megabytes across both copies of all three houses. */
const LIMIT = 5 * 1024 * 1024;
const damaged = 'That file isn’t a complete house. Try another copy.';
type FileResult = { ok: false; message: string } | { ok: true; change: HouseChange; savedAt: number; house: HouseState };

const reserved = (key: string): boolean => key === '__proto__' || key === 'constructor' || key === 'prototype';
/** Unknown sections travel too. Allow ordinary data, without object machinery or unbounded nesting. */
function simple(value: unknown, depth = 0): boolean {
  if (depth > 80) return false;
  if (typeof value === 'number') return Number.isFinite(value);
  if (value === null || typeof value !== 'object') return true;
  if (Array.isArray(value)) return value.every((v) => simple(v, depth + 1));
  return Object.entries(value).every(([key, v]) => !reserved(key) && simple(v, depth + 1));
}

export async function readHouseFile(file: Pick<Blob, 'size' | 'text'>): Promise<FileResult> {
  if (file.size > LIMIT) return { ok: false, message: 'That file is too big. Choose one house file up to 5 MB.' };
  let text: string;
  try { text = await file.text(); }
  catch { return { ok: false, message: 'Can’t read that file. Save it on this device and try again.' }; }
  const bad = { ok: false, message: damaged } as const;
  try {
    const read = decodeSave(text, CHECKS);
    if (read.status === 'newer') return { ok: false, message: 'A newer game saved this house. Update the game to import it.' };
    if (read.status !== 'ok' || !simple(read.saved)) return bad;
    const { summary, sections, savedAt, revision } = read.saved;
    if (!Number.isSafeInteger(revision) || !Number.isFinite(new Date(savedAt).valueOf())) return bad;
    const game = gameFrom(sections);
    if (!game) return bad;
    const { house: h } = game;
    if (h.name !== summary.houseName || h.colours !== summary.colours || h.season !== summary.season || h.week !== summary.week
      || !h.name.trim() || h.short > h.season || h.week > weeksIn(h) || !Number.isSafeInteger(h.season)
      || !Array.isArray(h.diary.lines) || h.knights.length > HOUSE.most || new Set(h.knights.map((k) => k.id)).size !== h.knights.length
      || h.knights.some((k) => !k.id || reserved(k.id) || !ORDERS.includes(k.order) || !Array.isArray(k.traits) || !k.traits.every((id) => typeof id === 'string') || typeof k.title !== 'string')) return bad;
    // Older saves can be missing whole systems. Preview the house that would actually open,
    // including any crowns from selling surplus land in the version 3 upgrade.
    const ready = saveOf(game);
    if (Object.entries(CHECKS).some(([name, check]) => check(ready.sections[name]) !== null)) return bad;
    return { ok: true, change: { summary: ready.summary, sections: { ...sections, ...ready.sections } }, savedAt, house: h };
  } catch { return bad; }
}

export function houseFileName({ houseName, season, week }: HouseSummary): string {
  const name = houseName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32).replace(/^-|-$/g, '');
  return `brackenford-${name || 'house'}-s${season}-w${week}.json`;
}
