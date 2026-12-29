// src/art/knights/camp — the night before a stage: eight camps round one fire, and your lot doing whatever you chose. Drawn like the road
// (src/art/knights/road/), and it goes round for as long as you look.
import type { Brush } from '../brush';
import { CREAM, GOLD, LEATHER, livery, WOOD, type HouseId, type Livery, type Ramp } from '../palette';
import { filmOf, type Film } from '../quests';
import type { PoseId } from '../quests/cast';
import { folk, HAND } from '../quests/folk';
import { heart, note } from '../quests/props';
import { enter } from '../quests/scene';
import type { Stage } from '../quests/stage';
import { country, horse, tree, wagon } from '../road/pieces';
import { LOOP } from '../road/scenes';
import type { Figure } from '../roster';

export { LOOP };
/** What your lot are doing: nothing yet, or one of the things there is to do. */
export const CAMP_SCENE_IDS = ['now', 'dine', 'table', 'watch', 'deal', 'underhand', 'own', 'horses', 'early'] as const;
export type CampSceneId = (typeof CAMP_SCENE_IDS)[number];
export interface CampCast { who: readonly Figure[]; house: HouseId; /** The other seven, the host first. */ others: readonly HouseId[]; /** Whoever is at your fire, or whose table it is. */ them?: HouseId | undefined; /** Whoever is being watched. */ foe?: Figure }

const LEAF: Ramp = [0x14301f, 0x1f4a2a, 0x2f6a35, 0x4a8a42, 0x74ad56];
const FIRE: Ramp = [0xd8432b, 0xf07a2c, 0xffb03a, 0xffdc6a, 0xfffbd8];
const turn = (ms: number, n = 1): number => ((ms * n) / LOOP) % 1;
const wave = (ms: number, n = 1, off = 0): number => Math.sin((turn(ms, n) + off) * Math.PI * 2);

/** A round tent in somebody's colours, with a flag on it. */
function tent({ b }: Stage, x: number, y: number, c: Livery, k: number): void {
  const w = 20 * k, h = 20 * k;
  b.poly(c.cloth, (px) => (Math.floor((px - x + 60) / (6 * k)) % 2 ? 3 : px < x ? 2 : 1), x - w, y, x - w * 0.86, y - h * 0.8, x + w * 0.86, y - h * 0.8, x + w, y); b.stamp();
  b.poly(c.trim, (px) => (px < x ? 3 : 1), x - w * 1.02, y - h * 0.74, x, y - h * 1.9, x + w * 1.02, y - h * 0.74); b.stamp();
  b.poly(LEATHER, 0, x - 4 * k, y, x, y - h * 0.62, x + 4 * k, y); b.stamp();
  b.line(WOOD[3], x, y - h * 1.9, x, y - h * 2.5); b.poly(c.cloth, 3, x, y - h * 2.5, x + 9 * k, y - h * 2.3, x, y - h * 2.1); b.stamp();
}
/** A trestle table with a cloth on it, and supper on that. */
function board(b: Brush, x: number, y: number, c: Livery): void {
  b.poly(c.cloth, (px) => (Math.floor(px / 7) % 2 ? 2 : 3), x - 34, y - 14, x + 34, y - 14, x + 36, y, x - 36, y); b.stamp();
  b.poly(CREAM, 3, x - 36, y - 18, x + 36, y - 18, x + 34, y - 13, x - 34, y - 13); b.stamp();
  for (const [dx, r] of [[-24, 4], [-6, 6], [14, 4.4], [27, 3.4]] as const) { b.ball(dx === -6 ? LEATHER : GOLD, x + dx, y - 21, r, r * 0.7); b.stamp(); }
}
/** The same table with nothing to eat on it: a candle, three heaps of coins, and a bag nobody has opened. */
function counter(b: Brush, x: number, y: number, c: Livery): void {
  b.poly(c.cloth, (px) => (Math.floor(px / 7) % 2 ? 1 : 2), x - 34, y - 14, x + 34, y - 14, x + 36, y, x - 36, y); b.stamp();
  b.poly(WOOD, 3, x - 36, y - 17, x + 36, y - 17, x + 34, y - 13, x - 34, y - 13); b.stamp();
  for (const [dx, n] of [[-26, 3], [-18, 5], [-10, 2]] as const) for (let i = 0; i < n; i++) { b.ball(GOLD, x + dx, y - 18 - i * 2, 3.6, 1.5); b.stamp(); }
  b.ball(LEATHER, x + 8, y - 21, 6, 5); b.stamp(); b.poly(LEATHER, 2, x + 5, y - 25, x + 11, y - 25, x + 9, y - 28, x + 7, y - 28); b.stamp();
  b.poly(CREAM, 4, x + 24.5, y - 16, x + 27.5, y - 16, x + 27.5, y - 23, x + 24.5, y - 23); b.stamp();
}
/** Where the tents go, the host's first, and how big. The near ones are at the sides, so that your lot have the middle. */
const PITCHES: readonly (readonly [number, number, number])[] = [[128, 100, 1.06], [84, 98, 0.8], [172, 98, 0.8], [46, 104, 0.92], [212, 104, 0.92], [14, 114, 1.08], [244, 114, 1.08]];
const POSES: Readonly<Record<CampSceneId, readonly PoseId[]>> = { now: ['stand', 'point', 'stand', 'stand'], dine: ['cheer', 'sit', 'stand', 'sit'], table: ['cheer', 'stand', 'sit', 'cheer'], watch: ['bow', 'point', 'bow', 'bow'], deal: ['point', 'stand', 'stand', 'stand'], underhand: ['bow'], own: ['sit', 'sit', 'sit', 'stand'], horses: ['bow', 'stand', 'stand', 'bow'], early: [] };

function paint(s: Stage, scene: CampSceneId, { who, house, others, them, foe }: CampCast): void {
  const yours = livery(house), guest = them && them !== house ? livery(them) : null, fire = { x: 162, y: 138 };
  country(s, 'dusk', 4); tree(s, 240, 98, false, 0.7); tree(s, 20, 98, true, 0.7);
  for (let y = 108; y < 160; y++) for (let x = 0; x < 256; x++) if ((x * 7 + y * 13) % 37 !== 0) s.out.set(x, y, y > 150 ? 0x47505a : 0x5a6250);
  [...others.keys()].sort((a, b) => PITCHES[a]![1] - PITCHES[b]![1]).forEach((i) => { const [x, y, k] = PITCHES[i]!; s.shadow(x, y, 22 * k); tent(s, x, y, livery(others[i]!), k); });
  wagon(s, 26, 156, yours);
  s.b.stamp(); const late = scene === 'early' || scene === 'underhand'; s.dark(0x181a40, late ? 0.78 : 0.62, [{ x: fire.x, y: fire.y - 6, r: late ? 40 : 104 }, ...(scene === 'underhand' ? [{ x: 86, y: 142, r: 46 }] : [])]);
  s.oval(0xffb03a, fire.x, fire.y + 2, 34, 8, 0.28); s.shadow(fire.x, fire.y + 2, 16);
  if (scene === 'horses') { horse(s, 214, 150, 'bay', 0, true); horse(s, 92, 146, 'grey', 0); }
  if (scene === 'underhand') horse(s, 92, 150, 'bay', 0, true);
  const supper = scene === 'dine' || scene === 'table', tabled = supper || scene === 'deal';
  if (tabled) s.shadow(212, 154, 38);
  if (scene === 'watch' && foe && them) enter(s, { who: [foe], house: them, c: livery(them), ending: 'away' }, [{ x: 206, y: 150, pose: 'swing', flip: true }]);
  if (scene === 'underhand') enter(s, { who: who.slice(0, 1), house, c: yours, ending: 'away' }, [{ x: 72, y: 156, pose: 'bow', bare: true }]);
  else if (scene !== 'early') enter(s, { who, house, c: yours, ending: 'away' }, [[116, 154], [84, 150], [60, 156], scene === 'watch' ? [34, 152] : [184, 157]].map(([x, y], i) => ({ x: x!, y: y!, pose: POSES[scene][i]!, bare: true })));
  s.action((ms) => {
    const { b } = s, low = late ? 0.5 : 1;
    for (const a of [-1, 1]) b.limb(WOOD, [fire.x - 9 * a, fire.y + 1], [fire.x + 8 * a, fire.y - 3], 2.4); b.stamp();
    // Three tongues of it, each leaning its own way, with the hot part inside.
    for (const [dx, w, h, off] of [[-7, 5, 15, 0], [7, 5, 13, 0.4], [0, 7, 24, 0.7]] as const) for (const [k, shade] of [[1, 1], [0.62, 3], [0.3, 4]] as const) {
      const x = fire.x + dx, up = (h + wave(ms, 3, off) * 4) * k * low, lean = wave(ms, 2, off) * 3 * k;
      b.poly(FIRE, shade, x - w * k, fire.y, x - w * k * 0.9, fire.y - up * 0.4, x + lean, fire.y - up, x + w * k * 0.9, fire.y - up * 0.35, x + w * k, fire.y); b.stamp(k === 1 ? 0x8a2320 : null);
    }
    for (let i = 0; i < 6; i++) { const t = (turn(ms) + i / 6) % 1; s.oval(0xffdc6a, fire.x + wave(ms, 1, i * 0.3) * 7 + (i - 3) * 2, fire.y - 16 - t * 52, 1, 1, (1 - t) * low); }
    if (guest && tabled) s.put(222, 150, true, (k) => { folk(k, { gown: guest.cloth[2], hat: 'plumed', hatColour: guest.cloth[1], face: 'happy', arms: supper && turn(ms, 2) < 0.5 ? 'up' : 'out' }); if (supper) { k.ball(GOLD, HAND.up[0], HAND.up[1] - 3, 3, 3.4); k.stamp(); } });
    if (supper) board(b, 212, 154, scene === 'dine' && guest ? guest : yours);
    if (scene === 'deal') { counter(b, 212, 154, yours); s.oval(0xffdc6a, 238, 128, 12, 11, 0.22 + wave(ms, 4) * 0.05); const up = 5 + wave(ms, 5) * 1.2; b.poly(FIRE, 3, 236, 131, 238 + wave(ms, 3), 131 - up, 240, 131); b.stamp(null); }
    if (supper) for (const [x, y, o] of [[176, 78, 0], [204, 66, 0.5]] as const) note(s, x + wave(ms, 1, o) * 3, y + wave(ms, 2, o) * 3);
    // The hedge, which has just sneezed.
    if (scene === 'watch') { const a = turn(ms) > 0.5 && turn(ms) < 0.62 ? 2 : 0; for (let x = 18; x < 150; x += 12) { b.ball(LEAF, x, 153 - a + (x % 5), 9, 8); b.stamp(); } if (a) for (const dx of [-6, 0, 7]) s.oval(LEAF[3], 118 + dx, 134 - Math.abs(dx), 1, 1, 1); }
    // A small lamp, and a horse that has noticed.
    if (scene === 'underhand') { b.poly(GOLD, 2, 98, 150, 104, 150, 103, 142, 99, 142); b.stamp(); s.oval(0xffdc6a, 101, 146, 9, 8, 0.3 + wave(ms, 4) * 0.06); if (turn(ms) > 0.4 && turn(ms) < 0.7) { b.poly(CREAM, 4, 120, 96, 123, 96, 122.4, 106, 120.6, 106); b.stamp(); b.ball(CREAM, 121.5, 110, 1.6, 1.6); b.stamp(); } }
    if (scene === 'own') heart(s, 100, 84 + wave(ms) * 3);
    if (scene === 'early') for (let i = 0; i < 3; i++) { const t = (turn(ms) + i / 3) % 1, x = 44 + t * 14, y = 104 - t * 30, z = 3 + t * 3; b.line(CREAM[3], x, y, x + z, y, x, y + z, x + z, y + z); b.stamp(null); }
  });
}
export const campFilm = (scene: CampSceneId, cast: CampCast): Film => filmOf((s) => paint(s, scene, cast));
const SAYS: Readonly<Record<CampSceneId, string>> = {
  now: '{party} by a fire at night, with eight houses’ tents all round it.', dine: '{party} at a long table by the fire, being told something.', table: '{party} giving somebody else supper by the fire.',
  watch: '{party} behind a hedge, watching somebody from another house practise by firelight.', deal: '{party} across a table from another house by candlelight, with money on it.', underhand: '{party} under somebody else’s horse in the middle of the night, with a small lamp.', own: '{party} sitting quietly round a fire.', horses: '{party} seeing to the horses by firelight.', early: 'Eight houses’ tents in the dark, with the fire burning low. Somebody is snoring.',
};
export const campAlt = (scene: CampSceneId, party: string): string => SAYS[scene].split('{party}').join(party);
