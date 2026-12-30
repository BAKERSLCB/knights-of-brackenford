// src/knights/game/former.ts — knights who used to be yours, in the house game: how each of them left, what they bring to a joust with
// you, and who might like to come home. What it does in the saddle is src/knights/rivals/former.ts. competitions.ts marks them at the draw.
import { askingWage, bedsIn, turnOf, weeksIn } from '../house';
import { involving, WEIGHTS, type Fact } from '../memory';
import { habitIn, recordOf, RIVALS_TUNING, type Former, type Parting } from '../rivals';
import type { Offer, Rival, RivalHouse } from '../tourney';
import { retiring } from './ageing';
import { takeOver } from './deals';
import { rivalsOf } from './houses';
import { putOnRecord, ours } from './memory';
import type { Game } from './systems';

const T = RIVALS_TUNING.former;

/** Everybody in a rival house who used to be yours. */
export const formerKnights = (game: Pick<Game, 'houses'>): Rival[] => rivalsOf(game).flatMap((h) => h.riders).filter((r) => r.yours);
export const formerKnight = (game: Pick<Game, 'houses'>, id: string): Rival | undefined => formerKnights(game).find((r) => r.id === id);

/** What happened as they went, from the long memory: only this time, for somebody who has left you twice. */
function leaving(game: Pick<Game, 'memory'>, { id, yours }: Rival): { last: Fact | undefined; broke: Fact | undefined; poached: boolean } {
  const all = involving(game.memory, { person: id }).filter((f) => f.turn >= (yours?.joined ?? 0)), about = (f: Fact): boolean => f.to.people.includes(id);
  return {
    last: all.filter((f) => (about(f) && (f.what === 'sold' || f.what === 'letGo' || f.what === 'ranOut')) || (f.what === 'followed' && f.by.people.includes(id))).pop(),
    broke: all.filter((f) => about(f) && f.what === 'broke').pop(),
    // Written by whoever talks somebody round behind your back.
    poached: all.some((f) => (f.what as string) === 'poached' && (about(f) || f.other?.people.includes(id))),
  };
}
const fondOf = ({ yours }: Rival): boolean => (yours?.loyalty ?? 0) >= T.fond;
/** How somebody who used to be yours came to leave. A broken word comes before everything. */
export function partingOf(game: Pick<Game, 'memory'>, r: Rival): Parting {
  const { last, broke, poached } = leaving(game, r);
  if (broke) return 'wronged';
  if (last?.what === 'sold') return 'sold';
  if (poached) return 'poached';
  if (last?.what === 'followed') return 'friends';
  if (last?.what === 'ranOut') return fondOf(r) ? 'friends' : 'walked';
  return 'letGo';
}
/** The one thing to say about it, as the long memory has it, or null if it has forgotten. */
export function whyTheyLeft(game: Pick<Game, 'memory'>, r: Rival): Fact | null { const { last, broke } = leaving(game, r); return broke ?? last ?? null; }

/** What they bring to a joust against you today. */
function formerOf(game: Game, r: Rival): Former {
  const how = partingOf(game, r), { faced, repaid } = recordOf(game.rivals, r.id), knows = habitIn(game.rivals.calls);
  return { how, ...(faced ? {} : { first: true as const }), ...((how === 'walked' || how === 'poached') && !repaid ? { renown: T.renown } : {}), ...(knows ? { knows } : {}) };
}
/** The houses for an event, with everybody who used to be yours marked. Children before breakfast and masks don't count. */
export const withFormer = (game: Game, offer: Offer, rivals: RivalHouse[]): RivalHouse[] => (offer.cup || offer.competition === 'stranger' || !rivals.some((h) => h.riders.some((r) => r.yours)) ? rivals
  : rivals.map((h) => (h.riders.some((r) => r.yours) ? { ...h, riders: h.riders.map((r) => (r.yours ? { ...r, former: formerOf(game, r) } : r)) } : h)));

// ── Coming home ────────────────────────────────────────────────────────────

/** Whether they would ask for their old bed: they went on good terms, a while ago, and they are near the end. Never while there is nowhere to put them. */
export function wouldComeBack(game: Game, r: Rival): boolean {
  const { house, stranger } = game, how = partingOf(game, r), { back } = T;
  return !!r.yours && how !== 'wronged' && how !== 'poached' && how !== 'walked' && (how === 'friends' || fondOf(r)) && (r.age >= back.age || retiring(game, r.id))
    && turnOf(house) - r.yours.since >= back.weeks && stranger.who !== r.id && house.owed === 0 && house.knights.length < bedsIn(house);
}
export interface Return { wage: number; /** What they would ask of anybody else. */ usual: number; /** Seasons, this one included. */ seasons: number }
export function returnTerms(game: Game, r: Rival): Return {
  const usual = askingWage(r), { house } = game;
  return { usual, wage: Math.max(1, Math.round(usual * T.back.wage)), seasons: house.week * 2 > weeksIn(house) ? 2 : 1 };
}
/** They hang their coat up, with everything they did for you the first time still theirs. */
export function welcomeBack(game: Game, id: string): Game {
  const rider = formerKnight(game, id), terms = rider && returnTerms(game, rider), home = rider && terms && takeOver(game, { id, rider, crowns: 0, left: terms.seasons, wage: terms.wage }, false);
  return home ? putOnRecord(home, [{ what: 'cameHome', by: ours(home, id), to: ours(home), weight: WEIGHTS.cameHome }]) : game;
}
