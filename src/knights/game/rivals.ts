// src/knights/game/rivals.ts — the house's memory of every rival it has met. competitions.ts writes in it as
// each competition is paid out, so a result and what the rivals make of it are always saved together.
import { change, note, type HouseState } from '../house';
import { asOf, fightingTalk, GRUDGE_WORDS, newLedger, noteCompetition, type FightingTalk, type RivalLedger, type RivalNews } from '../rivals';
import { isCall } from '../../match/joust';
import { isStranger, nextJoust, type Competition } from '../tourney';
import { tell } from '../memory';
import { formerKnight, whyTheyLeft } from './former';
import { depthsOpen } from './depths';
import { forgetTheGone } from './grudges';
import { lookUp } from './houses';
import { usIn } from './memory';
import { strangerTalk } from './stranger';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Write down a finished competition, put any news in the week's diary, and pay for a feud that has been settled. */
export function remember(house: HouseState, ledger: RivalLedger, c: Competition): { house: HouseState; ledger: RivalLedger; news: readonly RivalNews[] } {
  const noted = noteCompetition(ledger, c);
  const told = noted.news.reduce((h, n) => (c.offer.stage && n.kind === 'settled' ? change(note(h, { what: 'feud', text: n.line }), { renown: n.renown }, GRUDGE_WORDS.ended) : n.renown ? change(h, { renown: n.renown }, n.line) : note(h, { what: 'news', text: n.line })), house);
  return { house: told, ledger: noted.ledger, news: noted.news };
}

/** What to say before the joust you are about to ride, or null if you aren't riding one or they are nobody you could know. */
export function talkBefore(game: Game): FightingTalk | null {
  const c = game.competitions.running, next = c && nextJoust(c), them = next?.yours && c!.entrants.find((e) => e.id === next.right);
  if (them && isStranger(them)) return strangerTalk(game);
  if (!them) return null;
  const rider = them.former && formerKnight(game, them.id), why = rider && whyTheyLeft(game, rider);
  return fightingTalk(game.rivals, c!.offer, them, lookUp(game), c!.entrants.find((e) => e.id === next.left), why ? tell(game.memory, why, usIn(game), them.id) : undefined);
}

/** Whether you have ridden against any of the rivals yet. */
export const metAnybody = (game: Game): boolean => Object.keys(game.rivals.rivals).length > 0;

const RECORD = ['met', 'won', 'metNow', 'wonNow', 'heat', 'settled'] as const;
const isRecordOfOne = (r: unknown): boolean => isRecord(r) && RECORD.every((k) => Number.isInteger(r[k]) && (r[k] as number) >= 0) && typeof r.owed === 'boolean'
  && isRecord(r.last) && Number.isInteger(r.last.season) && Number.isInteger(r.last.week);

const isGrudge = (g: unknown): boolean => isRecord(g) && ['by', 'on', 'house', 'why', 'from'].every((k) => typeof g[k] === 'string') && Number.isInteger(g.left);

export const rivals: System<Game, 'rivals'> = {
  id: 'rivals',
  fresh: (house) => newLedger(house.season),
  check: (v) => (isRecord(v) ? firstProblem([Number.isInteger(v.season), 'no season'], [Array.isArray(v.noted), 'nothing noted'], [v.grudges === undefined || (Array.isArray(v.grudges) && v.grudges.every(isGrudge)), 'a grudge has been smudged'], [v.calls === undefined || (Array.isArray(v.calls) && v.calls.every(isCall)), 'nobody knows how you ride'], [isRecord(v.rivals) && Object.values(v.rivals).every(isRecordOfOne), 'a rival has been smudged']) : 'not an object'),
  // The shovel is public from the second spring, even for a house that sat out every joust.
  screens: [{ id: 'rivals', label: 'Rivals', at: 'keep', when: (game) => metAnybody(game) || depthsOpen(game), load: () => import('../ui/screens/rivals') }],
  morning: (game) => forgetTheGone(game.rivals.season === game.house.season ? game : { ...game, rivals: asOf(game.rivals, game.house.season) }),
};
