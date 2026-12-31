// The stable yard. Build the painted boards once, then add the animals on top.
import { noise2, type PixelBuffer } from '../../pixel';
import { CREAM, WOOD, type Ramp } from '../palette';
import { Stage } from '../quests/stage';
import { VALE } from '../quests/valley';

export type Painting = (frame: number) => PixelBuffer;
export function inFront(background: Stage, paint: (s: Stage, frame: number) => void): Painting {
  const board = background.out.data.slice();
  return (frame) => {
    const s = new Stage();
    s.out.data.set(board);
    paint(s, frame);
    return s.out;
  };
}

const TILE: Ramp = [0x592638, 0x853339, 0xba4935, 0xde6535, 0xffb64d];
const LEAVES: Ramp = [0x224335, 0x325d36, 0x548344, 0x8aaf47, 0xc1d960];
export function tree(s: Stage, x: number, y: number, seed: number, leaves = LEAVES): void {
  s.out.fillRect(x - 3, y - 42, 7, 43, 0x543731);
  s.out.fillRect(x - 2, y - 38, 3, 39, 0x916143);
  for (let j = 0; j < 20; j++) {
    const cx = x - 22 + noise2(j, seed, 1) * 44, cy = y - 32 - j * 1.6 - noise2(j, seed, 2) * 5;
    s.oval(leaves[0], cx, cy + 3, 12, 11, 1);
    s.oval(leaves[1], cx, cy, 12, 10, 1);
    s.oval(leaves[2], cx - 1, cy - 4, 11, 7, 1);
    s.oval(leaves[3], cx - 3, cy - 6, 7, 4, 1);
    for (let k = 0; k < 8; k++) s.out.fillRect(cx - 9 + noise2(j, k, seed) * 14, cy - 10 + k, 3, 1, leaves[k % 3 + 2]!);
  }
}

export function pennant(s: Stage, x: number, y: number, shade: number): void {
  s.out.fillRect(x, y, 1, 17, 0x563636);
  s.out.fillPoly([{ x: x + 1, y }, { x: x + 16, y: y + 4 }, { x: x + 1, y: y + 8 }], shade);
  s.out.fillRect(x + 2, y + 2, 2, 4, 0xffd26b);
}

function stable(s: Stage): void {
  const { b, out } = s;
  out.fillRect(0, 48, 69, 69, 0x533431);
  out.fillRect(0, 51, 65, 62, 0xf2d291);
  out.fillRect(0, 63, 48, 53, 0x4a3135);
  for (let x = 0; x <= 48; x += 6) out.fillRect(x, 63, 2, 54, 0x342932);
  for (const x of [12, 48, 63]) { out.fillRect(x, 54, 5, 63, 0x693e27); out.fillRect(x, 54, 2, 63, 0xb07742); }
  b.limb(WOOD, [-3, 61], [65, 61], 3); b.stamp();
  b.limb(WOOD, [51, 77], [65, 63], 2); b.stamp();
  b.poly(TILE, (x, y) => Math.floor(y) % 5 === 0 ? 1 : Math.floor(x + Math.floor(y / 5) * 5) % 10 === 0 ? 1 : x > 42 ? 2 : 3,
    -5, 19, 49, 19, 79, 54, -5, 54);
  b.stamp();
  b.line(TILE[4], 0, 19, 50, 19, 78, 52); b.line(TILE[0], 0, 54, 78, 54); b.stamp(null);
  b.poly(WOOD, 2, 0, 87, 44, 87, 44, 115, 0, 115); b.stamp();
  for (const y of [94, 101, 108]) b.line(WOOD[0], 0, y, 43, y);
  b.stamp(null); b.limb(WOOD, [1, 89], [42, 113], 2); b.stamp();
  const teal: Ramp = [0x0e3042, 0x175969, 0x127f7d, 0x36a793, 0x7fca99];
  b.poly(teal, (x) => Math.floor(x) % 5 ? 2 : 1, 48, 52, 64, 52, 64, 79, 56, 86, 48, 79); b.stamp();
  b.line(0xf4c653, 49, 77, 56, 83, 63, 77); b.line(0xffe180, 52, 62, 52, 68, 56, 71, 60, 68, 60, 62);
  b.line(0xffb638, 53, 63, 53, 68, 56, 70, 59, 68, 59, 63); b.stamp(null);
}

export function pasture(riding = false): Stage {
  const s = new Stage(), { out, b } = s;
  s.sky([0x479aca, 0x73bedb, 0x9edbe4, 0xffedbb], 0, 80);
  s.oval(0xfff3bb, 111, 33, 15, 15, 1);
  for (const [x, y] of [[57, 22], [141, 45], [6, 39], [228, 28], [92, 51]] as const) {
    for (let i = 0; i < 6; i++) {
      const w = noise2(x, i, 5) * 7 + 4;
      s.oval(0xfdf1cf, x + (i - 3) * 7, y - w * .4, w, w * .6, 1);
    }
  }
  s.hill(0x6fa4a6, 69, 9, 19);
  out.fillRect(157, 51, 42, 27, 0x957b7b);
  for (const [x, y] of [[155, 48], [171, 38], [188, 46]] as const) {
    out.fillRect(x, y, 13, 33, 0xd8c1a4); out.fillRect(x + 9, y, 4, 33, 0xac8b86);
    out.fillPoly([{ x: x - 2, y }, { x: x + 6, y: y - 13 }, { x: x + 15, y }], 0x61546b);
    out.fillRect(x + 4, y + 4, 2, 5, 0x695364);
  }
  pennant(s, 177, 13, TILE[2]);
  s.hill(0x659465, 75, 6, 16);
  s.hill(0x94ac4b, 84, 6, 7);
  for (let i = 0; i < 47; i++) {
    const x = i * 6, y = 86 + noise2(i, 0, 9) * 9;
    s.oval(LEAVES[1], x, y, 7, 12, 1); s.oval(LEAVES[2], x, y - 6, 8, 8, 1);
  }
  s.ground(VALE, () => 99, 27);
  tree(s, 238, 102, 7);
  for (const y of [85, 97]) { b.limb(WOOD, [-4, y], [259, y], 1.8); b.stamp(); }
  for (let x = 5; x < 260; x += 31) { b.limb(WOOD, [x, 80], [x, 107], 2.3); b.stamp(); b.dot(CREAM[3], x, 85); b.stamp(null); }
  if (!riding) stable(s);
  for (let i = 0; i < 120; i++) {
    const x = noise2(i, 1, 32) * 256, y = 109 + noise2(i, 5, 52) * 52;
    if (y < 141 && x > 39 && x < 220) continue;
    const c = [0xffca49, 0xffedd5, 0xee8880][i % 3]!;
    out.line(x, y + 3, x - 1, y, VALE[0]); out.line(x, y + 3, x + 2, y + 1, VALE[3]);
    if (i % 4) { out.fillRect(x - 1, y - 1, 3, 2, c); out.set(x, y - 1, 0xfff1b7); }
  }
  return s;
}
