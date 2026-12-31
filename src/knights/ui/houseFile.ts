// One house file is one ordinary save. The slot, both revision numbers and the lock belong to
// the device reading it. Check the house before showing the player anything from the file.
import { CHECKS, gameFrom, saveOf } from '../game';
import { HOUSE, weeksIn, type HouseKnight, type HouseState } from '../house';
import { ORDERS, TRAITS } from '../people';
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

const count = (n: number): boolean => Number.isSafeInteger(n) && n >= 0;

/** These fields feed the next week's pay, practice and records. Check after older saves have
 * had their missing contracts, ages and loyalties provided. */
function complete(k: HouseKnight): boolean {
  return !!k.id && !reserved(k.id) && !!k.name.trim() && typeof k.title === 'string' && ORDERS.includes(k.order)
    && Array.isArray(k.traits) && k.traits.every((id) => TRAITS.some((t) => t.id === id))
    && [k.wage, k.xp, k.joined, k.record.ridden, k.record.won, k.record.unhorsings].every(count)
    && (k.age === undefined || count(k.age))
    && [k.look.build, k.look.head, k.look.metal, k.look.weapon, k.look.emblem, k.look.raises, k.mount.coat]
      .every((key) => typeof key === 'string' && key.length > 0 && !reserved(key));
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
    // These three have travelled with the house since the first game. In particular, furnishing
    // an absent competition calendar would silently lose any outstanding call.
    if (!sections.competitions || !sections.crier || !sections.steward) return bad;
    const game = gameFrom(sections);
    if (!game) return bad;
    const { house: h, competitions: { running } } = game;
    if (running && (!running.mine.length || running.mine.some((id) => !h.knights.some((k) => k.id === id)
      || !running.entrants.some((e) => e.id === id)))) return bad;
    if (h.name !== summary.houseName || h.colours !== summary.colours || h.season !== summary.season || h.week !== summary.week
      || !h.name.trim() || h.short > h.season || h.week > weeksIn(h) || !Number.isSafeInteger(h.season)
      || ![h.diary.crowns, h.diary.renown, h.tally.earned, h.tally.spent, h.tally.ridden, h.tally.won, h.tally.unhorsings].every(count)
      || !Number.isSafeInteger(h.tally.renown) || h.tally.season !== h.season
      || !Array.isArray(h.diary.lines) || h.knights.length > HOUSE.most || new Set(h.knights.map((k) => k.id)).size !== h.knights.length
      || !h.knights.every(complete)) return bad;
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
