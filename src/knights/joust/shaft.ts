// Keep the colours, head and pennon on the three pieces of a broken lance.
import { Brush } from '../../art/knights/brush';
import { drawPennon } from '../../art/knights/gear';
import { bounce, clamp, hop, lerp } from '../../art/knights/looseKit';
import { CREAM, GOLD, livery } from '../../art/knights/palette';
import { SIDES } from '../../match/joust';
import { LANE } from './backdrop';
import { toCanvas } from './canvas';
import type { Contacts } from './impact';
import { mountedPose } from './mounted';
import { facing, riderAt, type Script } from './script';
import type { Cast } from './view';

export function shaftPieces(script: Script, cast: Cast, hits: Contacts) {
  const pieces: ((ctx: CanvasRenderingContext2D, ox: number, oy: number, ms: number) => void)[] = [];
  for (const side of SIDES) {
    const hit = hits[side];
    if (!hit || hit.outcome === 'glance') continue;
    const dir = facing(side), colour = livery(cast.houses[side]);
    const r = riderAt(script, side, script.contact);
    const { anchors: { hand }, pose } = mountedPose(cast, side, r, 0, script.pass, hit.tip);
    const dx = hit.tip[0] - hand[0], dy = hit.tip[1] - hand[1];
    const length = Math.hypot(dx, dy);
    for (let i = 0; i < 3; i++) {
      const tip = i === 2, len = Math.round(length * [.24, .20, .27][i]!);
      const t = [.40, .625, .864][i]!;
      const x0 = hit.x - dir * dx * (1 - t), y0 = hit.y - dy * (1 - t);
      const span = 445 + i * 76 + dir * 43;
      const floor = LANE[side] - 1 - i * 2;
      const b = new Brush(72, 72, 36, 36);
      for (let j = 0; j < len; j += 6) {
        const from = j - len / 2, to = Math.min(j + 6, len) - len / 2;
        b.limb((j / 6 + i) % 2 ? CREAM : colour.cloth, [from, 0], [to, 0], 2 - i * .38);
      }
      if (tip) b.poly(GOLD, 3, len / 2 - 3, -2, len / 2 + 2, 0, len / 2 - 3, 2);
      b.stamp();
      if (tip) drawPennon(b, colour, len / 2 - 5, 0, 0);
      const art = toCanvas(b.out);
      pieces.push((ctx, ox, oy, ms) => {
        const p = clamp(ms / span);
        const x = x0 + dir * (i === 1 ? -58 : 43 + 40 * i) * (1 - (1 - p) ** 1.5);
        const y = lerp(y0, floor, p) - hop(p, [38, 74, 57][i]!) - bounce(ms - span, 128, 84, 12);
        ctx.save();
        ctx.translate(ox + Math.round(x), oy + Math.round(y));
        ctx.scale(dir, 1);
        ctx.rotate(lerp(pose.aim, [360, -540, 180][i]!, p) * Math.PI / 180);
        ctx.drawImage(art, -36, -36);
        ctx.restore();
      });
    }
  }
  return (ctx: CanvasRenderingContext2D, ox: number, oy: number, ms: number) => {
    if (ms > 0) for (const draw of pieces) draw(ctx, ox, oy, ms);
  };
}
