// Pip leads with his chin. His cap, hands and tunic take a beat to catch up.
import type { Foot, Pose } from '../pose';

const wave = (t: number) => Math.sin(t * Math.PI * 2);
function ease(t: number, start: number, end: number) {
  const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}
function beat(t: number, start: number, peak: number, release: number, end: number) {
  return ease(t, start, peak) - ease(t, release, end);
}
function jump(t: number, start: number, end: number) {
  const f = (t - start) / (end - start);
  return Math.max(0, 4 * f * (1 - f));
}

// The planted sole travels at constant speed. A run has a short flight
// between toe-off and the other heel touching down.
function step(t: number, run: boolean): Foot {
  const stance = run ? 0.37 : 0.5;
  const span = run ? 8 : 6;
  if (t < stance) {
    const f = t / stance;
    return { x: span * (1 - 2 * f), y: 0, toe: -10 * (1 - ease(f, 0, 0.24)) + 25 * ease(f, 0.68, 1) };
  }
  const f = (t - stance) / (1 - stance);
  return {
    x: span * (2 * ease(f, 0.08, 0.94) - 1) - (run ? 3 : 1) * wave(f),
    y: -(run ? 7 : 4.5) * Math.sin(Math.PI * f),
    toe: 25 + 13 * wave(f) - 35 * ease(f, 0.32, 0.8),
  };
}

function travel(p: Pose, t: number, run: boolean) {
  const pump = wave(t + 0.21),
    bob = wave(2 * t),
    lift = wave(2 * t - 0.15);
  p.nearFoot = step(t, run);
  p.farFoot = step((t + 0.5) % 1, run);
  p.hip = [0.5 * wave(t), (run ? 2.2 : 1.25) * bob];
  p.lean = (run ? 15 : 4) + 2 * lift;
  p.head = [run ? 0.5 : 0, 0.55 * lift];
  p.nod = (run ? -7 : -3) + 3 * lift;
  p.far = [5 + 5 * pump, 5 - 2 * pump];
  // A proud shoulder carry becomes a low trailing blade at a sprint.
  p.near = run ? [-5 - 5 * pump, 5 - 2 * pump] : [2 - 3 * pump, 6 + lift];
  p.behind = !run;
  p.aim = run ? -175 + 7 * wave(t + 0.08) : -134 + 8 * wave(2 * t - 0.19);
  p.sway = (run ? -1.65 : -0.65) + 0.6 * wave(2 * t - 0.22);
}

function strike(p: Pose, t: number) {
  // Plant the back boot, draw the blade up and pause on one foot.
  const load = beat(t, 0.07, 0.26, 0.32, 0.43);
  const stepOut = beat(t, 0.28, 0.43, 0.64, 0.83);
  const drive = beat(t, 0.33, 0.44, 0.52, 0.8);
  const cut = beat(t, 0.35, 0.44, 0.63, 0.84);
  const follow = beat(t, 0.44, 0.51, 0.54, 0.7);
  const recoil = beat(t, 0.69, 0.8, 0.8, 0.95);
  p.hip = [-3 * load + 6 * drive, 1.5 * load - 1.5 * jump(t, 0.31, 0.43) + 2 * follow - recoil];
  p.nearFoot = { x: -6, y: 0, toe: 27 * drive };
  p.farFoot = { x: 6 + 7 * stepOut, y: -4 * jump(t, 0.21, 0.43) - 3 * jump(t, 0.64, 0.83), toe: -18 * load + 14 * recoil };
  p.lean = 4 - 17 * load + 14 * drive + 5 * follow - 6 * recoil;
  p.nod = -3 + 7 * load - 6 * drive + 8 * follow;
  p.head = [load - drive, 0.8 * follow];
  p.near = [-6 - 3 * load + 19 * cut - 2 * follow, 6 - 13 * load - 6 * jump(t, 0.32, 0.44) - 6 * cut + 4 * follow];
  p.far = [7 + 3 * load - 11 * drive, 4 - 4 * load + 3 * drive];
  p.aim = -163 + 18 * load + 160 * cut + 17 * follow;
  p.behind = p.aim < -13;
  p.shout = t >= 0.35 && t < 0.57;
  p.sway = 0.8 * load - 2 * drive + beat(t, 0.56, 0.7, 0.72, 0.93);
}

export function animate(action: string, t: number, p: Pose): void {
  const breath = wave(t * 2),
    drift = wave(t - 0.12);
  p.blink = false;
  p.shout = false;
  p.sink = 0;
  if (action === 'walk' || action === 'run') return travel(p, t, action === 'run');
  if (action === 'attack') return strike(p, t);
  if (action === 'mounted') {
    // Rise in the stirrups for a better look, then bob back into the saddle.
    const peek = beat(t, 0.16, 0.33, 0.48, 0.63);
    const bump = beat(t, 0.54, 0.64, 0.65, 0.76);
    p.hip = [0.6 * drift, -3 * peek + bump];
    p.lean = 3 + 7 * peek - 4 * bump + 2 * breath;
    p.head = [peek, 0.6 * wave(2 * t - 0.1)];
    p.nod = -3 - 6 * peek + 8 * bump;
    p.held = 'weapon';
    p.near = [-8 - peek, 5 + breath + peek];
    p.far = [8, 6 + 3 * peek];
    p.aim = -134 + 4 * drift + 6 * beat(t, 0.22, 0.4, 0.5, 0.7);
    p.sway = -1 + 0.8 * drift;
    p.blink = t >= 0.64 && t < 0.68;
    return;
  }

  p.held = 'none';
  p.hip = [drift, 0];
  p.sink = 0.65 * breath;
  p.sway = 0.75 * drift;
  if (action === 'victory') {
    const dip = beat(t, 0, 0.085, 0.09, 0.14);
    const air = jump(t, 0.14, 0.345);
    const land = beat(t, 0.344, 0.39, 0.395, 0.47);
    const arms = beat(t, 0.09, 0.2, 0.31, 0.45);
    const cheer = beat(t, 0.45, 0.56, 0.71, 0.93);
    p.hip = [0, 3 * (dip + land) - 10 * air - cheer];
    p.nearFoot = { x: -5 - 4 * air, y: -13 * air, toe: 31 * air };
    p.farFoot = { x: 6 + 3 * air, y: -10 * air, toe: -13 * air };
    p.lean = 10 * dip - 9 * air + 9 * land - 5 * cheer;
    p.head = [0, dip + land];
    p.nod = 5 * dip - 5 * air + 7 * land - 4 * cheer;
    p.near = [-5 - 7 * arms - 5 * cheer, 9 - 17 * arms - (14 + 2 * wave(7 * t)) * cheer];
    p.far = [5 + 7 * arms + 2 * cheer, 9 - 14 * arms - 5 * cheer];
    p.sway += 1.3 * arms - 1.2 * land;
    p.shout = arms > 0.5 || cheer > 0.5;
  } else if (action === 'defeat') {
    const slump = beat(t, 0.03, 0.24, 0.69, 0.98);
    const wipe = beat(t, 0.22, 0.34, 0.55, 0.72);
    const rub = wipe * wave(6 * t);
    p.lean = 12 * slump;
    p.sink += 1.4 * slump + 0.45 * rub;
    p.nod = 12 * slump - 6 * wipe + 2 * rub;
    p.head = [-slump, slump];
    p.near = [-5 + 5 * wipe + 2 * rub, 9 - 18 * wipe - rub];
    p.far = [5 - 3 * slump, 9 + 2 * slump];
  } else {
    // The brim slips. Tug it down, give it a second tap and stand tall.
    const reach = beat(t, 0.2, 0.34, 0.54, 0.72);
    const tug = beat(t, 0.33, 0.39, 0.4, 0.46) + 0.7 * beat(t, 0.46, 0.5, 0.51, 0.57);
    const pride = beat(t, 0.55, 0.69, 0.76, 0.98);
    p.lean = 2 + 3 * reach - 6 * pride;
    p.head = [-reach, 2 * reach + tug];
    p.nod = 2 * breath + 7 * tug - 5 * pride;
    p.near = [-5 - 5 * jump(t, 0.2, 0.34) - 4 * jump(t, 0.54, 0.72), 9 - 25 * reach + 2 * tug];
    p.far = [5 + 4 * reach, 9 - 4 * reach];
    p.blink = t >= 0.38 && t < 0.42;
  }
}
