// Visual continuity for one melee. The recorded exchanges are the entire source
// of truth, including when somebody loads a fight half way through.
import { kit, torsoAt } from '../../../art/knights/body';
import { dressed } from '../../../art/knights/arms';
import { Brush, type Vec } from '../../../art/knights/brush';
import { fighterPose, oneHanded } from '../../../art/knights/fightOn';
import { drawFighter, type ArmState } from '../../../art/knights/injury';
import { CUT, GRIP, ease, lerp, release, stagger } from '../../../art/knights/looseKit';
import type { HouseId } from '../../../art/knights/palette';
import type { Figure } from '../../../art/knights/roster';
import { armAfter, armLine, MELEE_TUNING, type Beat, type Melee, type Place } from '..';
import { branch } from '../../people/roll';
import { clashesFor } from './clashes';
import { contactSpot, facing, filmFor, type Film, type ManAt } from './film';

type Figures = Readonly<Record<string, Figure>>;
export const INJURED = { w: 168, h: 124, x: 84, y: 108 };
export const RECOVER = 1450;
const speed = 1.25;

/** Reserve one big reaction for a heavy blade hit. A subsequent action by
 * either fighter must never be replaced with a cut that did not happen. */
export function injuryIn(m: Melee, figures: Figures) {
  for (const beat of m.beats) {
    if (m.verdict && beat === m.beats[m.beats.length - 1]) break;
    const wound = injuryOnBeat(m, figures, beat);
    if (wound) return wound;
  }
  return null;
}

function injuryOnBeat(m: Melee, figures: Figures, beat: Beat) {
  // Give a knockdown and its second wind the stage to themselves.
  if (beat.blows.some(b => b.floored)) return null;
  // The two teams swing simultaneously. Judge both before deciding which
  // exchange to show last, otherwise the first team always loses an arm.
  let biggest: number = MELEE_TUNING.show.arm, result = null;
  for (const [index, b] of beat.blows.entries()) {
    if (!b.landed || b.kind !== 'blow') continue;
    const weapon = figures[b.by]?.look.weapon;
    if (!weapon || !['broadsword','longsword','shortsword','axe','dagger'].includes(weapon)) continue;
    const victim = m.men.find(k => k.who.id === b.on);
    if (!victim || b.hurt / victim.full < biggest) continue;
    biggest = b.hurt / victim.full;
    result = { id: b.on, beat: beat.number, index };
  }
  return result;
}

/** What is said about it, on the beat it happens and once it is all over. Null when everyone has kept both. */
export function armWords(m: Melee, figures: Figures): { beat: number; line: string; after: string } | null {
  const event = injuryIn(m, figures);
  if (!event) return null;
  const { beat, id, index } = event, roll = branch(m.seed, 'arm').next(), name = (who: string) => m.men.find(k => k.who.id === who)!.who.name;
  return { beat, line: armLine(name(id), name(m.beats[beat - 1]!.blows[index]!.by), roll), after: armAfter(name(id), roll) };
}

/** Where the picture stops dead, and the stretch of it that goes by slowly. */
export interface Pace { stops: readonly { at: number; for: number }[]; slow: { from: number; to: number; rate: number } | null }
const HOLD = { floor: 60, arm: 120 }, SLOWLY = .35;
export function paceOf(film: Film, wound: ReturnType<typeof woundFor>): Pace {
  const cut = wound && wound.at >= 0 ? wound : null;
  const stops = film.hits.filter(h => h.blow.floored && !h.late).map(h => ({ at: h.at, for: HOLD.floor }));
  return { stops: cut ? [...stops, { at: cut.at, for: HOLD.arm }] : stops, slow: cut && { from: cut.at, to: cut.grip, rate: SLOWLY } };
}
/** Let `ms` go by. However it is cut into frames, it comes out at the same moment of the film. */
export function advance(pace: Pace, { t, held }: { t: number; held: number }, ms: number) {
  while (ms > 1e-6) {
    if (held > 0) { const wait = Math.min(held, ms); held -= wait; ms -= wait; continue; }
    const { slow, stops } = pace, rate = slow && t >= slow.from && t < slow.to ? slow.rate : 1;
    const next = Math.min(...[...stops.map(s => s.at), ...(slow ? [slow.from, slow.to] : [])].filter(at => at > t));
    if (t + ms * rate < next) { t += ms * rate; break; }
    ms -= (next - t) / rate; t = next;
    held = Math.max(0, ...stops.filter(s => s.at === t).map(s => s.for));
  }
  return { t, held };
}

export function fightFilm(before: Melee, after: Melee, figures: Figures, still: boolean) {
  const event = injuryIn(after, figures);
  const last = event?.beat === after.beats.length ? event.index : undefined;
  const pairs = clashesFor(after,figures,last === undefined ? event?.id : undefined);
  const film = filmFor(before,after,last,pairs);
  const wound = woundFor(after,figures,film,still);
  if (wound && !still) film.length = Math.max(film.length,wound.at + RECOVER);
  return {film,wound};
}

/** Sample the strike only once. Keep both feet and the loose pieces in the
 * same local coordinate system as the close-up, then ease back into line. */
export function woundFor(m: Melee, figures: Figures, film: Film | null, still: boolean) {
  const event = injuryIn(m, figures);
  if (!event) return null;
  const { id } = event, i = m.men.findIndex(k => k.who.id === id);
  const victim = m.men[i]!, dir = facing(victim.side), figure = figures[id]!;
  const house = victim.who.house as HouseId;
  const fresh = film && film.beat.number === event.beat ? film : null;
  const at = fresh ? fresh.hits.find(h => h.blow === fresh.beat.blows[event.index])!.at : -Infinity;
  // Reconstruct the exact patch of ground on replay or after loading mid-fight.
  let location: Place = victim.post === 'banner' ? victim.side : victim.post;
  for (const beat of m.beats) {
    if (beat.rises.some(r => r.id === id)) location = victim.side;
    location = beat.moves.find(r => r.id === id)?.to ?? location;
    if (beat.number === event.beat) break;
  }
  const from = contactSpot(location,dir);
  const drop = release(figure,house);
  const clock = (t: number) => still && t >= at ? Infinity : CUT + (t - at) * speed;
  /** When their own hand has found the haft again. */
  const grip = at + (GRIP - CUT) / speed;
  const active = (t: number) => t >= at;
  /** How far in the camera has got, 0 to 1. */
  const near = (t: number) => (!fresh || still || t < at ? 0 : ease(t,at,at + 80) * (1 - ease(t,grip + 90,grip + 390)));
  const showing = (t: number) => active(t) || (!still && t >= at - 70);
  function place(k: ManAt, t: number): ManAt {
    if (k.man.who.id !== id || !fresh || !active(t) || still || t >= at + RECOVER) return k;
    const back = ease(t - at,1080,RECOVER);
    return { ...k, x: lerp(from.x + dir * stagger(clock(t)), k.x, back), y: lerp(from.y,k.y,back) };
  }
  function stance(k: ManAt, t: number) {
    const phase = clock(t);
    if (phase < 2650) {
      const frame = Math.floor(phase / 25) * 25;
      const state: ArmState = frame < CUT ? 'whole' : frame < GRIP ? 'lost' : 'rearmed';
      return { pose: fighterPose(figure,frame), state, key: 'cut-' + frame };
    }
    const pose = oneHanded(figure,k.state,k.frame,k.running,k.jolted);
    if (k.bow) {
      // With only one hand a guard throws the shaft. Keep its recorded target
      // and landing time, without drawing a two-handed bow or a second arm.
      const load = k.bow.action === 'draw' ? k.bow.draw / 3 : 0;
      pose.far = [15 - load * 13, -6 - load * 7]; pose.lean = 12 - load * 23;
    }
    return { pose, state: k.bow ? 'lost' as const : 'rearmed' as const,
      key: [k.state,k.frame,k.running,k.jolted,k.bow?.draw,k.bow?.action].join('-') };
  }
  function render(s: ReturnType<typeof stance>) {
    const b = new Brush(INJURED.w,INJURED.h,INJURED.x,INJURED.y);
    drawFighter(b,figure,house,s.pose,s.state);
    return b.out;
  }
  function dart(k: ManAt, t: number): Vec {
    const { pose } = stance(k,t);
    const { farShoulder } = torsoAt(kit(figure,dressed(house,figure.look.pattern)).f,pose);
    const rad = -k.bow!.aim * Math.PI / 180;
    return [farShoulder[0] + pose.far[0] + Math.cos(rad) * 12, farShoulder[1] + pose.far[1] + Math.sin(rad) * 12];
  }
  return { id, at, grip, near, from, dir, active, showing, place, stance, render, drop, clock, dart };
}
