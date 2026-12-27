import type { Frame } from './body';
import type { Vec } from './brush';
export type Style = 'pip' | 'bram' | 'cael' | 'standard';

function ease(t: number, start: number, end: number) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

// Anticipate a pull or a blow with the collarbone. These offsets are measured
// in the camera plane so leaning the chest does not turn a shrug into a thrust.
function lead(id: Style, action: string, t: number, far: boolean): Vec {
  const beat = (a: number, b: number, c: number, d: number) => ease(t, a, b) - ease(t, c, d);
  if (action === 'attack' && id !== 'standard') {
    if (id === 'cael') {
      const draw = beat(.29, .49, .56, .79), release = beat(.55, .61, .63, .77);
      return far ? [1.2 * draw, .7 * draw] : [-5.5 * draw - release, 1.9 * draw - release];
    }
    const heavy = id === 'bram';
    const load = heavy ? beat(.08, .29, .36, .46) : beat(.05, .21, .29, .4);
    const swing = heavy ? beat(.365, .48, .65, .91) : beat(.3, .42, .55, .82);
    const drive = (heavy ? 2.6 : 1.5) * swing - 1.3 * load;
    return far ? [-drive * .6, .7 * load] : [drive, -1.3 * load + .5 * swing];
  }
  if (id === 'bram' && !far && (action === 'idle' || action === 'mounted')) {
    const shrug = beat(.4, .54, .56, .72), roll = beat(.53, .67, .69, .85);
    return [1.8 * shrug - 2 * roll, -2.8 * shrug + roll];
  }
  if (action === 'walk' || action === 'run') {
    const swing = Math.cos(2 * Math.PI * (t + .055)) * (action === 'run' ? 1.1 : .55);
    return [far ? swing : -swing, far ? swing * .5 : -swing * .5];
  }
  return [0, 0];
}

// Preserve the authored grip in world space. Solve the collarbone first, then
// the elbow, and rotate the armour with the upper arm. No prior frame needed.
export function solveArm(id: Style, action: string, t: number, frame: Frame,
                         socket: Vec, hand: Vec, far: boolean) {
  const side = far ? 1 : -1;
  const dx = hand[0] - socket[0], dy = hand[1] - socket[1];
  const lift = 1 - ease(dy, -frame.arm * 1.5, frame.arm * 1.1);
  const [forward, down] = lead(id, action, t, far);
  const reach = Math.tanh((dx - side * 4) / 11);
  const shoulder: Vec = [
    socket[0] + forward + .40 * frame.arm * reach,
    socket[1] + down - .54 * frame.arm * lift + .9 * ease(dy, 10, 15),
  ];
  const x = hand[0] - shoulder[0], y = hand[1] - shoulder[1];
  // Full extension can pull the shoulder the last pixel or two. Never stretch
  // the forearm to get the glove to the cap or to the bowstring.
  const span = Math.hypot(x, y), max = 1.99 * frame.arm;
  const ratio = span > max ? max / span : 1;
  const pivot: Vec = [hand[0] - x * ratio, hand[1] - y * ratio];
  const ux = x * ratio, uy = y * ratio;
  // Project a low, outward elbow onto the plane through the arm midpoint.
  // Blend towards the pole when the glove passes the joint to avoid flips.
  const pulling = id === 'cael' && action === 'attack' && !far
    ? ease(t, .28, .49) - ease(t, .63, .78) : 0;
  const poleX = side * (.77 + .22 * pulling), poleY = .62 - .74 * pulling;
  const d2 = ux * ux + uy * uy;
  const along = (poleX * ux + poleY * uy) / (d2 + 7);
  const bend = Math.sqrt(Math.max(0, frame.arm ** 2 - d2 / 4));
  const ex = bend * (poleX - along * ux), ey = bend * (poleY - along * uy);
  // Limit the projected bend when the glove is almost touching the shoulder.
  const excess = Math.abs(ex * ux + ey * uy);
  // At this limit both projected segments still fit within one arm length.
  const scale = bend * bend / (bend * bend + excess);
  const elbow: Vec = [pivot[0] + ux / 2 + scale * ex, pivot[1] + uy / 2 + scale * ey];
  const roll = -32 * (elbow[0] - pivot[0]) / frame.arm + side * (11 - 18 * lift);
  return { pivot, elbow, roll };
}
