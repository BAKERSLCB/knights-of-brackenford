import type { Foot } from '../src/art/knights/pose';
import { ease, lerp } from '../src/art/knights/looseKit';

export type Fighter = 'bram' | 'torra';
type Mark = [time: number, x: number];
type Step = [lift: number, land: number, offsetAtLanding: number, height: number];

// The torso can travel over a planted pair of feet. Equal marks hold the
// fighters in place for the impact frames.
const paths: Record<Fighter, Mark[]> = {
  bram: [
    [0,88], [550,107], [900,110], [1250,138], [1350,138], [1650,147],
    [2050,144], [2350,148], [2425,148], [2700,131], [3150,133], [3550,157],
    [3750,164], [4050,162], [4300,161], [4400,161], [4880,117], [5250,119],
    [5475,118], [5550,118], [5975,93], [6500,97], [7200,106],
  ],
  torra: [
    [0,230], [675,207], [1050,207], [1250,207], [1350,207], [1680,228],
    [1925,227], [2350,215], [2425,215], [2660,219], [3100,223], [3550,223],
    [3825,225], [4300,223], [4400,223], [4775,195], [4825,190], [5050,187], [5475,167],
    [5550,167], [5900,164], [6600,180], [7200,178],
  ],
};

// Move both marks by half the difference between the original duel and
// this pair's painted reach. Boots still plant in world space at touchdown.
export function footwork(offset: (t:number) => number) {
  function root(who: Fighter, t: number) {
    return Math.round(original(who,t) + (who === 'bram' ? -1 : 1)*offset(t));
  }
  function original(who: Fighter, t: number) {
    const path = paths[who];
    let [start, x] = path[0];
    for (const [end, target] of path) {
      if (t <= start) break;
      if (t < end) return Math.round(lerp(x, target, ease(t, start, end)));
      x = target;
      start = end;
    }
    return x;
  }

  // Store each landing relative to the root at touchdown so that retiming the
  // torso between plants cannot drag a grounded boot. The near foot is the rear
  // foot on both fighters, even when the renderer mirrors Torra.
  function boot(who: Fighter, start: number, steps: Step[]) {
    const dir = who === 'bram' ? 1 : -1;
    const first = root(who, 0) + dir * start;
    const track = steps.map(([lift,land,offset,height]) =>
      ({ lift, land, height, x: root(who,land) + dir * offset }));
    return (t: number, centre: number): Foot => {
      let x = first;
      for (const aim of track) {
        if (t <= aim.lift) break;
        if (t < aim.land) {
          const p = (t - aim.lift) / (aim.land - aim.lift);
          const arc = 4 * p * (1 - p);
          // Roll off the toe, then offer the heel. Reverse that on a retreat.
          const toe = Math.sign(dir * (aim.x - x)) * 23 * Math.sin(2 * Math.PI * p);
          const world = lerp(x, aim.x, ease(t,aim.lift,aim.land));
          return { x: dir * (world - centre), y: -arc * aim.height, toe };
        }
        x = aim.x;
      }
      return { x: dir * (x - centre), y: 0, toe: 0 };
    };
  }

  const boots = {
    bram: {
      near: boot('bram', -10, [
        [50,250,-8,4], [475,700,-3,5], [1000,1100,-3,4], [1375,1550,-7,5],
        [2425,2550,-15,4], [2850,3075,0,4], [3275,3375,-3,5], [3575,3700,-8,5],
        // Three backwards catches as the shield drives him across the dirt.
        [4400,4525,-16,6], [4600,4675,-16,5], [4750,4900,-10,4],
        [5550,5650,-15,5], [5775,5875,-12,6], [6500,6675,-7,4], [6900,7075,-8,3],
      ]),
      far: boot('bram', 10, [
        [250,475,12,5], [825,1000,16,7], [1100,1225,14,5], [1550,1650,10,3],
        [2550,2700,11,5], [3075,3275,15,6], [3375,3500,15,5],
        [4525,4600,4,4], [4675,4750,4,5], [5650,5775,5,6], [5875,5950,10,4],
        [6675,6900,15,5],
      ]),
    },
    torra: {
      near: boot('torra', -10, [
        [25,175,-4,3], [375,600,-8,4], [1350,1475,-11,5], [1550,1700,-10,4],
        [1925,2100,-5,4], [2800,3000,-12,3], [3800,4025,-8,4],
        [4400,4550,3,4], [4775,5000,-6,4], [5150,5300,-7,4],
        [5550,5800,-8,3], [6000,6225,-12,4], [6375,6575,-10,3],
      ]),
      far: boot('torra', 10, [
        [175,350,17,5], [775,925,12,4], [1475,1550,7,5], [2100,2300,15,6],
        // Widen ahead of the duck. The sword can stay low behind the shield.
        [2525,2750,7,4], [3000,3225,17,4], [4050,4200,18,5],
        [4550,4775,14,5], [5025,5150,12,4], [5300,5425,15,5], [6225,6375,8,4],
      ]),
    },
  };

  // Drive through the ball of the rear boot. Keep the heel raised for the
  // hit stop, then let it settle as the fighter loads the next step.
  const drives: Record<Fighter, [start: number, hit: number, release: number, settle: number][]> = {
    bram: [[1100,1250,1350,1425], [3375,3550,3550,3625]],
    torra: [[2190,2350,2425,2550], [4075,4300,4400,4450], [5325,5475,5550,5625]],
  };

  return function feet(who: Fighter, t: number) {
    const x = root(who,t);
    const nearFoot = boots[who].near(t,x), farFoot = boots[who].far(t,x);
    for (const [start, hit, release, settle] of drives[who]) {
      if (t > start && t < settle) {
        nearFoot.toe = Math.min(26, nearFoot.toe + 18 * (ease(t,start,hit) - ease(t,release,settle)));
      }
    }
    const bob = (nearFoot.y + farFoot.y) * (who === 'bram' ? .22 : .16);
    return { x, nearFoot, farFoot, bob };
  }
}
