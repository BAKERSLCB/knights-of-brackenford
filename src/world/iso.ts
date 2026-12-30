// Isometric projection: screenX = (gx - gy) * TILE_W/2, screenY = (gx + gy) * TILE_H/2.
import { TILE_W, TILE_H } from '../config';

export interface Point {
  x: number;
  y: number;
} // screen px

/** Project grid coords to screen-space pixels. */
export function gridToScreen(gx: number, gy: number): Point {
  return { x: (gx - gy) * (TILE_W / 2), y: (gx + gy) * (TILE_H / 2) };
}
