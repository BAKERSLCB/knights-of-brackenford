// src/art/knights/beasts/index.ts — a boar, a wolf and a bear, side-on facing right, at the size of the fighting knights.
// (0, 0) is the ground under the middle. Same brush and light as the knights, and every part is drawn afresh for each pose.
import type { PixelBuffer } from '../../pixel';
import { Brush, joint, type Vec } from '../brush';
import type { Ramp } from '../palette';
import { blaze, coat, GERALD_FUR } from './gerald';
export { bellPennant, sleepingGerald } from './gerald';

export type BeastArtKind = 'boar' | 'wolf' | 'bear';
/** How this one looks different: old scars, not grown yet, ribs showing, or ears back. */
export type BeastMarks = 'gerald' | 'scarred' | 'young' | 'hungry' | 'jumpy';
export const BEAST_SIZE = { w: 230, h: 160, x: 108, y: 144 } as const;
export interface BeastPose {
  /** Where the legs are in a stride, 0 to 1, and how much of one it is. */
  gait: number; amp: number;
  /** Degrees. Below nothing lifts the chest. */
  pitch: number;
  y: number;
  /** Degrees the head hangs. */
  nod: number;
  /** All 0 to 1: the mouth, the forelegs thrown out, and lying on its side. */
  jaw: number; reach: number; dead: number;
  tail: number; hurt: boolean; blink: boolean; bloody: number;
  /** Short of a tusk, or of an ear. */
  lost?: boolean;
}
export const BEAST_STILL: BeastPose = { gait: 0, amp: 0, pitch: 0, y: 0, nod: 0, jaw: 0, reach: 0, tail: 0, dead: 0, hurt: false, blink: false, bloody: 0 };
/** The same brush, with everything a bit bigger. */
export class Big extends Brush { constructor(private k: number, size: { w: number; h: number; x: number; y: number } = BEAST_SIZE) { super(size.w, size.h, size.x, size.y); }
  override at(x: number, y: number, a: number, d: () => void): void { super.at(x * this.k, y * this.k, a, d); }
  override dot(c: number, x: number, y: number): void { super.dot(c, x * this.k, y * this.k); }
  override line(c: number, ...v: number[]): void { super.line(c, ...v.map((n) => n * this.k)); }
  override poly(r: Parameters<Brush['poly']>[0], t: Parameters<Brush['poly']>[1], ...v: number[]): void { super.poly(r, t, ...v.map((n) => n * this.k)); }
  override ball(r: Parameters<Brush['ball']>[0], x: number, y: number, rx: number, ry = rx, a = 0, l = 0): void { super.ball(r, x * this.k, y * this.k, rx * this.k, ry * this.k, a, l); }
  override limb(r: Ramp, a: Vec, b: Vec, ra: number, rb = ra, l = 0): void { const k = this.k; super.limb(r, [a[0] * k, a[1] * k], [b[0] * k, b[1] * k], ra * k, rb * k, l); }
  override grid(r: readonly string[], p: Readonly<Record<string, number>>, x: number, y: number): void { super.grid(r, p, x * this.k, y * this.k); } }
const SCALE: Record<BeastArtKind, number> = { boar: 1.2, wolf: 1.08, bear: 1.32 };
const dim = (r: Ramp): Ramp => [r[0], r[0], r[1], r[2], r[2]] as unknown as Ramp;
const HIDE: Record<BeastArtKind, Ramp> = { boar: [0x1f1618, 0x3a2826, 0x5b4034, 0x7e5d48, 0xa98768], wolf: [0x23262f, 0x414856, 0x687181, 0x939cab, 0xc6cdd6], bear: [0x24140f, 0x46281a, 0x6e4227, 0x935f38, 0xbf8b58] };
const DARK: Record<BeastArtKind, Ramp> = { boar: [0x120c10, 0x20161a, 0x32242a, 0x4b383c, 0x6e575a], wolf: [0x14161d, 0x262a35, 0x3a404e, 0x555d6d, 0x7d8696], bear: [0x160c0b, 0x2c1912, 0x48291a, 0x6a4027, 0x8d5c3a] };
const PALE: Ramp = [0x6d6470, 0xa09aa2, 0xd2ccc8, 0xeee9e0, 0xffffff], BONE: Ramp = [0x7a6a58, 0xb7a588, 0xe6d9b8, 0xfaf3dc, 0xffffff], MAW: Ramp = [0x3a0f18, 0x6e1b26, 0xa52f36, 0xd3565a, 0xf08a88], TAN: Ramp = [0x5b3a28, 0x8a5f40, 0xbb8c60, 0xdcb488, 0xf5dcb8], CLAW: Ramp = [0x2a2426, 0x55494a, 0x8c7d78, 0xc6b8ab, 0xf0e6d8];
const BLOOD = [0x7e1d1f, 0xa92b27, 0x5a1418];
interface Build { hind: Vec; fore: Vec; upper: number; lower: number; thick: number; stride: number; lift: number; pivot: Vec }
const B: Record<BeastArtKind, Build> = { boar: { hind: [-15, -17], fore: [12, -16], upper: 8.5, lower: 8.5, thick: 4.8, stride: 9, lift: 5, pivot: [-14, -9] }, wolf: { hind: [-15, -21], fore: [12, -20], upper: 11, lower: 11, thick: 4, stride: 13, lift: 7, pivot: [-14, -10] }, bear: { hind: [-18, -23], fore: [16, -22], upper: 12, lower: 12, thick: 7.4, stride: 10, lift: 6, pivot: [-18, -8] } };
const foot = (p: number, amp: number, s: number, lift: number): Vec => { const q = ((p % 1) + 1) % 1; if (q < 0.5) return [(s - 4 * s * q) * amp, 0]; const t = (q - 0.5) * 2; return [(-s + 2 * s * (t * t * (3 - 2 * t))) * amp, -lift * Math.sin(Math.PI * t) * amp]; };
export function beastArt(kind: BeastArtKind, p: BeastPose, marks?: BeastMarks): PixelBuffer {
  const gerald = marks === 'gerald' && kind === 'bear';
  const b = new Big(SCALE[kind] * (marks === 'young' ? 0.88 : 1)), g = B[kind], hide = gerald ? GERALD_FUR : HIDE[kind], dark = DARK[kind], far = dim(hide), a = (p.pitch * Math.PI) / 180, drop = p.dead * (kind === 'bear' ? 11 : 9), rise = Math.max(0, -p.pitch) / 60;
  const turn = ([x, y]: Vec): Vec => { const dx = x - g.pivot[0], dy = y - g.pivot[1]; return [g.pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), g.pivot[1] + dx * Math.sin(a) + dy * Math.cos(a) + p.y + drop]; };
  const body = (draw: () => void): void => { const [x, y] = turn([0, 0]); b.at(x, y, p.pitch, draw); };
  const leg = (root: Vec, home: number, o: number, hind: boolean, back: boolean): void => {
    const ramp = back ? far : hide, top = turn(root); let [fx, fy] = foot(p.gait + o, p.amp, g.stride, g.lift), base: Vec = [home + fx, fy - 3];
    if (!hind && (rise > 0.02 || p.reach > 0)) { const out = p.reach * (back ? 0.75 : 1), up: Vec = [top[0] + 6 + 15 * out, top[1] + 13 - 19 * out + (back ? 3 : 0)], k = Math.min(1, rise * 2.4 + out); base = [base[0] + (up[0] - base[0]) * k, base[1] + (up[1] - base[1]) * k]; }
    if (p.dead > 0) base = [base[0] + ((hind ? home - 11 : home + 13) - base[0]) * p.dead + (back ? 5 : 0) * p.dead, base[1] + ((back ? -7 : -2) - base[1]) * p.dead];
    const mid = joint(top, base, g.upper, g.lower, hind ? 1 : -1), low = kind === 'boar' ? dark : ramp;
    b.limb(ramp, top, mid, g.thick * (hind ? 1.25 : 1.1), g.thick * 0.72); b.limb(back ? dim(low) : low, mid, base, g.thick * 0.68, g.thick * (kind === 'bear' ? 0.66 : 0.46)); b.stamp();
    if (kind === 'boar') { b.poly(CLAW, 1, base[0] - 2.4, base[1], base[0] + 2.4, base[1], base[0] + 3.6, base[1] + 3.6, base[0] - 2.2, base[1] + 3.6); b.stamp(); return; }
    const big = kind === 'bear', lifted = !hind && base[1] < -10; b.at(base[0], base[1], lifted ? -30 + 40 * p.reach : 0, () => { b.ball(back ? far : hide, 1.6, 1, big ? 6 : 3.8, big ? 3.6 : 2.4); b.stamp(); if (big || p.reach > 0) { for (let i = 0; i < 4; i++) b.line(CLAW[i % 2 ? 3 : 4], 4 + i * 0.9, -1.4 + i * 1.3, 7.5 + i * 0.7, 0 + i * 1.3); b.stamp(null); } });
  };
  leg([g.hind[0] + 3, g.hind[1]], g.hind[0] + 8, 0.5, true, true); leg([g.fore[0] + 2, g.fore[1]], g.fore[0] + 8, 0.08, false, true);
  body(() => {
    if (kind === 'boar') { b.limb(dark, [-24, -24], [-28, -20 + p.tail], 1.3, 0.8); b.ball(dark, -28.5, -19 + p.tail, 1.8); b.stamp(); }
    if (kind === 'wolf') { b.limb(hide, [-20, -27], [-28, -25 + p.tail], 3.2, 4.6); b.limb(hide, [-28, -25 + p.tail], [-36, -18 + p.tail * 1.7], 4.4, 1.6); b.stamp(); b.line(dark[1], -22, -28, -28, -28 + p.tail, -35, -21 + p.tail * 1.6); b.stamp(null); }
    if (kind === 'bear') { b.ball(hide, -29, -32, 3.4); b.stamp(); }
  });
  leg(g.hind, g.hind[0] - 1, 0, true, false);
  body(() => {
    if (kind === 'boar') { b.ball(hide, -13, -21, 11.5, 10); b.limb(hide, [-10, -22], [11, -24], 10, 12); b.stamp(); b.limb(dark, [-20, -29], [-4, -34], 2, 3.2); b.limb(dark, [-4, -34], [15, -35], 3.2, 2.2); for (let x = -20; x < 18; x += 3) { const y = -30 - 6 * Math.sin(((x + 24) / 44) * Math.PI) - (x > 0 ? 1.5 : 0); b.line(dark[3], x, y, x - 3, y - 4 - (x % 2 ? 1 : 0)); b.line(dark[1], x + 1, y, x - 1, y - 4); } b.stamp(); for (let i = 0; i < 16; i++) { const x = -20 + ((i * 17) % 38), y = -27 + ((i * 7) % 13); b.line(i % 3 ? hide[1] : hide[3], x, y, x - 3, y + 1.4); } b.stamp(null); }
    if (kind === 'wolf') { b.ball(hide, -14, -26, 8.4, 7.6); b.limb(hide, [-10, -26], [10, -26], 7, 9.4); b.limb(PALE, [-6, -19.5], [8, -18.5], 1.4, 2.6); b.stamp(); b.limb(dark, [-18, -31.5], [2, -33], 1.6, 2.4); b.limb(dark, [2, -33], [14, -36], 2.6, 3); b.stamp(null); for (let i = 0; i < 9; i++) { const x = 14 - i * 3.4; b.line(dark[i % 2 ? 1 : 3], x, -34 + i * 0.4, x - 4, -37 + i * 0.7); } b.stamp(); for (let i = 0; i < 8; i++) b.line(hide[i % 2 ? 3 : 1], 8 - i * 3, -25 + ((i * 5) % 7), 5 - i * 3, -23 + ((i * 5) % 7)); b.stamp(null); }
    if (kind === 'bear') { b.ball(hide, -17, -29, 14, 13.4); b.limb(hide, [-14, -30], [14, -31], 13, 14); b.ball(hide, 9, -41, 9, 6.4); b.stamp(); for (let i = 0; i < 26; i++) { const x = -27 + ((i * 23) % 50), y = -40 + ((i * 11) % 22); b.line(i % 3 ? hide[1] : hide[3], x, y, x - 2.4, y + 3); } b.stamp(null); if (rise > 0.3) { b.limb(TAN, [15, -26], [20, -30], 4, 3); b.stamp(null); } }
    const [mx, my] = kind === 'bear' ? [-4, -34] : kind === 'boar' ? [-3, -25] : [-4, -28];
    if (marks === 'scarred' || gerald) { for (const [x, y, w] of [[-12, 0, 9], [-9, 5, 8], [8, -2, 7], [10, 4, 9]] as const) { b.line(PALE[1], mx + x, my + y, mx + x + w, my + y + 4); b.line(hide[0], mx + x, my + y + 1.2, mx + x + w, my + y + 5.2); } b.stamp(null); }
    if (marks === 'hungry') { for (let i = 0; i < 5; i++) { const x = mx + 2 + i * 3; b.line(hide[0], x, my - 1, x - 1.6, my + 7); b.line(hide[3], x + 1.2, my - 1, x - 0.4, my + 7); } b.stamp(null); }
    for (let i = 0; i < Math.round(p.bloody * 7); i++) { const x = -12 + ((i * 13) % 27), y = -31 + ((i * 7) % 11), n = 3 + (i % 3) * 2; b.line(BLOOD[i % 2]!, x, y, x + 1, y + n); b.line(BLOOD[1]!, x + 1, y, x + 2, y + n - 1); b.dot(BLOOD[2]!, x + 1, y + n + 1); } b.stamp(null);
  });
  leg(g.fore, g.fore[0], 0.58, false, false);
  if (gerald) body(() => coat(b, p.pitch, p.tail));
  const eye = (x: number, y: number): void => {
    if (gerald) { blaze(b, p.hurt || p.blink); return; }
    // White all round: it would rather be anywhere else.
    if (marks === 'jumpy' && p.dead <= 0.6 && !p.blink && !p.hurt) { b.grid(['kkkk', 'kwkw', 'kwww'], { k: 0x14101a, w: 0xffffff }, x, y); b.stamp(null); return; }
    if (p.dead > 0.6) { b.line(0x14101a, x - 1.4, y - 1.4, x + 1.4, y + 1.4); b.line(0x14101a, x - 1.4, y + 1.4, x + 1.4, y - 1.4); } else if (p.blink || p.hurt) b.line(0x14101a, x - 2, y, x + 1.6, y); else { b.grid(kind === 'wolf' ? ['kkk', 'kyw'] : ['kkk', 'krw'], { k: 0x14101a, y: 0xf2c53c, r: 0xe0452f, w: 0xffffff }, x, y); } b.stamp(null); };
  body(() => {
    const lie = p.dead * 22;
    if (kind === 'boar') b.at(17, -25, p.nod - p.pitch * 0.4 + lie, () => {
      b.ball(hide, 0, 0, 10.5, 10); b.stamp(); b.at(4, 2, 17, () => {
        if (p.jaw > 0) { b.at(3, 4, p.jaw * 20, () => { b.limb(hide, [0, 0], [11, 1], 3.4, 2.2); }); b.stamp(); b.limb(MAW, [3, 4], [12, 4 + p.jaw * 2], 1.6, 1.2); b.stamp(null); }
        b.limb(hide, [0, 0], [14, 1.5], 7.4, 4); b.ball(TAN, 16.5, 1.6, 2.6, 4.2); b.stamp(); b.dot(0x3a1c1c, 17, 0); b.dot(0x3a1c1c, 17, 3); b.line(hide[0], 6, 5.4, 13, 5); b.stamp(null);
        if (p.lost) { b.limb(BONE, [10, 5], [11.4, 3], 1.5, 1.3); b.stamp(); b.line(BLOOD[1]!, 11, 4, 12, 9); b.line(BLOOD[0]!, 12, 5, 13, 8); b.stamp(null); } else { b.limb(BONE, [10, 5], [13, 1], 1.5, 1.2); b.limb(BONE, [13, 1], [12, -4.5], 1.2, 0.5); b.stamp(); } eye(4.5, -2.6); });
      b.poly(dark, 2, -6, -6, 0, -8, -5, -16, -9, -12); b.stamp(); b.line(dark[3], -5, -8, -8, -14); b.stamp(null);
    });
    if (kind === 'wolf') b.at(14, -30, p.nod - p.pitch * 0.5 + lie, () => {
      b.limb(hide, [-3, 3], [7, -6], 7.6, 5.6); b.stamp(); b.limb(PALE, [3, 5], [9, 0], 2.6, 2); b.stamp(null); b.at(10, -7, 8, () => {
        b.poly(dark, 2, -5, -3, -6, -12, 0, -5); b.stamp(); if (p.jaw > 0) { b.at(3, 2.4, 6 + p.jaw * 26, () => { b.limb(PALE, [0, 0], [10, 0], 2.2, 1.4); b.stamp(); for (const x of [5, 8, 10]) b.line(0xffffff, x, -1, x, -3); b.stamp(null); }); b.limb(MAW, [3, 2.4], [9, 3 + p.jaw * 2], 1.8, 0.9); b.stamp(null); }
        b.ball(hide, 0, 0, 6, 5.4); b.limb(hide, [3, 0.4], [13, 1.4], 3.6, 2.2); b.stamp(); b.limb(PALE, [3, 3], [11, 3], 1.3, 0.9); b.line(dark[1], 2, -4, 9, -1.4); b.ball(dark, 14, 0.4, 1.7, 1.5); b.stamp(null); if (p.jaw > 0) { for (const x of [7, 9, 12]) b.line(0xffffff, x, 3, x, 5); b.stamp(null); } if (p.lost) { b.poly(hide, 3, -3, -4, -2, -6.4, 2, -4.6); b.stamp(); b.line(BLOOD[1]!, -3, -6, 1, -5.4); b.line(BLOOD[1]!, -2, -4, -3, 2); b.line(BLOOD[0]!, 0, -4, 0, 0); b.stamp(null); } else { b.poly(hide, 3, -3, -4, -2.6, -12.5, 2, -4.6); b.stamp(); } eye(4, -1.2); });
    });
    if (kind === 'bear') b.at(20, -38, p.nod - p.pitch * 0.72 + lie, () => {
      b.limb(hide, [-5, 4], [6, -1], 11.4, 8.6); b.stamp(); b.at(9, -3, 8, () => {
        b.ball(dark, -3, -8, 3.4); b.stamp(); if (p.jaw > 0) { b.at(4, 4.4, 6 + p.jaw * 24, () => { b.limb(hide, [0, 0], [10, 0], 3.6, 2.4); b.stamp(); for (const x of [6, 9]) b.line(0xffffff, x, -1.6, x, -4); b.stamp(null); }); b.limb(MAW, [4, 4], [11, 5 + p.jaw * 3], 2.6, 1.6); b.stamp(null); }
        b.ball(hide, 0, 0, 9.4, 8.6); b.stamp(); b.limb(TAN, [7, 1.8], [13, 2.4], 4.4, 3.4); b.stamp(); b.ball(dark, 15.4, 0.6, 2.2, 1.8); b.line(TAN[0], 9, 5, 14, 5); b.stamp(null); if (p.jaw > 0) { for (const x of [9, 13]) { b.line(0xffffff, x, 5, x, 8); b.line(0xffffff, x + 1, 5, x + 1, 6); } b.stamp(null); } if (p.lost) { b.ball([0x5a1418, 0x7e1d1f, 0xa92b27, 0xa92b27, 0xd3565a], 0.5, -7, 2.6, 1.4); b.stamp(null); b.line(BLOOD[1]!, -1, -6, -2, 1); b.line(BLOOD[0]!, 1, -6, 1, -1); b.stamp(null); } else { b.ball(hide, 0.5, -8.6, 3.8); b.ball(TAN, 1, -8, 1.8); b.stamp(); } eye(5.4, -2.4); });
    });
  });
  return b.out;
}
