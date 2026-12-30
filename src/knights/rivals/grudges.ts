// src/knights/rivals/grudges.ts — grudges that travel. Beat somebody badly at one stage of the tour and they come looking for whoever did
// it at the next, in whatever that knight goes in for. It works both ways, and whoever wins the meeting settles it. ledger.ts keeps the
// list and calls the first half of this; who turns up is `sends` in src/knights/tourney/stage.ts.
import { blowsIn, isPassing, numbersOf, placings, type Bout, type Competition, type RivalHouse } from '../tourney';
import { RIVALS_TUNING as T } from './tuning';
import type { Grudge, RivalLedger } from './types';

/** The rival in it, and your knight, whichever of them is sore about it. */
export const rivalIn = (g: Pick<Grudge, 'by' | 'on' | 'mine'>): string => (g.mine ? g.on : g.by);
export const yoursIn = (g: Pick<Grudge, 'by' | 'on' | 'mine'>): string => (g.mine ? g.by : g.on);

/** Everything still to be settled at this stage: whatever began there today has to wait for the next. */
export const grudgesAt = ({ grudges = [] }: Pick<RivalLedger, 'grudges'>, stage: string): Grudge[] => grudges.filter((g) => g.from !== stage);
/** The one between these two at this stage, or null. */
export const grudgeBetween = (ledger: Pick<RivalLedger, 'grudges'>, stage: string, yours: string, rival: string): Grudge | null => grudgesAt(ledger, stage).find((g) => yoursIn(g) === yours && rivalIn(g) === rival) ?? null;

/** Whether somebody was beaten so badly that they will want another go: on the grass in the first pass, or a long way behind. */
export function badly({ by, fallen, winner, early, score }: Bout): Grudge['why'] | null {
  // On foot, whoever gave up or was told they had lost has had enough of it already.
  if (by === 'walkover' || by === 'yield' || by === 'judges' || by === 'floored') return null;
  if (early && fallen && fallen !== winner) return 'grass';
  return !fallen && Math.abs(score.left - score.right) >= T.grudge.points ? 'points' : null;
}

/** How a grudge went, if the two of them met in this: whether your knight won it. Null if they never did, or nobody came out ahead. */
function settledIn(c: Competition, g: Grudge): boolean | null {
  const yours = yoursIn(g), them = rivalIn(g), is = (id: string) => (e: { id: string }): boolean => e.id === id, me = c.entrants.find(is(yours)), foe = c.entrants.find(is(them));
  if (!me || !foe || !c.mine.includes(yours)) return null;
  const { shape, teams } = numbersOf(c.offer);
  if (teams) { const t = c.ties?.find((o) => [o.left, o.right].includes(me.house) && [o.left, o.right].includes(foe.house)); return t ? t.winner === me.house : null; }
  if (shape !== 'contest') { const b = c.bouts.find((o) => o.by !== 'walkover' && [o.left, o.right].includes(yours) && [o.left, o.right].includes(them)); return b ? b.winner === yours : null; }
  const places = placings(c), mine = places.find(is(yours))!.place, theirs = places.find(is(them))!.place;
  return mine === theirs ? null : mine < theirs;
}
/** The grudges this event of a stage put an end to, and whether your knight won each. */
export const settledAt = (ledger: RivalLedger, c: Competition): { grudge: Grudge; won: boolean }[] =>
  (c.offer.stage ? grudgesAt(ledger, c.offer.stage.id) : []).flatMap((grudge) => { const won = settledIn(c, grudge); return won === null ? [] : [{ grudge, won }]; });

/** Knocked out of a chariot, or in one when somebody wrecked it, is as bad as it gets. A race is full of it, so only one is taken home: what was done to yours, if anything was. */
function worstCrash(c: Competition): { why: 'cart'; winner: string; loser: string }[] {
  const all = blowsIn(c).flatMap(({ on, by }) => { const loser = on.people[0]!.id; return by && c.mine.includes(by.who.id) !== c.mine.includes(loser) ? [{ why: 'cart' as const, winner: by.who.id, loser }] : []; });
  const one = all.find((b) => c.mine.includes(b.loser)) ?? all[all.length - 1];
  return one ? [one] : [];
}

/** Whoever goes home from this with a new one: one at a time for each house, and only so many in a season. `over` met today, and that is the end of it. */
export function swornAt({ grudges = [], sworn = 0 }: Pick<RivalLedger, 'grudges' | 'sworn'>, c: Competition, over: readonly Grudge[]): Grudge[] {
  const { stage } = c.offer, fresh: Grudge[] = [];
  if (!stage || numbersOf(c.offer).teams) return fresh;
  const beaten = [...c.bouts.flatMap((b) => { const why = badly(b); return why ? [{ why, winner: b.winner, loser: b.winner === b.left ? b.right : b.left }] : []; }),
    ...worstCrash(c)];
  for (const { why, winner, loser } of beaten) {
    const mine = c.mine.includes(winner) !== c.mine.includes(loser) ? (c.mine.includes(winner) ? winner : loser) : null;
    const them = mine && c.entrants.find((e) => e.id === (mine === winner ? loser : winner));
    if (!them || isPassing(them) || over.some((g) => rivalIn(g) === them.id) || [...grudges, ...fresh].some((g) => g.house === them.house) || sworn + fresh.length >= T.grudge.season) continue;
    fresh.push({ by: loser, on: winner, house: them.house, ...(loser === mine ? { mine: true as const } : {}), why, from: stage.id, left: T.grudge.stages });
  }
  return fresh;
}

/** A stage is over. Whatever wasn't settled there is carried to one more, and after that forgotten. */
export function stageOver(ledger: RivalLedger, stage: string): { ledger: RivalLedger; kept: Grudge[]; gone: Grudge[] } {
  const due = grudgesAt(ledger, stage), gone = due.filter((g) => g.left <= 1);
  if (!due.length) return { ledger, kept: [], gone };
  const grudges = ledger.grudges!.filter((g) => !gone.includes(g)).map((g) => (due.includes(g) ? { ...g, left: g.left - 1 } : g));
  return { ledger: { ...ledger, grudges }, kept: grudges.filter((g) => g.from !== stage), gone };
}

/** The rival houses for a stage, with whoever is looking for one of your knights marked, and whoever one of yours is looking for. */
export function seeking(rivals: readonly RivalHouse[], ledger: RivalLedger, stage: string): RivalHouse[] {
  const at = new Map(grudgesAt(ledger, stage).map((g) => [rivalIn(g), g]));
  return at.size ? rivals.map((h) => ({ ...h, riders: h.riders.map((r) => { const g = at.get(r.id); return g ? { ...r, seeks: yoursIn(g), ...(g.mine ? {} : { after: g.on }) } : r; }) })) : [...rivals];
}
