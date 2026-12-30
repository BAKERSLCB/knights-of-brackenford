// src/knights/pairs/screen/still.ts — somebody with their guard up, as one picture: for a page before a fight.
import type { Figure, HouseId } from '../../../art/knights';
import { combatArt } from '../../../art/knights/combatArt';
import type { PixelBuffer } from '../../../art/pixel';
import type { FootKit } from '../types';
import { kitted } from './figures';
import { poseFor } from './poses';

/** `worse` runs from 0 for somebody fresh to 1 for somebody who has nothing left. */
export function stoodStill(who: Figure, foot: FootKit, house: HouseId, worse = 0): PixelBuffer {
  const f = kitted(who, foot);
  return combatArt(f, house, poseFor(f, { is: 'guard', beat: 0, tired: worse > 0.3, hurt: worse > 0.5 ? 2 : worse > 0.2 ? 1 : 0 }));
}
