// Actors and effects shared by the hunt, the lists and the castle.
import { bareheaded, FALL_SIZE, fallFrame, KNIGHTS, SIZES, type HouseId, type KnightId, type State } from '../../../art/knights';
import { FrameCache } from '../canvas';

export type Ctx = CanvasRenderingContext2D;
export const frames = new FrameCache(168);
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (p: number) => { const t = clamp(p); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, p: number) => Math.round(a + (b - a) * p);

export function stamp(c: Ctx, img: HTMLCanvasElement, pin: { x: number; y: number }, x: number, y: number, scale: number, flip = false): void {
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(flip ? -1 : 1, 1);
  c.drawImage(img, -Math.round(pin.x * scale), -Math.round(pin.y * scale), Math.round(img.width * scale), Math.round(img.height * scale));
  c.restore();
}
export function box(c: Ctx, ink: string, x: number, y: number, w: number, h: number): void {
  c.fillStyle = ink; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function shade(c: Ctx, x: number, y: number, w: number): void {
  box(c, '#2b182c55', x - w, y - 1, w * 2, 3);
  box(c, '#2b182c45', x - w + 3, y, w * 2 - 6, 3);
}

export function actor(c: Ctx, id: KnightId, house: HouseId, x: number, y: number, scale: number, state: State, frame: number, flip = false, net = false): void {
  const knight = KNIGHTS[id];
  const who = net ? { ...knight, look: { ...knight.look, weapon: 'net' as const } } : knight;
  const figure = frames.knight({ knight: who, house, mode: 'foot', state, frame: Math.floor(frame), running: state === 'walk' });
  stamp(c, figure, SIZES.foot, x, y, scale, flip);
}
export function tumble(c: Ctx, id: KnightId, house: HouseId, x: number, ground: number, scale: number, phase: number, flip: boolean, loseHat = false): void {
  const t = clamp(phase), f = Math.min(9, Math.floor(10 * t));
  const arc = t < .5 ? 4 * (2 * t) * (1 - 2 * t) * 18 : Math.max(0, Math.sin((t - .5) * 5 * Math.PI)) * 3;
  const art = frames.get(`tumble-${id}-${house}-${f}-${loseHat}`, () => fallFrame(loseHat ? bareheaded(id) : id, house, f));
  stamp(c, art, FALL_SIZE, x, ground - scale * (10 + arc), scale, flip);
}
export function sparks(c: Ctx, x: number, y: number, t: number, colour = '#ffedac'): void {
  if (t <= 0 || t >= 1) return;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6, r = (i % 2 ? 18 : 30) * t;
    box(c, i % 3 ? colour : '#ffffff', x + r * Math.cos(angle), y + r * Math.sin(angle) + 12 * t * t, t < .6 ? 3 : 1, 2);
  }
}
export function marker(c: Ctx, x: number, y: number, colour: string): void {
  for (let i = 0; i < 5; i++) {
    box(c, '#191a2c', x - 5 + i, y + i, 11 - i * 2, 3);
  }
  for (let i = 0; i < 5; i++) {
    box(c, colour, x - 4 + i, y + 1 + i, 9 - i * 2, 1);
  }
}
