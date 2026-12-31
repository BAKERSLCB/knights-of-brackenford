import type { Card } from '../trial';
import { canBlock, way, type Dash, type Pen, type Side } from './rules';

const side = (n: Side) => n === 1 ? 'right' : 'left';
const told = (d: Dash) => d.straw ? 'Straw hides her ears.' : d.flick ? 'Ears flick!' : 'Ears still.';
const hint = 'A flick means she turns.';
export const names = { pip: 'You', bram: 'Bram' };

export function card(s: Pen): Card {
  const { turn, winner, dashes, first } = s, dive = turn > 0;
  if (winner) {
    const last = dashes[turn - 1], out = winner === 'pig', won = winner === 'pip';
    const title = out ? 'The pig wins!' : won ? 'You caught her!' : 'Bram caught her!';
    const where = (last.flick ? 'She turned ' : 'She went ') + side(way(last)) + '. ';
    const reason = out ? (way(last) === 1 ? 'Two muddy knights. One missing pie.' : 'Two knights in the mud.') : s.both ? (won ? 'You got' : 'Bram got') + ' there first.' :
      won ? 'Bram caught a bootful of mud.' : 'Pip has mud in both ears.';
    return {
      status: [won ? 'Pip · One pig' : 'Pip · Mud', winner === 'bram' ? 'Bram · One pig' : 'Bram · Mud'],
      prompt: '', calls: [], result: { title, detail: where + reason, won },
    };
  }
  const d = dashes[turn];
  const status: Card['status'] = !dive ? ['You · Pip', 'Bram'] :
    [first === 'pip' ? 'You dive first' : 'You dive second', 'Bram goes ' + side(d.bram)];
  const action = dive ? 'Dive ' : 'Cut ';
  const calls = [{ label: action + 'left', hint: 'By the hay' }, { label: action + 'right', hint: 'By the pies' }];
  if (canBlock(s)) calls.push({ label: 'Block Bram', hint: 'Last run · You first' });
  const beat = !dive ? 'Cut her off for first dive. ' + hint : d.straw ? 'Block Bram for a clear look, or chance a dive.' :
    (turn === 2 ? 'Last chance! ' : first === 'pip' ? 'Cornered! ' : 'Bram is closer. ') + hint;
  return { status, beat, prompt: 'Snout ' + side(d.nose) + '. ' + told(d), calls };
}
