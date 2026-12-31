// src/knights/game/poaching.ts — a rival house talking to one of yours behind your back. It is always somebody Restless, in the last season
// of their contract. While it goes on they won't sign again, and as the season ends they go. Who tells you is matters/poaching.ts, and
// going after somebody else's rider yourself is the deal tent (deals.ts) and asking at court (bids.ts).
import { isHouseId, type HouseId } from '../../art/knights';
import { admirersOf } from '../captain';
import { lastSeasonOf } from '../contracts';
import { DEALS, poacher, poachedFor } from '../deals';
import { atHome, dayOf, knightIn, overallOf, turnOf, downTheHole, type HouseKnight } from '../house';
import { HOUSES_TUNING } from '../houses';
import { isRestless, loyaltyWord } from '../loyalty';
import { AGEING } from '../people';
import { diceFor } from '../quests/dice';
import { retiring } from './ageing';
import { tentOf } from './deals';
import { isOpen } from './opening';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

export interface Talk { id: string; house: HouseId; /** The turn it began. */ since: number; /** Somebody has told you. */ told?: true }
export interface PoachingState { talk: Talk | null; /** The last season anybody tried. Once a season is enough. */ season: number }

/** The house that has been talking to them, or null. It ends the moment they are Content, or sign again, or go down a hole and stay there. Somebody already packed doesn't change their mind. */
export function poacherOf(game: Game, k: HouseKnight): HouseId | null {
  const { talk } = game.poaching;
  if (talk?.id !== k.id || downTheHole(game.house, k.id)) return null;
  return k.contract.over || (isRestless(k.loyalty) && lastSeasonOf(k.contract, dayOf(game.house)) && !k.contract.met && !retiring(game, k.id)) ? talk.house : null;
}
/** And whether you know. */
export const knownPoacher = (game: Game, k: HouseKnight): HouseId | null => (game.poaching.talk?.told ? poacherOf(game, k) : null);
/** Nobody is talking to them any more. */
export const talkOver = (game: Game): Game => ({ ...game, poaching: { ...game.poaching, talk: null } });
export const toldYou = (game: Game): Game => (game.poaching.talk ? { ...game, poaching: { ...game.poaching, talk: { ...game.poaching.talk, told: true } } } : game);

/** Whoever would tell you: your captain, or somebody who looks up to them, if they are Loyal and at home. */
export function whoTells(game: Game): HouseKnight | null {
  const { talk } = game.poaching, k = talk && knightIn(game.house, talk.id);
  if (!talk || talk.told || !k || !poacherOf(game, k)) return null;
  const fond = admirersOf(k.id, game.house.knights);
  return atHome(game.house).filter((o) => o.id !== k.id && (o.captain || fond.includes(o)) && ['loyal', 'devoted'].includes(loyaltyWord(o.loyalty.now))).sort((a, b) => Number(!!b.captain) - Number(!!a.captain) || b.loyalty.now - a.loyalty.now)[0] ?? null;
}

const asOffered = (k: HouseKnight) => ({ id: k.id, stats: k.stats, ceilings: k.ceilings, order: k.order, overall: overallOf(k), age: k.age ?? AGEING.unknown, traits: k.traits, left: 1 });
/** What that house would pay to have them today, and nothing if it can't. */
export const nowFor = (game: Game, k: HouseKnight, house: HouseId): number => poachedFor(tentOf(game, 'poached'), house, asOffered(k));
/** Whether asking them about it in front of everybody ends it. It is the same however often you look. */
export const stopsThere = (game: Game, id: string): boolean => diceFor(game.house.seed, turnOf(game.house), `confront:${id}`).next() < DEALS.poach.stops;

/** Somebody starts talking to one of yours. */
function begins(game: Game): Game {
  const { house } = game, turn = turnOf(house);
  if (turn < HOUSES_TUNING.starts || !isOpen(game, 'court') || game.poaching.season >= house.season) return game;
  const dice = diceFor(house.seed, turn, 'poaching'), crossed = new Set(game.memory.facts.flatMap((f) => (f.what === 'tempted' && f.by.house === house.colours ? [f.to.house] : [])));
  const all = house.knights.filter((k) => !downTheHole(house, k.id) && isRestless(k.loyalty) && lastSeasonOf(k.contract, dayOf(house)) && !k.contract.over && !k.contract.met && !retiring(game, k.id)).sort((a, b) => overallOf(b) - overallOf(a) || (a.id < b.id ? -1 : 1));
  for (const k of all) {
    const roll = dice.next(), pick = dice.next(), who = poacher(tentOf(game, 'poached'), asOffered(k), crossed, roll, pick);
    if (who) return { ...game, poaching: { talk: { id: k.id, house: who, since: turn }, season: house.season } };
  }
  return game;
}

const isTalk = (t: unknown): boolean => t === null || (isRecord(t) && typeof t.id === 'string' && typeof t.house === 'string' && isHouseId(t.house) && Number.isInteger(t.since) && (t.told === undefined || t.told === true));
export const poaching: System<Game, 'poaching'> = {
  id: 'poaching',
  fresh: () => ({ talk: null, season: 0 }),
  check: (v) => (isRecord(v) ? firstProblem([isTalk(v.talk), 'nobody knows who has been talking to whom'], [Number.isInteger(v.season), 'nobody knows when anybody last tried']) : 'not an object'),
  // Before the court's, so that somebody can tell you the same morning.
  morning: (game) => { const { talk } = game.poaching, k = talk && knightIn(game.house, talk.id); return begins(talk && (!k || !poacherOf(game, k)) ? talkOver(game) : game); },
};
