// src/knights/game/plume.ts — the best jouster of the season in the house game: counting, giving out the gold plume, and who has it.
// The sums are in src/knights/stages/plume.ts. stages.ts calls the first two; everything else only asks.
import { counted } from '../../utils/count';
import { change, knightIn, note } from '../house';
import { WEIGHTS } from '../memory';
import { jousterTable, STAGE_WORDS, STAGES, withJousts, type JousterRow } from '../stages';
import type { Competition } from '../tourney';
import { ours, putOnRecord } from './memory';
import type { Game } from './systems';
import { houseName } from '../neighbours';

const SAY = STAGE_WORDS.plume;
const points = (n: number): string => counted(n, 'point');

/** This season's jousters so far, best first. */
export const bestJousters = ({ stages, house }: Pick<Game, 'stages' | 'house'>): JousterRow[] => jousterTable(stages.jousters ?? {}, house.colours);
/** Whether they were the best jouster last time a season ended: they wear it until somebody else is. */
export const hasPlume = ({ stages }: Pick<Game, 'stages'>, id: string): boolean => stages.plume?.id === id;

/** Add a finished event of a stage to the count. */
export function countJousts(game: Game, c: Competition): Game {
  const was = game.stages.jousters ?? {}, jousters = withJousts(was, c);
  return jousters === was ? game : { ...game, stages: { ...game.stages, jousters } };
}

/** After the Grand Tourney: the plume goes to the best jouster, and last year's goes in a drawer. */
export function giveThePlume(game: Game): Game {
  const [best] = bestJousters(game), { plume: _, ...stages } = game.stages, { house } = game;
  if (!best) return { ...game, stages };
  const { id, name, points: n } = best, now: Game = { ...game, stages: { ...stages, plume: { season: house.season, id, name, house: best.house, points: n } } };
  if (!knightIn(house, id)) return { ...now, house: note(house, { what: 'plume', told: { name, best: houseName(game, best.house), points: points(n) }, text: SAY.lost(name, houseName(game, best.house), points(n)) }) };
  const told = change(note(house, { what: 'plumeWon', knightId: id, told: { points: points(n) }, text: SAY.won(name, points(n)) }), { renown: STAGES.plume.renown }, SAY.prize);
  return putOnRecord({ ...now, house: told }, [{ what: 'plume', by: ours(game, id), to: ours(game), weight: WEIGHTS.plume }]);
}
