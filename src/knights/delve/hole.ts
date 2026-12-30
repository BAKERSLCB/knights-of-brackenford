// src/knights/delve/hole.ts — what is down there. The same seed always has the same doors, whoever goes through them.
import { branch, weighted } from '../people/roll';
import { DELVE_TUNING as T } from './tuning';
import { FOES, LOOTS, type Door, type Doors, type Foe } from './types';
import { TELLS } from './words';

const holes = new Map<number, readonly Doors[]>();
/** Every floor of it, top first. */
export function holeOf(seed: number): readonly Doors[] {
  const had = holes.get(seed);
  if (had) return had;
  const out: Doors[] = [], told = new Set<string>(); let last: readonly Foe[] = [];
  for (let n = 1; n <= T.floors; n++) {
    const rng = branch(seed, `floor ${n}`), foes: Foe[] = [], sorts = rng.shuffle(LOOTS), { fierce, pay } = T.floor[n - 1]!;
    // Never the same thing behind both doors, nor what was on the last floor.
    for (let i = 0; i < 2; i++) foes.push(weighted<Foe>(rng, Object.fromEntries(FOES.filter((f) => T.foes[f].from <= n && !last.includes(f) && !foes.includes(f)).map((f) => [f, T.foes[f].often]))));
    const door = (i: 0 | 1): Door => {
      const foe = foes[i]!, loot = sorts[i]!, all = TELLS.filter((t) => t.of.includes(foe)), fresh = all.filter((t) => !told.has(t.id)), tell = rng.pick(fresh.length ? fresh : all).id;
      told.add(tell);
      return { foe, tell, loot, crowns: Math.round(pay * T.loot[loot].pay), fierce: fierce + T.loot[loot].fierce };
    };
    out.push([door(0), door(1)]); last = foes;
  }
  if (holes.size > 64) holes.clear();
  holes.set(seed, out);
  return out;
}

/** What you can tell from the top, before anybody has packed: two clues that are true of something down there. Not the clues on its doors. */
export function heard(seed: number): readonly string[] {
  const rng = branch(seed, 'heard'), doors = holeOf(seed).slice(0, T.black).flat(), used = new Set(doors.map((d) => d.tell)), foes = rng.shuffle([...new Set(doors.map((d) => d.foe))]).slice(0, 2);
  return foes.map((foe) => { const own = TELLS.filter((t) => t.of.length === 1 && t.of[0] === foe), fresh = own.filter((t) => !used.has(t.id)); return rng.pick(fresh.length ? fresh : own).id; });
}
