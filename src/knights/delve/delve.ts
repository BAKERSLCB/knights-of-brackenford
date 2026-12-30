// src/knights/delve/delve.ts — three knights, a hole, and one question on every floor: deeper, or home?
//
// Everything is plain data and every call returns a new trip. Each round has its own dice, made from the seed, the floor and its number,
// and always throws the same number of them: another weapon changes what the dice mean, never which dice come next.
import { guarding, hitting, PAIR_ARMOURS, PAIR_WEAPONS, type PairFighter } from '../pairs';
import { branch } from '../people/roll';
import { holeOf } from './hole';
import { DELVE_TUNING as T } from './tuning';
import { THINGS, type Answer, type Delver, type DelveAct, type DelveFight, type DelveWhy, type Door, type Doors, type Fiend, type Foe, type Thing, type Trip, type TripSetup, type Which } from './types';

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

export function startTrip({ seed, party, bag }: TripSetup): Trip {
  if (!Number.isInteger(seed)) throw new Error('A trip needs a whole-number seed');
  if (party.length !== T.party || new Set(party.map((p) => p.id)).size !== T.party) throw new Error(`It takes ${T.party} different knights`);
  for (const p of party) if (!PAIR_WEAPONS.includes(p.weapon.kind) || !PAIR_ARMOURS.includes(p.armour.kind)) throw new Error(`${p.name} can’t go down there with that`);
  if (bag.length > T.bag || new Set(bag).size !== bag.length || bag.some((b) => !THINGS.includes(b))) throw new Error('That isn’t something you can bring');
  return { seed: seed >>> 0, party: party.map((who) => ({ who, health: T.health, wind: T.wind.full })), bag: [...bag], floor: 1, pile: 0, at: 'doors', fight: null, log: [], out: null };
}

// ── Who is where ─────────────────────────────────────────────────────────────
export const doorsOf = (t: Trip): Doors => holeOf(t.seed)[t.floor - 1]!;
export const delver = (t: Pick<Trip, 'party'>, id: string): Delver => { const d = t.party.find((p) => p.who.id === id); if (!d) throw new Error(`${id} stayed at home`); return d; };
export const standing = ({ party }: Pick<Trip, 'party'>): readonly Delver[] => party.filter((d) => d.health > 0);
export const fallen = ({ party }: Pick<Trip, 'party'>): readonly Delver[] => party.filter((d) => d.health <= 0);
/** Whoever is standing, isn't in front and isn't carrying anybody. With one down, whoever isn't in front has their hands full. */
export const spare = (t: Pick<Trip, 'party'>, front: string): readonly Delver[] => (fallen(t).length ? [] : standing(t).filter((d) => d.who.id !== front));
/** Two can't be carried and have somebody left to go first. */
export const canGoDeeper = (t: Trip): boolean => t.at === 'stairs' && t.floor < T.floors && fallen(t).length < 2;

// ── The odds of it ───────────────────────────────────────────────────────────
interface Push { by: number; why: DelveWhy }
const most = (all: readonly Push[]): DelveWhy | null => all.reduce<Push | null>((a, b) => (!a || Math.abs(b.by) > Math.abs(a.by) ? b : a), null)?.why ?? null;
/** Whether what somebody has is right for it, wrong for it, or neither. */
export const suits = (foe: Foe, { weapon, armour }: Pick<PairFighter, 'weapon' | 'armour'>): { weapon: -1 | 0 | 1; armour: -1 | 0 | 1 } => {
  const f = T.foes[foe], is = <K>(k: K, { good, bad }: { good: K; bad: K }): -1 | 0 | 1 => (k === good ? 1 : k === bad ? -1 : 0);
  return { weapon: is(weapon.kind, f.weapon), armour: is(armour.kind, f.armour) };
};
const by = (n: -1 | 0 | 1, { good, bad }: { good: number; bad: number }): number => (n > 0 ? good : n < 0 ? bad : 0);

function biteOf({ door: { foe, fierce }, lit }: Pick<DelveFight, 'door' | 'lit'>, { who, wind }: Delver): { odds: number; pushes: readonly Push[] } {
  const f = T.foes[foe], pushes: Push[] = [{ by: by(suits(foe, who).armour, T.armour), why: 'armour' }, { by: wind < T.wind.low ? T.wind.open : 0, why: 'wind' }];
  const guard = f.holy ? who.stats.piety : guarding(who), skill = (fierce - guard - (who.armour.step ?? 0) * T.step) / T.stat;
  return { odds: clamp(f.bite + pushes.reduce((n, p) => n + p.by, 0) + skill - (who.weapon.kind === 'sword' ? T.shield : 0) - (lit ? T.lit : 0), T.hit.min, T.hit.max), pushes };
}
function blowOf({ door: { foe, fierce } }: Pick<DelveFight, 'door'>, { who, wind }: Delver, held: boolean): { odds: number; pushes: readonly Push[] } {
  const pushes: Push[] = [{ by: by(suits(foe, who).weapon, T.weapon), why: 'weapon' }, { by: wind < T.wind.low ? -T.wind.aim : 0, why: 'wind' }];
  const hits = T.foes[foe].holy ? (hitting(who) + who.stats.piety) / 2 : hitting(who), skill = (hits + (who.weapon.step ?? 0) * T.step - fierce) / T.stat;
  return { odds: clamp(T.hit.base + pushes.reduce((n, p) => n + p.by, 0) + skill + (held ? T.held : 0), T.hit.min, T.hit.max), pushes };
}

/** Roughly what it would cost somebody to beat what is left of it, in health, and how many rounds. For the bots, and for nobody else. */
export function costOf(f: Pick<DelveFight, 'door' | 'lit'> & { left?: number }, d: Delver): { health: number; rounds: number } {
  const k = T.foes[f.door.foe], mean = (r: { low: number; high: number }): number => (r.low + r.high) / 2, left = f.left ?? k.pack * k.health, tired = { ...d, wind: Math.max(0, d.wind - 25) };
  const rounds = left / (blowOf(f, tired, false).odds * mean(T.hurt) * T.force[d.who.weapon.kind]), many = k.pack > 1 ? 1 + (k.pack - 1) * T.comes * 0.5 : 1;
  return { health: rounds * biteOf(f, tired).odds * mean(k.hurt) * many, rounds };
}

// ── The fight ────────────────────────────────────────────────────────────────
const isUp = (a: Fiend): boolean => a.health > 0 && !a.gone;
export const stillUp = ({ pack }: Pick<DelveFight, 'pack'>): number[] => pack.flatMap((a, i) => (isUp(a) ? [i] : []));

/** One round. `answer` is what you said just before it, if you did. */
function goRound(t: Trip, answer: Answer | null): Trip {
  const f = t.fight!, { foe } = f.door, k = T.foes[foe], number = f.rounds.length + 1, rng = branch(t.seed, `floor ${t.floor} round ${number}`);
  const swing = { hit: rng.next(), hurt: rng.next() }, dice = f.pack.map(() => ({ comes: rng.next(), hit: rng.next(), hurt: rng.next() }));
  const pack = f.pack.map((a) => ({ ...a })), party = t.party.map((d) => ({ ...d })), acts: DelveAct[] = [], one = (id: string): Delver => party.find((d) => d.who.id === id)!;
  let { front, from, lit, asked } = f, end: DelveFight['end'] = null, bag = t.bag, late = false;
  const next = (to: string, is: 'swap' | 'step'): void => { acts.push({ is, from: front, to }); front = to; from = one(to).health; };

  // Whoever runs in is met on the way: it gets its go, and they don't.
  if (answer?.is === 'swap') { next(answer.to, 'swap'); late = true; }
  if (answer?.is === 'use') {
    const { thing } = answer, rounds = k.stops[thing] ?? 0, fed = thing === 'bread' && foe === 'goose';
    bag = bag.filter((b) => b !== thing); acts.push({ is: 'use', thing, works: rounds > 0 || fed });
    if (thing === 'torch') lit = rounds > 0; else for (const a of pack) if (isUp(a)) a.held = Math.max(a.held, rounds);
    // All it ever wanted.
    if (fed) { pack[0]!.gone = true; acts.push({ is: 'flee', by: 0 }); end = 'beaten'; }
  }

  const free = pack.flatMap((a, i) => (isUp(a) && !a.held ? [i] : [])), coming = end ? [] : free.filter((i, n) => n === number % free.length || dice[i]!.comes < T.comes);
  for (const i of coming) {
    const d = one(front), { odds, pushes } = biteOf({ door: f.door, lit }, d), roll = dice[i]!;
    if (d.health <= 0) break;
    if (roll.hit >= odds) { acts.push({ is: 'bite', by: i, on: front, hurt: 0, left: d.health, hard: false, floored: false, because: most(pushes.filter((p) => p.by < 0 && roll.hit < odds - p.by)) }); continue; }
    const hurt = Math.max(1, Math.round(k.hurt.low + roll.hurt * (k.hurt.high - k.hurt.low)));
    d.health = Math.max(0, d.health - hurt);
    acts.push({ is: 'bite', by: i, on: front, hurt, left: d.health, hard: hurt >= T.hurt.hard, floored: !d.health, because: most(pushes.filter((p) => p.by > 0 && roll.hit >= odds - p.by)) });
  }

  const d = one(front), up = pack.flatMap((a, i) => (isUp(a) ? [i] : []));
  if (d.health > 0 && !late && up.length && !end) {
    const on = up.reduce((a, b) => (pack[b]!.health < pack[a]!.health ? b : a)), a = pack[on]!, { odds, pushes } = blowOf(f, d, a.held > 0), arm = d.who.weapon.kind, coat = d.who.armour.kind;
    if (swing.hit >= odds) acts.push({ is: 'blow', by: front, on, hurt: 0, left: a.health, hard: false, killed: false, because: most(pushes.filter((p) => p.by < 0 && swing.hit < odds - p.by)) });
    else {
      const hurt = Math.max(1, Math.round((T.hurt.low + swing.hurt * (T.hurt.high - T.hurt.low)) * T.force[arm]));
      a.health = Math.max(0, a.health - hurt);
      acts.push({ is: 'blow', by: front, on, hurt, left: a.health, hard: hurt >= T.hurt.hard, killed: !a.health, because: most(pushes.filter((p) => p.by > 0 && swing.hit >= odds - p.by)) });
    }
    d.wind = Math.max(0, d.wind - T.wind.swing * (arm === 'axe' ? T.wind.axe : 1) * (coat === 'plate' ? T.wind.plate : coat === 'light' ? T.wind.light : 1));
  }
  d.wind = Math.min(T.wind.full, d.wind + T.wind.back);
  for (const a of pack) if (a.held) a.held--;

  const left = pack.flatMap((a, i) => (isUp(a) ? [i] : []));
  if (!end) {
    if (!left.length) end = 'beaten';
    else if (k.runs && k.pack > 1 && left.length === 1) { pack[left[0]!]!.gone = true; acts.push({ is: 'flee', by: left[0]! }); end = 'beaten'; }
    else if (!party.some((p) => p.health > 0)) end = 'lost';
    // Somebody has to. It is whoever has most left, and the other one does the carrying.
    else if (d.health <= 0) { asked = 'done'; next(party.filter((p) => p.health > 0).reduce((a, b) => (b.health > a.health ? b : a)).who.id, 'step'); }
    else if (number >= T.rounds) end = 'bored';
    else if (asked === 'not yet' && d.health <= from / 2) asked = 'now';
  }
  return { ...t, party, bag, fight: { ...f, front, from, lit, asked, pack, rounds: [...f.rounds, { number, acts, front, wind: one(front).wind }], end } };
}

/** What can be said when it stops. Holding is always one of them. */
export function answers(t: Trip): readonly Answer[] {
  const f = t.fight;
  if (!f || f.asked !== 'now') return [];
  return [{ is: 'hold' }, ...spare(t, f.front).map((d): Answer => ({ is: 'swap', to: d.who.id })), ...t.bag.filter((b) => b !== 'bandages').map((thing): Answer => ({ is: 'use', thing }))];
}

/** Fight until it's over, or until there is something to ask. */
function fightOn(t: Trip, answer: Answer | null): Trip {
  let now = t, said = answer;
  while (!now.fight!.end) {
    now = goRound(now, said); said = null;
    if (now.fight!.asked === 'now' && !now.fight!.end) { if (answers(now).length > 1) return now; now = { ...now, fight: { ...now.fight!, asked: 'done' } }; }
  }
  return settle(now, answer);
}

function settle(t: Trip, answer: Answer | null): Trip {
  const f = t.fight!, end = f.end!, crowns = end === 'beaten' ? f.door.crowns : 0, fed = end === 'beaten' && f.door.loot === 'supper', first = f.rounds.flatMap((r) => r.acts), swapped = first.find((a) => a.is === 'swap' || a.is === 'step');
  const front = swapped && 'from' in swapped ? swapped.from : f.front, fought = new Set([front, ...first.flatMap((a) => ('to' in a ? [a.to] : []))]);
  // The others get their breath back while somebody is busy.
  const party = t.party.map((d) => (d.health <= 0 ? d : { ...d, health: Math.min(T.health, d.health + (fed ? T.supper.health : 0)), wind: Math.min(T.wind.full, d.wind + (fought.has(d.who.id) ? T.wind.front : T.wind.rest) + (fed ? T.supper.wind : 0)) }));
  const down = [...new Set(first.flatMap((a) => (a.is === 'bite' && a.floored ? [a.on] : [])))], hurt = first.reduce((n, a) => n + (a.is === 'bite' ? a.hurt : 0), 0);
  const log = [...t.log, { floor: t.floor, door: f.door, front, end, crowns, down, answer, hurt, last: f.front }];
  return end === 'lost' ? { ...t, party, pile: 0, at: 'over', log, out: 'carried' } : { ...t, party, pile: t.pile + crowns, at: 'stairs', log };
}

// ── What you can do ──────────────────────────────────────────────────────────
export function openDoor(t: Trip, which: Which, front: string): Trip {
  if (t.at !== 'doors') throw new Error('There is no door to open');
  if (delver(t, front).health <= 0) throw new Error('They can’t go first. They can’t stand up');
  const door: Door = doorsOf(t)[which], { pack, health } = T.foes[door.foe];
  return fightOn({ ...t, at: 'fight', fight: { door, front, from: delver(t, front).health, asked: 'not yet', pack: Array.from({ length: pack }, () => ({ health, full: health, held: 0, gone: false })), lit: false, rounds: [], end: null } }, null);
}
export function answer(t: Trip, a: Answer): Trip {
  if (!answers(t).some((x) => JSON.stringify(x) === JSON.stringify(a))) throw new Error('Nobody can do that now');
  return fightOn({ ...t, fight: { ...t.fight!, asked: 'done' } }, a);
}
/** A bandage, on the stairs. */
export function patchUp(t: Trip, id: string): Trip {
  const d = delver(t, id);
  if (t.at !== 'stairs' || !t.bag.includes('bandages') || d.health <= 0 || d.health >= T.health) throw new Error('Nothing to bandage');
  return { ...t, bag: t.bag.filter((b): b is Thing => b !== 'bandages'), party: t.party.map((p) => (p === d ? { ...p, health: Math.min(T.health, p.health + T.bandages) } : p)) };
}
export function deeper(t: Trip): Trip {
  if (!canGoDeeper(t)) throw new Error('Not from here');
  return { ...t, floor: t.floor + 1, at: 'doors', fight: null };
}
/** Up the stairs with all of it. */
export function goHome(t: Trip): Trip {
  if (t.at !== 'stairs') throw new Error('Not from here');
  return { ...t, at: 'over', out: 'home' };
}
