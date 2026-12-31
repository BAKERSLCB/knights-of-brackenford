// The Bell Ringers keep the Pen's book. Paid events and days you missed both come through eventOver.
import { HELPS, huntOf, keepsGerald, nextGerald, STANCES, type GeraldBook, type GeraldBout, type GeraldDay } from '../beasts';
import { houseName } from '../neighbours';
import { PAIR_WEAPONS } from '../pairs';
import { currentPen, isPassing, type Competition } from '../tourney';
import { isRecord } from './system';
import type { Game } from './systems';

export function recordGerald(game: Game, c: Competition): Game {
  const { competitions } = game, { season, week, beast } = c.offer, book = competitions.gerald;
  if (!beast?.gerald || book?.days.some((d) => d.season >= season) || !nextGerald(book)) return game;
  const pen = currentPen(c);
  if (!pen?.places) return game;
  const field = pen.places.map((p): GeraldBout => {
    const who = pen.hunters.find((e) => e.id === p.id)!, rider = c.entrants.find((e) => e.id === p.id)!;
    const acts = huntOf(pen.seed, pen.beast, { who, plan: p.plan }).rounds.flatMap((r) => r.acts);
    return {
      ...(isPassing(rider) ? {} : { id: p.id }), name: who.name, house: isPassing(rider) ? 'Local' : houseName(game, rider.house), ...(pen.me === p.id ? { ours: true } : {}),
      result: p.won ? 'bowed' : p.mauled ? 'mauled' : 'time', rounds: p.rounds, ...p.plan,
      weapon: who.weapon.kind, blows: acts.filter((a) => a.is === 'strike' && a.hurt).length, held: acts.find((a) => a.is === 'help')?.holds ?? 0,
    };
  });
  return { ...game, competitions: { ...competitions, gerald: { days: [...(book?.days ?? []), { season, week, field }] } } };
}

/** Any knight who won their bout can invite him. This never awards the day's prize a second time. */
export function bringGeraldHome(game: Game): Game {
  const { competitions } = game, book = competitions.gerald;
  if (!book || book.home || !book.days.some(keepsGerald)) return game;
  return { ...game, competitions: { ...competitions, gerald: { ...book, home: true } } };
}

const count = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const member = (v: unknown, all: readonly string[]) => typeof v === 'string' && all.includes(v);
const rider = (r: unknown): r is GeraldBout => isRecord(r) && typeof r.name === 'string' && typeof r.house === 'string'
  && (r.id === undefined || typeof r.id === 'string') && (r.ours === undefined || (r.ours === true && typeof r.id === 'string'))
  && member(r.result, ['bowed', 'mauled', 'time']) && member(r.help, HELPS) && member(r.stance, STANCES) && member(r.weapon, PAIR_WEAPONS)
  && count(r.rounds) && r.rounds > 0 && count(r.blows) && r.blows <= r.rounds && count(r.held) && r.held <= r.rounds && (!r.held || r.help !== 'torch');
const day = (d: unknown): d is GeraldDay => isRecord(d) && count(d.season) && d.season >= 2 && count(d.week) && d.week > 0
  && Array.isArray(d.field) && d.field.length === 8 && d.field.every(rider) && d.field.filter((r) => r.ours).length <= 1
  && d.field.every((r, i, all) => r.id === undefined || all.findIndex((b) => b.id === r.id) === i)
  && d.field.every((r, i, all) => !i || r.result !== 'bowed' || all[i - 1]!.result === 'bowed');
export function geraldBookOk(b: unknown): b is GeraldBook {
  return isRecord(b) && Array.isArray(b.days) && b.days.length > 0 && b.days.every(day)
    && b.days.every((d, i, days) => !i || (days[i - 1]!.season < d.season && days[i - 1]!.field[0]!.result !== 'bowed'))
    && (b.home === undefined || (b.home === true && b.days.some(keepsGerald)));
}
/** Rebuild only the bill from the earlier seasons. The current field may already be in the book. */
export function geraldOfferOk(o: Record<string, unknown>, book?: GeraldBook): boolean {
  if (!isRecord(o.beast) || o.beast.gerald === undefined) return true;
  const g = o.beast.gerald;
  if (o.competition !== 'beasts' || !count(o.season) || o.season < 2 || o.beast.kind !== 'bear' || o.beast.mood !== 'scarred'
    || !isRecord(g) || !count(g.wins) || !count(g.draws)) return false;
  const season = o.season, expected = nextGerald({ days: book?.days.filter((d) => d.season < season) ?? [] });
  if (!expected || expected.wins !== g.wins || expected.draws !== g.draws) return false;
  const { learned } = expected, saved = g.learned;
  return learned ? isRecord(saved) && saved.name === learned.name && saved.season === learned.season && saved.trick === learned.trick
    : saved === undefined;
}
