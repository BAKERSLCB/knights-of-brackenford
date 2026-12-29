// Brackenford at the end of the day's lists. All positions are in the film's 320 × 160 pixels.
import { oak, pavilion, standard, supporter, type Prop } from '../src/art/knights/iso/dressing';
import type { Emblem } from '../src/art/knights/roster';
import type { Livery } from '../src/art/knights/palette';
import { buildingArt } from '../src/art/knights/village/buildings';
import { flagArt } from '../src/art/knights/village/decor';
import { PixelBuffer } from '../src/art/pixel';
import { toCanvas } from '../src/knights/joust/canvas';
import { makeRng } from '../src/utils/rng';

type Ctx = CanvasRenderingContext2D;


function layer(paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  paint(ctx);
  return c;
}

function box(ctx: Ctx, colour: string, x: number, y: number, w: number, h = 1): void {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

function place(ctx: Ctx, item: Prop, x: number, y: number, scale = 1): void {
  const { buf } = item;
  ctx.drawImage(toCanvas(buf), x - Math.round(item.x * scale), y - Math.round(item.y * scale),
    Math.round(buf.w * scale), Math.round(buf.h * scale));
}

function skyline(ctx: Ctx, left: Livery, right: Livery): void {
  const sky = ctx.createLinearGradient(0, 0, 0, 62);
  sky.addColorStop(0, '#ac8a97'); sky.addColorStop(0.5, '#efab7c'); sky.addColorStop(1, '#ffdc91');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 320, 113);
  const rng = makeRng(91);
  for (let i = 0; i < 18; i++) {
    const x = rng.int(6, 290), y = rng.int(1, 38);
    box(ctx, '#ffc49473', x, y, rng.int(15, 48), 2);
    box(ctx, '#ffd18e8c', x - 5, y + 2, rng.int(17, 55));
  }
  for (let dy = -11; dy <= 11; dy++) {
    const r = Math.round(Math.sqrt(128 - dy * dy));
    box(ctx, '#fff0bc', 106 - r, 31 + dy, r * 2);
  }
  for (let x = 0; x < 320; x += 2) {
    const y = Math.round(43 + 5 * Math.sin(x / 17) + 7 * Math.cos(x / 23)) + rng.int(-1, 1);
    box(ctx, '#b67f77', x, y, 2, 99 - y);
  }
  const keep = buildingArt('keep', right);
  ctx.globalAlpha = 0.6;
  ctx.drawImage(toCanvas(keep.buf), 136, 6, 128, 100);
  const flag = flagArt(right, 0);
  for (const mast of keep.moving) {
    if (mast.kind === 'flag') place(ctx, flag, 136 + Math.round(mast.x / 2), 6 + Math.round(mast.y / 2), 0.5);
  }
  ctx.globalAlpha = 1;
  const tree = oak(2);
  for (let x = -5; x < 336; x += 17) place(ctx, tree, x, rng.int(78, 91), 0.38);
  box(ctx, '#e9a77d8c', 0, 0, 320, 102);
  place(ctx, oak(1), 57, 89, 0.77); place(ctx, oak(3), 262, 89, 0.68);
  place(ctx, pavilion(left), 12, 95); place(ctx, pavilion(right), 310, 103);
  box(ctx, '#a863564d', 0, 0, 320, 102);
  const glow = ctx.createRadialGradient(106, 31, 4, 106, 31, 84);
  glow.addColorStop(0, '#ffdf8c88'); glow.addColorStop(1, '#ffbe5500');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 320, 102);
}

function crowd(ctx: Ctx, phase: number, left: Livery, right: Livery): void {
  const rng = makeRng(29), folk = new PixelBuffer(320, 104);
  for (const row of [85, 97]) {
    for (let x = rng.int(0, 11); x < 326; x += rng.int(13, 19)) {
      const house = rng.next() > 0.5 ? null : x < 160 ? left : right;
      const up = rng.int(1, 3) <= phase;
      supporter(folk, x, row + rng.int(-2, 2), house, [rng.next(), rng.next(), rng.next()], up);
    }
  }
  ctx.drawImage(toCanvas(folk), 0, 0);
  // A low timber fence, with the heads of the nails catching the light.
  for (const y of [87, 95]) {
    box(ctx, '#523042', 0, y, 320, 8);
    box(ctx, '#916044', 0, y + 1, 320, 5);
    box(ctx, '#cf8950', 0, y, 320);
    for (let i = 0; i < 56; i++) box(ctx, '#55313a4d', rng.int(0, 319), y + rng.int(2, 5), rng.int(3, 12));
  }
  for (let x = 13; x < 320; x += 41) {
    box(ctx, '#492839', x, 84, 7, 19);
    box(ctx, '#845144', x + 1, 85, 4, 18);
    box(ctx, '#d49459', x, 84, 6, 2);
    for (const y of [89, 97]) box(ctx, '#d8ab77', x + 2, y, 1);
  }
  const shade = ctx.createLinearGradient(0, 30, 0, 104);
  shade.addColorStop(0, '#57394500'); shade.addColorStop(0.5, '#5e3d54a1'); shade.addColorStop(1, '#593b50b8');
  ctx.fillStyle = shade; ctx.fillRect(0, 30, 320, 74);
  const hush = ctx.createRadialGradient(160, 77, 30, 160, 77, 112);
  hush.addColorStop(0, '#70495855'); hush.addColorStop(1, '#70495800');
  ctx.fillStyle = hush; ctx.fillRect(0, 0, 320, 104);
}

function ground(ctx: Ctx): void {
  const rng = makeRng(704);
  box(ctx, '#615039', 0, 103, 320, 57);
  box(ctx, '#927036', 0, 107, 320, 53);
  for (let y = 104; y < 160; y++) {
    const r = Math.round(184 * Math.sqrt(1 - ((y - 132) / 29) ** 2)) + rng.int(-6, 6);
    box(ctx, '#a76942', 160 - r, y, 2 * r);
    box(ctx, y < 111 ? '#c3864d' : '#df9e5f', 167 - r, y, 2 * r - 14);
  }
  for (let i = 0; i < 294; i++) {
    const x = rng.int(0, 319), y = rng.int(104, 159);
    if (Math.hypot((x - 160) / 180, (y - 132) / 29) > 1) {
      box(ctx, rng.pick(['#554431', '#b59b45', '#d6af58']), x, y, rng.int(1, 3), rng.int(1, 3));
    } else {
      box(ctx, rng.pick(['#ffc47a88', '#923f3633', '#93412933']), x, y, rng.int(1, 6));
    }
  }
  const shade = ctx.createLinearGradient(0, 104, 0, 160);
  shade.addColorStop(0, '#46263780'); shade.addColorStop(0.4, '#ffce810d'); shade.addColorStop(1, '#57304152');
  ctx.fillStyle = shade; ctx.fillRect(0, 103, 320, 57);
}

// Bake the expensive layers once. Only the two standards move between crowd reactions.
export function prepare(left: Livery, right: Livery, badge: Emblem, opponent: Emblem) {
  const far = layer(ctx => skyline(ctx, left, right)), dirt = layer(ground);
  const stands = [0, 1, 2].map(phase => layer(ctx => {
    ctx.drawImage(far, 0, 0); crowd(ctx, phase, left, right); ctx.drawImage(dirt, 0, 0);
  }));
  const flags = [-1, 0, 1, 2].map(drift => layer(ctx => {
    for (const x of [33, 292]) box(ctx, '#4c263769', x - 3, 113, 7, 2);
    place(ctx, standard(left, badge, drift), 33, 113);
    place(ctx, standard(right, opponent, drift), 292, 113);
  }));
  const edges = layer(ctx => {
    const shade = ctx.createRadialGradient(160, 85, 84, 160, 85, 180);
    shade.addColorStop(0, '#28182f00'); shade.addColorStop(1, '#22182ed1');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, 320, 160);
  });
  return { stands, flags, edges };
}

export function yard(ctx: Ctx, t: number, scene: ReturnType<typeof prepare>): void {
  const { stands, flags, edges } = scene;
  const age = t - (t >= 3790 ? 3790 : t >= 3050 ? 3050 : 850);
  const cheer = age < 80 || age > 600 ? 0 : age < 180 || age > 460 ? 1 : 2;
  const breeze = Math.round(1.5 + 1.5 * Math.sin(t * Math.PI / 625));
  ctx.drawImage(stands[cheer], 0, 0);
  ctx.drawImage(flags[breeze], 0, 0);
  ctx.drawImage(edges, 0, 0);
}
