// src/art/knights/delve/goatherd.ts — whoever is sitting at the top of the hole. They have lost a few goats down it, and know why.
import type { PixelBuffer } from '../../pixel';
import { Big } from '../beasts';
import { folk } from '../quests/folk';

/** Head and shoulders, facing right. */
export const GOATHERD = { w: 60, h: 56 } as const;
export function goatherdArt(): PixelBuffer {
  const b = new Big(1.3, { ...GOATHERD, x: 28, y: 76 });
  folk(b, { gown: 0x6a7a4a, hat: 'straw', hair: 0xb9b2a6, skin: 'fair', face: 'cross', beard: true });
  return b.out;
}
