// src/art/knights/delve/rooms.ts — the hole itself: a stone room for each thing that lives in one, the passage with the two doors, the
// stand the skeletons sit in, and what there is to carry home.
//
// (0, 0) is the middle of the floor. The light is put on by the screen, so all of this is painted as if somebody had left it on.
import { bayer, mix, noise2, PixelBuffer, shade } from '../../pixel';
import { Big } from '../beasts';
import { Brush } from '../brush';
import { CREAM, GOLD, IRON, LEATHER, WOOD, type Ramp } from '../palette';
import { place, type PoseId } from '../quests/cast';
import { skeleton } from '../quests/beasts';
import { STONE } from '../quests/props';
import { Stage } from '../quests/stage';
import { KNIGHTS } from '../roster';
import type { FoeArtKind } from './foes';

export const ROOM = { w: 640, h: 270, x: 320, y: 206, /** Where the wall meets the floor. */ back: -36, /** The front of the stand, and the top of it. */ rail: -104, roof: -158 } as const;
/** Wall, floor and moss. */
const TINT: Readonly<Record<FoeArtKind | 'passage', readonly [wall: number, floor: number, moss: number]>> = {
  passage: [0x6a6780, 0x5b5870, 0x4f7a62], boar: [0x75604f, 0x6a5442, 0x6f7a3e], wolf: [0x58657f, 0x4b566e, 0x4a7470], bear: [0x7a604c, 0x6b513f, 0x8a6a34],
  skeleton: [0x6d5f7f, 0x5a4d6b, 0x54746a], troll: [0x5a6f62, 0x4b5f55, 0x4f8a4a], dragon: [0x7f5648, 0x6a453c, 0x3a2a2c], basilisk: [0x6f7a6a, 0x5c6759, 0x6a9a4e], ghost: [0x5b7088, 0x4c5f77, 0x7fa6b8], goose: [0xb9bccb, 0xa3a7b9, 0x9fb0c0],
};

function stones(out: PixelBuffer, [wall, floor, moss]: readonly [number, number, number], seed: number): void {
  const { w, h, x: ox, y: oy, back } = ROOM, line = oy + back, clean = seed === 9;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (y < line) {
      const row = Math.floor(y / 13), off = (row % 2) * 13 + Math.floor(noise2(row, 5, seed) * 6), n = noise2(Math.floor((x + off) / 27), row, seed), joint = y % 13 === 0 || (x + off) % 27 === 0, lit = y % 13 === 1 || (x + off) % 27 === 1;
      let c = joint ? shade(wall, 0.58) : lit ? shade(wall, 1.16) : shade(wall, n < 0.22 ? 0.86 : n > 0.82 ? 1.1 : 1);
      if (!clean && !joint && noise2(x >> 2, y >> 2, seed + 1) < (y - line + 74) / 420 + (n > 0.9 ? 0.1 : 0)) c = mix(c, moss, 0.75);
      if (!clean && n > 0.93 && noise2(x >> 1, y >> 1, seed + 2) > 0.6) c = shade(wall, 0.66);
      out.set(x, y, c);
    } else {
      // Flags, wider as they come towards you.
      const d = y - line, near = 1 + d / 74, row = Math.floor(Math.sqrt(d) * 1.02), sx = (x - ox) / near, off = (row % 2) * 17, edge = Math.floor(Math.sqrt(d - 1) * 1.02) !== row, n = noise2(Math.floor((sx + off + 999) / 34), row, seed + 3), joint = d < 2 || edge || Math.abs(((sx + off + 999) % 34) - 0.5) < 0.6 / near;
      out.set(x, y, joint ? shade(floor, 0.62) : shade(floor, (n < 0.3 ? 0.88 : n > 0.78 ? 1.1 : 1) * (bayer(x, y) > 0.82 ? 1.05 : 1)));
    }
  }
}

/** The stand: a long gap high in the wall, with a rail along it. Who is in it is `crowdArt`. */
function stand(out: PixelBuffer, b: Brush, wall: number): void {
  const { x: ox, y: oy, rail, roof } = ROOM;
  out.fillRect(ox - 250, oy + roof, 500, rail - roof, 0x15101f);
  for (let i = 0; i < 3; i++) out.fillRect(ox - 250, oy + rail - 12 - i * 13, 500, 2, 0x2a2138);
  const r: Ramp = [shade(wall, 0.45), shade(wall, 0.7), wall, shade(wall, 1.2), shade(wall, 1.35)];
  b.poly(r, (_x, y) => (y < rail + 3 ? 3 : 2), -254, rail, 254, rail, 254, rail + 9, -254, rail + 9); b.poly(r, 2, -254, roof - 8, 254, roof - 8, 254, roof, -254, roof); b.stamp();
  for (let x = -250; x <= 250; x += 125) { b.poly(r, (px) => (px < x - 3 ? 3 : px > x + 3 ? 1 : 2), x - 6, roof, x + 6, roof, x + 6, rail, x - 6, rail); b.stamp(); }
}

/** One end's colours, and the other's. */
const SCARF: readonly (readonly [Ramp, Ramp])[] = [[[0x4a1020, 0x8c1f30, 0xc93a3a, 0xe86a54, 0xffb090], CREAM], [[0x152a55, 0x24478c, 0x3f74c8, 0x74a8ea, 0xc0dcff], [0x7a5a1c, 0xb8892a, 0xf0c04a, 0xffdf80, 0xfff6cc]]];
export function scarf(b: Brush, side: 0 | 1, x: number, y: number, trail = 0): void {
  const [one, two] = SCARF[side]!, band = (u: number): Ramp => (Math.floor(u / 3) % 2 ? two : one);
  b.poly((px) => band(px + 60), 2, x - 6, y - 2, x + 7, y - 2, x + 6, y + 2.4, x - 5, y + 2.4); b.stamp(); b.at(x - 3, y + 1, 8 + trail, () => { b.poly((_x, py) => band(py + 60), 2, -2.4, 0, 2.4, 0, 2.6, 13, -2.6, 13); b.stamp(); });
}

export const CROWD = { w: 500, h: 62 } as const;
/** Two rows of them. `beat` is 0 to 3, for the clapping: they don't all keep time. Behind the Black Door only one has come. */
export function crowdArt(beat: number, alone = false): PixelBuffer {
  const out = new PixelBuffer(CROWD.w, CROWD.h);
  const one = (x: number, y: number, i: number, back: boolean): void => {
    const b = new Big(0.72, { w: 56, h: 74, x: 28, y: 70 }), side = x < CROWD.w / 2 ? 0 : 1, claps = (beat + i) % 4, open = claps < 2 ? 9 : claps === 2 ? 5 : 1.5, up = noise2(i, 3, 41) > 0.86;
    skeleton(b, up && beat % 2 ? 'up' : [[[-9, -25], [-open, -30]], [[10, -25], [open + 1, -30]]]);
    if (noise2(i, 1, 41) > 0.25 || alone) scarf(b, side, 1, -35, (i % 3) * 6 - 6);
    if (noise2(i, 2, 41) > 0.84) { b.poly(SCARF[side]![0], 2, -7, -50, 9, -50, 7, -57, -4, -57); b.ball(CREAM, 1.5, -58, 2.4); b.stamp(); }
    if (back) { const { data } = b.out; for (let k = 0; k < data.length; k += 4) { data[k] = data[k]! * 0.52; data[k + 1] = data[k + 1]! * 0.48; data[k + 2] = data[k + 2]! * 0.62; } }
    out.blit(b.out, Math.round(x) - 28, Math.round(y) - 70 + (claps === 3 ? 1 : 0));
  };
  if (alone) { one(312, 80, 5, false); return out; }
  for (let i = 0; i < 17; i++) one(18 + i * 29 + noise2(i, 7, 41) * 8, 68, i + 20, true);
  for (let i = 0; i < 18; i++) one(4 + i * 29 + noise2(i, 8, 41) * 8, 82, i, false);
  return out;
}

// ── What each of them keeps in there ─────────────────────────────────────────
const candle = (b: Brush, x: number, y: number, h: number): void => { b.poly(CREAM, 2, x - 1.6, y, x + 1.6, y, x + 1.4, y - h, x - 1.4, y - h); b.stamp(); b.ball([0xd8481f, 0xff9a2e, 0xffd45a, 0xfff3b0, 0xffffff], x, y - h - 3, 1.7, 3); b.stamp(null); };
const bone = (b: Brush, x: number, y: number, a: number, l = 13): void => b.at(x, y, a, () => { b.limb(CREAM, [-l / 2, 0], [l / 2, 0], 1.4); for (const e of [-1, 1]) { b.ball(CREAM, (e * l) / 2, -1.2, 1.8); b.ball(CREAM, (e * l) / 2, 1.2, 1.8); } b.stamp(); });
const table = (b: Brush, x: number, y: number, w: number, cloth?: Ramp): void => { for (const s of [-1, 1]) { b.limb(WOOD, [x + s * (w - 5), y], [x + s * (w - 5), y - 24], 2.2); } b.stamp(); b.poly(WOOD, 3, x - w, y - 26, x + w, y - 26, x + w, y - 21, x - w, y - 21); b.stamp(); if (cloth) { b.poly(cloth, (px) => (Math.floor(px / 5) % 2 ? 2 : 3), x - w - 1, y - 27, x + w + 1, y - 27, x + w, y - 13, x + w * 0.5, y - 16, x, y - 12, x - w * 0.5, y - 16, x - w, y - 13); b.stamp(); } };
const stool = (b: Brush, x: number, y: number): void => { for (const s of [-1, 1]) b.limb(WOOD, [x + s * 5, y - 13], [x + s * 8, y], 1.6); b.stamp(); b.poly(WOOD, 3, x - 9, y - 16, x + 9, y - 16, x + 9, y - 12, x - 9, y - 12); b.stamp(); };
const pot = (b: Brush, x: number, y: number, r: Ramp, k = 1): void => { b.ball(r, x, y - 9 * k, 9 * k, 9 * k); b.poly(r, 3, x - 5 * k, y - 19 * k, x + 5 * k, y - 19 * k, x + 4 * k, y - 15 * k, x - 4 * k, y - 15 * k); b.stamp(); };
const sign = (b: Brush, x: number, y: number, w: number, lines: number): void => { b.limb(WOOD, [x, y], [x, y - 40], 2); b.stamp(); b.poly(CREAM, 2, x - w, y - 54, x + w, y - 54, x + w, y - 34, x - w, y - 34); b.stamp(); for (let i = 0; i < lines; i++) b.line(0x5a4a4a, x - w + 4, y - 49 + i * 5, x + w - 4 - (i % 2) * 6, y - 49 + i * 5); b.stamp(null); };
const heap = (b: Brush, r: Ramp, x: number, y: number, w: number, h: number, seed: number, n = 26): void => { for (let i = 0; i < n; i++) { const t = noise2(i, 1, seed) * 2 - 1, u = noise2(i, 2, seed) * (1 - t * t); b.ball(r, x + t * w, y - 2 - u * h, 3.6, 2.6); if (i % 5 === 4) b.stamp(); } b.stamp(); };
/** Somebody who looked. */
function statue(out: PixelBuffer, who: keyof typeof KNIGHTS, pose: PoseId, x: number, y: number, flip: boolean): void {
  const s = new Stage(); place(s, KNIGHTS[who], 'silverwind', { x: 128, y: 120, pose, flip, state: 'stone', bare: true }); out.blit(s.out, ROOM.x + x - 128, ROOM.y + y - 120);
  const b = new Brush(ROOM.w, ROOM.h, ROOM.x, ROOM.y); b.poly(STONE, (_x, py) => (py < y + 1 ? 3 : 1), x - 19, y - 1, x + 19, y - 1, x + 21, y + 8, x - 21, y + 8); b.stamp(); out.blit(b.out, 0, 0);
}
const EARTH: Ramp = [0x2f1f1a, 0x4d3326, 0x6d4a34, 0x8f6748, 0xb88b62], HONEY: Ramp = [0x6b3d1c, 0xa8651c, 0xe09a28, 0xf8c850, 0xffeaa0], STRAW: Ramp = [0x6b4d1c, 0xa87c34, 0xd9ac54, 0xf4d482, 0xfff2c0], SOCK: Ramp = [0x4a2f6b, 0x7a4fa0, 0xa87cd0, 0xcfa8ee, 0xefe0ff];
const PROPS: Readonly<Record<FoeArtKind, (b: Brush, out: PixelBuffer) => void>> = {
  boar: (b) => {
    for (const [x, l] of [[-210, 60], [-150, 34], [-66, 44], [34, 30], [118, 52], [196, 40]] as const) { b.limb(EARTH, [x, -98], [x + 6, -98 + l * 0.5], 3, 2); b.limb(EARTH, [x + 6, -98 + l * 0.5], [x - 2, -98 + l], 2, 0.8); b.stamp(); }
    heap(b, STRAW, 168, -28, 42, 22, 11, 40); heap(b, WOOD, -196, -26, 24, 16, 12, 30); for (const [x, y] of [[-150, -14], [96, -22], [204, 4]] as const) { b.ball(WOOD, x, y, 3); b.poly(EARTH, 2, x - 3, y - 2, x + 3, y - 2, x, y - 5); b.stamp(); }
  },
  wolf: (b) => {
    table(b, 176, -26, 30, CREAM); b.ball(STONE, 176, -54, 10, 2.6); b.stamp(); b.limb(IRON, [160, -53], [160, -58], 0.8); b.limb(IRON, [192, -53], [192, -58], 0.8); b.stamp(); candle(b, 200, -53, 10);
    for (const [x, y, a] of [[-190, -22, 20], [-170, -26, -12], [-204, -10, 60], [110, -26, 10], [220, 0, -30]] as const) bone(b, x, y, a); b.ball(GOLD, -140, -26, 5, 5); b.poly(GOLD, 2, -146, -24, -134, -24, -136, -21, -144, -21); b.stamp();
  },
  bear: (b) => {
    b.poly(WOOD, 2, 138, -24, 238, -24, 238, -38, 138, -38); b.poly(WOOD, 3, 230, -24, 238, -24, 238, -62, 230, -60); b.stamp(); b.poly([0x5a1f2c, 0x8c3040, 0xc04a52, 0xe07a70, 0xffb8a8], (x, y) => ((Math.floor(x / 9) + Math.floor(y / 7)) % 2 ? 2 : 3), 140, -36, 206, -46, 228, -40, 228, -30, 140, -28); b.ball(CREAM, 218, -45, 11, 6); b.stamp();
    [-212, -190, -168].forEach((x, i) => pot(b, x, -24 + (i % 2) * 6, HONEY, 1 + (i % 2) * 0.2)); b.limb(HONEY, [-168, -34], [-166, -26], 1.6); b.stamp(null);
  },
  skeleton: (b) => {
    for (const [x, open] of [[-196, false], [-158, true], [170, true], [210, false]] as const) { b.poly(open ? [0x100c1a, 0x100c1a, 0x1b1428, 0x1b1428, 0x1b1428] : WOOD, open ? 2 : (px) => (Math.floor(px) % 7 === 0 ? 1 : 2), x - 10, -26, x + 10, -26, x + 16, -72, x + 9, -92, x - 9, -92, x - 16, -72); b.stamp(open ? WOOD[2] : undefined); if (!open) b.line(CREAM[1], x - 5, -70, x + 5, -70); b.stamp(null); }
    b.poly(LEATHER, (x) => (Math.floor(x) % 6 === 0 ? 4 : 2), -128, -38, -100, -38, -102, -20, -126, -20); b.ball(CREAM, -114, -38, 14, 5); b.stamp(); bone(b, -116, -42, -20, 16); bone(b, -110, -44, 24, 16); candle(b, 136, -26, 12); candle(b, 144, -24, 8);
  },
  troll: (b) => {
    b.line(WOOD[4], 126, -92, 176, -86, 236, -92); b.stamp(); b.poly(SOCK, (_x, y) => (Math.floor(y / 5) % 2 ? 3 : 2), 168, -88, 184, -88, 184, -58, 202, -54, 202, -46, 176, -44, 168, -54); b.stamp(); for (const x of [170, 182]) b.limb(WOOD, [x, -91], [x, -85], 1.2); b.stamp();
    sign(b, -176, -20, 20, 3); b.poly(STONE, 2, -236, -26, -206, -26, -206, -58, -236, -58); b.stamp(); b.poly([0x100c1a, 0x100c1a, 0x1b1428, 0x1b1428, 0x1b1428], 2, -230, -40, -212, -40, -212, -52, -230, -52); b.stamp(); b.poly(WOOD, 3, -238, -40, -204, -40, -204, -36, -238, -36); b.stamp();
  },
  dragon: (b, out) => {
    for (let i = 0; i < 9; i++) { const x = ROOM.x - 230 + i * 58 + noise2(i, 1, 51) * 30, y = ROOM.y - 60 - noise2(i, 2, 51) * 26; for (let py = -30; py < 30; py++) for (let px = -26; px < 26; px++) if (Math.hypot(px, py * 0.8) / 26 + bayer(px + 40, py + 40) * 0.5 < 1) out.set(x + px, y + py, 0x1c1418, 0.62); }
    heap(b, GOLD, 176, -24, 50, 30, 52, 90); b.limb(IRON, [-190, -24], [-168, -62], 1.4); b.stamp(); b.poly([0x5a3418, 0x8c5424, 0xc98a44, 0xe8b468, 0xffdc98], 2, -176, -62, -164, -56, -158, -70, -170, -76); b.stamp(0x4a2a14); b.poly([0x2a1a14, 0x2a1a14, 0x3a241c, 0x4c3024, 0x5c3c2c], 2, -206, -40, -194, -36, -190, -48, -202, -52); b.stamp();
  },
  basilisk: (b, out) => { statue(out, 'bram', 'cheer', -196, -18, false); statue(out, 'cael', 'point', 196, -20, true); statue(out, 'pip', 'bow', 146, -26, true); b.poly(IRON, 2, -140, -26, -118, -26, -118, -70, -140, -70); b.stamp(); b.line(IRON[3], -138, -48, -120, -48); b.stamp(null); },
  ghost: (b) => {
    table(b, 180, -24, 44, [0x7f93b0, 0xa9bcd4, 0xd2e0ee, 0xeef6fc, 0xffffff]); for (const [w, y] of [[17, -51], [12, -63], [7, -74]] as const) { b.poly(CREAM, (x) => (x < 180 - w * 0.4 ? 3 : 2), 180 - w, y, 180 + w, y, 180 + w, y - 12, 180 - w, y - 12); b.stamp(); } for (const x of [177, 183]) b.limb(IRON, [x, -87], [x, -92], 1.4); b.stamp();
    for (let i = 0; i < 6; i++) b.line(0xe6eef6, 198 + i * 3, -51, 163 + i * 3, -86 + i * 4); b.stamp(null); stool(b, 116, -24); for (const x of [-210, -176]) candle(b, x, -26, 16); b.ball([0x5a1f2c, 0x8c3040, 0xc04a52, 0xe07a70, 0xffb8a8], -192, -30, 6, 5); b.limb([0x173d3a, 0x22655a, 0x35957a, 0x68c496, 0xc0efc0], [-192, -26], [-188, -20], 1.2); b.stamp();
  },
  goose: (b) => { b.poly(STONE, (x) => (x < 170 ? 3 : 2), 156, -22, 194, -22, 190, -50, 160, -50); b.stamp(); b.ball([0x5a1f4a, 0x8c3070, 0xc04a92, 0xe07ab8, 0xffb8dc], 175, -54, 19, 7); b.stamp(); for (const x of [158, 192]) { b.ball(GOLD, x, -52, 2.4); b.stamp(); } for (let i = 0; i < 9; i++) { b.ball(STRAW, -196 + i * 19, -16 + (i % 2) * 2, 1.8, 1.4); b.stamp(); } },
};

/** The room something lives in. */
export function roomArt(kind: FoeArtKind): PixelBuffer {
  const b = new Brush(ROOM.w, ROOM.h, ROOM.x, ROOM.y), t = TINT[kind];
  stones(b.out, t, 1 + Object.keys(TINT).indexOf(kind)); stand(b.out, b, t[0]);
  const over = new Brush(ROOM.w, ROOM.h, ROOM.x, ROOM.y); PROPS[kind](over, b.out); over.stamp(); b.out.blit(over.out, 0, 0);
  return b.out;
}

// ── The passage, and what is at the end of it ────────────────────────────────
export const DOORS = { at: [4, 150] as const, w: 74, h: 112 } as const;
const VOID: Ramp = [0x07050e, 0x07050e, 0x0d0a18, 0x120e20, 0x120e20];
/** The passage with both doorways in it. Whatever is in them is `doorArt`. */
export function passageArt(black: boolean): PixelBuffer {
  const b = new Brush(ROOM.w, ROOM.h, ROOM.x, ROOM.y), wall = black ? 0x453f58 : TINT.passage[0], y = ROOM.back + 2, r: Ramp = [shade(wall, 0.5), shade(wall, 0.8), shade(wall, 1.1), shade(wall, 1.35), shade(wall, 1.5)];
  stones(b.out, black ? [wall, 0x3a354c, 0x3a354c] : TINT.passage, 12);
  // The way back, for now.
  for (let i = 0; i < 7; i++) { const x = -262 + i * 13; b.poly(r, (_x, py) => (py < -34 - (6 - i) * 13 + 3 ? 3 : 1), -330, -34 - (6 - i) * 13, x, -34 - (6 - i) * 13, x, y, -330, y); b.stamp(); }
  for (const x of DOORS.at) {
    const w = DOORS.w / 2, h = DOORS.h;
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10), px = x + Math.cos(a) * (w + 5), py = y - h + w + Math.sin(a) * (w + 5); b.at(px, py, (a * 180) / Math.PI + 90, () => b.poly(r, 2, -7, -6, 7, -6, 6, 6, -6, 6)); b.stamp(); }
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { b.poly(r, s < 0 ? 3 : 2, x + s * (w - 1), y - j * 13, x + s * (w + 11), y - j * 13, x + s * (w + 11), y - j * 13 - 12, x + s * (w - 1), y - j * 13 - 12); b.stamp(); }
    b.poly(VOID, 2, ...arch(x, y, w, h)); b.stamp(null);
  }
  return b.out;
}
const arch = (x: number, y: number, w: number, h: number): number[] => [x - w, y, ...Array.from({ length: 13 }, (_, i) => [x + Math.cos(Math.PI * (1 + i / 12)) * w, y - h + w + Math.sin(Math.PI * (1 + i / 12)) * w]).flat(), x + w, y];
export const DOOR = { w: 96, h: 130, x: 48, y: 122 } as const;
/** One door, shut. Swinging it is a matter of drawing it narrower. */
export function doorArt(black: boolean, bell = false): PixelBuffer {
  const b = new Brush(DOOR.w, DOOR.h, DOOR.x, DOOR.y), w = DOORS.w / 2 - 1, wood: Ramp = black ? [0x0a0810, 0x16121f, 0x221c2e, 0x352c44, 0x54486a] : WOOD, iron: Ramp = black ? [0x2a0f16, 0x5a1a24, 0x8c2a30, 0xb84a44, 0xe08a70] : IRON;
  b.poly(wood, (x, y) => (Math.floor(x + 60) % 12 === 0 ? 0 : noise2(Math.floor((x + 60) / 12), y >> 3, 61) > 0.7 ? 3 : 2), ...arch(0, 0, w, DOORS.h - 1)); b.stamp();
  for (const y of [-80, -46, -14]) { b.poly(iron, 3, -w, y, w - 8, y, w - 3, y + 3, w - 8, y + 6, -w, y + 6); b.stamp(); for (const x of [-28, -14, 0, 14]) b.dot(iron[4], x, y + 2); b.stamp(null); }
  b.ball(iron, w - 11, -58, 4.6); b.stamp(); b.ball(wood, w - 11, -57, 2.4); b.stamp(null);
  if (black) { b.ball(CREAM, 0, -92, 9, 8); b.poly(CREAM, 2, -5, -88, 5, -88, 4, -81, -4, -81); b.stamp(); for (const x of [-3.6, 3.6]) b.ball(VOID, x, -92, 2.4, 2.8); for (const x of [-2, 0, 2]) b.line(0x07050e, x, -84, x, -82); b.stamp(null); }
  if (bell) {
    // A brass bell on a red cord. The low strap keeps it clear of the chalkboard.
    b.line(0x461a19, 0, -74, 0, -46); b.line(0xed5634, -1, -74, -1, -46); b.stamp();
    b.ball(GOLD, 0, -22, 4); b.ball(GOLD, 0, -45, 4); b.stamp();
    b.poly(GOLD, 2, -12, -24, -12, -27, -9, -30, -8, -38, -5, -42, 5, -42, 8, -38, 9, -30, 12, -27, 12, -24); b.stamp();
    b.poly(GOLD, 1, 4, -40, 7, -37, 7, -30, 10, -27, 4, -27); b.line(GOLD[4], -5, -37, -6, -30);
    b.line(GOLD[4], -10, -26, 10, -26); b.line(GOLD[0], -8, -28, 8, -28); b.stamp(null);
  }
  return b.out;
}

// ── What there is to carry home ──────────────────────────────────────────────
export const LOOT = { w: 84, h: 64, x: 42, y: 56 } as const;
const coins = (b: Brush, n: number, wide: number, high: number, seed: number): void => {
  // From the back, so that the front ones are in front.
  const all = Array.from({ length: n }, (_, i) => { const t = noise2(i, 1, seed) * 2 - 1, u = noise2(i, 2, seed); return { x: t * wide, y: -2 - u * high * (1 - Math.abs(t)) }; }).sort((p, q) => p.y - q.y);
  for (const { x, y } of all) { b.ball(GOLD, x, y, 4.2, 2.5); b.stamp(GOLD[0]); }
};
const box = (b: Brush, x: number, y: number, open: boolean): void => {
  if (open) { b.poly(LEATHER, 1, x - 14, y - 13, x + 14, y - 13, x + 12, y - 25, x - 12, y - 25); b.stamp(); for (const [dx, dy] of [[-8, -14], [0, -16], [8, -14]] as const) b.ball(GOLD, x + dx, y + dy, 5, 4); b.stamp(GOLD[0]); }
  b.poly(WOOD, (px, py) => (Math.floor(py) % 5 === 0 ? 1 : px < x ? 3 : 2), x - 15, y - 13, x + 15, y - 13, x + 14, y, x - 14, y); b.stamp();
  if (!open) { b.poly(WOOD, (_x, py) => (py < y - 20 ? 4 : 3), x - 15, y - 13, x - 13, y - 21, x + 13, y - 21, x + 15, y - 13); b.stamp(); }
  for (const dx of [-10, 10]) b.poly(IRON, 3, x + dx - 1.5, y - (open ? 13 : 20), x + dx + 1.5, y - (open ? 13 : 20), x + dx + 1.5, y, x + dx - 1.5, y); b.poly(GOLD, 3, x - 3, y - 14, x + 3, y - 14, x + 3, y - 8, x - 3, y - 8); b.stamp(null);
};
const PASTRY: Ramp = [0x6b3d1c, 0xa8692c, 0xd99a48, 0xf4c878, 0xffecb8];
const pie = (b: Brush, x: number, y: number): void => { b.poly(PASTRY, 2, x - 14, y - 8, x + 14, y - 8, x + 11, y, x - 11, y); b.stamp(); b.ball(PASTRY, x, y - 9, 15, 6); b.stamp(); for (const dx of [-6, 0, 6]) b.line(PASTRY[0], x + dx - 1, y - 11, x + dx + 1, y - 9); b.stamp(null); };
/** What is waiting behind a door, small enough to stand beside it. */
export function lootArt(loot: 'coins' | 'chest' | 'supper'): PixelBuffer {
  const b = new Brush(LOOT.w, LOOT.h, LOOT.x, LOOT.y);
  if (loot === 'coins') coins(b, 26, 21, 17, 71);
  else if (loot === 'chest') box(b, 0, 0, false);
  else { pie(b, -4, 0); b.poly(STONE, 2, 15, 0, 25, 0, 24, -15, 16, -15); b.limb(STONE, [26, -11], [26, -4], 1.4); b.stamp(); b.ball(CREAM, 20, -16, 6, 3); b.stamp(); for (const [x, y] of [[-10, -21], [-3, -24], [4, -21]] as const) b.line(0xffffff, x, y, x + 2, y - 4, x, y - 8); b.stamp(null); }
  return b.out;
}
export const PILE = { w: 150, h: 90, x: 75, y: 82 } as const;
/** All of it so far, in one heap. It only gets bigger. */
export function pileArt(crowns: number, chests: number): PixelBuffer {
  const b = new Brush(PILE.w, PILE.h, PILE.x, PILE.y), n = Math.min(130, Math.round(4 + crowns * 0.55)), k = Math.sqrt(n);
  if (crowns <= 0) return b.out;
  for (let i = 0; i < Math.min(3, chests); i++) box(b, [-34, 32, -4][i]!, [-3, -4, -12][i]!, i % 2 === 0);
  coins(b, n, 9 + k * 4, 5 + k * 3, 72);
  if (crowns > 90) { b.at(4, -10 - k * 2.4, 14, () => { b.poly(GOLD, 2, -8, 0, -9, -9, -4, -5, 0, -11, 4, -5, 9, -9, 8, 0); b.stamp(); b.dot(0xc93a3a, 0, -3); b.stamp(null); }); }
  if (crowns > 45) b.at(-16, -8, -30, () => { b.limb(STONE, [0, 0], [0, -15], 1.4); b.ball(STONE, 0, -19, 4, 5.4); b.stamp(); });
  return b.out;
}
