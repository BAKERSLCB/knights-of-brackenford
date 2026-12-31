import { makeRng } from '../../../../utils/rng';
import { COURSE as C, FORM, MOUNTS, type Mount } from './tuning';

export type Stretch = 'fence' | 'ford' | 'bend' | 'sprint';
export interface Leg { kind: Stretch; tricky: boolean }
export interface Rider {
  mount: Mount; breath: number; lengths: number;
  pace: number; gained: number; stumbled: boolean;
}
export interface Race {
  seed: number;
  course: Leg[];
  leg: number;
  // You, Torra and Bram. No riders until Pip has chosen a horse.
  riders: Rider[];
}

export function start(seed: number): Race {
  const rng = makeRng(seed ^ 0x72c33);
  const hurdles: Stretch[] = ['fence', 'ford', rng.pick(['fence', 'ford']), 'bend'];
  const course = rng.shuffle(hurdles).map(kind => ({ kind, tricky: rng.int(0, 2) === 0 }));
  course.push({ kind: 'sprint', tricky: false });
  return { seed, course, leg: 0, riders: [] };
}

const mountUp = (mount: Mount, lengths: number): Rider =>
  ({ mount, breath: FORM[mount].breath, lengths, pace: 0, gained: 0, stumbled: false });

/** Exactly the gains, costs and chances on the buttons. The last call has no rest. */
export function tactics(r: Rider, leg: Leg) {
  const { mount, breath } = r, form = FORM[mount], finish = leg.kind === 'sprint';
  const penalty = Math.max(0, C.push - breath) * C.shortOfBreath +
    (leg.tricky ? C.tricky : 0) + (r.pace === 2 ? C.backToBack : 0);
  const chance = Math.max(C.minimumChance, form[leg.kind] - penalty);
  const bonus = (finish ? C.last : 0) + (mount === 'fast' && (finish || leg.kind === 'bend') ? C.fastBonus : 0);
  return [
    ...(finish ? [] : [{ pace: 0, gain: C.easy, cost: -Math.min(C.recovery, form.breath - breath), chance: 100 }]),
    { pace: 1, gain: breath || !finish ? C.steady + bonus : C.spent, cost: Math.min(C.cost, breath), chance: 100 },
    { pace: 2, gain: C.hard + bonus, cost: Math.min(C.push, breath), chance },
  ];
}

// Torra tries to get ahead early. Bram likes a ford and keeps enough back for a finish.
function rival(r: Rider, leg: Leg, left: number, i: number): number {
  if (leg.kind === 'sprint') return r.breath >= C.push ? 1 : 0;
  if (r.breath < C.push) return 0;
  if (i === 1) return 2;
  if (leg.kind === 'ford') return 2;
  return r.breath >= left ? 1 : 0;
}

export function play(s: Race, call: number): Race {
  if (!s.riders.length) {
    if (!MOUNTS[call]) return s;
    const [you, torra, bram] = makeRng(s.seed ^ 0x4927).shuffle([0, 1, 2]);
    return { ...s, riders: [mountUp(MOUNTS[call], you), mountUp('steady', torra), mountUp('heavy', bram)] };
  }
  const leg = s.course[s.leg];
  if (!leg || !tactics(s.riders[0], leg)[call]) return s;
  const riders = s.riders.map((r, i) => {
    const index = i === 0 ? call : rival(r, leg, s.course.length - s.leg, i);
    const t = tactics(r, leg)[index];
    // Changing the horse or the call keeps the ground under every hoof the same.
    const roll = makeRng(s.seed ^ (s.leg + 1) * 0x39b75 ^ (i + 1) * 0xac92).int(1, 100);
    const stumbled = roll > t.chance, gained = stumbled ? 0 : t.gain;
    return { mount: r.mount, breath: r.breath - t.cost, lengths: r.lengths + gained, pace: t.pace, gained, stumbled };
  });
  return { ...s, leg: s.leg + 1, riders };
}

/** A photo finish can be shared. Nobody gets a free length for being in the near lane. */
export const lead = (s: Race): number => Math.max(...s.riders.map(r => r.lengths));
export const place = (s: Race): number => 1 + s.riders.filter(r => r.lengths > s.riders[0].lengths).length;
