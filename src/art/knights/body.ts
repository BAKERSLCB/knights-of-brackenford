import { carryBow } from './movement/cael';
import { solveArm } from './shoulders';
// src/art/knights/body.ts — draws one knight in one pose, on foot or in the saddle.
import { joint, type Brush, type Vec } from './brush';
import { drawAimedLance, drawBanner, drawEmblem, drawLance, drawPennon, drawShield, drawStump, drawWeapon, LANCE, trimmed } from './gear';
import { drawFitting } from './fitting';
import { drawHead } from './heads';
import { CREAM, FUR, GOLD, IRON, LEATHER, SILVER, STEEL, WOOD, type Livery, type Ramp } from './palette';
import { drawPlume } from './plume';
import type { Foot, Pose } from './pose';
import { drawFace } from './people/head';
import { telltalesOf } from './people/telltales';
import { drawTelltale } from './people/telltalesSmall';
import type { Build, Figure, Look, Weapon } from './roster';

export interface Frame {
  /** Half the chest's width. */
  wide: number;
  torso: number;
  hip: number;
  leg: number;
  legR: number;
  arm: number;
  armR: number;
  pauldron: number;
}
export const FRAMES: Readonly<Record<Build, Frame>> = {
  heavy: { wide: 15, torso: 18, hip: -17, leg: 9.4, legR: 5.4, arm: 8.5, armR: 4.8, pauldron: 8.1 },
  balanced: { wide: 11, torso: 16, hip: -16, leg: 8.4, legR: 4, arm: 7.6, armR: 3.6, pauldron: 5.8 },
  nimble: { wide: 8.5, torso: 17, hip: -18, leg: 9.8, legR: 3.1, arm: 8.1, armR: 2.8, pauldron: 4.4 },
  compact: { wide: 9.3, torso: 14, hip: -13, leg: 6.6, legR: 3.55, arm: 6.2, armR: 3.25, pauldron: 4.2 },
};

const METALS = { steel: STEEL, iron: IRON, silver: SILVER } as const;
/** The same ramp a step darker, for the side away from the light. */
export const dim = (r: Ramp): Ramp => [r[0], r[0], r[1], r[2], r[3]];

/** Where a rider sits, and how their near leg hangs. Points are on the ground frame. */
export interface Seat {
  hip: Vec;
  foot: Vec;
  lean: number;
}

/** What the figure is wearing, resolved from who they are and whose colours they carry. */
export interface Kit {
  knight: Figure;
  c: Livery;
  f: Frame;
  metal: Ramp;
  coat: Ramp;
  sleeve: Ramp;
  hose: Ramp;
  /** Under the surcoat, showing at the sides. */ under: Ramp;
  /** On the shoulders. */ cap: Ramp;
}

// A rider tucks down inside the saddle. Preserve the joust's shoulder line so
// the reins stay below the eyes and a raised lance stays in frame.
const seatFit = {
  compact: { wide: 8.2, torso: 12 },
  nimble: { wide: 8.6, torso: 15 },
  balanced: { wide: 10, torso: 15 },
  heavy: { wide: 12, torso: 16 },
};
export function kit(knight: Figure, c: Livery, seated = false): Kit {
  const { look } = knight,
    light = look.head === 'cap' || look.head === 'hood',
    f = seated ? { ...FRAMES[look.build], ...seatFit[look.build] } : FRAMES[look.build];
  // Dressed for the lists, it goes by what they were given: a quilted coat, mail, or plate that makes anybody look bigger.
  if (look.armour) {
    const metal = look.armour === 'plate' ? SILVER : look.armour === 'mail' ? IRON : METALS[look.metal],
      coat = look.creamSurcoat ? CREAM : c.cloth;
    if (look.armour === 'light') return { knight, c, f, metal, coat, sleeve: CREAM, hose: LEATHER, under: CREAM, cap: look.fur ? FUR : c.cloth };
    if (look.armour === 'mail') return { knight, c, f, metal, coat, sleeve: metal, hose: metal, under: metal, cap: look.fur ? FUR : metal };
    return {
      knight,
      c,
      f: { ...f, wide: f.wide + 1.4, armR: f.armR + 0.7, legR: f.legR + 0.6, pauldron: f.pauldron + 2 },
      metal,
      coat,
      sleeve: metal,
      hose: metal,
      under: metal,
      cap: metal,
    };
  }
  const metal = METALS[look.metal];
  return {
    knight,
    c,
    f,
    metal,
    under: look.robe ? c.cloth : light ? LEATHER : metal,
    cap: look.fur ? FUR : look.robe || light ? c.cloth : metal,
    coat: look.creamSurcoat ? CREAM : c.cloth,
    sleeve: look.robe ? c.cloth : look.head === 'cap' ? CREAM : look.head === 'hood' ? LEATHER : metal,
    hose: light ? LEATHER : metal,
  };
}

function boot(b: Brush, k: Kit, ankle: Vec, angle: number, far: boolean) {
  const heavy = k.cap === FUR,
    r = k.f.legR,
    leather = k.hose === LEATHER ? LEATHER : k.hose;
  const boot = far ? dim(leather) : leather;
  b.at(...ankle, angle, () => {
    b.limb(boot, [-0.8, 1.2], [r + 2, 1.8], 2.9, 2.1);
    b.limb(boot, [0, 1], [0, -3], r * 0.86, r * 0.94);
    b.stamp();
    b.line(boot[0], -r * 0.87, 3, r + 3, 3);
    b.line(heavy ? STEEL[2] : WOOD[3], -r, -3, r, -3);
    b.line(heavy ? STEEL[3] : WOOD[4], r * 0.6, 0, r + 2, 1);
    b.dot(GOLD[far ? 1 : 3], -1, -2);
    b.stamp(null);
  });
}
function leg(b: Brush, k: Kit, hip: Vec, foot: Foot, far: boolean) {
  const { leg, legR: r } = k.f,
    hose = far ? dim(k.hose) : k.hose;
  const ankle: Vec = [foot.x - 0.5, foot.y - 4 - Math.abs(foot.toe) * 0.085 - (k.cap === FUR ? 1 : 0)];
  const knee = joint(hip, ankle, leg, leg, -1);
  b.limb(hose, hip, knee, r, r * 0.93);
  b.limb(hose, knee, ankle, r * 0.87, r * 0.76);
  b.stamp();
  boot(b, k, ankle, foot.toe, far);
  if (k.hose !== LEATHER) {
    b.ball(far ? IRON : STEEL, ...knee, r * 0.74, r * 0.62);
    b.stamp(IRON[0]);
  }
}
type Grip = 'weapon' | 'shield' | 'shield-away' | 'unshielded' | 'reins';
export function arm(b: Brush, k: Kit, socket: Vec, hand: Vec, far: boolean, grip: Grip, motion?: Pose['motion']): Vec {
  const r = k.f.armR;
  const { style, action, t } = motion ?? { style: 'standard', action: '', t: 0 };
  const { pivot: shoulder, elbow, roll } = solveArm(style, action, t, k.f, socket, hand, far);
  const cloth = far ? dim(k.sleeve) : k.sleeve;
  b.limb(cloth, socket, shoulder, r, r);
  b.limb(cloth, shoulder, elbow, r, r * 0.95);
  b.limb(cloth, elbow, hand, r * 0.95, r * 0.9);
  b.stamp();

  pauldron(b, k, shoulder, roll, far);
  gauntlet(b, k, elbow, hand, far, grip);
  if (!far) armTrim(b, k, shoulder, [elbow, hand]);
  return shoulder;
}

/** The shoulder and cuff can part company. Keep the smith's work on the piece it belongs to. */
export function armTrim(b: Brush, k: Kit, shoulder?: Vec, forearm?: readonly [Vec, Vec]): void {
  const made = k.knight.look.made?.armour;
  if (!made) return;
  const lines: number[][] = [];
  if (shoulder) {
    const [x, y] = shoulder, p = k.f.pauldron;
    lines.push([x - p + 0.5, y + 1, x - p * 0.6, y - p * 0.6, x, y - p + 1, x + p * 0.6, y - p * 0.6, x + p - 0.5, y + 1]);
  }
  if (forearm) {
    const [elbow, hand] = forearm;
    const x = elbow[0] + (hand[0] - elbow[0]) * 0.6, y = elbow[1] + (hand[1] - elbow[1]) * 0.6;
    lines.push([x - 2, y - 2, x + 2, y + 2]);
  }
  if (shoulder) trimmed(b, k.c, made, [shoulder[0] - 2, shoulder[1] - 2], ...lines);
  else if (forearm) {
    b.line(made === 2 ? GOLD[4] : k.c.trim[3], ...lines[0]);
    b.stamp(null);
  }
}

export function pauldron(b: Brush, k: Kit, shoulder: Vec, roll: number, far: boolean): void {
  const w = k.f.pauldron;
  const [x, y] = shoulder;
  const heavy = k.cap === FUR;
  if (heavy) {
    // Stagger the tufts round the mantle to preserve the shoulder through a swing.
    b.at(x, y, roll, () => {
      for (const [a, d] of [
        [-7, 5],
        [-4, 7],
        [0, 8],
        [4, 6],
      ]) {
        b.poly(FUR, (px, py) => (py < d - 1 ? 3 : px < a ? 2 : 1), a - 3, 0, a + 3, 0, a + 2, d, a - 2, d + 3);
        b.line(FUR[4], a - 2, 0, a - 1, d - 1);
      }
      b.stamp(FUR[0]);
      b.poly(FUR, (u, v) => (v < -6 ? 4 : u < -6 ? 2 : 3), -11, -2, -8, -8, -5, -7, -3, -10, 2, -7, 7, -6, 7, -1, -5, -2, -10, 3);
      b.line(FUR[2], -8, -3, -6, -6, -7, -2);
      b.stamp(FUR[0]);
      b.ball(IRON, 1, -1, w * 0.8, w * 0.58);
      b.stamp();
      b.line(STEEL[2], -5, 0, -2, -4, 2, -5, 6, -2);
      b.line(k.c.trim[2], -4, 1, 1, 3, 5, 1);
      b.dot(GOLD[4], 1, 1);
      b.stamp(null);
    });
  } else {
    b.at(x, y, roll, () => {
      b.ball(far ? dim(k.cap) : k.cap, 0, 0.5, w, w * 0.92);
      b.stamp();
      b.line(k.c.trim[2], -w + 1, 2, 0, 3, w - 1, 2);
      b.line(k.cap[4], -3, -1, -1, -3, 1, -3);
      b.stamp(null);
    });
  }
}

export function gloveMaterial(k: Kit): Ramp {
  return k.cap === FUR ? IRON : k.sleeve === k.metal ? k.metal : LEATHER;
}

export function gauntlet(b: Brush, k: Kit, elbow: Vec, hand: Vec, far: boolean, grip: Grip): void {
  const { look } = k.knight;
  if (grip !== 'weapon' && (look.fitted || look.bandaged)) {
    // The reins come over the horse's neck, drawn afterwards.
    if (grip !== 'reins') drawFitting(b, look, hand, grip === 'shield' || (grip === 'shield-away' && !!look.shield), grip === 'shield-away' ? -1 : 1);
    return;
  }
  const r = k.f.armR, heavy = k.cap === FUR;
  const a = (Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]) * 180) / Math.PI;
  const shell = gloveMaterial(k),
    band = heavy ? STEEL : GOLD;
  b.at(...hand, a, () => {
    b.limb(shell, [-r * 1.65, 0], [-r * 0.75, 0], r * 1.06, r * 0.89);
    b.stamp();
    b.line(band[far ? 1 : 3], -r * 1.55, -r * 0.84, -r * 1.55, r * 0.84);
    b.stamp(null);
    b.ball(far ? dim(shell) : shell, 0, 0, r * 1.05, r);
    b.stamp();
    b.line(shell[4], -1, -r * 0.54, 1, -r * 0.54);
    b.line(shell[0], 2, 0, 3, 0);
    b.stamp(null);
  });
}

export function torso(b: Brush, k: Kit): void {
  const {
      f,
      c,
      under,
      coat,
      knight: { look },
    } = k,
    w = f.wide,
    t = f.torso;
  // Plate or tunic underneath, showing at the flanks.
  b.poly(under, (x) => (x < -w * 0.5 ? 3 : x < w * 0.5 ? 2 : 1), -w + 1.5, 2, -w, -t + 5, -w * 0.62, -t, w * 0.62, -t, w, -t + 5, w - 1.5, 2);
  b.stamp();
  // Surcoat down the front, bordered in the house's second colour.
  b.poly(
    coat,
    (x, y) => (x < -w * 0.35 ? 3 : x > w * 0.55 ? 1 : y > 0 ? 1 : 2),
    -w * 0.66,
    2,
    -w * 0.7,
    -t + 4,
    -w * 0.45,
    -t,
    w * 0.62,
    -t,
    w * 0.8,
    -t + 4,
    w * 0.74,
    2,
  );
  b.line(c.trim[2], -w * 0.62, 1, -w * 0.66, -t + 4, -w * 0.42, -t + 1);
  b.line(c.trim[1], w * 0.68, 1, w * 0.74, -t + 4, w * 0.58, -t + 1);
  b.stamp(null);
  drawEmblem(b, look.emblem, { cloth: c.cloth, trim: look.creamSurcoat ? GOLD : c.trim }, 1.5, -t * 0.55);
  b.stamp(null);
  // Cross-belt from the quiver, the squire's neckerchief, or heavy layered plate.
  if (look.quiver && !look.armour) {
    b.limb(LEATHER, [-w + 2, -t + 2], [w - 1, -2], 1.8);
    b.stamp(LEATHER[0]);
    b.line(LEATHER[4], -5, -t + 3, 7, -3);
    b.ball(GOLD, 2, -7, 1.8);
    b.stamp(null);
    b.poly(c.cloth, (x, y) => (y < -t + 4 ? 3 : x < 0 ? 2 : 1), -w - 1, -t + 1, w, -t + 1, w - 3, -t + 6, 1, -t + 8, -w, -t + 5);
    b.stamp();
    b.line(c.cloth[4], -5, -t + 4, 1, -t + 6, 6, -t + 4);
    b.stamp(null);
  } else if (look.fur && !look.armour) {
    for (const d of [5, 9, 13]) {
      b.poly(IRON, (x, y) => (y < -d + 1 ? 3 : x < 4 ? 2 : 1), -w + 2, -d - 3, w - 1, -d - 3, w - 3, -d + 1, 3, -d + 3, -w + 3, -d + 1);
      b.stamp(IRON[0]);
      b.line(STEEL[2], -w + 4, -d, 3, -d + 2, w - 4, -d);
      b.stamp(null);
    }
    for (const side of [-1, 1]) {
      b.limb(LEATHER, [side * 11 + 2, -t + 1], [2, -6], 1.75);
      b.stamp();
      b.dot(GOLD[3], side * 6 + 2, -12);
      b.stamp(null);
    }
    b.ball(GOLD, 2, -7, 3.3);
    b.stamp();
    b.ball(c.trim, 2, -7, 2);
    b.stamp(null);
  } else if (look.head === 'cap' && !look.armour) {
    b.poly(CREAM, 3, -7, -t + 1, 8, -t + 1, 5, -t + 5, 2, -t + 7, -5, -t + 4);
    b.stamp(LEATHER[0]);
    b.line(c.cloth[4], -5, -t + 6, -4, -4);
    b.line(c.cloth[1], 4, -9, 4, -4);
    b.ball(GOLD, 2, -7, 2);
    b.stamp(null);
    b.line(GOLD[4], 2, -9, 2, -6);
    b.dot(CREAM[4], 1, -8);
    b.stamp(null);
  }
  b.limb(LEATHER, [-w + 2, -1], [w - 1, -1], 1.75);
  b.stamp(LEATHER[0]);
  b.line(GOLD[3], 0, -3, 5, -3, 5, 0, 0, 0, 0, -3);
  b.dot(GOLD[4], 2, -2);
  b.stamp(null);
  if (!look.fur) {
    b.ball(LEATHER, -w + 2, 1, 3.6, 3.8);
    b.stamp();
    b.line(LEATHER[4], -w - 1, 0, -w + 2, 1, -w + 5, 0);
    b.dot(GOLD[3], -w + 2, 2);
    b.stamp(null);
  }
}
/** Compact daggers use the longer blade to keep the point clear of the glove. */
export function sidearmOf(look: Look): Weapon {
  return look.weapon === 'dagger' && look.build === 'compact' ? 'shortsword' : look.weapon;
}

export function sidearm(b: Brush, k: Kit): void {
  const { look } = k.knight;
  if (look.weapon !== 'axe' || !look.fur) return drawWeapon(b, sidearmOf(look), k.c);
  const c = k.c;
  b.limb(WOOD, [-10, 0], [29, 0], 1.85);
  b.stamp();
  for (const s of [-1, 1]) {
    b.poly(
      STEEL,
      (_x, y) => (Math.abs(y) > 12 ? 4 : Math.abs(y) > 9 ? 3 : 1),
      17,
      s,
      13,
      6 * s,
      10,
      13 * s,
      19,
      16 * s,
      26,
      15 * s,
      30,
      12 * s,
      26,
      6 * s,
      24,
      s,
    );
    b.poly(IRON, (x) => (x < 20 ? 2 : 1), 17, s, 13, 7 * s, 12, 10 * s, 20, 12 * s, 27, 10 * s, 25, 6 * s, 23, s);
    b.line(STEEL[1], 13, s * 11, 20, s * 13, 27, s * 11);
    b.line(GOLD[2], 16, 7 * s, 20, s * 9, 24, 7 * s);
    b.stamp();
  }
  b.limb(c.trim, [8, 0], [14, 0], 2.2);
  b.limb(IRON, [17, 0], [23, 0], 3);
  b.stamp();
  b.ball(GOLD, 20, 0, 2);
  b.ball(GOLD, -10, 0, 2);
  b.stamp();
  b.dot(SILVER[4], 19, -1);
  b.stamp(null);
}

/** The surcoat's skirt. It hangs from the hips, so it stays upright when the chest leans. */
export function skirt(b: Brush, k: Kit, hip: Vec, sway: number, long: number): void {
  const {
      f,
      c,
      coat,
      under,
      knight: { look },
    } = k,
    w = f.wide * 0.86,
    [x, y] = hip,
    s = sway;
  if (!look.robe) {
    // Mail showing either side.
    b.poly(
      under,
      (px, py) => ((Math.floor(px) + Math.floor(py)) % 2 ? 1 : 2),
      x - w,
      y - 1,
      x + w,
      y - 1,
      x + w + 1 + s * 0.4,
      y + 5.5,
      x - w - 1 + s * 0.4,
      y + 5.5,
    );
    b.stamp();
  }
  const half = look.robe ? w + 1 : w * 0.62,
    hem = look.robe ? long + 2.5 : long;
  b.poly(
    coat,
    (px) => (px < x - half * 0.3 ? 3 : px > x + half * 0.6 ? 1 : 2),
    x - half,
    y - 1,
    x + half + 1,
    y - 1,
    x + half + 2 + s * 0.6,
    y + hem * 0.55,
    x + half + 1.5 + s * 1.6,
    y + hem,
    x + s * 1.6,
    y + hem + 1,
    x - half - 1 + s * 1.6,
    y + hem,
    x - half - 0.5 + s * 0.6,
    y + hem * 0.55,
  );
  b.stamp();
  b.line(c.trim[3], x - half - 0.5 + s * 1.6, y + hem - 1, x + s * 1.6, y + hem, x + half + 1 + s * 1.6, y + hem - 1);
  b.line(coat[1], x + 1, y + 2, x + 1 + s * 0.8, y + hem - 2);
  b.stamp(null);
}

export function cape(b: Brush, k: Kit, neck: Vec, hip: Vec, sway: number, drop: number): void {
  const { c, f } = k,
    s = sway * 2.6,
    w = f.wide;
  b.poly(
    c.cloth,
    (x, y) => (Math.floor((x - neck[0]) / 3 + (y - neck[1]) / 12) & 1 ? 1 : 2),
    neck[0] - w * 0.2,
    neck[1],
    neck[0] - w - 1,
    neck[1] + 4,
    hip[0] - w - 4 + s * 0.6,
    hip[1] + drop * 0.3,
    hip[0] - w - 5 + s * 1.5,
    hip[1] + drop,
    hip[0] - w * 0.2 + s,
    hip[1] + drop + 1,
    hip[0] + w * 0.4,
    hip[1],
  );
  b.stamp();
  b.line(c.trim[2], hip[0] - w - 4 + s * 1.5, hip[1] + drop - 1, hip[0] - w * 0.2 + s, hip[1] + drop);
  b.stamp(null);
}

export function quiver(b: Brush, neck: Vec): void {
  b.at(neck[0] - 9, neck[1] + 6, 24, () => {
    for (const x of [-2, 0.5, 3]) {
      b.line(WOOD[3], x, -6, x, -10);
      b.poly(CREAM, 3, x - 1.5, -13, x + 1.5, -13, x + 1.5, -9, x - 1.5, -9);
    }
    b.stamp();
    b.poly(LEATHER, (x) => (x < 0 ? 3 : 1), -4, -7, 4.5, -7, 3.6, 9, -3, 9);
    b.stamp();
    b.line(GOLD[2], -3, -5, 4, -5);
    b.stamp(null);
  });
}

/** What their traits have them carry: the first on the shoulder, the second at the belt. Last of all, so nothing they wear covers it. */
export function carried(b: Brush, who: Figure, shoulder: Vec, belt: Vec): void {
  const [first, second] = telltalesOf(who);
  if (second) drawTelltale(b, second, belt);
  if (first) drawTelltale(b, first, shoulder);
}

/** Points other drawings need: the shoulder a blade swings round, and where each hand and the head ended up. */
export interface MountedAnchors {
  hand: Vec;
  guard: Vec;
  head: Vec;
}
export interface Anchors extends MountedAnchors {
  shoulder: Vec;
  far: Vec;
}

/** Shoulder positions in ground coordinates, for lining up both hands on a weapon. */
export function torsoAt(f: Frame, pose: Pose, seat?: Seat) {
  const hip: Vec = seat ? [seat.hip[0] + pose.hip[0], seat.hip[1] + pose.hip[1]] : [pose.hip[0], f.hip + pose.hip[1]];
  const lean = pose.lean + (seat?.lean ?? 0),
    a = (lean * Math.PI) / 180;
  const up = f.torso - pose.sink;
  /** From the leaning chest's frame to the ground's. */
  const chest = (x: number, y: number): Vec => [hip[0] + x * Math.cos(a) - y * Math.sin(a), hip[1] + x * Math.sin(a) + y * Math.cos(a)];
  const neck = chest(0, -up);
  const head = chest(2 + pose.head[0], -up - 9.5 + pose.head[1]);
  const nearShoulder = chest(-f.wide * 0.74, -up + 4),
    farShoulder = chest(f.wide * 0.8, -up + 4);
  return { hip, lean, up, chest, neck, head, nearShoulder, farShoulder };
}

/** Keep the fitting above the horse's crest until the rider is clear of the saddle. */
export const mountedGrip = (pose: Pose, look: Look): Vec =>
  look.fitted ? [pose.far[0], Math.min(look.shield ? -5 : -10, pose.far[1])] : pose.far;

/** Contact points for painters and for placing sparks without painting another frame. */
export function gripsAt({ nearShoulder, farShoulder, chest, up }: ReturnType<typeof torsoAt>, pose: Pose, look: Look, mounted = false) {
  const near: Vec = [nearShoulder[0] + pose.near[0], nearShoulder[1] + pose.near[1]];
  const grip = mounted ? mountedGrip(pose, look) : pose.far;
  const far: Vec = [farShoulder[0] + grip[0], farShoulder[1] + grip[1]];
  const guard: Vec = look.shield ? [far[0] + 2, far[1]] : chest(0, -up + 6);
  return { near, far, guard };
}

/**
 * Draw the knight. With a `seat` they ride: `steed` is called once the parts behind the horse are
 * down, so its neck covers the shield arm and its back carries the cape and near leg.
 * A separate shield is drawn by the caller, after the knight. The grip still needs room for it.
 */
export function drawKnight(
  b: Brush, knight: Figure, c: Livery, pose: Pose, seat?: Seat, steed?: () => void,
  { nearArm = arm, showShield }: { nearArm?: typeof arm; showShield?: boolean | 'separate' } = {},
): Anchors {
  const k = kit(knight, c, !!seat),
    { f } = k,
    { look } = knight;
  const body = torsoAt(f, pose, seat);
  const { hip, lean, neck, head, nearShoulder, farShoulder } = body;
  const { near, far, guard } = gripsAt(body, pose, look, !!seat);
  const drop = seat ? 13 : -hip[1] - 5;

  function mantle() {
    if (look.head === 'cap' && !look.cape) {
      // The two ends of the neckerchief catch up after the body changes direction.
      const dx = neck[0] - 10 + 2 * pose.sway - (pose.motion?.action === 'run' ? 5 : 1),
        dy = neck[1] + 6 + pose.sway;
      b.poly(CREAM, 2, neck[0], neck[1] + 2, dx, dy - 3, dx - 5, dy - 3, dx - 3, dy, dx - 5, dy + 2, dx, dy + 2, neck[0], neck[1] + 4);
      b.line(CREAM[4], dx - 4, dy - 3, dx, dy - 3, neck[0], neck[1] + 2);
      b.stamp(CREAM[0]);
    } else if (look.quiver) {
      cape(b, k, neck, hip, pose.sway - 1.6, 6);
      b.at(neck[0] - 14, neck[1] + 3, lean - 28, () => {
        b.limb(LEATHER, [0, -8], [0, 10], 4, 3);
        b.stamp();
        for (const x of [-3, 0, 3]) {
          b.line(WOOD[3], x, -8, x, -14 + x * 0.6);
          b.limb(CREAM, [x, -13 + x * 0.6], [x, -16 + x * 0.6], 1.2);
          b.stamp();
        }
        b.line(GOLD[3], -4, -8, 4, -8);
        b.stamp(null);
      });
    } else if (look.fur) cape(b, k, neck, hip, pose.sway - 1, 9);
    else if (look.cape) cape(b, k, neck, hip, pose.sway, drop);
  }
  const held = (): void => {
    if (pose.held === 'none' || pose.held === 'bow') return;
    if (pose.held === 'banner') {
      const top = near[1] - 33,
        x = near[0] + 2;
      b.limb(WOOD, [near[0] - 1, near[1] + 10], [x, top - 3], 1.3);
      b.stamp();
      drawBanner(b, c, look.emblem, x, top, pose.sway);
      b.ball(GOLD, x, top - 4, 2);
      b.stamp();
      return;
    }
    const lance = pose.held === 'lance',
      length = seat ? LANCE.mounted : LANCE.foot;
    if (lance && !pose.snapped && pose.tip) return drawAimedLance(b, c, near, pose.tip, look.lance, look.made?.lance);
    b.at(near[0], near[1], pose.aim, () =>
      !lance
        ? sidearm(b, k)
        : pose.snapped
          ? drawStump(b, c)
          : drawLance(b, c, length, look.lance, look.made?.lance),
    );
    if (lance && !pose.snapped && pose.aim < -70) {
      const r = (pose.aim * Math.PI) / 180,
        d = length - 5;
      drawPennon(b, c, near[0] + Math.cos(r) * d, near[1] + Math.sin(r) * d + 1, pose.sway);
    }
  };

  if (!seat) {
    mantle();
    leg(b, k, [hip[0] + f.wide * 0.38, hip[1]], pose.farFoot, true);
  }
  if (pose.behind) held();
  const adjustingCap = pose.motion?.style === 'pip' && pose.motion.action === 'idle';
  const strapped = showShield === 'separate' || (!!look.shield && (showShield ?? !adjustingCap));
  arm(b, k, farShoulder, far, true, strapped ? 'shield' : 'unshielded', pose.motion);
  if (pose.held === 'bow') carryBow(b, far, pose.aim);
  if (look.shield && strapped && showShield !== 'separate') {
    const s = look.shield;
    b.at(guard[0], guard[1], lean * 0.5, () => drawShield(b, s, c, look.emblem, look.made?.shield, pose.cracked));
  }
  steed?.();
  if (seat) {
    mantle();
  } else {
    leg(b, k, [hip[0] - f.wide * 0.38, hip[1]], pose.nearFoot, false);
  }
  skirt(b, k, hip, pose.sway, seat ? 5 : f.leg - 1);
  if (seat) {
    const knee: Vec = [hip[0] + 7, hip[1] + 5],
      ankle: Vec = [seat.foot[0], seat.foot[1]];
    b.limb(k.hose, [hip[0] + 0.5, hip[1] + 1], knee, f.legR * 1.05, f.legR);
    b.limb(k.hose === LEATHER ? WOOD : k.hose, knee, ankle, f.legR * 0.9, f.legR * 0.78);
    b.limb(k.hose === LEATHER ? WOOD : k.hose, [ankle[0] - 1, ankle[1] + 2], [ankle[0] + 4.5, ankle[1] + 1.4], 2.5, 1.8);
    b.stamp();
    boot(b, k, ankle, 4, false);
    b.line(GOLD[2], ankle[0] - 1, ankle[1] + 5, ankle[0] + 4, ankle[1] + 4);
    b.stamp(null);
    if (look.saddle === 'straps') {
      b.limb(LEATHER, [hip[0] - 5, hip[1] - 1], [hip[0] + 9, hip[1] + 7], 1.9);
      b.stamp();
      b.limb(LEATHER, [hip[0] + 9, hip[1] - 3], [hip[0] - 1, hip[1] + 8], 1.9);
      b.stamp();
      b.ball(GOLD, hip[0] + 4, hip[1] + 3, 2);
      b.stamp();
    }
  }
  b.at(hip[0], hip[1], lean, () => b.at(0, pose.sink, 0, () => torso(b, k)));
  const mood = look.reaction ? { ...pose, reaction: look.reaction } : pose;
  b.at(Math.round(head[0]), Math.round(head[1]), pose.nod + Math.round(lean / 5) * 2, () => {
    if (look.face) drawFace(b, look.face, look.metal, c, mood); else drawHead(b, look.head, c, mood);
    if (look.plume) drawPlume(b, pose.sway);
  });
  if (!pose.behind) held();
  const shoulder = nearArm(b, k, nearShoulder, near, false, 'weapon', pose.motion);
  carried(b, knight, [shoulder[0] - f.pauldron, shoulder[1]], [hip[0] - f.wide * 0.8, hip[1] + 4]);
  return { shoulder: nearShoulder, hand: near, far, head, guard };
}
