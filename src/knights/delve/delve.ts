// src/knights/delve/delve.ts — three knights, a hole, and one question on every floor: deeper, or home?
//
// Everything is plain data and every call returns a new trip. Each round has its own dice, made from the seed, the floor and its number,
// and always throws the same number of them: another weapon changes what the dice mean, never which dice come next.
import { guarding, hitting, PAIR_ARMOURS, PAIR_WEAPONS, type PairFighter } from '../pairs';
import { branch } from '../people/roll';
import { holeOf } from './hole';
import { DELVE_TUNING as T } from './tuning';
import { THINGS, type Answer, type BiteHow, type BlowHow, type Delver, type DelveAct, type DelveFight, type DelveWhy, type Door, type Doors, type FetchSetup, type Fiend, type Foe, type Thing, type Trip, type TripSetup, type Which } from './types';

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));

function setOut({ seed, party, bag, hard, pays }: TripSetup): Trip {
  if (!Number.isInteger(seed)) throw new Error('A trip needs a whole-number seed');
  for (const p of party) if (!PAIR_WEAPONS.includes(p.weapon.kind) || !PAIR_ARMOURS.includes(p.armour.kind)) throw new Error(`${p.name} can’t go down there with that`);
  if (bag.length > T.bag || new Set(bag).size !== bag.length || bag.some((b) => !THINGS.includes(b))) throw new Error('That isn’t something you can bring');
  return { seed: seed >>> 0, party: party.map((who) => ({ who, health: T.health, wind: T.wind.full })), bag: [...bag], floor: 1, pile: 0, at: 'doors', fight: null, log: [], out: null, ...(hard ? { hard } : {}), ...(pays !== undefined && pays !== 1 ? { pays } : {}) };
}
const different = (party: readonly PairFighter[]): number => new Set(party.map((p) => p.id)).size;
export function startTrip(setup: TripSetup): Trip {
  if (setup.party.length !== T.party || different(setup.party) !== T.party) throw new Error(`It takes ${T.party} different knights`);
  return setOut(setup);
}
/** Back down for somebody who was left: anybody who can stand, straight to the last floors before them. */
export function startFetch({ fetch, ...setup }: FetchSetup): Trip {
  const { party } = setup;
  if (!party.length || party.length > T.party || different(party) !== party.length || party.some((p) => p.id === fetch.who.id)) throw new Error(`It takes one to ${T.party} different knights, and not whoever is down there`);
  return { ...setOut(setup), floor: Math.max(1, fetch.floor - T.fetch.floors + 1), fetch };
}

// ── Who is where ─────────────────────────────────────────────────────────────
/** The two doors on their floor. The hole itself is shared, so a harder one is always a new pair. */
export function doorsOf({ seed, floor, hard = 0, pays = 1, fetch }: Pick<Trip, 'seed' | 'floor' | 'hard' | 'pays' | 'fetch'>): Doors {
  const plain = holeOf(seed)[floor - 1]!;
  if (fetch) {
    // Nobody is here for the crowns, so a chest is only a box, and nothing guards it any harder.
    const bare = (d: Door): Door => ({ foe: d.foe, tell: d.tell, loot: d.loot === 'supper' ? 'supper' : 'coins', crowns: 0, fierce: d.fierce + hard - (d.loot === 'chest' ? T.loot.chest.fierce - T.loot.coins.fierce : 0) }), [a, b] = [bare(plain[0]), bare(plain[1])];
    // It is still there, and whatever else is there isn't another of it.
    return floor < fetch.floor ? [a, b] : [{ ...a, foe: fetch.foe, tell: fetch.tell }, b.foe === fetch.foe ? { ...b, foe: a.foe, tell: a.tell } : b];
  }
  const as = (d: Door): Door => ({ ...d, fierce: d.fierce + hard, crowns: Math.round(d.crowns * pays) });
  return hard || pays !== 1 ? [as(plain[0]), as(plain[1])] : plain;
}
export const delver = (t: Pick<Trip, 'party'>, id: string): Delver => { const d = t.party.find((p) => p.who.id === id); if (!d) throw new Error(`${id} stayed at home`); return d; };
export const standing = ({ party }: Pick<Trip, 'party'>): readonly Delver[] => party.filter((d) => d.health > 0);
export const fallen = ({ party }: Pick<Trip, 'party'>): readonly Delver[] => party.filter((d) => d.health <= 0);
/** Whoever is standing, isn't in front and isn't carrying anybody. With one down, whoever isn't in front has their hands full. */
export const spare = (t: Pick<Trip, 'party'>, front: string): readonly Delver[] => (fallen(t).length ? [] : standing(t).filter((d) => d.who.id !== front));
/** Two can't be carried and have somebody left to go first. */
export const canGoDeeper = (t: Trip): boolean => t.at === 'stairs' && t.floor < lastFloor(t) && (!fallen(t).length || standing(t).length >= 2);
export const lastFloor = ({ fetch }: Pick<Trip, 'fetch'>): number => fetch?.floor ?? T.floors;
/** Past the Black Door, where a knight weighs what the crowns do. */
export const isBelow = ({ floor }: Pick<Trip, 'floor'>): boolean => floor > T.black;
/** What has to be left down there to carry anybody out: half of the crowns from past the Black Door, because half the hands are busy. */
export const carryCost = (t: Pick<Trip, 'party' | 'log'>): number => (fallen(t).length ? Math.ceil(t.log.reduce((n, l) => n + (isBelow(l) ? l.crowns : 0), 0) * T.carry) : 0);
/** What they would walk out with from here. */
export const homeWith = (t: Pick<Trip, 'party' | 'log' | 'pile'>): number => t.pile - carryCost(t);
/** Whoever could be left here, as far as the hole cares: the only one down, below the Black Door, with two to go on without them, and nobody left yet. Whether the house would is its own business (game/delve.ts). */
export const couldLeave = (t: Trip): Delver | null => (t.at === 'stairs' && isBelow(t) && !t.wall?.taken && !t.left && !t.fetch && fallen(t).length === 1 && standing(t).length === 2 ? fallen(t)[0]! : null);
/** Whether this trip has got to whoever it was for, and got them out. */
export const gotThem = (t: Trip): boolean => t.out === 'home' && !!t.fetch && t.party.some((d) => d.who.id === t.fetch!.who.id);

// ── The odds of it ───────────────────────────────────────────────────────────
interface Push { by: number; why: DelveWhy }
const most = (all: readonly Push[]): DelveWhy | null => all.reduce<Push | null>((a, b) => (!a || Math.abs(b.by) > Math.abs(a.by) ? b : a), null)?.why ?? null;
/** Whether what somebody has is right for it, wrong for it, or neither. */
export const suits = (foe: Foe, { weapon, armour }: Pick<PairFighter, 'weapon' | 'armour'>): { weapon: -1 | 0 | 1; armour: -1 | 0 | 1 } => {
  const f = T.foes[foe], is = <K>(k: K, { good, bad }: { good: K; bad: K }): -1 | 0 | 1 => (k === good ? 1 : k === bad ? -1 : 0);
  return { weapon: is(weapon.kind, f.weapon), armour: is(armour.kind, f.armour) };
};
const by = (n: -1 | 0 | 1, { good, bad }: { good: number; bad: number }): number => (n > 0 ? good : n < 0 ? bad : 0);

const inside = ({ low, high }: { low: number; high: number }, u: number): number => low + u * (high - low), middle = (r: { low: number; high: number }): number => inside(r, 0.5);

type Facing = Pick<DelveFight, 'door' | 'lit'>;
function biteOf({ door: { foe, fierce }, lit }: Facing, { who, wind }: Delver, reeling = false): { edge: number; pushes: readonly Push[] } {
  const f = T.foes[foe], pushes: Push[] = [{ by: by(suits(foe, who).armour, T.armour), why: 'armour' }, { by: who.weapon.kind === 'sword' ? -T.shield : 0, why: 'shield' }, { by: wind < T.wind.low ? T.wind.open : 0, why: 'wind' }];
  const guard = f.holy ? who.stats.piety : guarding(who), skill = (fierce - guard - (who.armour.step ?? 0) * T.step) / T.stat;
  return { edge: clamp(f.bite + pushes.reduce((n, p) => n + p.by, 0) + skill - (lit ? T.lit : 0) - (reeling ? T.reeling : 0), T.edge.min, T.edge.max), pushes };
}
function blowOf({ door: { foe, fierce } }: Pick<DelveFight, 'door'>, { who, wind }: Delver, held: boolean): { edge: number; pushes: readonly Push[] } {
  const pushes: Push[] = [{ by: by(suits(foe, who).weapon, T.weapon), why: 'weapon' }, { by: held ? T.held : 0, why: 'held' }, { by: wind < T.wind.low ? -T.wind.aim : 0, why: 'wind' }];
  const hits = T.foes[foe].holy ? (hitting(who) + who.stats.piety) / 2 : hitting(who), skill = (hits + (who.weapon.step ?? 0) * T.step - fierce) / T.stat;
  return { edge: clamp(T.edge.base + pushes.reduce((n, p) => n + p.by, 0) + skill, T.edge.min, T.edge.max), pushes };
}
/** One throw of the dice, 0 to 1, as what happened. The lower it is the harder it lands. */
const blowHow = (edge: number, u: number): BlowHow => { const { glance, shove } = T.nearly.blow, off = (u - edge) / (1 - edge); return u < edge * T.big ? 'deep' : u < edge ? 'cut' : off < glance ? 'glance' : off < glance + shove ? 'shove' : 'miss'; };
/** What doesn't land goes by what they have on, if it is right for it: iron rings, and a padded coat isn't there. */
function biteHow(edge: number, u: number, foe: Foe, who: PairFighter): BiteHow {
  const { scrape, shove } = T.nearly.bite, off = (u - edge) / (1 - edge);
  if (u < edge) return u < edge * T.big ? 'maul' : 'bite';
  if (suits(foe, who).armour > 0) return off > 0.8 ? 'scrape' : who.armour.kind === 'light' ? 'dodge' : 'clang';
  if (off < scrape) return 'scrape';
  if (off < scrape + shove) return who.weapon.kind === 'sword' ? 'clang' : 'shove';
  return 'miss';
}

/** Roughly what it would cost somebody to beat what is left of it, in health, and how many rounds. For the bots, and for nobody else. */
export function costOf(f: Facing & { left?: number }, d: Delver): { health: number; rounds: number } {
  const k = T.foes[f.door.foe], left = f.left ?? k.pack * k.health, tired = { ...d, wind: Math.max(0, d.wind - 20) }, a = blowOf(f, tired, false).edge, b = biteOf(f, tired).edge, big = T.big, { glance, shove } = T.nearly.blow;
  const lands = (a * (big * middle(T.blow.deep) + (1 - big) * middle(T.blow.cut)) + (1 - a) * (glance * middle(T.blow.glance) + shove * T.blow.shove)) * T.force[d.who.weapon.kind], rounds = left / lands;
  const takes = b * (big * middle(T.bite.maul) + (1 - big) * middle(T.bite.bite)) * k.force + (1 - b) * 0.4, many = k.pack > 1 ? 1 + (k.pack - 1) * T.comes * 0.5 : 1;
  return { health: rounds * takes * many, rounds };
}
/** What each of them has left, 0 to 1. It is what the page shows, and most of who wins a rush. */
export const leftIn = (t: Pick<Trip, 'party'>, f: Pick<DelveFight, 'pack' | 'front'>): { mine: number; theirs: number } => ({ mine: delver(t, f.front).health / T.health, theirs: f.pack.reduce((n, a) => n + (isUp(a) ? a.health : 0), 0) / f.pack.reduce((n, a) => n + a.full, 0) });
/** How often whoever is in front would win a rush. Never shown: the page shows the two bars. */
export function rushOdds(t: Pick<Trip, 'party'>, f: DelveFight): number {
  const { mine, theirs } = leftIn(t, f), { who, wind } = delver(t, f.front), s = suits(f.door.foe, who), r = T.rush, holy = T.foes[f.door.foe].holy;
  return clamp(r.even + r.share * (mine - theirs) + r.gear * (s.weapon + s.armour) + ((holy ? who.stats.piety : (hitting(who) + guarding(who)) / 2) - f.door.fierce) / r.stat + (wind < T.wind.low ? r.wind : 0), r.min, r.max);
}

// ── The fight ────────────────────────────────────────────────────────────────
function isUp(a: Fiend): boolean { return a.health > 0 && !a.gone; }
export const stillUp = ({ pack }: Pick<DelveFight, 'pack'>): number[] => pack.flatMap((a, i) => (isUp(a) ? [i] : []));

/** One round. `answer` is what you said just before it, if you did. */
function goRound(t: Trip, answer: Answer | null): Trip {
  const f = t.fight!, { foe } = f.door, k = T.foes[foe], number = f.rounds.length + 1, rng = branch(t.seed, `floor ${t.floor} round ${number}`);
  const swing = { hit: rng.next(), hurt: rng.next() }, rush = rng.next(), dice = f.pack.map(() => ({ comes: rng.next(), hit: rng.next(), hurt: rng.next() }));
  const pack = f.pack.map((a) => ({ ...a })), party = t.party.map((d) => ({ ...d })), acts: DelveAct[] = [], one = (id: string): Delver => party.find((d) => d.who.id === id)!, up = (): number[] => stillUp({ pack });
  let { front, from, lit, asked, rushAt } = f, end: DelveFight['end'] = null, bag = t.bag, ran: string | null = null;
  const next = (to: string, is: 'swap' | 'step'): void => { acts.push({ is, from: front, to }); front = to; from = one(to).health; };
  const strike = (i: number, hurt: number): number => { const a = pack[i]!; a.health = Math.max(0, a.health - hurt); return a.health; };
  /** The first time something is more than half gone, something of its is gone for good. */
  const comesOff = (i: number): boolean => { const a = pack[i]!; if (pack.some((x) => x.lost) || a.health > a.full / 2) return false; a.lost = true; return true; };

  if (answer?.is === 'swap') {
    ran = answer.to; next(answer.to, 'swap');
    // It had forgotten they were there, so all of it turns round to look, and none of it is biting anybody.
    if (answer.to === t.fetch?.who.id) for (const a of pack) if (isUp(a)) a.held = Math.max(a.held, 1);
  }
  if (answer?.is === 'use') {
    const { thing } = answer, right = k.stops[thing] ?? 0, fed = thing === 'bread' && foe === 'goose';
    bag = bag.filter((b) => b !== thing); acts.push({ is: 'use', thing, works: right > 0 || fed });
    if (thing === 'torch') lit = right > 0;
    // The wrong thing still has to be looked at.
    for (const a of pack) if (isUp(a)) a.held = Math.max(a.held, right || T.puzzled);
    // All it ever wanted.
    if (fed) { pack[0]!.gone = true; acts.push({ is: 'flee', by: 0 }); end = 'beaten'; }
  }

  const last = !end && number >= rushAt;
  if (answer?.is === 'finish' || last) {
    // ── Everything, once ─────────────────────────────────────────────────────
    const won = rush < rushOdds({ party }, { ...f, front, pack }), d = one(front);
    if (won) for (const i of up()) { if (!pack.some((x) => x.lost)) pack[i]!.lost = true; pack[i]!.health = 0; }
    else { d.health = 0; let more = T.rush.costs; for (const i of up()) { const has = pack[i]!.health, take = Math.min(more, has - 1); strike(i, take); more -= take; } rushAt = number + T.again; }
    acts.push({ is: 'rush', by: front, last: answer?.is !== 'finish', won, left: pack.map((a) => a.health) });
  } else if (!end) {
    const free = up().filter((i) => !pack[i]!.held), coming = free.filter((i, n) => n === number % free.length || dice[i]!.comes < T.comes);
    for (const i of coming) {
      const d = one(front), a = pack[i]!, roll = dice[i]!;
      if (d.health <= 0) break;
      // Whoever runs in is always bitten on the way, by whatever was coming, but never badly.
      const { edge, pushes } = biteOf({ door: f.door, lit }, d, a.reeling), met = ran === front, hit = roll.hit, how = met ? 'bite' : biteHow(edge, hit, foe, d.who), why = (better: boolean): DelveWhy | null => (met ? null : most(pushes.filter((p) => (better ? p.by < 0 && hit < edge - p.by : p.by > 0 && hit >= edge - p.by))));
      ran = null; a.reeling = how === 'dodge';
      const hurt = how === 'maul' || how === 'bite' ? Math.max(1, Math.round(inside(T.bite[how], met ? 0 : roll.hurt) * k.force)) : how === 'scrape' ? T.bite.scrape : 0, back = (how === 'clang' && a.health > 1) || (how === 'dodge' && a.health > 1) ? 1 : 0;
      d.health = Math.max(0, d.health - hurt); a.health -= back;
      if (how === 'shove' || how === 'clang') d.wind = Math.max(0, d.wind - T.bite[how]);
      acts.push({ is: 'bite', by: i, on: front, how, hurt, left: d.health, back, floored: !d.health, because: how === 'dodge' ? 'armour' : how === 'clang' ? (suits(foe, d.who).armour > 0 ? 'armour' : 'shield') : why(!hurt) });
    }
    const d = one(front), left = up();
    if (d.health > 0 && left.length) {
      // And there is all that running behind their first swing, so it always lands, and it is always the big one.
      const on = left.reduce((x, y) => (pack[y]!.health < pack[x]!.health ? y : x)), a = pack[on]!, { edge, pushes } = blowOf(f, d, a.held > 0 || a.reeling), flying = answer?.is === 'swap', how = flying ? 'deep' : blowHow(edge, swing.hit);
      const hurt = how === 'miss' ? 0 : how === 'shove' ? T.blow.shove : Math.max(1, Math.round((inside(T.blow[how], swing.hurt) + (flying ? T.flying : 0)) * T.force[d.who.weapon.kind])), lands = how === 'deep' || how === 'cut';
      strike(on, hurt); a.reeling = how === 'shove';
      acts.push({ is: 'blow', by: front, on, how, hurt, left: a.health, killed: !a.health, off: hurt > 0 && comesOff(on), because: flying ? 'run' : most(pushes.filter((p) => (lands ? p.by > 0 && swing.hit >= edge - p.by : p.by < 0 && swing.hit < edge - p.by))) });
      d.wind = Math.max(0, d.wind - T.wind.swing * (d.who.weapon.kind === 'axe' ? T.wind.axe : 1) * (d.who.armour.kind === 'plate' ? T.wind.plate : d.who.armour.kind === 'light' ? T.wind.light : 1));
    }
  }
  const d = one(front); d.wind = Math.min(T.wind.full, d.wind + T.wind.back);
  for (const a of pack) if (a.held) a.held--;

  if (!end) {
    const left = up();
    if (!left.length) end = 'beaten';
    else if (k.runs && k.pack > 1 && left.length === 1) { pack[left[0]!]!.gone = true; acts.push({ is: 'flee', by: left[0]! }); end = 'beaten'; }
    else if (!party.some((p) => p.health > 0)) end = 'lost';
    // Somebody has to. It is whoever has most left, and the other one does the carrying.
    else if (d.health <= 0) { asked = 'done'; rushAt = Math.max(rushAt, number + T.again); next(party.filter((p) => p.health > 0).reduce((a, b) => (b.health > a.health ? b : a)).who.id, 'step'); }
    else if (asked === 'not yet' && (d.health <= from * T.ask.mine || leftIn({ party }, { pack, front }).theirs <= T.ask.theirs || number >= T.ask.rounds)) asked = 'now';
  }
  return { ...t, party, bag, fight: { ...f, front, from, lit, asked, rushAt, pack, rounds: [...f.rounds, { number, acts, front, wind: one(front).wind }], end } };
}

/** What can be said when it stops. Going on as they are is always one of them, and so is finishing it. */
export function answers(t: Trip): readonly Answer[] {
  const f = t.fight;
  if (!f || f.asked !== 'now') return [];
  // Whoever they came for can always get up, even when everybody else has their hands full. It is what they have been lying there thinking about.
  const free = spare(t, f.front), theirs = standing(t).find((d) => d.who.id === t.fetch?.who.id && d.who.id !== f.front), ready = theirs && !free.includes(theirs) ? [...free, theirs] : free;
  return [{ is: 'finish' }, { is: 'hold' }, ...ready.map((d): Answer => ({ is: 'swap', to: d.who.id })), ...t.bag.filter((b) => b !== 'bandages').map((thing): Answer => ({ is: 'use', thing }))];
}

/** Fight until it's over, or until there is something to ask. */
function fightOn(t: Trip, answer: Answer | null): Trip {
  let now = t, said = answer;
  while (!now.fight!.end) {
    now = goRound(now, said); said = null;
    if (now.fight!.asked === 'now' && !now.fight!.end) return now;
  }
  return settle(now, answer);
}

function settle(t: Trip, answer: Answer | null): Trip {
  const f = t.fight!, end = f.end!, won = end === 'beaten', crowns = won ? f.door.crowns : 0, fed = won && f.door.loot === 'supper', first = f.rounds.flatMap((r) => r.acts), swapped = first.find((a) => a.is === 'swap' || a.is === 'step');
  const front = swapped && 'from' in swapped ? swapped.from : f.front, fought = new Set([front, ...first.flatMap((a) => ('to' in a ? [a.to] : []))]);
  // The others get their breath back while somebody is busy.
  const party = t.party.map((d) => (d.health <= 0 ? d : { ...d, health: Math.min(T.health, d.health + (fed ? T.supper.health : 0)), wind: Math.min(T.wind.full, d.wind + (fought.has(d.who.id) ? T.wind.front : T.wind.rest) + (fed ? T.supper.wind : 0)) }));
  const down = [...new Set(first.flatMap((a) => (a.is === 'bite' && a.floored ? [a.on] : a.is === 'rush' && !a.won ? [a.by] : [])))], hurt = first.reduce((n, a) => n + (a.is === 'bite' ? a.hurt : 0), 0);
  const log = [...t.log, { floor: t.floor, door: f.door, front, end, crowns, down, answer, hurt, last: f.front, rushed: first.some((a) => a.is === 'rush' && a.won) }];
  return end === 'lost' ? { ...t, party, pile: 0, at: 'over', log, out: 'carried' } : { ...t, party, pile: t.pile + crowns, at: 'stairs', log };
}

/** A bell wakes whatever is in there. Check the leader and what is still in the bag, before the first bite.
 *  Unhooking it doesn't use the net or torch up. Once inside, a swap or a spent tool never changes the guard. */
export function rings({ bag, party }: Pick<Trip, 'bag' | 'party'>, { bell }: Door, leader: Delver): boolean {
  if (bell === 'spear') return !party.some((p) => p.health > 0 && p.who.weapon.kind === bell);
  return bell === 'lift' ? leader.health < T.bell.lift : !!bell && !bag.includes(bell);
}
export function guarded(t: Trip, door: Door, leader: Delver): Door {
  if (!door.bell || door.alert !== undefined) return door;
  const alert = rings(t, door, leader), change = alert ? T.bell.alarm : door.bell === 'lift' ? 0 : -T.bell.quiet;
  return { ...door, alert, fierce: door.fierce + change };
}

// ── What you can do ──────────────────────────────────────────────────────────
export function openDoor(t: Trip, which: Which, front: string): Trip {
  if (t.at !== 'doors') throw new Error('There is no door to open');
  const leader = delver(t, front);
  if (leader.health <= 0) throw new Error('They can’t go first. They can’t stand up');
  const door = guarded(t, doorsOf(t)[which], leader), { pack, health } = T.foes[door.foe], there = t.fetch && t.floor === lastFloor(t) ? [{ who: t.fetch.who, health: T.fetch.health, wind: T.wind.full }] : [];
  return fightOn({ ...t, party: [...t.party, ...there], at: 'fight', fight: { door, front, from: delver(t, front).health, asked: 'not yet', pack: Array.from({ length: pack }, () => ({ health, full: health, held: 0, reeling: false, lost: false, gone: false })), lit: false, rushAt: T.rounds, rounds: [], end: null } }, null);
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
/** Leave whoever is down where they are, and go on with both hands free. The only thing in the game that can end with somebody dead, so it is never done for anybody. */
export function leave(t: Trip, id: string): Trip {
  const d = couldLeave(t);
  if (!d || d.who.id !== id) throw new Error('Nobody can be left here');
  const by = [...t.log].reverse().find((l) => l.down.includes(id)) ?? t.log[t.log.length - 1]!;
  return { ...t, party: t.party.filter((p) => p !== d), left: { who: d.who, floor: t.floor, foe: by.door.foe, tell: by.door.tell } };
}
/** Up the stairs with all of it, or with as much as leaves room for whoever has to be carried. */
export function goHome(t: Trip): Trip {
  if (t.at !== 'stairs') throw new Error('Not from here');
  return { ...t, pile: homeWith(t), at: 'over', out: 'home' };
}
