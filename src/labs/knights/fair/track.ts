// Kept to one small strip of countryside and one set of actors per view.
import { horizon, skyline, turf, type Light } from '../../../art/knights/fair/downs';
import type { PixelBuffer } from '../../../art/pixel';
import { FrameCache } from '../canvas';

export type Ctx = CanvasRenderingContext2D;
export const frames = new FrameCache(128);
export const part = (n: number, from: number, to: number) => Math.min(1, Math.max(0, (n - from) / (to - from)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function downs(ctx: Ctx, light: Light, scroll: number, ground?: () => PixelBuffer): void {
  function layer(key: string, ratio: number, draw: () => PixelBuffer): void {
    const strip = frames.get(light + key, draw), start = -Math.round(scroll * ratio) % 384;
    ctx.drawImage(strip, start, 0);
    if (start < 0) ctx.drawImage(strip, start + 384, 0);
  }
  layer('sky', .07, () => horizon(light));
  layer('town', .25, () => skyline(light));
  layer(ground ? 'field' : 'track', 1, ground ?? (() => turf(light)));
}

export function shadow(ctx: Ctx, x: number, y: number, radius: number): void {
  ctx.fillStyle = '#40253280';
  ctx.fillRect(Math.round(x - radius), y - 1, 2 * radius, 3);
  ctx.fillRect(Math.round(x - radius / 2), y - 2, radius, 1);
}

/** Small lane markers repeat the important colours. The actual scores are plain text. */
export function tag(ctx: Ctx, x: number, y: number, name: string, tint: string): void {
  ctx.font = 'bold 8px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const w = Math.ceil(ctx.measureText(name).width);
  ctx.fillStyle = '#15182a'; ctx.fillRect(x, y - 6, w + 10, 12);
  ctx.fillStyle = tint; ctx.fillRect(x, y - 6, 2, 12);
  ctx.fillText(name, x + 5, y + .5);
}

export function splash(ctx: Ctx, x: number, y: number, progress: number, water = false): void {
  if (progress <= 0 || progress >= 1) return;
  for (let i = 0; i < 24; i++) {
    const lift = (10 + i % 7 * 3) * 4 * progress * (1 - progress);
    ctx.fillStyle = water ? (i % 2 ? '#abffff' : '#24789b') : (i % 2 ? '#7e4932' : '#c58455');
    ctx.fillRect(Math.round(x + ((i * 37) % 87 - 43) * progress), Math.round(y - lift), 2 + i % 2, 2);
  }
}
