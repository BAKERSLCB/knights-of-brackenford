// Two chairs at the same long table seen at the year's supper. A still, even with motion switched on.
import { KNIGHTS, type HouseId, type KnightId } from '../../../art/knights';
import { unarmedFrame } from '../../../art/knights/gesture';
import { BARN, barnArt, supperArt } from '../../../art/knights/longTable';
import { poseAt } from '../../../art/knights/pose';
import { withReaction } from '../../../art/knights/reaction';
import { toCanvas } from '../../../knights/joust/canvas';
import { h } from '../controls';
import { ownerOf, type Stay } from './ransom';
import { COLOURS, FOUR } from './tuning';
import { nameOf } from './words';

export function table(g: Stay): HTMLCanvasElement {
  const host = g.receipt ? g.home : g.keeper, friend = FOUR[host][g.receipt ? 1 : 0];
  const guest = ownerOf(g, g.captain) ?? COLOURS[g.home];
  const colours = Array<HouseId>(8).fill(COLOURS[host]);
  colours[4] = guest;
  const canvas = h('canvas', { attrs: { role: 'img', 'aria-label': `${nameOf(friend)} and ${nameOf(g.captain)} at supper` } });
  const { seat, board, w } = BARN;
  canvas.width = 2 * seat + 16; canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.translate((canvas.width - w) / 2, -14);
  ctx.drawImage(toCanvas(barnArt(colours)), 0, 0);
  function sit(id: KnightId, i: number): void {
    const cheer = !!g.receipt && (i === 4 || g.thanks);
    const who = cheer ? withReaction(KNIGHTS[id], 'victory') : KNIGHTS[id];
    const pose = poseAt(cheer ? 'cheer' : 'idle', cheer ? 3 : 0, false);
    if (!cheer) {
      pose.near = [i === 4 ? 4 : -4, 6]; pose.far = [i === 4 ? -4 : 6, 6];
      if (g.reply) pose.nod = 3;
    }
    ctx.save(); ctx.translate((i + .5) * seat, board + 18);
    if (i === 4) ctx.scale(-1, 1);
    ctx.drawImage(toCanvas(unarmedFrame(who, colours[i]!, 'foot', pose)), -52, -97); ctx.restore();
  }
  sit(friend, 3); sit(g.captain, 4);
  ctx.drawImage(toCanvas(supperArt(colours)), 0, 0);
  for (const x of [w / 2 - seat, w / 2 + seat]) {
    ctx.fillStyle = '#ffd15024'; ctx.fillRect(x - 5, 74, 11, 13);
    ctx.fillStyle = '#ff9822'; ctx.fillRect(x - 1, 78, 3, 5);
    ctx.fillStyle = '#fffac7'; ctx.fillRect(x, 79, 1, 3);
  }
  return canvas;
}
