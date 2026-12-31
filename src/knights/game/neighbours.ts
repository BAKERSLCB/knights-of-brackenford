// src/knights/game/neighbours.ts — the neighbours' letters in the house game. They hear about the week's
// competitions as it ends, and write in time for the next one. The rules are in src/knights/neighbours/.
import { isHouseId } from '../../art/knights';
import { turnOf, downTheHole } from '../house';
import { HOUSES_TUNING } from '../houses';
import { cupTaken } from '../stages';
import { FEELING_LIMITS, hearResult, LETTER_IDS, LORD_IDS, neighboursStep, startNeighbours, withdrawOffers } from '../neighbours';
import { bidders } from './bids';
import { goingAnyway } from './contracts';
import { isOpen, OPENS } from './opening';
import { postWaiting } from './post';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

/** Going anyway, or down the hole, where nobody can shake hands on it. */
const notForSale = (game: Game): string[] => [...goingAnyway(game), ...game.house.knights.filter((k) => downTheHole(game.house, k.id)).map((k) => k.id)];
const [LOW, HIGH] = FEELING_LIMITS, WRITE = neighboursStep<Game>(notForSale, (game, id) => (cupTaken(game.stages, id) ? HOUSES_TUNING.cups : 1), (game) => bidders(game));
const isNeighbour = (n: unknown): boolean => isRecord(n) && typeof n.house === 'string' && isHouseId(n.house) && (LORD_IDS as readonly unknown[]).includes(n.who)
  && Number.isInteger(n.feeling) && (n.feeling as number) >= LOW && (n.feeling as number) <= HIGH;
const isPost = (p: unknown): boolean => isRecord(p) && (LETTER_IDS as readonly unknown[]).includes(p.letter) && typeof p.house === 'string' && Number.isInteger(p.turn) && isRecord(p.details);

export const neighbours: System<Game, 'neighbours'> = {
  id: 'neighbours',
  fresh: (house) => startNeighbours(house, Math.max(turnOf(house), OPENS.post)),
  check: (v) => (isRecord(v) ? firstProblem(
    [Array.isArray(v.neighbours) && v.neighbours.length > 0 && v.neighbours.every(isNeighbour), 'a neighbour is missing something'],
    [Array.isArray(v.post) && v.post.every(isPost), 'a letter nobody can read'], [Array.isArray(v.met) && isRecord(v.past), 'the old letters are missing'],
  ) : 'not an object'),
  // The letter on the mat waits for the Post page to open, and nobody else writes until then. What they saw before that is forgotten.
  steps: [{ ...WRITE, run: (game, at) => (at.turn + 1 < OPENS.post ? game : WRITE.run({ ...game, neighbours: game.competitions.ridden.reduce(hearResult, game.neighbours) }, at)) }],
  // Somebody may have said they are retiring after the offer was made.
  morning: (game) => ({ ...game, neighbours: withdrawOffers(game.neighbours, notForSale(game)) }),
  screens: [{ id: 'letters', label: 'Letters', when: (game) => isOpen(game, 'post'), hello: 'post', waiting: postWaiting, load: () => import('../ui/screens/letters') }],
};
