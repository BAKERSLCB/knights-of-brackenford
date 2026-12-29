// src/art/knights/trouble/scenes.ts — raiders in the night, and the day your own people come to the gate. Drawn with the pieces the road's
// pictures use (src/art/knights/road/), and made to go round in the same LOOP. Nobody in any of them is badly hurt, and the ducks win.
import { noise2 } from '../../pixel';
import { CREAM, IRON, WOOD, type HouseId, type Livery } from '../palette';
import { flame, goose } from '../quests/beasts';
import type { PoseId } from '../quests/cast';
import type { Arms, Face, Folk } from '../quests/folk';
import { note, sheep, stars, STONE } from '../quests/props';
import { enter } from '../quests/scene';
import type { Stage } from '../quests/stage';
import { country, dye, hut, STRAW, tree } from '../road/pieces';
import { person, turn, wave } from '../road/scenes';
import type { Figure } from '../roster';
import type { Looks } from '../village/villagers';

export type Loot = 'crop' | 'grain' | 'herd' | 'logs';
export type RaidMood = 'now' | 'good' | 'bad' | 'hid';
export type GateMood = 'now' | 'good' | 'bad' | 'shut';
export interface TroubleCast { /** Whoever is at home, in front first. */ who: readonly Figure[]; house: HouseId; c: Livery; /** Families, as they look about the village. */ people: readonly Looks[] }

/** The same person off the map and in a picture. The two have different hats. */
const asFolk = ({ gown, hat, hatColour, hair, skin, beard, long, wide }: Looks, face: Face, arms: Arms): Folk => {
  const on = hat === 'kettle' ? 'cap' : hat === 'kerchief' ? 'hood' : hat === undefined || hat === 'none' ? 'none' : hat;
  return { gown, hat: on as NonNullable<Folk['hat']>, face, arms, ...(hatColour === undefined ? (hat === 'kettle' ? { hatColour: 0x8d93a5 } : {}) : { hatColour }), ...(hair === undefined ? {} : { hair }), ...(skin ? { skin } : {}), ...(beard ? { beard } : {}), ...(long ? { long } : {}), ...(wide ? { wide } : {}) };
};
type Hold = (b: Stage['b'], hand: readonly [number, number]) => void;
const fork: Hold = (b, [x, y]) => {
  b.limb(WOOD, [x - 1, y + 26], [x + 4, y - 18], 1.5); b.stamp();
  for (const d of [-4, 0, 4]) b.limb(IRON, [x + 4 + d, y - 19], [x + 5 + d, y - 29], 1.1, 0.7); b.limb(IRON, [x, y - 19], [x + 8, y - 19], 1.3); b.stamp();
};
/** Set apart from the pitchfork behind them by being on fire. */
const torch = (ms: number, off: number): Hold => (b, [x, y]) => { b.limb(WOOD, [x, y + 4], [x + 4, y - 12], 1.9); b.stamp(); b.at(x + 4, y - 11, -90 + wave(ms, 3, off) * 9, () => flame(b, 14 + wave(ms, 4, off) * 2, 6)); };

const HOODS: readonly Folk[] = [
  { gown: 0x4c4658, hat: 'hood', hatColour: 0x2f2b3a, beard: true, face: 'cross', arms: 'up', wide: 1.15 }, { gown: 0x5d4a3a, hat: 'hood', hatColour: 0x43352c, face: 'cross', arms: 'up', skin: 'tan' },
  { gown: 0x3f5048, hat: 'hood', hatColour: 0x29372f, face: 'plain', arms: 'up', skin: 'brown' },
];
const NIGHT = 0x16173a;

/** What they came for, standing where it was before they came. */
function yard(s: Stage, loot: Loot, mood: RaidMood): void {
  const { b } = s, taken = mood === 'bad';
  if (loot === 'crop') {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 15; i++) {
      const x = 116 + i * 9 + row * 4, y = 110 + row * 6, lean = noise2(i, row, 31) * 4 - 2;
      if (taken) { if ((i + row) % 2) { b.limb(dye(0x2c2530), [x, y], [x + lean, y - 5], 1.6, 1); b.stamp(); } } else { b.limb(STRAW, [x, y], [x + lean, y - 12], 1.2); b.limb(STRAW, [x + lean, y - 12], [x + lean * 1.5, y - 19], 2.5, 1.2); b.stamp(); }
    }
  } else if (loot === 'herd') {
    for (let x = 112; x <= 248; x += 17) { b.limb(WOOD, [x, 112], [x, 97], 1.8); b.stamp(); }
    for (const y of [101, 107]) { if (taken) { b.limb(WOOD, [112, y], [146, y], 1.2); b.limb(WOOD, [197, y], [248, y], 1.2); b.limb(WOOD, [150, 112], [168, y + 4], 1.2); } else b.limb(WOOD, [112, y], [248, y], 1.2); b.stamp(); }
  } else if (loot === 'logs') {
    const end = (x: number, y: number): void => { b.ball(WOOD, x, y, 7, 6.6); b.stamp(); b.ball(STRAW, x, y, 4.4, 4); b.stamp(null); b.ball(WOOD, x, y, 2, 1.8); b.stamp(null); };
    if (taken) { b.poly(WOOD, 3, 148, 112, 148, 101, 164, 101, 164, 112); b.stamp(); b.ball(STRAW, 156, 101, 8, 3); b.stamp(); } else for (const [n, y] of [[5, 107], [4, 96], [3, 85]] as const) for (let i = 0; i < n; i++) end(190 + (i - (n - 1) / 2) * 14, y);
  } else {
    hut(s, 186, 113, [0x5a4420, 0x86662c, 0xb8903c, 0xdcb95a, 0xf6e08e], 1.9);
    const left = taken ? [[146, 116]] as const : [[140, 116], [152, 117], [146, 106]] as const;
    for (const [x, y] of left) { b.ball(dye(0xb89a68), x, y - 6, 7, 7.4); b.stamp(); b.limb(dye(0xb89a68), [x - 1, y - 13], [x + 2, y - 17], 1.6, 2.6); b.stamp(); }
  }
}

export function raid(s: Stage, { who, house, c, people }: TroubleCast, loot: Loot, mood: RaidMood): void {
  const { b } = s, fired = loot === 'crop' && mood === 'bad';
  country(s, 'dusk', 4); hut(s, 26, 104, [0x5a4420, 0x86662c, 0xb8903c, 0xdcb95a, 0xf6e08e], 0.9); tree(s, 92, 104, false, 0.6);
  yard(s, loot, mood); b.stamp();
  // Night, but for whatever is alight, and one window.
  s.dark(NIGHT, 0.62, mood === 'good' ? [{ x: 88, y: 118, r: 100 }, { x: 214, y: 110, r: 60 }] : fired ? [{ x: 184, y: 104, r: 128 }, { x: 60, y: 130, r: 70 }] : [{ x: 200, y: 114, r: 96 }, { x: 66, y: 128, r: 84 }]);
  s.oval(0xfff3cf, 226, 24, 9, 9, 0.95); s.oval(NIGHT, 231, 21, 8, 8, 0.75); for (let i = 0; i < 26; i++) s.out.set(Math.floor(noise2(i, 1, 61) * 250), Math.floor(noise2(i, 2, 61) * 54), 0xe8e4ff);
  if (mood === 'hid') { hidden(s); return; }
  const poses: readonly PoseId[] = mood === 'now' ? ['ready', 'ready', 'point'] : mood === 'good' ? ['cheer', 'cheer', 'point'] : ['sit', 'bow', 'stand'];
  // Families at the back, with whatever was behind the door.
  s.action((ms) => {
    people.slice(0, 4).forEach((p, i) => { const hop = mood === 'good' ? Math.max(0, wave(ms, 2, i * 0.27)) * 4 : 0; person(s, 16 + i * 25, 132 + (i % 2) * 4 - hop, false, asFolk(p, mood === 'good' ? 'happy' : mood === 'bad' ? 'aghast' : 'cross', 'up'), fork); });
    const at = enter(s, { who, house, c, ending: 'away' }, [[104, 151], [66, 153], [30, 156]].map(([x, y], i) => ({ x: x!, y: y!, pose: poses[i]! })));
    if (mood === 'bad' && at[0]) stars(s, at[0].head[0], at[0].head[1] - 13);
    b.stamp();
    if (mood === 'good') {
      // Going home, quicker than they came, with company.
      HOODS.forEach((f, i) => { const x = 172 + i * 29 + turn(ms, 2) * 6, y = 142 + (i % 2) * 8 - Math.abs(wave(ms, 3, i * 0.2)) * 5; person(s, x, y, false, { ...f, face: 'aghast', arms: 'up' }); });
      for (const [x, y, o] of [[146, 148, 0], [160, 156, 0.4], [134, 157, 0.7]] as const) goose(b, x + turn(ms, 2) * 6, y - Math.abs(wave(ms, 3, o)) * 3, turn(ms, 2) > 0.4, false);
      return;
    }
    if (fired) for (let i = 0; i < 9; i++) { const x = 126 + i * 14, y = 113 + (i % 3) * 4; b.at(x, y, -90 + wave(ms, 2, i * 0.3) * 8, () => flame(b, 20 + (i % 3) * 8 + wave(ms, 3, i * 0.17) * 5, 9)); }
    if (loot === 'herd' && mood === 'now') for (const [i, x] of [170, 200, 230].entries()) sheep(s, x - 38, 106 - Math.max(0, wave(ms, 1, i * 0.33)) * 2, i !== 1);
    HOODS.forEach((f, i) => {
      const x = [174, 206, 238][i]!, y = [147, 141, 150][i]!, won = mood === 'bad', carries = won && loot !== 'crop' && loot !== 'herd';
      person(s, x, y - Math.max(0, wave(ms, 2, i * 0.3)) * 3, !won || i === 0, { ...f, face: won ? 'happy' : f.face!, arms: carries ? 'up' : f.arms! }, carries && i ? (k, [hx, hy]) => { if (loot === 'logs') { k.limb(WOOD, [hx - 26, hy - 1], [hx + 14, hy - 4], 5); k.stamp(); k.ball(STRAW, hx + 15, hy - 4, 3, 4); k.stamp(null); } else { k.ball(dye(0xb89a68), hx - 6, hy - 6, 9, 8); k.stamp(); } } : torch(ms, i * 0.3));
    });
    if (loot === 'herd' && mood === 'bad') [0, 1, 2, 3].forEach((i) => sheep(s, 136 + i * 29 + turn(ms, 2) * 7, 157 - Math.abs(wave(ms, 3, i * 0.3)) * 6 - (i % 2) * 3, false));
  });
}

/** An empty yard, three confused men with a wheelbarrow, and a chapel that is trying not to bleat. */
function hidden(s: Stage): void {
  const { b } = s;
  b.poly(STONE, (x, y) => ((Math.floor(y / 6) + Math.floor(x / 9)) % 4 === 0 ? 1 : x < 52 ? 3 : 2), 16, 142, 16, 88, 88, 88, 88, 142); b.stamp();
  b.poly(dye(0x7a3f3a), (_x, y) => (Math.floor(y) % 5 === 0 ? 1 : 2), 8, 90, 34, 58, 70, 58, 96, 90); b.stamp(); b.limb(IRON, [52, 58], [52, 42], 1.4); b.limb(IRON, [46, 48], [58, 48], 1.4); b.stamp();
  for (const x of [26, 62]) { b.poly(dye(0x4a3a5c), 1, x, 124, x, 102, x + 8, 95, x + 16, 102, x + 16, 124); b.stamp(); }
  s.action((ms) => {
    // Two of them can't resist looking.
    for (const [x, o] of [[34, 0], [70, 0.5]] as const) { const up = Math.max(0, wave(ms, 1, o)) * 9, y = 122 - up; b.ball([0x9a94a8, 0xc9c4cf, 0xf1ede8, 0xffffff, 0xffffff], x, y, 6.4, 5); b.stamp(); b.ball(dye(0x463c4e), x, y + 2, 4, 4.4); b.stamp(); b.dot(0xffffff, x - 2, y + 1); b.dot(0xffffff, x + 2, y + 1); b.stamp(null); }
    b.poly(STONE, 2, 24, 128, 24, 120, 82, 120, 82, 128); b.stamp();
    person(s, 134, 150, turn(ms) < 0.5, { ...HOODS[1]!, arms: 'hips', face: 'plain' }); person(s, 172, 142, turn(ms) > 0.3, { ...HOODS[2]!, face: 'aghast', arms: 'out' });
    const roll = turn(ms) * 4;
    b.poly(WOOD, 2, 196, 134, 232, 134, 226, 148, 204, 148); b.limb(WOOD, [230, 138], [244, 132], 1.8); b.stamp(); b.ball(IRON, 200, 151 + (roll % 1) * 0.4, 6, 6); b.stamp(); b.ball(dye(0x6a7fa8), 214, 132, 13, 4); b.limb(dye(0x6a7fa8), [206, 132], [200, 143], 3); b.limb(dye(0x6a7fa8), [212, 132], [209, 145], 3); b.stamp();
    person(s, 246, 152, true, { ...HOODS[0]!, face: 'cross', arms: 'out' });
  });
}

const LETTERS: Readonly<Record<string, readonly string[]>> = { E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'], N: ['x.x', 'xxx', 'xxx', 'xxx', 'x.x'], O: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'], G: ['xxx', 'x..', 'x.x', 'x.x', 'xxx'], H: ['x.x', 'x.x', 'xxx', 'x.x', 'x.x'] };
/** Painted by a family of four, two of whom can spell. */
function banner(s: Stage, x: number, y: number, sway: number): void {
  const { b } = s, wide = 64;
  for (const dx of [0, wide]) { b.limb(WOOD, [x + dx, 118], [x + dx, y - 2], 1.7); b.stamp(); }
  b.poly(CREAM, (px) => (Math.floor((px - x) / 13) % 2 ? 3 : 4), x + 1, y, x + wide / 2, y + 2 + sway, x + wide - 1, y, x + wide - 1, y + 19, x + wide / 2, y + 21 + sway, x + 1, y + 19); b.stamp();
  [...'ENOUGH'].forEach((ch, i) => LETTERS[ch]!.forEach((row, r) => [...row].forEach((on, k) => { if (on === 'x') for (const a of [0, 1]) for (const d of [0, 1]) b.dot(0x8a2a34, x + 6 + i * 9 + k * 2 + a, y + 4 + r * 2 + d + Math.round(sway * (1 - Math.abs(i - 2.5) / 3)) + (i % 2)); })));
  b.stamp(null);
}

export function gate(s: Stage, { who, house, c, people }: TroubleCast, mood: GateMood): void {
  const { b } = s, open = mood === 'good', brick = (x: number, y: number): 1 | 2 | 3 => { const row = Math.floor(y / 7); return Math.floor(y) % 7 === 0 || Math.floor(x + (row % 2) * 7) % 14 === 0 ? 1 : (Math.floor(x / 14) * 5 + row * 3) % 4 === 0 ? 3 : 2; };
  country(s, mood === 'shut' ? 'dusk' : 'fine', 8); tree(s, 244, 106, false, 0.8);
  // The keep's front gate, from the outside, which is not where you usually see it from.
  b.poly(STONE, brick, -4, 146, -4, 56, 96, 56, 96, 146); b.stamp(); for (let x = 2; x < 96; x += 22) { b.poly(STONE, 3, x - 5, 57, x - 5, 45, x + 8, 45, x + 8, 57); b.stamp(); }
  b.poly(c.cloth, (x) => (x < 48 ? 3 : 2), 41, 60, 55, 60, 55, 79, 48, 74, 41, 79); b.stamp();
  b.poly(dye(0x2b2433), 1, 24, 146, 24, 96, 34, 82, 62, 82, 72, 96, 72, 146); b.stamp();
  if (!open) { b.poly(WOOD, (x) => (Math.floor(x) % 9 === 0 ? 0 : 2), 26, 146, 26, 97, 35, 85, 61, 85, 70, 97, 70, 146); b.stamp(); for (const y of [104, 126]) b.limb(IRON, [28, y], [68, y], 1.8); b.stamp(); }
  s.action((ms) => {
    const crowd = people.slice(0, 7), happy = mood === 'good', sacks = mood === 'bad';
    // Whoever is at home, trying to look taller than the wall.
    if (mood !== 'good') { const peep = Math.max(0, wave(ms, 1)) * 3; s.b.stamp(); [[20, 0], [70, 3]].forEach(([x, d], i) => { const k = who[i + (mood === 'bad' ? 1 : 0)]; if (k) enter(s, { who: [k], house, c, ending: 'away' }, [{ x: x!, y: 78 - peep + d!, pose: mood === 'shut' ? 'point' : 'stand', bare: true }]); }); b.poly(STONE, brick, -4, 82, -4, 57, 96, 57, 96, 82); b.stamp(); b.poly(c.cloth, (x) => (x < 48 ? 3 : 2), 41, 60, 55, 60, 55, 79, 48, 74, 41, 79); b.stamp(); }
    if (mood !== 'bad') banner(s, 156, happy ? 56 : 28 - Math.max(0, wave(ms, 2)) * 2, wave(ms) * 1.5);
    crowd.map((p, i) => ({ p, i, x: 124 + (i % 4) * 35 + (i > 3 ? 16 : 0), y: i > 3 ? 126 : 148 + (i % 2) * 5 })).sort((a, d) => a.y - d.y).forEach(({ p, i, x, y }) => {
      const hop = Math.max(0, wave(ms, happy ? 2 : 3, i * 0.21)) * (happy ? 5 : 3), f = asFolk(p, happy || sacks ? 'happy' : 'cross', happy && i % 2 ? 'wave' : 'up');
      person(s, x + (sacks ? turn(ms, 1) * 5 : 0), y - hop, !sacks, f, sacks ? (k, [hx, hy]) => { k.ball(dye(0xb89a68), hx - 7, hy - 6, 9, 8); k.stamp(); } : happy ? undefined : fork);
    });
    if (happy) { const [k] = who; if (k) enter(s, { who: [k], house, c, ending: 'away' }, [{ x: 86, y: 151, pose: 'cheer' }]); for (const [x, y, o] of [[132, 78, 0], [150, 60, 0.4], [230, 70, 0.7]] as const) note(s, x + wave(ms, 1, o) * 3, y + wave(ms, 2, o) * 3); }
    // It came with a message, and the message is that it is a turnip.
    if (mood === 'shut') { const x = 94 - Math.min(1, turn(ms) * 1.6) * 18; b.ball(dye(0xc58ac0), x, 147, 5.4, 5); b.stamp(); b.ball(CREAM, x - 1, 149.5, 3.4, 2.4); b.stamp(null); for (const d of [-2, 0, 2]) b.limb(dye(0x5d9a4a), [x, 142], [x + d * 1.6, 136], 1.2, 0.8); b.stamp(); }
    if (sacks) { b.ball(STRAW, 112, 154, 3, 1.4); b.ball(STRAW, 134, 157, 3, 1.4); b.stamp(null); goose(b, 104, 152, turn(ms) > 0.5, true); }
  });
}
