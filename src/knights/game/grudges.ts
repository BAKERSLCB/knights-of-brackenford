// src/knights/game/grudges.ts — grudges that travel, in the house game: who is looking for whom, and what is said when a stage ends with
// nothing settled. The rules are in src/knights/rivals/grudges.ts. competitions.ts brings them to the draw, and rivals.ts pays for them.
import { knightIn, note, turnOf, whereabouts, type Line } from '../house';
import { WEIGHTS } from '../memory';
import { GRUDGE_WORDS as SAY, grudgePays, grudgesAt, rivalIn, seeking, stageOver, yoursIn, type Grudge } from '../rivals';
import type { Offer, Rival, RivalHouse } from '../tourney';
import { rivalsOf } from './houses';
import { heavy } from './legs';
import { ours, putOnRecord } from './memory';
import { heldToday } from './tour';
import type { Game } from './systems';

/** A grudge with both of them in it, for whoever has to say so. */
export interface Told { grudge: Grudge; rival: Rival; yours: { id: string; name: string }; /** What settling it is worth to you. */ renown: number }
const told = (game: Game, grudge: Grudge, stage: string): Told[] => {
  const yours = knightIn(game.house, yoursIn(grudge)), rival = rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === rivalIn(grudge));
  return yours && rival ? [{ grudge, rival, yours, renown: grudgePays(game.rivals, stage, yours.id, rival.id) ?? 0 }] : [];
};
/** What is still to be settled at this stage, or at the next one if you don't say. */
export const grudgesNow = (game: Game, stage = ''): Told[] => grudgesAt(game.rivals, stage).flatMap((g) => told(game, g, stage));
/** Nobody bears a grudge against somebody who has gone. */
export function forgetTheGone(game: Game): Game {
  const { grudges = [] } = game.rivals, left = grudges.filter((g) => told(game, g, '').length);
  return left.length === grudges.length ? game : { ...game, rivals: { ...game.rivals, grudges: left } };
}

/** The houses for an event of a stage, with whoever is looking for somebody marked. */
export const withSeekers = (game: Game, offer: Offer, rivals: RivalHouse[]): RivalHouse[] => (offer.stage ? seeking(rivals, game.rivals, offer.stage.id) : rivals);
/** Who this knight of yours has come for, if it is anybody, to go on their entry. */
export const comeFor = (game: Pick<Game, 'rivals'>, offer: Offer, id: string): { after?: string } => { const g = offer.stage && grudgesAt(game.rivals, offer.stage.id).find((o) => o.mine && o.by === id); return g ? { after: g.on } : {}; };

/** The stage is over, and everybody is still there. Anything not settled is carried to one more, or forgotten. A knight of yours who was never sent out minds, once. */
export function dayAfter(before: Game, stage: string): Game {
  const game = forgetTheGone(before), { ledger, kept, gone } = stageOver(game.rivals, stage);
  if (!kept.length && !gone.length) return game;
  const lines = [...kept.map((g) => ({ g, say: SAY.kept })), ...gone.map((g) => ({ g, say: SAY.gone }))].flatMap(({ g, say }) => told(game, g, stage).map(({ rival, yours }): Line => ({ what: 'news', text: say[g.mine ? 'yours' : 'theirs'].replace(/{rival}/g, rival.name).replace(/{knight}/g, yours.name) })));
  const minds = kept.filter((g) => g.mine && couldHave(game, g.by, stage));
  return putOnRecord({ ...game, rivals: ledger, house: note(game.house, ...lines) }, minds.map((g) => ({ what: 'noRematch', by: ours(game), to: ours(game, g.by), other: { house: g.house, people: [g.on] }, weight: WEIGHTS.noRematch })));
}
/** They were fit to be in something today, and were in nothing. */
function couldHave(game: Game, id: string, stage: string): boolean {
  const { house } = game, at = whereabouts(house, id);
  return (house.hurt[id] ?? 0) <= turnOf(house) && (at.at === 'home' || (at.at === 'busy' && at.errand.id === stage)) && !heavy(game.legs, id).legs && !heldToday(game).some((c) => c.offer.stage && c.mine.includes(id));
}
