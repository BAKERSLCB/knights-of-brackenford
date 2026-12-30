// src/art/knights/delve/foes.ts — everything down the hole that fights, side-on facing right, at the size of the fighting knights.
//
// (0, 0) is the ground under its feet. The boar, the wolves and the bear are the Beast Pen's, and most of the rest are the monsters off
// the quest pictures, a size bigger and leaning into it. Only the goose is new. It insisted.
import { PixelBuffer } from '../../pixel';
import { BEAST_SIZE, BEAST_STILL, beastArt, Big, type BeastArtKind } from '../beasts';
import type { Brush, Vec } from '../brush';
import { GOLD, IRON, luma, type Ramp } from '../palette';
import { basilisk, dragon, EMBER, flame, ghost, skeleton, troll } from '../quests/beasts';
import { STONE } from '../quests/props';

export type FoeArtKind = BeastArtKind | 'skeleton' | 'troll' | 'dragon' | 'basilisk' | 'ghost' | 'goose';
export const FOE_SIZE = { w: 300, h: 190, x: 150, y: 164 } as const;
export interface FoePose {
  /** Winding up, then letting go. Both 0 to 1. */
  up: number; snap: number;
  /** Where the legs are in a stride, 0 to 1, and how much of one it is. */
  gait: number; amp: number;
  /** Standing about: -1 to 1. */
  idle: number;
  hurt: boolean; blink: boolean; bloody: number;
  /** How far gone it is, 0 to 1. */
  dead: number;
  /** Tangled up, or at its dinner. */
  held: 'net' | 'meat' | null;
}
export const FOE_STILL: FoePose = { up: 0, snap: 0, gait: 0, amp: 0, idle: 0, hurt: false, blink: false, bloody: 0, dead: 0, held: null };
/** How far its business end is from its middle, how tall it is to the top of its head, and how wide its shadow. */
export const FOE_SHAPE: Readonly<Record<FoeArtKind, { front: number; tall: number; wide: number; stride: number }>> = {
  boar: { front: 45, tall: 62, wide: 34, stride: 46 }, wolf: { front: 42, tall: 62, wide: 30, stride: 62 }, bear: { front: 50, tall: 84, wide: 42, stride: 54 },
  skeleton: { front: 24, tall: 80, wide: 13, stride: 30 }, troll: { front: 38, tall: 112, wide: 32, stride: 40 }, dragon: { front: 46, tall: 98, wide: 34, stride: 30 },
  basilisk: { front: 46, tall: 108, wide: 30, stride: 34 }, ghost: { front: 30, tall: 92, wide: 18, stride: 60 }, goose: { front: 20, tall: 36, wide: 11, stride: 14 },
};

/** A dead weight: straight over backwards. */
const over = (p: FoePose): number => -88 * p.dead;
const bob = (p: FoePose): number => (p.amp ? -Math.abs(Math.sin(p.gait * Math.PI * 2)) * 4 * p.amp : p.idle * 0.8);

const RUST: Ramp = [0x3a2430, 0x6b4a48, 0x9a7468, 0xc4a58c, 0xeadcc0], BONE: Ramp = [0x6f6880, 0xb3a9ae, 0xe8dfcf, 0xfbf6e6, 0xffffff];
function bony(b: Brush, p: FoePose): void {
  if (p.dead > 0.3) {
    // Not one of them is attached to any other.
    for (const [x, y, a, l] of [[-16, -3, 8, 15], [2, -2, -12, 16], [-6, -6, 28, 14], [12, -4, 40, 11], [-22, -2, -30, 9], [18, -2, 4, 10]] as const) b.at(x, y, a, () => { b.limb(BONE, [-l / 2, 0], [l / 2, 0], 1.5); for (const e of [-1, 1]) b.ball(BONE, (e * l) / 2, 0, 2.2); b.stamp(); });
    for (const [x, y] of [[-8, -9], [-4, -11], [1, -9]] as const) b.limb(BONE, [x - 4, y + 2], [x + 4, y - 2], 1.2);
    b.stamp(); b.at(7, -13, 24, () => { b.ball(BONE, 0, 0, 9.4, 8.6); b.limb(BONE, [-3, 8], [5, 8], 3); b.stamp(); for (const x of [-3, 5]) b.ball(IRON, x, 0, 2.4, 3); b.stamp(null); });
    return;
  }
  // The sword goes right back behind its head, and then it doesn't.
  const s = p.snap, u = p.up * (1 - s), hand: Vec = [12 + 8 * s - 20 * u, -20 - 14 * s - 32 * u], elbow: Vec = [11 - 3 * u + 3 * s, -27 - 12 * u - 4 * s];
  b.at(0, bob(p), 24 * s - 12 * u + (p.hurt ? -14 : 0) + p.idle * 1.5, () => {
    skeleton(b, [[[-10, -25], [-7 + 4 * s, -17]], [elbow, hand]]);
    b.at(...hand, -58 + 74 * s - 70 * u, () => { b.poly(RUST, (_x, y) => (y < 0 ? 3 : 2), 3, -1.6, 21, -1.4, 25, 0.2, 21, 1.6, 3, 1.6); b.stamp(); b.limb(IRON, [2, -4], [2, 4], 1.2); b.limb(IRON, [-3, 0], [2, 0], 1.3); b.stamp(); b.ball(BONE, 0, 0, 2.6); b.stamp(); });
  });
}
function big(b: Brush, p: FoePose): void {
  const s = p.snap, u = p.up * (1 - s), sway = p.amp ? Math.sin(p.gait * Math.PI * 2) * 6 * p.amp : 0;
  b.at(0, bob(p) - 10 * p.dead, over(p) + 20 * s - 9 * u + sway + (p.hurt ? -8 : 0) + (p.held === 'meat' ? 26 : 0), () => troll(b, p.dead ? 'asleep' : p.hurt ? 'startled' : s > 0.4 ? 'cross' : p.held === 'meat' ? 'happy' : 'calm', u > 0.35 || p.held === 'net' ? 'up' : 'down'));
}
function small(b: Brush, p: FoePose): void {
  const s = p.snap, u = p.up * (1 - s), k = 1.16;
  b.at(0, bob(p), 10 * s - 14 * u + (p.hurt ? -12 : 0) + (p.held === 'meat' ? 22 : 0), () => {
    if (s > 0.15) b.at(33 * k, -49 * k, 14, () => flame(b, 74 * s, 17));
    dragon(b, { skin: EMBER, size: k, mood: p.hurt || p.dead ? 'startled' : p.held === 'meat' ? 'happy' : s > 0 || u > 0.2 ? 'cross' : 'calm', puff: s > 0.15 });
  });
}
function stare(b: Brush, p: FoePose): void {
  const s = p.snap, u = p.up * (1 - s);
  b.at(0, bob(p) - 8 * u, 34 * s - 16 * u + (p.hurt ? -14 : 0) + p.idle * 1.2, () => basilisk(b, p.dead ? 'startled' : p.hurt || s > 0.2 ? 'startled' : 'cross'));
}
function late(b: Brush, p: FoePose): void {
  const s = p.snap, u = p.up * (1 - s);
  b.at(0, -9 - 5 * p.idle - 14 * u, 28 * s - 18 * u + (p.hurt ? -16 : 0) + p.idle * 3, () => ghost(b, 'groom', s > 0.2 || p.hurt ? 'cross' : 'calm'));
}

const DOWN: Ramp = [0xa9a2b4, 0xd3cfd8, 0xf4f2f0, 0xffffff, 0xffffff];
/** It isn't big. */
function goose(b: Brush, p: FoePose): void {
  const s = p.snap, u = p.up * (1 - s), step = Math.sin(p.gait * Math.PI * 2) * 3.4 * p.amp, wings = Math.max(u, p.hurt ? 0.8 : 0, p.dead), beak = s > 0.1 || p.hurt || u > 0.4 || p.held === 'net';
  for (const [x, o] of [[-1.5, step], [2.5, -step]] as const) { b.limb(GOLD, [x, -6], [x + o, -1], 1); b.limb(GOLD, [x + o, -0.8], [x + o + 3.4, -0.6], 1.1); b.stamp(); }
  b.at(0, -10 + bob(p) * 0.4, 14 * s - 16 * u, () => {
    const wing = (dx: number, tone: 2 | 3): void => { b.at(dx, -3, 0, () => { b.poly(DOWN, tone, 3, 1, -3 - 3 * wings, -4 - 13 * wings, -9 - 5 * wings, -1 - 13 * wings, -12, 1 - 6 * wings, -7, 4); b.stamp(); }); };
    wing(2, 2); b.poly(DOWN, 2, -8, -3, -15, -5, -8, 2); b.ball(DOWN, 0, 0, 9.4, 6.6); b.stamp(); wing(-1, 3);
    // All of it is in the neck.
    const head: Vec = [8 + 13 * s - 3 * u, -17 + 13 * s - 3 * u], mid: Vec = [9 + 3 * s - 4 * u, -8 + 4 * s];
    b.limb(DOWN, [6, -2], mid, 3.4, 2.4); b.limb(DOWN, mid, head, 2.4, 2.2); b.stamp(); b.ball(DOWN, ...head, 4, 3.6); b.stamp();
    b.at(...head, 8 * s, () => { if (beak) { b.poly(GOLD, 1, 3, 0, 9, 3.4, 3, 2.4); b.poly(GOLD, 3, 3, -2, 10, -1.4, 3, 0.6); } else b.poly(GOLD, 2, 3, -1.6, 9, 0.4, 3, 1.8); b.stamp(); });
    b.dot(0x191629, head[0] + 1, head[1] - 1); b.dot(0x191629, head[0] + 2, head[1] - 1); b.line(0x191629, head[0] - 0.6, head[1] - 2.8, head[0] + 2.6, head[1] - 1.9); b.stamp(null);
  });
}

/** Turned to stone, which serves it right. */
function stoned(b: PixelBuffer): PixelBuffer {
  const { data } = b;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const l = luma((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!), to = STONE[l < 40 ? 0 : l < 90 ? 1 : l < 150 ? 2 : l < 205 ? 3 : 4];
    data[i] = to >> 16; data[i + 1] = (to >> 8) & 255; data[i + 2] = to & 255;
  }
  return b;
}
const DRAWN: Readonly<Record<Exclude<FoeArtKind, BeastArtKind>, { k: number; draw(b: Brush, p: FoePose): void }>> = {
  skeleton: { k: 1.42, draw: bony }, troll: { k: 1.36, draw: big }, dragon: { k: 1, draw: small }, basilisk: { k: 1.22, draw: stare }, ghost: { k: 1.32, draw: late }, goose: { k: 1.16, draw: goose },
};
const RED = [0xa92b27, 0x7e1d1f];

/** The pen's own animals, told the same things in their own words. */
function animal(kind: BeastArtKind, p: FoePose): PixelBuffer {
  const { up, snap, held } = p, u = up, at = { ...BEAST_STILL, gait: p.gait, amp: p.amp, y: p.amp ? -Math.abs(Math.sin(p.gait * Math.PI * 2)) * 2.4 * p.amp : p.idle * 0.6, nod: p.idle * 2, jaw: 0.25 + 0.15 * p.idle, tail: p.idle * 2, hurt: p.hurt, blink: p.blink, bloody: p.bloody, dead: p.dead };
  if (kind === 'boar') { at.nod += 16 * u - 34 * snap; at.pitch = 5 * u - 17 * snap; at.jaw = 0.5 + 0.5 * snap; }
  if (kind === 'wolf') { at.pitch = 9 * u * (1 - snap) - 26 * snap; at.reach = snap; at.jaw = Math.max(0.4, snap); at.nod += 6 * snap; }
  if (kind === 'bear') { at.pitch = -46 * u + 12 * snap; at.reach = 0.25 * u + 0.75 * snap; at.jaw = u; at.nod += 14 * snap - 6 * u; }
  if (p.hurt) { at.pitch -= 9; at.nod -= 14; at.jaw = 1; }
  if (held === 'net') { at.y += 3; at.nod = 12 + p.idle * 7; at.pitch = p.idle * 3; at.jaw = 0.8; }
  if (held === 'meat') { at.nod = 34 + p.idle * 5; at.jaw = 0.5 + 0.5 * p.idle; }
  if (p.dead) { at.pitch = -16 * Math.sin(Math.PI * p.dead); at.nod = 0; at.jaw = 0.4; at.reach = 0; }
  const out = new PixelBuffer(FOE_SIZE.w, FOE_SIZE.h);
  out.blit(beastArt(kind, at), FOE_SIZE.x - BEAST_SIZE.x, FOE_SIZE.y - BEAST_SIZE.y);
  return out;
}

export function foeArt(kind: FoeArtKind, p: FoePose): PixelBuffer {
  if (kind === 'boar' || kind === 'wolf' || kind === 'bear') return animal(kind, p);
  const { k, draw } = DRAWN[kind], b = new Big(k, FOE_SIZE);
  draw(b, p); b.stamp();
  if (p.bloody && !p.dead && (kind === 'troll' || kind === 'dragon' || kind === 'basilisk')) { for (let i = 0; i < Math.round(p.bloody * 6); i++) { const x = -10 + ((i * 11) % 24), y = -40 + ((i * 7) % 20); b.line(RED[i % 2]!, x, y, x + 1, y + 4 + (i % 3) * 2); b.line(RED[0]!, x + 1, y, x + 2, y + 3 + (i % 3) * 2); } b.stamp(null); }
  return kind === 'basilisk' && p.dead > 0.4 ? stoned(b.out) : b.out;
}
