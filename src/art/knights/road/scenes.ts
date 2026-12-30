// src/art/knights/road/scenes.ts — what each thing on the road looks like, before and after you have dealt with it. Drawn like the quests'
// postcards (src/art/knights/quests/), and made to go round for as long as you look: LOOP milliseconds, back where it began.
import { noise2 } from '../../pixel';
import { CREAM, GOLD, IRON, LEATHER, WOOD, type HouseId, type Livery, type Ramp } from '../palette';
import { folk, HAND, type Folk } from '../quests/folk';
import { goose } from '../quests/beasts';
import { wheel } from '../quests/hillRoad';
import { crow, heart, note, signpost, stars, STONE } from '../quests/props';
import { enter } from '../quests/scene';
import type { PoseId, Spot } from '../quests/cast';
import type { Stage } from '../quests/stage';
import type { Figure } from '../roster';
import { country, dye, goat, horse, hut, otherThan, PATH, rider, tree, wagon } from './pieces';

export const LOOP = 2400;
/** 0 to 1 and round again, `n` times a loop. */
export const turn = (ms: number, n = 1): number => ((ms * n) / LOOP) % 1;
export const wave = (ms: number, n = 1, off = 0): number => Math.sin((turn(ms, n) + off) * Math.PI * 2);

/** `now` is before you have done anything about it. */
export type Mood = 'now' | 'good' | 'bad';
export interface RoadCast { who: readonly Figure[]; house: HouseId; c: Livery; mood: Mood; /** Whose wagon it is, or whose mother. */ them?: HouseId | undefined; /** The Masked Stranger, as they look this time. */ stranger?: Figure | undefined }
export interface RoadScene { paint(s: Stage, cast: RoadCast): void; says: string }

/** Your lot, on the left of it, doing this. */
function party(s: Stage, cast: RoadCast, poses: readonly PoseId[], xs: readonly number[] = [112, 74, 40, 146], more: Partial<Spot> = {}): ReturnType<typeof enter> {
  const { who, house, c } = cast;
  return enter(s, { who, house, c, ending: 'away' }, xs.map((x, i) => ({ x, y: [150, 147, 152, 156][i]!, pose: poses[i % poses.length]!, ...more })));
}
const after = (mood: Mood, now: readonly PoseId[]): readonly PoseId[] => (mood === 'now' ? now : mood === 'good' ? ['cheer'] : ['sit', 'bow', 'sit', 'stand']);
export const person = (s: Stage, x: number, y: number, left: boolean, f: Folk, hold?: (b: Stage['b'], hand: readonly [number, number]) => void): void => { s.shadow(x, y, 11); s.put(x, y, left, (b) => { folk(b, f); hold?.(b, HAND[f.arms ?? 'down']); }); };

const wheelOff: RoadScene = {
  says: '{party} beside a wagon with only one wheel. The other one is in a pond, with some ducks.',
  paint(s, cast) {
    const { mood, c } = cast; country(s, 'fine', 2); tree(s, 20, 108);
    s.water(0x3f86a6, 0xb0dfe6, 100, 116, 196, 250); s.oval(0x3f86a6, 223, 108, 34, 9, 0.9); s.oval(0x9fd6e6, 218, 106, 20, 3, 0.7);
    wagon(s, 166, 142, c, mood === 'good' ? {} : { turn: -9, short: true });
    party(s, cast, after(mood, ['point', 'stand', 'stand']), [96, 58, 24]);
    s.action((ms) => {
      const { b } = s;
      if (mood !== 'good') { const y = 104 + wave(ms) * 1.2; b.at(222, y, turn(ms) * 90, () => wheel(b, 0, 0)); s.water(0x3f86a6, 0xb0dfe6, y + 4, 118, 208, 236); }
      goose(b, 200 + Math.round(wave(ms) * 4), 111, turn(ms) > 0.5, false); goose(b, 244 - Math.round(wave(ms, 1, 0.3) * 4), 113, turn(ms) < 0.3, true);
    });
  },
};

const river: RoadScene = {
  says: '{party} at the edge of a brown river, in flood. A cow is going past.',
  paint(s, cast) {
    const { mood, c } = cast; country(s, 'wet', 4); tree(s, 236, 104, true, 0.8);
    const bank = (y: number): number => 126 + (y - 100) * 0.55 + Math.sin(y / 6) * 3;
    for (let y = 100; y < 160; y++) for (let x = Math.round(bank(y)); x < 226 + (y - 100) * 0.7; x++) { const n = noise2((x + y * 3) >> 3, y >> 1, 77); s.out.set(x, y, n > 0.84 ? 0xb9a789 : n < 0.3 ? 0x5f4f3e : 0x7c6850); }
    if (mood === 'good') { /* It is across, further down. */ } else wagon(s, 42, 128, c, mood === 'bad' ? { turn: -4, bare: true } : {});
    party(s, cast, after(mood, ['point', 'stand', 'stand']), [104, 66, 28]);
    s.action((ms) => {
      const { b } = s;
      for (let i = 0; i < 16; i++) { const t = (turn(ms) + i / 16) % 1, y = 106 + (i * 13) % 50, x = bank(y) + 8 + ((i * 37) % 72) + t * 22; b.line(0xe6d8bd, x, y, x + 8, y); } b.stamp(null);
      if (mood === 'good') { const y = 144 + wave(ms, 2); horse(s, 238, y + 2, 'bay', Math.floor(turn(ms) * 4)); wagon(s, 190, y, c); s.water(0x7c6850, 0x94805f, 148, 160, 152, 236); return; }
      // It is going a long way, quite calmly.
      const x = 150 + turn(ms) * 74, y = 116 + wave(ms, 2) * 1.5, hide = dye(0xf0e8de), dark = dye(0x54382e);
      b.ball(hide, x, y - 4, 14, 7); b.stamp(); b.ball(dark, x - 4, y - 6, 5, 3.6); b.stamp(null); b.ball(hide, x + 15, y - 11, 6, 5); b.stamp(); b.limb(CREAM, [x + 12, y - 15], [x + 9, y - 19], 1.3, 0.8); b.limb(CREAM, [x + 17, y - 15], [x + 20, y - 19], 1.3, 0.8); b.ball(dye(0xe8a0a0), x + 20, y - 9, 2.6, 2.2); b.stamp(); b.dot(0x191629, x + 16, y - 12); b.stamp(null);
      s.water(0x7c6850, 0x94805f, y + 1, y + 6, x - 16, x + 22);
      if (mood === 'bad') { b.poly(WOOD, 2, x - 34, y - 9, x - 22, y - 9, x - 22, y + 1, x - 34, y + 1); b.stamp(); }
    });
    s.rain(9);
  },
};

const ditch: RoadScene = {
  says: '{party} looking at another house’s wagon, which is upside down in a ditch. There is a pair of boots sticking out.',
  paint(s, cast) {
    const { mood, house, them } = cast, theirs = otherThan(house, them); country(s, 'fine', 6); tree(s, 236, 106, false, 0.9);
    s.oval(0x4a5a34, 190, 132, 62, 14, 0.9); s.oval(0x33402a, 190, 135, 54, 9, 0.9);
    if (mood === 'good') { wagon(s, 188, 132, theirs, { turn: 3 }); person(s, 228, 148, true, { gown: theirs.cloth[2], hat: 'cap', hatColour: theirs.cloth[1], face: 'cross', arms: 'out' }); } else wagon(s, 190, 136, theirs, { over: true, turn: -8 });
    const at = party(s, cast, after(mood, ['bow', 'point', 'stand']), [106, 68, 30]);
    if (mood === 'bad' && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    s.action((ms) => {
      const { b } = s; if (mood === 'good') return;
      for (const [x, off] of [[160, 0], [170, 0.5]] as const) { const k = wave(ms, 3, off) * 5; b.limb(dye(0x6a5a86), [x, 138], [x + k * 0.5, 120], 3); b.limb(LEATHER, [x + k * 0.5, 121], [x + k, 112], 3.6); b.limb(LEATHER, [x + k, 111], [x + k + 7, 108], 3, 2.2); b.stamp(); }
      b.at(216, 112, turn(ms, 2) * 90, () => wheel(b, 0, 0));
    });
  },
};

const rainy: RoadScene = {
  says: '{party} in the pouring rain, holding a cloak over the bows. A goat is watching from a barn.',
  paint(s, cast) {
    const { mood, c } = cast; country(s, 'wet', 8); hut(s, 214, 112, [0x3a2a26, 0x5a4034, 0x7d5a44, 0xa37a5a, 0xcfa888], 1.7);
    goat(s.b, 214, 112, true); wagon(s, 160, 142, c);
    party(s, cast, mood === 'good' ? ['cheer'] : ['lift', 'sit', 'bow'], [100, 60, 24]);
    s.action((ms) => {
      const { b } = s;
      for (let i = 0; i < 90; i++) { const x = noise2(i, 7, 3) * 270, y = (noise2(i, 8, 3) * 160 + turn(ms, 2) * 160) % 160, l = 5 + (i % 4); s.out.line(x, y, x - l * 0.4, y + l, 0xdfe9ff, 0.5); }
      for (let i = 0; i < 9; i++) { const t = (turn(ms, 2) + i * 0.31) % 1; s.oval(0xdfe9ff, 20 + ((i * 53) % 220), 122 + ((i * 17) % 34), 2 + t * 4, 0.6 + t, 0.5 * (1 - t)); }
      b.stamp(null);
    });
  },
};

const RAGS: readonly Folk[] = [{ gown: 0x5d4a3a, hat: 'hood', hatColour: 0x3f3a2f, beard: true, face: 'cross', arms: 'hips', wide: 1.2 }, { gown: 0x4a5540, hat: 'none', hair: 0x8a3d1f, face: 'cross', arms: 'up' }, { gown: 0x6a4038, hat: 'cap', hatColour: 0x3a2f3f, face: 'cross', arms: 'up', skin: 'tan' }, { gown: 0x3f4a5a, hat: 'hood', beard: true, face: 'plain', arms: 'out', skin: 'brown' }];
const robbers: RoadScene = {
  says: '{party} facing four men with clubs, and a goat with a club.',
  paint(s, cast) {
    const { mood, c } = cast; country(s, 'dusk', 3); tree(s, 206, 108, true); tree(s, 244, 110, true, 1.1); tree(s, 158, 104, true, 0.7); wagon(s, 30, 126, c);
    if (mood === 'good') for (const [x, y, a] of [[176, 143, 84], [218, 149, -86], [196, 130, 92]] as const) { s.shadow(x, y, 22); s.b.at(x, y - 5, a, () => folk(s.b, { ...RAGS[Math.abs(a) % 3]!, face: 'asleep', arms: 'down' })); s.b.stamp(); stars(s, x + (a > 0 ? 30 : -30), y - 24); }
    const at = party(s, cast, mood === 'bad' ? ['flat', 'stand', 'sit'] : mood === 'good' ? ['cheer'] : ['ready'], [108, 70, 32]);
    if (mood === 'bad' && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    s.action((ms) => {
      if (mood !== 'good') RAGS.forEach((f, i) => { const x = [168, 194, 222, 244][i]!, y = [146, 138, 148, 136][i]!; person(s, x, y - Math.max(0, wave(ms, 2, i * 0.25)) * 3, true, mood === 'bad' ? { ...f, face: 'happy', arms: 'up' } : f, (b, [hx, hy]) => { if (f.arms === 'up') { b.limb(WOOD, [hx, hy], [hx + 9, hy - 14], 2, 4.4); b.stamp(); } }); });
      s.b.stamp(); goat(s.b, mood === 'bad' ? 142 : 146, 156 - Math.round(Math.max(0, wave(ms, 2, 0.6)) * 4), true, mood !== 'good');
    });
  },
};

const wedding: RoadScene = {
  says: '{party} at a wedding in the middle of the road, with a bride holding a jug.',
  paint(s, cast) {
    const { mood } = cast, { b } = s; country(s, 'fine', 5); hut(s, 40, 106, [0x6b1e26, 0x9c3530, 0xc9533f, 0xe58058, 0xf7b98a], 1); hut(s, 224, 104, [0x5a4420, 0x86662c, 0xb8903c, 0xdcb95a, 0xf6e08e], 1.1);
    for (let x = 40; x < 224; x++) b.dot(CREAM[2], x, 62 + Math.sin(((x - 40) / 184) * Math.PI) * 12); b.stamp(null);
    for (let i = 1; i < 12; i++) { const x = 40 + i * 15.3, y = 63 + Math.sin(((x - 40) / 184) * Math.PI) * 12; b.poly(dye([0xe8486f, 0xf9d765, 0x68a850, 0x5aa7dc][i % 4]!), 3, x - 4, y, x + 4, y, x, y + 9); b.stamp(); }
    // The ox, which has had better days.
    b.limb(WOOD, [190, 118], [190, 92], 1.6); b.limb(WOOD, [240, 118], [240, 92], 1.6); b.limb(IRON, [184, 94], [246, 94], 1.2); b.stamp(); b.ball(dye(0x9a5434), 214, 96, 19, 10); b.stamp(); for (const dx of [-14, 14]) b.limb(dye(0x9a5434), [214 + dx, 92], [214 + dx * 1.3, 84], 3, 2); b.stamp();
    const drunk = mood === 'bad';
    const at = party(s, cast, drunk ? ['flat', 'sit', 'sit'] : mood === 'good' ? ['cheer'] : ['stand', 'stand', 'point'], [104, 66, 28]);
    if (drunk && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    s.action((ms) => {
      const hop = (off: number): number => Math.max(0, wave(ms, 2, off)) * 5;
      for (let i = 0; i < 3; i++) s.b.ball([0xd8432b, 0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8], 206 + i * 8, 114 - Math.abs(wave(ms, 3, i * 0.3)) * 3, 5, 6); s.b.stamp(0x8a2320);
      person(s, 200, 146 - hop(0.5), true, { gown: 0x3f6a8a, hat: 'cap', hatColour: 0x2a4a6a, face: 'happy', arms: 'up' }); person(s, 234, 150 - hop(0.2), true, { gown: 0x9a4a6a, hat: 'wimple', long: true, face: 'happy', arms: 'up' });
      person(s, 160, 150 - hop(0), true, { gown: 0xf6eee0, hat: 'veil', long: true, hair: 0x8a4a2c, face: 'happy', arms: 'out', skin: 'rosy' }, (k, [x, y]) => { k.ball(dye(0xa8643c), x + 3, y - 2, 5, 6); k.stamp(); });
      heart(s, 152, 88 + wave(ms) * 3); for (const [x, y, o] of [[186, 82, 0], [128, 74, 0.4], [222, 72, 0.7]] as const) note(s, x + wave(ms, 1, o) * 3, y + wave(ms, 2, o) * 3);
    });
  },
};

const sign: RoadScene = {
  says: '{party} in the mist, at a signpost whose arms all point at itself.',
  paint(s, cast) {
    const { mood } = cast; country(s, 'mist', 7); tree(s, 226, 110, true, 1.2); tree(s, 30, 104, true, 0.8); s.mist(0xe6e9e4, 104, 5, 0.5); signpost(s, 170, 134, mood === 'bad' ? 16 : -3); s.b.stamp(); crow(s, 170, 72);
    const at = party(s, cast, mood === 'bad' ? ['flat', 'stand', 'point'] : mood === 'good' ? ['cheer', 'point'] : ['point', 'stand', 'read'], [122, 80, 40]);
    if (mood === 'bad' && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    s.action((ms) => { for (let i = 0; i < 5; i++) s.oval(0xeef0ec, ((i * 71 + turn(ms) * 71) % 340) - 40, 112 + i * 10, 44, 4, 0.42); if (turn(ms) > 0.6 && turn(ms) < 0.8) { s.b.line(0x211e33, 181, 62, 186, 59); s.b.line(0x211e33, 182, 66, 188, 66); s.b.stamp(null); } });
  },
};

const granny: RoadScene = {
  says: '{party} and a very old woman with eleven bags, who would like a lift.',
  paint(s, cast) {
    const { mood, c, house, them } = cast, { b } = s, theirs = otherThan(house, them); country(s, 'fine', 9); tree(s, 240, 106); wagon(s, 38, 126, c);
    const bag = (x: number, y: number, i: number): void => { const d = dye([0x8a5a9a, 0xb8643c, 0x4a7a6a, 0xa89040, 0x9a3f4a][i % 5]!); b.ball(d, x, y - 7, 8, 7.4); b.stamp(); b.limb(d, [x - 2, y - 14], [x + 3, y - 18], 2, 3); b.stamp(); b.line(GOLD[2], x - 3, y - 13, x + 3, y - 13); b.stamp(null); };
    for (let i = 0; i < 11; i++) { const r = i < 5 ? 0 : i < 9 ? 1 : 2, n = i - [0, 5, 9][r]!; bag(186 + n * 14 + r * 7, 136 - r * 12, i); }
    party(s, cast, mood === 'now' ? ['stand', 'point', 'stand'] : mood === 'good' ? ['lift', 'cheer'] : ['bow', 'stand'], [116, 78, 40]);
    s.action((ms) => person(s, 162, 150 + Math.max(0, wave(ms, 2)) * -1.5, true, { gown: theirs.cloth[2], hat: 'wimple', long: true, face: mood === 'good' ? 'happy' : mood === 'bad' ? 'cross' : 'plain', arms: turn(ms) < 0.5 || mood === 'bad' ? 'hips' : 'wave', skin: 'rosy', wide: 1.1 }));
  },
};

const cage: RoadScene = {
  says: '{party} at a crossroads, looking up at a man in a hanging cage. A crow is waiting.',
  paint(s, cast) {
    const { mood } = cast, { b } = s; country(s, 'grim', 1); tree(s, 28, 104, true, 0.8);
    b.limb(WOOD, [214, 140], [214, 26], 4, 3.4); b.limb(WOOD, [214, 30], [160, 26], 3.2, 2.6); b.limb(WOOD, [214, 52], [194, 30], 2.4); b.stamp(); b.limb(WOOD, [198, 142], [230, 142], 4); b.stamp();
    const out = mood !== 'now';
    if (out) person(s, 176, 150, mood === 'good', { gown: 0x7d6a4a, hair: 0x6a5a4a, beard: true, face: 'happy', arms: 'wave' });
    party(s, cast, mood === 'now' ? ['point', 'stand', 'stand'] : after(mood, []), [112, 74, 36]);
    s.action((ms) => {
      const swing = wave(ms) * 5;
      b.at(166, 27, swing, () => {
        b.line(IRON[3], 0, 0, 0, 16); b.stamp();
        if (!out) { b.limb(dye(0x7d6a4a), [0, 52], [0, 40], 7, 6); b.stamp(); b.ball([0x74383a, 0xc66b56, 0xed9f78, 0xffc79b, 0xffe2bd], 0, 31, 6.4); b.stamp(); b.ball(dye(0x6a5a4a), 0, 36, 5.4, 4.4); b.stamp(); for (const x of [-2, 2]) b.dot(0x191629, x, 30); b.stamp(null); b.limb(dye(0x7d6a4a), [-6, 42], [-14, 34 + wave(ms, 3) * 3], 2); b.limb(dye(0x7d6a4a), [6, 42], [14, 34 - wave(ms, 3) * 3], 2); b.stamp(); }
        for (const x of [-13, 0, 13]) b.line(IRON[2], x * 0.5, 17, x, 28, x, 58); b.line(IRON[3], -13, 28, 13, 28); b.line(IRON[3], -13, 58, 13, 58); b.line(IRON[3], -13, 44, 13, 44); b.stamp(0x191629);
      });
      crow(s, 196, 27, turn(ms) > 0.7);
    });
    if (mood === 'now') s.rain(4);
  },
};

const fever: RoadScene = {
  says: '{party} at the edge of a village with straw on every door, and no smoke.',
  paint(s, cast) {
    const { mood } = cast, { b } = s; country(s, 'grim', 3);
    const thatch: Ramp = [0x4a3f2a, 0x6d5c38, 0x94804c, 0xb9a568, 0xdccd94];
    hut(s, 130, 100, thatch, 0.8, true); hut(s, 176, 106, thatch, 1.1, true); hut(s, 228, 110, thatch, 1.3, true); hut(s, 20, 102, thatch, 0.8, true);
    b.limb(WOOD, [88, 106], [88, 62], 2); b.limb(WOOD, [104, 106], [104, 62], 2); b.poly(thatch, 2, 80, 64, 96, 50, 112, 64); b.stamp();
    const at = party(s, cast, mood === 'bad' ? ['sit', 'stand', 'bow'] : mood === 'good' ? ['stand', 'bow', 'stand'] : ['stand', 'stand', 'point'], [120, 80, 40]);
    if (mood === 'bad' && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    // Somebody in a long beak, who has seen a lot of this.
    s.action((ms) => {
      b.at(96, 64, wave(ms) * 16, () => { b.poly(GOLD, (x) => (x < 0 ? 3 : 1), -4, 2, 4, 2, 7, 15, -7, 15); b.ball(IRON, 0, 17, 2); b.stamp(); });
      person(s, 204, 148, true, { gown: 0x2c2a3a, hat: 'hood', hatColour: 0x1f1d2b, long: true, arms: 'out' }, (k) => { k.poly(CREAM, 2, 6, -40, 26, -31, 7, -31); k.stamp(); k.limb(WOOD, [18, -23], [22, 0], 1.4); k.stamp(); });
      for (let i = 0; i < 4; i++) s.oval(0xd4c8ac, ((i * 90 + turn(ms) * 90) % 360) - 50, 108 + i * 8, 46, 3, 0.25);
    });
  },
};

function crossing(s: Stage, y: number): void {
  const { b } = s, brick = (px: number, py: number): 1 | 2 | 3 => { const row = Math.floor(py / 6); return Math.floor(py) % 6 === 0 || Math.floor(px + (row % 2) * 6) % 12 === 0 ? 1 : (Math.floor(px / 12) * 7 + row * 3) % 5 === 0 ? 3 : 2; }, v: number[] = [96, y, 130, y - 6, 176, y - 9, 222, y - 6, 256, y, 256, 160];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; v.push(176 + Math.cos(a) * 46, 160 - Math.sin(a) * 30); }
  b.poly(STONE, brick, ...v, 96, 160); b.stamp();
}
const bridge = (ogre: boolean): RoadScene => ({
  says: ogre ? '{party} at a stone bridge. An ogre with a small bag is waving goodbye.' : '{party} at a stone bridge, with a keeper on a crutch. There are riders coming.',
  paint(s, cast) {
    const { mood, who, house } = cast; country(s, ogre ? 'fine' : 'dusk', 2); s.water(0x2f7d9c, 0xa8e0e6, 112); crossing(s, 122);
    for (let y = 108; y < 160; y++) for (let x = 0; x < 112 + Math.sin(y / 5) * 4 + (y - 110) * 0.2; x++) s.out.set(x, y, y < 111 ? 0xa3bf5d : noise2(x >> 2, y >> 1, 9) < 0.3 ? 0x4c7040 : 0x74984a);
    if (mood === 'bad') { const at = enter(s, { who, house, c: cast.c, ending: 'away' }, [{ x: 142, y: 176, pose: 'cheer', bare: true }, { x: 72, y: 147, pose: 'point' }, { x: 34, y: 151, pose: 'stand' }]); s.wade(0x2f7d9c, 0xa8e0e6, 142, 160, 14, 20); if (at[0]) stars(s, at[0].head[0], at[0].head[1] - 13); } else {
      if (who[0]) rider(s, who[0], house, 146, 117); enter(s, { who: who.slice(1), house, c: cast.c, ending: 'away' }, [{ x: 70, y: 148, pose: mood === 'good' ? 'cheer' : 'stand' }, { x: 32, y: 152, pose: mood === 'good' ? 'cheer' : 'stand' }]);
    }
    s.action((ms) => {
      if (ogre) { s.shadow(226, 118, 20); s.put(226, 118 - Math.max(0, wave(ms, 2)) * 3, false, (k) => { k.ball(dye(0x7a9a5a), 0, -24, 19, 20); k.stamp(); k.poly(dye(0xe8a24a), (x) => (Math.floor(x / 4) % 2 ? 3 : 1), -17, -22, 17, -22, 19, -4, -19, -4); k.stamp(); for (const x of [-8, 8]) { k.limb(dye(0x7a9a5a), [x, -5], [x, 0], 5); k.stamp(); } k.ball(dye(0x7a9a5a), 4, -52, 14, 13); k.stamp(); for (const x of [0, 10]) { k.ball([0xe8d9a8, 0xfff3c8, 0xffffff, 0xffffff, 0xffffff], x, -56, 3.4); k.stamp(); k.dot(0x191629, x + 1, -56); } k.poly(CREAM, 3, 1, -45, 4, -45, 2.5, -50); k.poly(CREAM, 3, 8, -45, 11, -45, 9.5, -50); k.stamp(); k.poly(GOLD, 3, -14, -61, 24, -61, 18, -65, -8, -65); k.poly(GOLD, 2, -6, -65, 14, -65, 11, -74, -3, -74); k.stamp(); k.limb(dye(0x7a9a5a), [16, -34], [27, -50 + wave(ms, 2) * 6], 5, 4.4); k.stamp(); k.poly(LEATHER, 2, -30, -14, -16, -14, -16, -2, -30, -2); k.stamp(); }); return; }
      person(s, 204, 116, true, { gown: 0x6a5a48, hat: 'cap', hatColour: 0x8a3d2f, beard: true, arms: 'out', face: mood === 'bad' ? 'aghast' : mood === 'good' ? 'happy' : 'plain' }, (k, [x, y]) => { k.limb(WOOD, [x, y - 4], [x + 2, 0], 1.5); k.stamp(); });
      // The five of them, on the hill, being keen.
      for (let i = 0; i < 5; i++) { const x = 20 + i * 17, y = 80 - Math.max(0, wave(ms, 3, i * 0.2)) * 2, k = dye([0xc9533f, 0x7b4fa3, 0x2f8f83, 0xb8862f, 0x3a5a9a][i]!); s.b.ball(dye(0x4a3428), x, y - 4, 6, 3.4); for (const dx of [-4, 4]) s.b.limb(dye(0x4a3428), [x + dx, y - 2], [x + dx, y + 3], 1.1); s.b.ball(k, x, y - 10, 3, 4.4); s.b.stamp(); s.b.line(CREAM[3], x + 3, y - 8, x + 6, y - 26); s.b.poly(k, 3, x + 6, y - 26, x + 12, y - 23, x + 5, y - 20); s.b.stamp(); }
    });
  },
});

const stranger: RoadScene = {
  says: '{party} on the road at dusk. There is one rider in the way, all in black.',
  paint(s, cast) {
    const { mood, who, house } = cast; country(s, 'dusk', 6); tree(s, 236, 108, true, 1.2); tree(s, 22, 104, true, 0.9);
    // A low sun, right behind them.
    s.oval(0xffe9a8, 186, 84, 26, 26, 0.55); s.oval(0xfff6d8, 186, 84, 18, 18, 0.8); s.hill(0x4f4c66, 98, 2, 4); s.hill(0x5a5650, 102, 1, 6);
    for (let y = PATH.top; y < 160; y++) for (let x = 0; x < 256; x++) if ((x * 7 + y * 13) % 53 !== 0) s.out.set(x, y, y < PATH.top + 2 ? 0xe8c890 : y > 154 ? 0x47505a : 0xa08066);
    const at = party(s, cast, mood === 'bad' ? ['flat', 'stand', 'stand'] : mood === 'good' ? ['cheer'] : ['ready', 'stand', 'stand'], [92, 54, 22]);
    if (mood === 'bad' && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    s.action((ms) => { const f = cast.stranger ?? who[0]; if (f) rider(s, f, house === 'shadow' ? 'silver-wing' : 'shadow', 188, 146, Math.floor(turn(ms, 1) * 8), true); for (let i = 0; i < 4; i++) s.oval(0xd8bf9c, ((i * 90 + turn(ms) * 90) % 360) - 50, 150 + (i % 2) * 5, 40, 2.4, 0.35); });
  },
};

export const ROAD_SCENES = { wheel: wheelOff, river, ditch, rain: rainy, robbers, wedding, signpost: sign, granny, cage, straw: fever, bridge: bridge(false), ogre: bridge(true), stranger } as const satisfies Record<string, RoadScene>;
export type RoadSceneId = keyof typeof ROAD_SCENES;
