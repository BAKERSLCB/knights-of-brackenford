// At the gate. A covered cage, a travelling shop and a blue horse cart.
import { Brush } from '../brush';
import { drawHorse } from '../horse';
import { CREAM, GOLD, IRON, LEATHER, livery, WOOD, type HouseId, type Ramp } from '../palette';
import { SKIN_TONES, type Face } from '../people/face';
import { drawFace } from '../people/head';
import { wheel } from '../quests/hillRoad';
import type { Stage } from '../quests/stage';
import { animal } from './companions';
import { inFront, pasture, pennant, type Painting } from './pasture';

const RED = livery('lionheart').cloth, BLUE = livery('royal-guard').cloth, GREEN = livery('lastlight-teal').cloth;
type Trader = 'beast' | 'gear' | 'horse';
const faces: Record<Trader, Face & { colour: HouseId }> = {
  beast: { colour: 'lastlight-teal', skin: 'brown', hair: 'shaggy', hairColour: 'brown', beard: 'full',
    expression: 'wry', iris: 'amber', mark: 'scar', headgear: 'hood' },
  gear: { colour: 'lionheart', skin: 'deep', hair: 'curls', hairColour: 'black', beard: 'moustache',
    expression: 'bright', iris: 'brown', mark: 'freckles', headgear: 'cap' },
  horse: { colour: 'royal-guard', skin: 'rosy', hair: 'bun', hairColour: 'white', beard: 'none',
    expression: 'wry', iris: 'blue', mark: 'none', headgear: 'none', lined: true },
};

function trader(b: Brush, who: Trader, frame: number): void {
  const face = faces[who], clothes = livery(face.colour), cloth = clothes.cloth, skin = SKIN_TONES[face.skin];
  const hem = who === 'horse' ? -2 : -11, rise = frame < 4 ? 0 : -1;
  if (who !== 'horse') for (const x of [-6, 6]) {
    b.limb(LEATHER, [x, -13], [x, -3], 4.5); b.limb(LEATHER, [x, -2], [x + 5, -2], 3); b.stamp();
  }
  b.poly(cloth, (x) => x < -6 ? 3 : x > 6 ? 1 : 2, -17, hem, -9, -37, 9, -37, 17, hem); b.stamp();
  b.line(GOLD[3], -16, hem - 2, 16, hem - 2); b.stamp(null);
  b.limb(LEATHER, [-13, -18], [13, -18], 2.5); b.stamp(); b.ball(GOLD, 2, -18, 3); b.stamp();
  for (const side of [-1, 1]) {
    const x = side * 18, y = side > 0 && who === 'gear' ? -34 + 2 * rise : -18 + rise;
    b.limb(cloth, [side * 8, -31], [x, y], 6.6, 4.8); b.stamp();
    b.ball(skin, x + side * 2, y, 4.6); b.stamp();
  }
  b.at(0, -47 + rise, 0, () => drawFace(b, face, 'steel', clothes, { blink: frame === 7, shout: false, sway: 0 }));
}

function floor(s: Stage, colour: Ramp): void {
  const { b } = s;
  s.shadow(95, 126, 65);
  b.limb(WOOD, [143, 108], [182, 121], 2.6); b.stamp();
  b.poly(WOOD, (_x, y) => Math.floor(y) % 6 ? 2 : 1, 34, 90, 158, 90, 151, 115, 40, 115); b.stamp();
  for (const x of [43, 149]) {
    b.limb(WOOD, [x, 48], [x, 109], 3); b.stamp();
    b.ball(GOLD, x, 47, 4); b.stamp();
  }
  b.limb(colour, [35, 93], [158, 93], 3.1); b.stamp();
  for (let x = 41; x < 158; x += 11) b.ball(GOLD, x, 93, 1.6);
  b.stamp(null);
  for (const x of [61, 131]) wheel(b, x, 115);
}
function cage(s: Stage): void {
  const { b, out } = s;
  out.fillRect(39, 59, 113, 35, 0x241d32);
  floor(s, GREEN);
  b.poly(GREEN, (_x, y) => y > 57 ? 1 : y < 46 ? 3 : 2,
    30, 65, 37, 47, 51, 39, 137, 39, 152, 46, 162, 65); b.stamp();
  for (const x of [50, 82, 110, 142]) {
    b.limb(WOOD, [x, 39], [x, 66], 1.6); b.stamp();
    b.limb(GOLD, [x, 61], [x, 65], 2.5); b.stamp();
  }
  b.line(GREEN[4], 43, 48, 54, 42, 134, 42); b.stamp(null);
  for (const x of [55, 73, 91, 109, 127, 138]) {
    b.limb(IRON, [x, 67], [x, 89], 1.6); b.stamp();
  }
  b.line(GOLD[3], 31, 64, 161, 64); b.stamp(null);
}
function stall(s: Stage): void {
  const { b } = s;
  floor(s, RED);
  for (const x of [57, 80, 103, 126]) {
    b.limb(WOOD, [x, 65], [x + 9, 88], 1.6); b.stamp();
    b.ball(IRON, x + 5, 75, 12); b.stamp();
    b.ball(x === 57 || x === 103 ? RED : BLUE, x + 5, 75, 9); b.stamp(null);
    b.ball(GOLD, x + 5, 75, 4); b.stamp();
  }
  for (let i = 0; i < 10; i++) {
    const x = 26 + 14 * i, top = 41 + 11 * i, cloth = i % 2 ? CREAM : RED;
    b.poly(cloth, (_x, y) => y < 50 ? 3 : 2, top, 40, top + 11, 40, x + 14, 60, x, 60);
    b.ball(cloth, x + 7, 59, 7, 6); b.stamp();
  }
  b.limb(GOLD, [40, 41], [152, 41], 1.7); b.stamp();
}
function saddle(s: Stage): void {
  const { b } = s;
  floor(s, BLUE);
  pennant(s, 43, 32, BLUE[2]);
  pennant(s, 149, 32, BLUE[2]);
  for (const y of [55, 67, 79]) { b.limb(WOOD, [45, y], [148, y], 4.6); b.stamp(); }
  b.poly(BLUE, (x) => Math.floor(x) % 6 ? 2 : 1, 72, 49, 120, 49, 120, 89, 96, 106, 72, 89); b.stamp();
  b.line(GOLD[3], 73, 51, 73, 88, 96, 104, 118, 88, 118, 51); b.stamp(null);
  for (const m of [-1, 1]) {
    const x = 96 + 13 * m;
    b.limb(GOLD, [x, 60], [x, 76], 3.6); b.limb(GOLD, [x, 76], [96 + 6 * m, 84], 3.6);
    b.limb(GOLD, [96 + 6 * m, 84], [96, 84], 3.6); b.limb(GOLD, [x - 3, 60], [x + 3, 60], 2);
  }
  b.stamp();
  for (const x of [83, 109]) for (const y of [66, 72, 77]) b.dot(WOOD[0], x, y);
  b.stamp(null);
}

export function visitor(who: Trader): Painting {
  const s = pasture(true);
  ({ beast: cage, gear: stall, horse: saddle })[who](s);
  s.shadow(137, 138, 21);
  return inFront(s, (now, frame) => {
    const { b } = now;
    if (who === 'beast') {
      if (frame !== 5) for (const x of [61, 67, 115, 121]) {
        b.ball(GOLD, x, x < 80 ? 79 : 74, 2.1); b.stamp(null);
        b.dot(0x150e22, x + 1, x < 80 ? 79 : 74); b.stamp(null);
      }
      animal(now, { species: 'hound', coat: 'bay' }, 203, 137, true, frame);
    } else if (who === 'horse') {
      now.shadow(199, 128, 28);
      now.put(199, 128, true, (k) => drawHorse(k, 'palomino', 'idle', frame));
    } else {
      // The new nets and a barrel of bait.
      for (const x of [178, 188, 198, 208, 218]) {
        b.limb(WOOD, [x, 128], [x - 5, 81], 1.8); b.stamp();
      }
      b.poly(WOOD, (x) => Math.floor(x) % 6 ? 2 : 1, 175, 104, 219, 104, 217, 132, 178, 132); b.stamp();
      for (const y of [108, 128]) { b.limb(IRON, [176, y], [218, y], 2.2); b.stamp(); }
      for (let i = 0; i < 8; i++) {
        const x = 171 + i * 5;
        b.line(CREAM[3], x, 84, x + 9, 101); b.line(CREAM[2], x + 8, 84, x, 101);
      }
      b.stamp(null);
    }
    now.put(137, 138, false, (k) => trader(k, who, frame));
  });
}

export function provision(gear: 'bait' | 'net') {
  const b = new Brush(42, 42, 21, 21);
  if (gear === 'bait') {
    b.limb(CREAM, [-12, 12], [5, -5], 3); b.ball(CREAM, -15, 11, 4); b.ball(CREAM, -11, 15, 4); b.stamp();
    b.limb(RED, [8, -9], [0, 0], 9, 11); b.stamp();
    b.line(CREAM[4], -6, -5, 1, -11, 6, -12); b.stamp(null);
  } else {
    b.limb(WOOD, [-15, 15], [12, -12], 2.3); b.stamp();
    for (const x of [-11, -5, 1, 7]) {
      b.line(CREAM[3], x, -11, x + 8, 10);
      b.line(CREAM[2], x + 8, -11, x, 10);
    }
    b.stamp(null);
    b.limb(GOLD, [-12, -11], [15, -11], 2.2); b.stamp();
  }
  return b.out;
}
