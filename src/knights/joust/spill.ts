// The side view's unhorsing. Everything starts in the saddle's own frame,
// facing right. Mirror the entire throw once, including the loose equipment.
import { dressed } from '../../art/knights/arms';
import { kit, torsoAt, type MountedAnchors, type Seat } from '../../art/knights/body';
import { Brush, type Vec } from '../../art/knights/brush';
import { drawLance, drawPennon, drawShield, drawStump, LANCE, lanceReach } from '../../art/knights/gear';
import { bareheaded, HELMET_SIZE, helmetFrame, helmetTurn } from '../../art/knights/helmet';
import { duck } from '../../art/knights/iso/fieldProps';
import { bounce, clamp, ease, hop, lerp } from '../../art/knights/looseKit';
import type { Pose } from '../../art/knights/pose';
import { LAND, LIFT, OFF, SPILL_CENTRE, unseat } from '../../art/knights/unseat';
import type { Side } from '../../match/joust';
import { FrameCache } from './canvas';
import { facing } from './script';
import type { Cast } from './view';

export { LAND, LIFT, OFF };
export const BOUNCE = 780, CLANG = 1040;
const wave = (x: number) => Math.sin(x * Math.PI * 2);
const { round } = Math;
type Context = CanvasRenderingContext2D;
interface Release { pose: Pose; seat: Seat; anchors: MountedAnchors }

function shadow(ctx: Context, x: number, y: number, width: number) {
  ctx.fillStyle = '#33193648';
  ctx.fillRect(round(x) - width, y - 2, width * 2, 5);
  ctx.fillRect(round(x) - width + 4, y - 3, width * 2 - 8, 7);
}

// A light cap or a crown finishes above its owner's eyes. Seat the brim
// on the duck's head. Deep visors can cover the beak without a shift.
function fitBrim(art: ReturnType<typeof helmetFrame>) {
  const { x, y } = HELMET_SIZE;
  for (let row = art.h - 1; row >= 0; row--) {
    if (art.data[4 * (row * art.w + x + 2) + 3]) return Math.max(-2, y - row + 3);
  }
  return 0;
}

function mallard(ctx: Context, cache: FrameCache, x: number, y: number, ground: number) {
  shadow(ctx, x, ground, 13);
  for (const foot of [-1, 1]) {
    const dx = round(x + foot * 4 * wave(x / 17));
    const dy = round(ground - Math.max(0, foot * Math.cos(x / 17 * Math.PI * 2)) * 3);
    ctx.fillStyle = '#6d3122';
    ctx.fillRect(dx - 1, round(y) - 6, 3, dy - round(y) + 7);
    ctx.fillRect(dx - 1, dy - 1, 7, 3);
    ctx.fillStyle = '#ffb733';
    ctx.fillRect(dx, dy, 5, 1);
  }
  const beat = Math.floor(Math.abs(x) / 9) % 2 ? 1 : 0;
  ctx.drawImage(cache.get('duck' + beat, () => duck(beat).buf), round(x) - 18, round(y) - 22, 36, 30);
}

export function createSpill(cast: Cast, side: Side, origin: Vec, release: Release) {
  const dir = facing(side), knight = cast.figures[side], house = cast.houses[side], { look } = knight;
  const k = kit(knight, dressed(house, look.pattern), true), { pose, seat, anchors } = release;
  const { hip, lean } = torsoAt(k.f, pose, seat);
  const world = (x: number, y: number): Vec => [origin[0] + x * dir, origin[1] + y];
  const ground = side === 'left' ? 8 : -9;
  const landing = world(-108, ground);
  const hasHelmet = bareheaded(knight) !== knight;
  const cache = new FrameCache(24);

  function belt(t: number) {
    const p = clamp((t - LIFT) / (LAND - LIFT)), ms = t - LAND;
    const x = lerp(hip[0], -108, p) - 20 * (1 - (1 - clamp(ms / 215)) ** 2);
    const y = lerp(hip[1], ground - 12, p) - hop(p, 111 + 20 * p * p) - bounce(ms, 110, 90, 15);
    return { x, y };
  }

  // The helmet leaves the drawn head, then turns independently of the body.
  const lift = belt(OFF);
  const head = hasHelmet ? unseat(k, OFF, release).head : null;
  const brim = hasHelmet ? fitBrim(helmetFrame(knight, house, 0)) : 0;
  function bird(t: number) {
    const run = ease(t, 225, CLANG), away = ease(t, 1290, 2140);
    const x = -620 + 536 * run + 14 * away;
    const steps = 1 - ease(t, 940, CLANG) + ease(t, 1290, 1380) - ease(t, 2030, 2140);
    return { x, y: ground + 3 - Math.abs(wave(x / 35)) * steps * 3 };
  }
  function helm(t: number) {
    if (!head || t < OFF) return null;
    if (t < BOUNCE) {
      const p = (t - OFF) / (BOUNCE - OFF);
      return { x: lerp(lift.x + head[0], -28, p) + hop(p, 15),
        y: lerp(lift.y + head[1], ground - 14, p) - hop(p, 81), angle: -34 + 600 * p };
    }
    if (t < CLANG) {
      const q = (t - BOUNCE) / (CLANG - BOUNCE);
      return { x: lerp(-28, -78, q), y: ground - 14 + (brim - 2) * q - hop(q, 58), angle: 566 + 154 * q };
    }
    const settle = clamp((t - CLANG) / 250), d = bird(t);
    return { x: d.x + 6, y: d.y - 19 + brim - hop(clamp((t - CLANG) / 125), 4),
      angle: 24 * wave(settle * 1.5) * (1 - settle) + 12 * wave(d.x / 35) * (ease(t, 1290, 1480) - ease(t, 1960, 2140)) };
  }

  // An intact lance turns about its centre, a stump about the grip. Both
  // start in the glove even if the losing rider missed the other shield.
  const reach = lanceReach(LANCE.mounted, look.lance), pivot = pose.snapped ? 0 : (reach - 15) / 2;
  function dropped(t: number, shield: boolean) {
    const ms = t - LIFT, span = shield ? 420 : 365, p = clamp(ms / span);
    const [x, y] = shield ? anchors.guard : anchors.hand;
    const offset = shield ? 0 : pivot;
    const start = shield ? lean / 2 : pose.aim, radians = start * Math.PI / 180;
    const end = shield ? -522 : 360;
    const depth = shield ? (look.shield === 'tower' || look.shield === 'kite' ? 14 : 9) : 6;
    return {
      x: lerp(x + offset * Math.cos(radians), shield ? -194 : 77, p),
      y: lerp(y + offset * Math.sin(radians), ground - depth, p) - hop(p, shield ? 50 : 55) - bounce(ms - span, 100, 65, 11),
      angle: lerp(start, end, 1 - (1 - p) ** 2),
    };
  }

  function gear(ctx: Context, t: number, shield: boolean) {
    const { x, y, angle } = dropped(t, shield);
    const r = shield || pose.snapped ? 34 : 56;
    const art = cache.get((shield ? 'guard' : 'lance') + angle, () => {
      const b = new Brush(2 * r, 2 * r, r, r);
      b.at(0, 0, angle, () => {
        if (shield && look.shield) drawShield(b, look.shield, k.c, look.emblem, look.made?.shield, pose.cracked);
        else if (pose.snapped) drawStump(b, k.c);
        else b.at(-pivot, 0, 0, () => {
          drawPennon(b, k.c, reach - 7, 0, 0);
          drawLance(b, k.c, LANCE.mounted, look.lance, look.made?.lance);
        });
      });
      return b.out;
    });
    shadow(ctx, x, ground, r - 20);
    ctx.drawImage(art, round(x) - r, round(y) - r);
  }

  function draw(ctx: Context, ox: number, oy: number, ms: number) {
    if (ms < LIFT) return;
    const t = Math.min(2200, ms), { x, y } = belt(t), hat = helm(t);
    ctx.save();
    ctx.translate(round(ox + origin[0]), round(oy + origin[1]));
    ctx.scale(dir, 1);
    if (look.shield) gear(ctx, t, true);
    gear(ctx, t, false);
    shadow(ctx, x, ground, t < LAND ? 18 : 25);
    const rider = cache.get('body' + t, () => unseat(k, t, release).pixels);
    ctx.drawImage(rider, round(x) - SPILL_CENTRE, round(y) - SPILL_CENTRE);
    if (hat) {
      const d = bird(t), turn = helmetTurn(-hat.angle);
      if (t >= 225) mallard(ctx, cache, d.x, d.y, ground + 3);
      if (t < CLANG) shadow(ctx, hat.x, ground, 10);
      const helmet = cache.get('hat' + turn, () => helmetFrame(knight, house, turn));
      ctx.drawImage(helmet, round(hat.x) - HELMET_SIZE.x, round(hat.y) - HELMET_SIZE.y);
    }
    ctx.restore();
  }

  // Frame the flying rider and helmet. Keep the incoming bird off camera
  // until it runs into shot. Include it once it has something on its head.
  function bounds(t: number) {
    const { x, y } = belt(t), hat = helm(t);
    const [cx, cy] = world(x, y), hx = hat ? world(hat.x, hat.y)[0] : cx;
    return { left: Math.min(cx - 50, hx - 38), right: Math.max(cx + 50, hx + 38),
      top: Math.min(cy - 55, hat ? origin[1] + hat.y - 38 : cy),
      bottom: landing[1] + 7 };
  }

  return { draw, landing, bounds, hasHelmet };
}
