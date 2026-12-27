// Sample the approved study on the game's clocks. Contact is always slash frame
// four. A weapon or a result never changes the number of frames in a contest.
import type { State } from '../clips';
import type { Pose } from '../pose';
import type { KnightId, Look } from '../roster';
import { animate as pip } from './pip';
import { animate as bram } from './bram';
import { animate as cael } from './cael';

const styles = { pip, bram, cael };
const strike = { pip: [0, 0.16, 0.31, 0.4, 0.44, 0.51, 0.73, 0.9], bram: [0, 0.14, 0.34, 0.45, 0.5, 0.56, 0.79, 0.94] };

export function fieldMotion(look: Look, state: State, f: number, p: Pose, running = false) {
  if (state !== 'idle' && state !== 'walk' && state !== 'slash') return;
  const action = state === 'slash' ? 'attack' : state === 'walk' && running ? 'run' : state;
  const style = look.fur && look.weapon === 'axe' ? 'bram' : look.head === 'cap' ? 'pip' : look.quiver ? 'cael' : 'standard';
  const t = state === 'slash' && (style === 'bram' || style === 'pip') ? strike[style][f] : f / 8;
  p.motion = { style, action, t };
  if (style === 'standard') {
    if (action === 'run') {
      p.lean += look.build === 'heavy' ? 8 : 12;
      p.sway -= 1.5;
      p.nod -= 5;
      p.hip = [0, 2 * p.hip[1]];
      p.nearFoot = { ...p.nearFoot, y: p.nearFoot.y * 1.5 };
      p.farFoot = { ...p.farFoot, y: p.farFoot.y * 1.5 };
    }
    return;
  }
  // Carry the bow low. The live draw and release belong to archer.ts.
  if (style === 'cael') {
    if (state === 'slash') {
      delete p.motion;
      return;
    }
    cael(action, t, p);
    p.held = 'bow';
    return;
  }
  styles[style](action, t, p);
}

const preparation = [0, 0.12, 0.24, 0.32, 0.4, 0.52, 0.65, 0.8];
const celebration = [0, 0.08, 0.14, 0.19, 0.24, 0.38, 0.55, 0.85];
const loss = [0, 0.1, 0.2, 0.27, 0.37, 0.5, 0.63, 0.78];

export function signatureMotion(name: KnightId, moment: 'prepare' | 'victory' | 'defeat', f: number, pose: Pose, mounted: boolean) {
  if (mounted && (moment !== 'prepare' || name === 'cael')) return false;
  if (name !== 'pip' && name !== 'bram' && name !== 'cael') return false;
  const action = mounted ? 'mounted' : moment === 'prepare' ? 'idle' : moment;
  const times =
    moment === 'victory' ? celebration : moment === 'defeat' ? loss : name === 'bram' ? [0, 0.2, 0.42, 0.52, 0.63, 0.73, 0.81, 0.95] : preparation;
  const t = times[f];
  pose.motion = { style: name, action, t };
  styles[name](action, t, pose);
  pose.held = 'none';
  pose.blink = f === 1;
  return true;
}
