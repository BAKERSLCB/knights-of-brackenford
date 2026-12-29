// Bram Oxley. The axe rests across the near shoulder. His free arm balances
// the weight until he throws his whole chest into the chop.
import type { Foot, Pose } from '../pose';

const tau = 2 * Math.PI;
function ease(t: number, start: number, end: number): number {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

function pulse(t: number, start: number, peak: number, end: number): number {
  return ease(t, start, peak) - ease(t, peak, end);
}

function shoulderRoll(p: Pose, t: number, mounted: boolean): void {
  const breath = Math.sin(tau * t);
  const shrug = pulse(t, 0.44, 0.56, 0.72);
  const roll = pulse(t, 0.53, 0.67, 0.83);
  const settle = pulse(t, 0.65, 0.78, 0.95);
  p.hip = mounted ? [0, 0] : [-breath - shrug, 0.6 * breath + shrug];
  p.sink = breath - 2 * roll + settle;
  p.lean = (mounted ? 6 : 3) + 2 * breath + 6 * shrug - 9 * roll + 4 * settle;
  p.head = [roll, 0.6 * breath + 1.5 * shrug];
  p.nod = 3 * breath + 10 * shrug - (mounted ? 12 : 6) * settle;
  p.near = [-1 - 4 * roll, 6 - 4 * shrug - 2 * roll + settle];
  p.aim = -145 + 2 * breath - 10 * shrug + 14 * roll - 6 * settle;
  p.far = mounted ? [9 - 4 * roll, 8 - 2 * shrug] : [7 + 4 * roll, 10 - 6 * roll - 2 * settle];
  p.sway = Math.sin(tau * (t - 0.1)) + 1.5 * roll - settle;
  p.blink = t > 0.505 && t < 0.54;
}

// Keep each planted boot in step with the ground. The run has a short
// flight phase before the next heel comes down.
function boot(phase: number, offset: number, run: boolean): Foot {
  const travel = run ? 40 : 24;
  const stance = run ? 0.39 : 0.53;
  const half = (travel * stance) / 2;
  if (phase < stance) {
    const u = phase / stance;
    return { x: offset + half - travel * phase, y: 0, toe: -10 * (1 - ease(u, 0, 0.15)) + 23 * ease(u, 0.72, 1) };
  }
  const swing = (phase - stance) / (1 - stance);
  return {
    x: offset - half + 2 * half * ease(swing, 0.09, 0.94),
    y: -(run ? 9 : 5) * Math.sin(Math.PI * swing),
    toe: 23 + 17 * pulse(swing, 0, 0.24, 0.56) - 33 * ease(swing, 0.4, 0.89),
  };
}

function stride(p: Pose, t: number, run: boolean): void {
  const step = (2 * t) % 1;
  const weight = pulse(step, 0, 0.23, 0.65);
  const lift = pulse(step, 0.35, 0.82, 1);
  const lag = Math.sin(tau * (step - 0.14));
  const swing = Math.cos(tau * (t - 0.055));
  p.nearFoot = boot(t, -3, run);
  p.farFoot = boot((t + 0.5) % 1, 3, run);
  p.hip = [-swing, run ? 2.8 * weight - 2.6 * lift : 1.8 * weight - lift];
  p.lean = (run ? 15 : 6) + 3 * weight + 2 * swing;
  p.sink = 0.7 * weight;
  p.nod = (run ? -6 : -2) + 4 * lag;
  p.head = [run ? 1 : 0, 0.7 * lag];
  p.far = run ? [2 + 11 * swing, 7 - 5 * swing] : [5 + 7 * swing, 10 - 3 * swing];
  p.near = [-1 - 2 * swing, 6 + 1.5 * lag];
  p.aim = (run ? -156 : -145) - (run ? 8 : 5) * lag + 3 * swing;
  p.sway = (run ? -2.6 : -1.2) + lag;
}

function chop(p: Pose, t: number): void {
  const brace = pulse(t, 0.02, 0.13, 0.28);
  const wind = ease(t, 0.11, 0.32) - ease(t, 0.39, 0.49);
  const plant = ease(t, 0.29, 0.465) - ease(t, 0.76, 0.94);
  const hit = ease(t, 0.394, 0.5) - ease(t, 0.66, 0.9);
  const kick = pulse(t, 0.5, 0.54, 0.615);
  const drag = pulse(t, 0.5, 0.57, 0.75);
  const recover = pulse(t, 0.71, 0.86, 0.995);

  // Load the back leg. Stamp the front boot down just ahead of the axe.
  p.farFoot = {
    x: 9 + 6 * plant,
    y: -6 * pulse(t, 0.16, 0.34, 0.465) - 3 * pulse(t, 0.76, 0.865, 0.94),
    toe: -18 * pulse(t, 0.16, 0.34, 0.465) + 14 * recover,
  };
  p.nearFoot = { x: -9, y: 0, toe: 24 * hit };
  p.hip = [-4 * wind + 5 * hit - recover, 2 * brace + wind + 2 * hit + drag];
  p.sink = brace - 2 * wind + drag - recover;
  p.lean = 3 + 7 * brace - 15 * wind + 18 * hit + 4 * drag - 6 * recover;
  p.nod = 6 * brace + 8 * wind - 6 * hit + 10 * drag - 5 * recover;
  p.head = [wind - 4.5 * hit, brace + drag];
  p.far = [7 + 6 * wind - 11 * hit, 10 - 8 * wind - 2 * hit];
  p.sway = wind - 3 * hit + 3 * drag + recover;

  // The haft trails the wrist. Carry it behind the horns on the way back.
  const swing = ease(t, 0.39, 0.5) - ease(t, 0.68, 0.89);
  const across = pulse(t, 0.39, 0.444, 0.5) + pulse(t, 0.68, 0.805, 0.89);
  p.near = [-1 - 7 * wind + 17.5 * hit - 3 * recover, 6 - 15 * wind - 3 * hit - 10 * across - 2 * recover];
  p.aim = -145 - 9 * brace + 18 * wind + 167 * swing - 10 * kick + 5 * recover;
  p.behind = t < 0.49 || t > 0.68;
  p.shout = t >= 0.395 && t < 0.62;
  p.blink = t > 0.65 && t < 0.69;
}

function result(p: Pose, t: number, won: boolean): void {
  p.held = 'none';
  const load = pulse(t, 0.01, 0.1, 0.19);
  const open = ease(t, 0.1, 0.21) - ease(t, 0.67, 0.94);
  const after = pulse(t, 0.67, 0.855, 1);
  p.blink = t > 0.077 && t < 0.114;
  if (won) {
    // Punch both fists up, take a breath, then punch higher with the second roar.
    const pump = pulse(t, 0.26, 0.365, 0.455);
    const roar = pulse(t, 0.365, 0.47, 0.635);
    p.hip = [0, 3 * load - open + 2 * pump + after];
    p.lean = 3 + 11 * load - 13 * open + 9 * pump - 4 * roar + 5 * after;
    p.sink = load - open + pump;
    p.nod = 9 * load - 11 * open + 10 * pump - 5 * roar;
    p.near = [-7 - 6 * open + 2 * load, 10 - 19 * open + 7 * pump - 3 * roar];
    p.far = [7 + 6 * open - 2 * load, 10 - 21 * open + 10 * pump - roar];
    p.shout = open > 0.7 && pump < 0.7;
    p.sway = open - 2 * pump + roar - after;
  } else {
    // Arms out in protest, two shakes of the horns, then let the weight drop.
    const shake = Math.sin(tau * (t - 0.23) * 5) * pulse(t, 0.23, 0.416, 0.62);
    const slump = pulse(t, 0.57, 0.765, 1);
    p.hip = [-2 * open, load + 2 * slump];
    p.lean = 3 + 7 * load - 10 * open + 16 * slump;
    p.sink = load - open + 2 * slump;
    p.head = [2 * shake, slump];
    p.nod = 6 * load - 9 * open + 7 * shake + 12 * slump;
    p.near = [-7 - 9 * open + 5 * slump, 10 - 10 * open + 2 * shake + 4 * slump];
    p.far = [7 + 9 * open - 5 * slump, 10 - 11 * open - 2 * shake + 4 * slump];
    p.sway = open - 2 * after;
  }
}

export function animate(action: string, t: number, p: Pose): void {
  p.held = 'weapon';
  p.behind = true;
  p.nearFoot = { x: -9, y: 0, toe: 0 };
  p.farFoot = { x: 9, y: 0, toe: 0 };
  switch (action) {
    case 'walk':
    case 'run':
      return stride(p, t, action === 'run');
    case 'attack':
      return chop(p, t);
    case 'victory':
    case 'defeat':
      return result(p, t, action === 'victory');
    default:
      return shoulderRoll(p, t, action === 'mounted');
  }
}
