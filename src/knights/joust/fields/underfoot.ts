// src/knights/joust/fields/underfoot.ts — what the ground is like that day, over whichever field it is. Colours only, painted once when the
// yard is dressed, so it costs nothing while they ride. What it does to a horse is in src/knights/tourney/ground.ts.
import type { Underfoot } from '../../tourney/ground';
import { css } from '../backdrop';
import { patch, put, type Ctx } from './kit';
import type { Landing, SideLook } from './types';

interface Look { tint: string; dust: readonly string[]; lane: SideLook['lane']; turf: SideLook['turf'] }
const DAMP = [0x6f5233, 0x5f452b] as const, WATER = [0x7d8f98, 0x9fb1b8] as const;
export const LOOKS: Readonly<Record<Underfoot, Look>> = {
  fast: { tint: 'rgba(236, 208, 128, 0.3)', dust: ['#f6ecd2', '#e9dabb', '#d9c49a'], lane: [0xead7a6, 0xc9ac74, 0xd6bc88], turf: [0xa2bd58, 0x98b353] },
  soft: { tint: 'rgba(66, 78, 40, 0.24)', dust: ['#8d6f4a', '#78593a', '#a08058'], lane: [0xa98556, 0x86653d, 0x94724a], turf: [0x5a9a42, 0x53903e] },
  mud: { tint: 'rgba(92, 62, 34, 0.42)', dust: ['#6f5233', '#5f452b', '#86653f'], lane: [0x7a5a38, 0x5f452b, 0x6b4d30], turf: [0x6a7d3d, 0x627538] },
  sun: { tint: 'rgba(255, 158, 62, 0.24)', dust: ['#ffe3b0', '#f3c987', '#d9a866'], lane: [0xe6b878, 0xbd8d52, 0xcc9e60], turf: [0x8fae44, 0x86a540] },
};
/** The light over everything, if it isn't the ordinary sort. */
export const lightOf = (under?: Underfoot): string | null => (under === 'sun' ? 'rgba(255, 150, 50, 0.13)' : null);

/** The same picture with this underfoot. Only what is already painted changes colour. */
export function tinted(from: HTMLCanvasElement, under: Underfoot): HTMLCanvasElement {
  const c = document.createElement('canvas'), ctx = c.getContext('2d')!;
  c.width = from.width; c.height = from.height; ctx.drawImage(from, 0, 0);
  ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = LOOKS[under].tint; ctx.fillRect(0, 0, c.width, c.height);
  return c;
}
/** Where the lanes have been ridden to pieces. Along each lane, clear of the barrier. */
const HOLES = [[-330, 15, 74, 18], [-238, -14, 58, 16], [-160, 17, 92, 17], [-70, -16, 84, 18], [22, 15, 66, 17], [104, -15, 96, 18], [186, 16, 78, 18], [276, -14, 60, 16], [350, 15, 70, 17]] as const;
/** Puddles in mud, and dark patches where it is only soft. (x, y) is the middle of the barrier. */
export function churn(ctx: Ctx, x: number, y: number, under: Underfoot): void {
  if (under !== 'mud' && under !== 'soft') return;
  HOLES.forEach(([u, v, long, deep], i) => {
    const { image, x: ax, y: ay } = put(patch(long, deep, 40 + i, (inward) => (under === 'mud' && inward > 0.3 ? WATER[inward > 0.42 && i % 2 ? 1 : 0] : DAMP[inward > 0.16 ? 1 : 0])), u, v);
    ctx.globalAlpha = under === 'mud' ? 0.9 : 0.45; ctx.drawImage(image, x + ax, y + ay);
  });
  ctx.globalAlpha = 1;
}
/** Somebody coming off in deep mud lands in it, unless this field already has something worse. */
export const landingIn = (landing: Landing, under?: Underfoot): Landing => (under === 'mud' && !landing.splash ? { ...landing, splash: DAMP.map(css) } : landing);
const seen = new WeakMap<SideLook, Partial<Record<Underfoot, SideLook>>>();
/** The same field from the stands. The same object each time, so the stands are painted again only when something has changed. */
export function sideIn(look: SideLook, under?: Underfoot): SideLook {
  if (!under) return look;
  let kept = seen.get(look);
  if (!kept) seen.set(look, kept = {});
  return kept[under] ??= { ...look, turf: LOOKS[under].turf, lane: LOOKS[under].lane, grit: LOOKS[under].lane };
}
