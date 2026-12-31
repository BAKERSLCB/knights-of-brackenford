// The tilt from the stands. Only the painter knows where the cameras, flying
// equipment and duck are. All outcomes come from the saved pass.
import { figureFrame, livery, SIZES, type State } from '../../art/knights';
import { ease, lerp } from '../../art/knights/looseKit';
import { CREAM } from '../../art/knights/palette';
import { other, type Side } from '../../match/joust';
import { Backdrop, css, LANE } from './backdrop';
import { FrameCache } from './canvas';
import { crossing } from './crossing';
import { fieldOf } from './fields';
import { landingIn, lightOf, LOOKS, sideIn } from './fields/underfoot';
import type { Contacts } from './impact';
import { empty, MOUNT, mounted, mountedPose } from './mounted';
import type { Particles } from './particles';
import { cameraAt, facing, filmTime, motionTime, riderAt, waitingCamera, type RiderAt, type Script } from './script';
import { shaftPieces } from './shaft';
import { createSpill, LIFT } from './spill';
import { chargeShot, drawBurst, plantedHind, riderKey, wornBy, type Cast, type JoustView, type Moment, type Plate, type Shot, type Worn } from './view';

function stage(cast: Cast, s: Script) {
  const marks = crossing(cast, s), side = s.pass.fallen;
  const pieces = s.still ? null : shaftPieces(s, cast, marks.hits);
  if (!side) return { ...marks, s, pieces, spill: null };
  const launch = riderAt(s, side, filmTime(s, s.contact + LIFT));
  const release = mountedPose(cast, side, launch, LIFT, s.pass);
  const spill = createSpill(cast, side, [Math.round(marks.along(side, launch.x)), LANE[side]], release);
  return { ...marks, s, pieces, spill };
}

export class SideView implements JoustView {
  readonly id = 'side';
  private readonly frames = new FrameCache(96);
  private readonly moving = new FrameCache(8);
  private readonly yard = new Backdrop();
  private cast!: Cast;
  private take?: ReturnType<typeof stage>;

  dress(cast: Cast): void {
    if (cast !== this.cast) { this.frames.clear(); this.moving.clear(); delete this.take; }
    this.cast = cast;
    const a = cast.figures.left.look, b = cast.figures.right.look;
    this.yard.dress(cast.houses.left, cast.houses.right, sideIn(fieldOf(cast.field).side, cast.under),
      { left: a.emblem, right: b.emblem }, { left: a.pattern, right: b.pattern });
  }

  rider(side: Side, state: State, frame: number, worn: Worn): HTMLCanvasElement {
    return this.frames.get(riderKey(side, state, frame, worn), () => figureFrame(this.cast.figures[side], { house: this.cast.houses[side], state, frame, mode: 'mounted', ...worn }));
  }

  contacts(s: Script): Contacts {
    this.moving.clear();
    this.take = stage(this.cast, s);
    return this.take.hits;
  }

  shoot(s: Script, t: number): Shot {
    const take = this.take, ms = motionTime(s, t) - s.contact;
    const along = (side: Side, x: number) => take?.along(side, x) ?? x;
    const base = chargeShot(s, t, (side, x) => ({ x: along(side, x), y: LANE[side] }), { ...cameraAt(s, t), y: 20 });
    if (s.still) return { ...base, tall: Math.max(300, base.tall) };
    // A long raised point needs more room than a couched one.
    const approach = 156 - 23 * ease(t, 1190, 2090);
    const { fallen } = s.pass;
    if (ms <= 0 || !fallen || !take?.spill) {
      const level = lerp(approach, 162, ease(ms, 0, 205)) - 12 * ease(ms, 1000, 1880);
      return { ...base, tall: Math.max(level, base.tall) };
    }
    // Widen ahead of the throw, then let the dust settle and bring both
    // expressions close. The helmet can rise above the rider during the turn.
    const wide = ease(ms, 0, 255) - ease(ms, 435, 780);
    const follow = ease(ms, LIFT, 720);
    const y = 20 + 4 * follow;
    const limits = take.spill.bounds(Math.max(LIFT, ms));
    const winner = other(fallen), up = along(winner, riderAt(s, winner, t).x);
    const x = lerp(s.meet, lerp(up, take.spill.landing[0], .56), follow);
    const tall = Math.max(141 + 89 * wide, y - limits.top + 3, (x - limits.left) / 1.5, (limits.right - x) / 1.5);
    return { x, y, tall };
  }

  shootWaiting(t: number, opening: boolean, still: boolean): Shot {
    return { ...waitingCamera(t, opening, still), tall: 152, y: 18 };
  }

  kickUp(bits: Particles, side: Side, r: RiderAt, landing: boolean): void {
    const { field, under } = this.cast, dust = under && LOOKS[under].dust;
    const force = Math.min(1.25, r.speed / 0.14);
    const hoof = force > 0.18 && plantedHind(side, r);
    if (hoof && this.take) bits.dust(this.take.along(side, hoof.along), LANE[side], facing(side), force, dust);
    if (r.fall && landing && this.take?.spill) {
      const { splash } = landingIn(fieldOf(field).landing, under), [x, y] = this.take.spill.landing;
      if (splash) bits.splinters(x, y - 4, facing(side), splash, 6, y + 4);
      else bits.dust(x, y, facing(side), 1.3);
    }
  }

  party(bits: Particles, s: Script, t: number, winner: Side): void {
    const c = livery(this.cast.houses[winner]);
    bits.confetti(this.shoot(s, t).x, -150, 380, [css(c.cloth[2]), css(c.cloth[3]), css(c.trim[3]), css(CREAM[3])]);
  }

  paint({ ctx, w, h, ox, oy, hits, alpha, shot }: Plate, { motion, riders, cheer = -1, bits, beat, followers }: Moment): void {
    const take = motion === null ? undefined : this.take;
    const ms = take && motion !== null ? motion - take.s.contact : 0;
    this.yard.behind(ctx, w, h, ox, oy, shot.x, beat, cheer, take?.s.still ? 0 : motion ?? 0, followers);
    const lane = (side: Side) => {
      const r = riders[side], dir = facing(side);
      const x = ox + Math.round(take ? take.along(side, r.x) : r.x), y = oy + LANE[side];
      const down = take?.s.pass.fallen === side && ms >= LIFT;
      ctx.fillStyle = '#33193648';
      ctx.fillRect(x - 33, y - 2, 66, 5);
      ctx.fillRect(x - 29, y - 3, 58, 7);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir, 1);
      if (take && (r.state === 'lanceCharge' || down)) {
        const art = this.moving.get(side + ms, () => down
          ? empty(this.cast, side, r, ms)
          : mounted(this.cast, side, r, ms, take.s.pass, take.aim(side, r, ms)).pixels);
        ctx.drawImage(art, -MOUNT.x, -MOUNT.y);
      } else {
        const worn = wornBy(r);
        if (take?.s.pass.strikes[other(side)].outcome === 'crack') worn.cracked = true;
        ctx.drawImage(this.rider(side, r.state, r.frame, worn), -SIZES.mounted.x, -SIZES.mounted.y);
      }
      ctx.restore();
      if (down) take.spill?.draw(ctx, ox, oy, ms);
    };
    // Draw settled wood on the sand. It must not cross a seated face
    // when the far shaft lands behind the near rider.
    if (ms > 600) take?.pieces?.(ctx, ox, oy, ms);
    lane('right');
    bits.draw(ctx, ox, oy, ['dust'], [-Infinity, LANE.barrier]);
    this.yard.tilt(ctx, ox, oy);
    bits.draw(ctx, ox, oy, ['dust'], [LANE.barrier, Infinity]);
    lane('left');
    if (ms <= 600) take?.pieces?.(ctx, ox, oy, ms);
    const light = lightOf(this.cast.under);
    if (light) { ctx.fillStyle = light; ctx.fillRect(0, 0, w, h); }
    bits.draw(ctx, ox, oy, ['splinter', 'spark', 'confetti']);
    drawBurst(ctx, ox, oy, hits, alpha);
  }
}
