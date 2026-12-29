// src/knights/chariots/screen/still.ts — one chariot standing still, for a page that wants a picture of it: horses, cart, whoever is in it
// and whatever they are holding. The race draws its own (scene.ts), out of the same pieces.
import { CART_SIZE, cartArt, CREW_SIZE, crewFrame, facing, horseSize, horseView, pullingFrame, railOf, wheelArt } from '../../../art/knights/chariots';
import { toCanvas } from '../../joust/canvas';
import { near, type Spot } from './oval';
import { coatsOf, lookOf, type Rig } from './scene';

export const STILL = { w: 212, h: 150 } as const;
/** Facing down the home straight. */
const HERE: Spot = { u: 0, v: 0, th: 0 }, [ZX, ZY] = near(HERE, 0, 0, 0), AT = { x: 64, y: 98 } as const;

export function chariotStill(rig: Rig): HTMLCanvasElement {
  const out = document.createElement('canvas'), g = out.getContext('2d')!, look = lookOf(rig), q = facing(HERE.th), { weapon } = rig.build;
  out.width = STILL.w; out.height = STILL.h; g.imageSmoothingEnabled = false;
  const at = (f: number, n: number, z: number): [number, number] => { const [x, y] = near(HERE, f, n, z); return [Math.round(x - ZX + AT.x), Math.round(y - ZY + AT.y)]; };
  const put = (from: Parameters<typeof toCanvas>[0], [x, y]: [number, number], ox: number, oy: number): void => { g.drawImage(toCanvas(from), x - ox, y - oy); };
  g.fillStyle = 'rgba(48,30,24,.26)'; for (const [f, r] of [[-2, 22], [48, 24]] as const) { const [x, y] = at(f, 0, 0); g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, 7); g.fill(); }
  const base = at(0, 0, 0), { back, front } = cartArt(look, q), { x: ox, y: oy } = CART_SIZE, { view } = horseView(HERE.th), size = horseSize(view), [far, close] = coatsOf(rig);
  put(pullingFrame(far, view, 'idle', 0), at(50, -10, 0), size.x, size.y);
  put(wheelArt(look, q, 0, 0), base, ox, oy); put(back, base, ox, oy);
  put(crewFrame(rig.driver, rig.house, { act: 'drive', frame: 0, holds: null }), at(5, -4, 7), CREW_SIZE.x, CREW_SIZE.y);
  put(crewFrame(rig.behind, rig.house, { act: 'ready', frame: 0, holds: weapon ? { kind: weapon.kind, step: weapon.step ?? 0 } : null }), at(-7, 5, 7), CREW_SIZE.x, CREW_SIZE.y);
  put(front, base, ox, oy); put(wheelArt(look, q, 1, 0), base, ox, oy);
  put(pullingFrame(close, view, 'idle', 3), at(50, 10, 0), size.x, size.y);
  g.strokeStyle = '#3a2219'; g.lineWidth = 1;
  for (const n of [-10, 10]) { const a = at(15, n * 0.4, railOf(look.cart.kind) + 8), z = at(66, n, 40); g.beginPath(); g.moveTo(...a); g.quadraticCurveTo((a[0] + z[0]) / 2, (a[1] + z[1]) / 2 + 5, ...z); g.stroke(); }
  return out;
}
