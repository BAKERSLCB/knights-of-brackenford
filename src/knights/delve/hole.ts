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
  const out: Doors[] = [], told = new Set<string>(), loud = locals(seed); let last: readonly Foe[] = [];
  for (let n = 1; n <= T.floors; n++) {
    const rng = branch(seed, `floor ${n}`), foes: Foe[] = [], sorts = rng.shuffle(LOOTS), { fierce, pay } = T.floor[n - 1]!;
    // Never the same thing behind both doors, nor what was on the last floor. The two you can hear are always behind one on floors two and
    // three, and like as not again further down.
    const kept = n < 2 ? loud : n === 2 ? [loud[1]] : [], could = FOES.filter((f) => T.foes[f].from <= n && !last.includes(f) && !kept.includes(f)), must = n === 2 ? loud[0] : n === 3 ? loud[1] : null;
    if (must) foes.push(must);
    while (foes.length < 2) foes.push(weighted<Foe>(rng, Object.fromEntries(could.filter((f) => !foes.includes(f)).map((f) => [f, T.foes[f].often * (loud.includes(f) ? T.local : 1)]))));
    if (rng.next() < 0.5) foes.reverse();
    const door = (i: 0 | 1): Door => {
      const foe = foes[i]!, loot = sorts[i]!, all = TELLS.filter((t) => t.of.includes(foe)), fresh = all.filter((t) => !told.has(t.id)), tell = rng.pick(fresh.length ? fresh : all).id;
      told.add(tell);
      return { foe, tell, loot, crowns: Math.round(pay * T.loot[loot].pay), fierce: fierce + T.loot[loot].fierce };
    };
    // Only one way sets off a bell. This roll never changes the creatures, clues, spoils or fight dice.
    const pair: Doors = [door(0), door(1)], bell = branch(seed, `bell ${n}`);
    bell.pick(pair).bell = bell.pick(T.bell.kinds);
    out.push(pair); last = foes;
  }
  if (holes.size > 64) holes.clear();
  holes.set(seed, out);
  return out;
}

/** The two you can hear from the top, because there are more of them than of anything else. */
function locals(seed: number): readonly [Foe, Foe] {
  // The first is never one that everybody has met, so there is always something to be told about at the top.
  const rng = branch(seed, 'locals'), one = rng.pick(FOES.filter((f) => T.foes[f].from <= 2 && !['boar', 'wolves', 'bear'].includes(f)));
  return [one, rng.pick(FOES.filter((f) => T.foes[f].from <= 3 && f !== one))];
}
/** What can be told from the top, before anybody has packed: a clue to each of those two. Not the clues on its doors. */
export function heard(seed: number): readonly string[] {
  const rng = branch(seed, 'heard'), used = new Set(holeOf(seed).flat().map((d) => d.tell));
  return locals(seed).map((foe) => { const own = TELLS.filter((t) => t.of.length === 1 && t.of[0] === foe), fresh = own.filter((t) => !used.has(t.id)); return rng.pick(fresh.length ? fresh : own).id; });
}
