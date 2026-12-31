// src/knights/game/hiring.ts — the hiring board in the house game: who is at the gate this week, and taking one on.
// The people are made in src/knights/people/, and what hiring does to the house is hire() in src/knights/house/.
import { CONTRACTS, feeFor, type Length } from '../contracts';
import { HOSTING } from '../hosting';
import { hire, turnOf, wageBill, type HouseState } from '../house';
import { better, nextWeek as boardNextWeek, openBoard, type HiringBoard, type Known, type Recruit } from '../people';
import { diceFor } from '../quests/dice';
import { ONWARD_WORDS } from '../stages';
import { remembered } from './below';
import { camped } from './onward';
import { isOpen } from './opening';
import { wentWell } from './shows';
import { oathsStep } from './oaths';
import { promisesStep, tookPlace } from './promises';
import { hasSaid } from './steward';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export type HiringState = HiringBoard;

/** Nobody new shares a name with anybody here, or with anybody who didn't come back up. */
const known = ({ house: h, delve }: { house: HouseState; delve?: Game['delve'] }): readonly Known[] => [...h.knights, ...h.waiting, ...(delve ? remembered({ delve }) : [])];

/** Hire somebody off the board for this many seasons: the fee goes, they move in, and their place stays empty until next week. */
export function takeOn(game: Game, recruitId: string, seasons: Length = CONTRACTS.usual): { ok: true; game: Game } | { ok: false; message: string } {
  const c = game.hiring.candidates.find((o) => o.recruit.id === recruitId);
  if (!c) return { ok: false, message: 'They have already moved on.' };
  if (camped(game)) return { ok: false, message: ONWARD_WORDS.shut.why('Hiring') };
  const done = hire(game.house, { ...c.recruit, fee: feeFor(c.recruit.fee, seasons) }, seasons);
  return done.ok ? { ok: true, game: tookPlace(game, { ...game, house: done.house, hiring: { ...game.hiring, candidates: game.hiring.candidates.filter((o) => o !== c) } }, c.recruit) } : done;
}

export interface AfterHiring {
  /** The wage bill, before and after. */
  bill: { from: number; to: number };
  /** Whole weeks of that bill left in the purse once the fee is paid, if nothing else came in. */
  weeks: number;
}
/** What taking them on would do to the books. */
export function afterHiring(h: HouseState, r: Pick<Recruit, 'fee' | 'wage'>): AfterHiring {
  const from = wageBill(h), to = from + r.wage;
  return { bill: { from, to }, weeks: Math.floor(Math.max(0, h.crowns - r.fee) / to) };
}

const isCandidate = (c: unknown): boolean => {
  if (!isRecord(c) || !Number.isInteger(c.weeksLeft) || !isRecord(c.recruit)) return false;
  const r = c.recruit;
  return typeof r.id === 'string' && typeof r.name === 'string' && [r.fee, r.wage].every(Number.isFinite) && [r.stats, r.ceilings, r.look, r.mount].every(isRecord) && Array.isArray(r.traits);
};

export const hiring: System<Game, 'hiring'> = {
  id: 'hiring',
  fresh: (house) => openBoard(Math.floor(diceFor(house.seed, turnOf(house), 'hiring').next() * 4294967296), known({ house }), turnOf(house)),
  check: (v) => (isRecord(v) ? firstProblem([Number.isInteger(v.week) && Number.isFinite(v.dice), 'no week or dice'], [Array.isArray(v.candidates) && v.candidates.every(isCandidate), 'somebody on the board is missing something']) : 'not an object'),
  // A good show brings better strangers to the gate, on the first morning of the season after it.
  // With the house away, whoever came looking for work waits by the gate for another week.
  morning: (game) => {
    const waiting = camped(game) ? { ...game.hiring, candidates: game.hiring.candidates.map((c) => ({ ...c, weeksLeft: c.weeksLeft + 1 })) } : game.hiring, board = boardNextWeek(waiting, known(game));
    return { ...game, hiring: game.house.week === 1 && wentWell(game) ? better(board, HOSTING.after.strangers, known(game)) : board };
  },
  steps: [promisesStep, oathsStep],
  // The barracks can be pulled down, so Your knights has a button to it as well.
  screens: [{ id: 'hiring', label: 'Hire a knight', at: 'barracks', when: (game) => isOpen(game, 'hiring') && !camped(game), hello: 'hiring',
    notice: (game) => (camped(game) ? null : isOpen(game, 'hiring') && !hasSaid(game, 'hiring') ? 'Knights for hire' : isOpen(game, 'oaths') && !hasSaid(game, 'oaths') ? 'Knights with small print' : null), load: () => import('../ui/screens/hiring') }],
};
