// His bed is by the path below the trophy shelf. Tap it to read the Bell Ringers' book.
import { inTown } from '../../art/knights';
import { sleepingGerald } from '../../art/knights/beasts/gerald';
import type { Guest } from '../../labs/knights/villageStage';
import type { Game } from '../game';
import { FrameCache } from '../joust/canvas';
import { isCalm } from './motion';

export const GERALD = 'gerald';
export const BED = inTown({ gx: 8.1, gy: 8 });
const naps = new FrameCache(2);
export function geraldAbout(game: Game, ms: number): Guest[] {
  if (!game.competitions.gerald?.home) return [];
  const breath = isCalm() ? 0 : Math.floor(ms / 1100) % 2;
  return [{ id: GERALD, ...BED, right: true, image: naps.get(String(breath), () => sleepingGerald(breath)), shadow: 25, whole: true }];
}
