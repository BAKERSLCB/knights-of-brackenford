// The chariot race that runs itself: no drawing. Everything you decide, you decide before the start.
import TUNED from './tuned.json';
export type S = Record<string, number>; export type Rng = () => number; export type C = 'in' | 'wide' | 'ram';
export const dice = (n: number): Rng => { let s = n >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const TURNS = 6;
export const SLOTS = { cart: ['light', 'racer', 'war'], horses: ['sprint', 'stay', 'heavy'], fit: ['beak', 'spikes', 'sides', 'axle'], weapon: ['pole', 'axe', 'net', 'shield'], order: ['inside', 'hunt', 'save'] } as const;
export type Slot = keyof typeof SLOTS; export type Build = { [K in Slot]: (typeof SLOTS)[K][number] };
export const T = structuredClone(TUNED) as unknown as Record<'hull' | 'pace' | 'bend' | 'mass' | 'drain', Record<string, number>> & Record<Exclude<keyof typeof TUNED, 'hull' | 'pace' | 'bend' | 'mass' | 'drain'>, number>;
export interface Cart { d: S; h: S; b: Build; house?: string; bond?: string; pos: number; horse: number; hull: number; full: number; hurt: number; alone: boolean; nets: number; last?: C; out?: number; ko?: boolean }
export type What = 'clip' | 'wreck' | 'squeezed' | 'ram' | 'bounced' | 'missed' | 'clean' | 'rested' | 'crash' | 'strike' | 'blocked' | 'thrown' | 'chop' | 'net' | 'spiked' | 'up' | 'down';
/** `why` is the choice that did it, and `of` is whose choice it was. */
export interface Ev { who: number; what: What; on?: number; why?: Slot; of?: number; saved?: boolean }
export interface Race { all: Cart[]; k: number; blocked: [Partial<Record<C, boolean>>, Partial<Record<C, boolean>>]; odd: { turn: number; lane: 'in' | 'wide' } | null; R: Rng; calls: C[] }
export const cart = (d: S, h: S, b: Build, house?: string, bond?: string): Cart => ({ d, h, b, house, bond, pos: 0, horse: 100, hull: T.hull[b.cart]!, full: T.hull[b.cart]!, hurt: 0, alone: false, nets: 1 });
const bondDrive = (c: Cart): number => (c.bond === 'friends' ? 4 : c.bond === 'silent' ? -9 : 0), bondHit = (c: Cart): number => (c.bond === 'rivals' ? 6 : c.bond === 'silent' ? -9 : 0);
export const drive = (c: Cart): number => (c.d.speed! + c.d.piety!) / 2 + bondDrive(c) - (c.alone ? c.hurt * 5 : 0);
export const pace = (c: Cart): number => T.base + (drive(c) - 55) * .26 + T.pace[c.b.cart]! + T.pace[c.b.horses]! + T.pace[c.b.fit]! + T.pace[c.b.weapon]!;
export const mass = (c: Cart): number => T.mass[c.b.cart]! + T.mass[c.b.horses]! + (c.alone ? -8 : ((c.h.strength! + c.h.melee!) / 2 + bondHit(c) - 55) * .75);
export const arm = (c: Cart): number => (c.h.strength! + c.h.melee!) / 2 + bondHit(c);
export const inLane = (r: Race, lane: 'in' | 'wide'): boolean => !!r.blocked[r.k % 2]![lane] || (r.odd?.turn === r.k && r.odd.lane === lane);
export const clipAt = (r: Race | null, c: Cart): number => Math.max(.03, (T.clip - (drive(c) - 55) * .0045 - T.bend[c.b.cart]! * T.clipPer + (100 - c.horse) * .0012 + (r && inLane(r, 'in') ? T.wreckIn : 0)) * (c.b.fit === 'axle' ? T.axle : 1));
/** What the bars on the screen say, 0 to 100. */
export const BARS = ['Speed', 'Staying power', 'Cornering', 'Toughness', 'Ramming', 'Fighting'] as const;
export const bars = (c: Cart): number[] => [(pace(c) - 36) * 3.1, { sprint: 30, stay: 90, heavy: 58 }[c.b.horses], 100 - clipAt(null, c) * 230, T.hull[c.b.cart]! * 5 + (c.b.fit === 'sides' ? 12 : 0) + (c.b.weapon === 'shield' ? 14 : 0), 18 + mass(c) * 1.25 + (c.b.fit === 'beak' ? 26 : c.b.fit === 'spikes' ? 8 : 0), c.b.weapon === 'shield' ? 14 : arm(c) - 8 + (c.b.weapon === 'axe' ? 14 : c.b.weapon === 'pole' ? 10 : -6)].map((n) => Math.max(4, Math.min(100, n)));
export const near = (c: Cart, all: readonly Cart[]): Cart | undefined => { const n = all.filter((o) => o !== c && o.out === undefined && Math.abs(o.pos - c.pos) <= T.reach).sort((a, b) => Math.abs(a.pos - c.pos) - Math.abs(b.pos - c.pos)); return n.find((o) => o.pos >= c.pos) ?? n[0]; };
export const rank = (r: Race): number[] => r.all.map((c) => (c.out !== undefined ? 9 : r.all.filter((o) => o.out === undefined && o.pos > c.pos).length));
export function odds(r: Race, c: Cart): Record<C, number> {
  const w = { inside: { in: 3, wide: .7, ram: .5 }, hunt: { in: .8, wide: .7, ram: 3.2 }, save: r.k < 3 ? { in: .5, wide: 2.4, ram: .5 } : { in: 3.4, wide: .5, ram: .7 } }[c.b.order], v = { ...w };
  if (c.horse < 35) { v.in *= .4; v.wide = v.wide * 2 + .8; } if (c.horse > 85) v.wide *= .7; if (r.k === TURNS - 1) v.wide *= .25; if (c.hull <= 3) v.in *= .6; if (inLane(r, 'in')) v.in *= .6; if (inLane(r, 'wide')) v.wide *= .5; if (!near(c, r.all)) v.ram = 0; return v;
}
const pick = (R: Rng, w: Record<C, number>): C => { let x = R() * (w.in + w.wide + w.ram); for (const c of ['in', 'wide', 'ram'] as const) if ((x -= w[c]) < 0) return c; return 'in'; };
export function start(seed: number, all: Cart[], odd = true): Race { const R = dice(seed); for (const c of all) c.pos = R() * .5; const r = R(); return { all, k: 0, blocked: [{}, {}], odd: odd && r < T.odd ? { turn: 2 + Math.floor(R() * 2), lane: R() < .5 ? 'in' : 'wide' } : null, R, calls: [] }; }
const harm = (r: Race, i: number, by: number, dead: Set<number>): void => { const c = r.all[i]!; c.hull = Math.max(0, c.hull - by); if (c.hull <= 0) dead.add(i); };
const end = (r: Race, dead: Set<number>, ev: Ev[], lane: (i: number) => 'in' | 'wide' | null): void => { for (const i of dead) { if (r.all[i]!.out !== undefined) continue; r.all[i]!.out = r.k; const l = lane(i); if (l) r.blocked[r.k % 2]![l] = true; const by = [...ev].reverse().find((e) => (e.on === i && ['ram', 'chop'].includes(e.what)) || (e.who === i && ['clip', 'wreck', 'spiked', 'bounced'].includes(e.what))); ev.push({ who: i, what: 'crash', on: by && by.on === i ? by.who : by?.what === 'spiked' ? by.on : undefined, why: 'cart', of: i }); } };
/** Down the straight: the horses run, and whoever stands behind the driver uses what they were given. */
export function straight(r: Race): Ev[] {
  const { all, R } = r, ev: Ev[] = [], was = rank(r), dead = new Set<number>(), up = (c: Cart): boolean => c.out === undefined;
  for (const c of all) if (up(c)) c.pos += (pace(c) - 55) * T.lead + (c.horse - 60) * T.horse + (R() - .5) * 2 * T.noise;
  for (const i of all.map((_, n) => n).sort(() => R() - .5)) { const c = all[i]!; if (!up(c) || c.alone || c.b.weapon === 'shield') continue; const o = near(c, all); if (!o) continue; const j = all.indexOf(o), w = c.b.weapon;
    if (w === 'net') { if (!c.nets || (o.pos < c.pos && r.k < 3) || R() > .6) continue; c.nets--; if (R() < T.netAt + (arm(c) - 55) * .012) { o.pos -= T.net; ev.push({ who: i, what: 'net', on: j, why: 'weapon', of: i }); } else ev.push({ who: i, what: 'blocked', on: j, why: 'weapon', of: i }); continue; }
    if (R() > (c.b.order === 'hunt' ? .75 : .55)) continue; const guard = o.alone ? 0 : (o.h.defense! - 55) * .006, k = (o.b.weapon === 'shield' && !o.alone ? T.guard : 1), p = (w === 'pole' ? T.pole : T.blow) + (arm(c) - 55) * .013 - guard;
    if (w === 'axe') { if (R() < p * (k < 1 ? .7 : 1)) { harm(r, j, T.axe, dead); ev.push({ who: i, what: 'chop', on: j, why: 'weapon', of: i }); } else ev.push({ who: i, what: 'blocked', on: j, why: k < 1 ? 'weapon' : undefined, of: j }); }
    else { const high = o.b.fit === 'sides' ? T.high : 1, x = R(); if (x < p * k * high) { o.hurt++; o.pos -= .22; if (!o.alone && (o.hurt >= 2 || R() < T.hurl)) { o.alone = true; o.hurt = 0; ev.push({ who: i, what: 'thrown', on: j, why: 'weapon', of: i }); } else ev.push({ who: i, what: 'strike', on: j, why: 'weapon', of: i }); } else ev.push({ who: i, what: 'blocked', on: j, why: x < p ? (k < 1 && x > p * k ? 'weapon' : 'fit') : undefined, of: j }); }
  }
  end(r, dead, ev, () => null); const now = rank(r), me = all[0]!; if (up(me) && now[0] !== was[0] && r.k) { const better = now[0]! < was[0]!; ev.push({ who: 0, what: better ? 'up' : 'down', of: 0, why: better ? (T.pace[me.b.horses]! > T.pace[me.b.cart]! || (me.b.horses === 'stay' && r.k > 2) ? 'horses' : 'cart') : me.horse < 45 ? 'horses' : 'cart' }); }
  return ev;
}
export function corner(r: Race): Ev[] {
  const { all, R } = r, ev: Ev[] = [], d = all.map(() => 0), up = (i: number): boolean => all[i]!.out === undefined, dead = new Set<number>(), calls = r.calls = all.map((c, i) => (up(i) ? pick(R, odds(r, c)) : 'wide')), aim = all.map((c, i) => (up(i) && calls[i] === 'ram' ? all.indexOf(near(c, all)!) : -1));
  const ins = all.flatMap((c, i) => (up(i) && calls[i] === 'in' ? [[i, drive(c) + T.bend[c.b.cart]! + mass(c) + R() * 60] as const] : [])).sort((a, b) => b[1] - a[1]), best = ins[0]?.[0];
  all.forEach((c, i) => { if (!up(i)) return; const soft = c.b.horses, tire = (n: number): void => { c.horse = Math.max(0, c.horse - n * T.drain[soft]!); }, wall = c.b.fit === 'axle' ? .7 : 1;
    if (calls[i] === 'in') { d[i]! += T.inGain; const p = clipAt(r, c), x = R(); if (x < p) { harm(r, i, T.clipHit * wall, dead); d[i]! -= T.clipLose; ev.push({ who: i, what: inLane(r, 'in') ? 'wreck' : 'clip', why: c.b.cart === 'war' ? 'cart' : 'order', of: i }); } else if (ins.length > 1 && i !== best) { d[i]! -= T.jam; ev.push({ who: i, what: 'squeezed', on: best }); if (all[best!]!.b.fit === 'spikes') { harm(r, i, T.spikes * .7, dead); ev.push({ who: i, what: 'spiked', on: best, why: 'fit', of: best }); } } else ev.push({ who: i, what: 'clean', why: c.b.fit === 'axle' && x < p / T.axle ? 'fit' : c.b.cart === 'light' ? 'cart' : 'order', of: i, saved: c.b.fit === 'axle' && x < p / T.axle }); tire(T.inTire); }
    if (calls[i] === 'wide') { d[i]! -= T.wideLose; c.horse = Math.min(100, c.horse + T.rest); if (inLane(r, 'wide') && R() < T.wreckWide) { harm(r, i, T.clipHit * wall, dead); ev.push({ who: i, what: 'wreck' }); } else ev.push({ who: i, what: 'rested', why: 'order', of: i }); }
    if (calls[i] === 'ram') { tire(T.ramTire); const j = aim[i]!, o = all[j]!; if (calls[j] === 'wide' && R() < (o.b.fit === 'axle' ? .25 : .5)) { d[i]! -= T.miss; ev.push({ who: i, what: 'missed', on: j, why: 'order', of: i }); } else if (R() < 1 / (1 + Math.exp(-(mass(c) - mass(o) + (calls[j] === 'in' ? 16 : 4) + (c.b.fit === 'beak' ? 6 : 0) + (o.b.fit === 'axle' ? T.stick : 0)) / T.wild))) { const hit = Math.max(1, T.ram + (mass(c) - mass(o)) * T.ramMass + (c.b.fit === 'beak' ? T.beak : 0)) * (o.b.weapon === 'shield' && !o.alone ? 1 - T.brace * .5 : 1); harm(r, j, hit, dead); d[j]! -= T.ramThrow; d[i]! += T.ramGain; ev.push({ who: i, what: 'ram', on: j, why: c.b.fit === 'beak' ? 'fit' : T.mass[c.b.cart]! + T.mass[c.b.horses]! > 20 ? 'cart' : 'order', of: i }); } else { d[i]! -= T.lose; ev.push({ who: i, what: 'bounced', on: j, why: T.mass[c.b.cart]! < T.mass[o.b.cart]! ? 'cart' : 'order', of: i }); }
      if (o.b.fit === 'spikes' && !ev.some((e) => e.who === i && e.what === 'missed')) { harm(r, i, T.spikes, dead); ev.push({ who: i, what: 'spiked', on: j, why: 'fit', of: j }); } if (c.b.fit === 'spikes' && ev.some((e) => e.who === i && e.what === 'ram')) { harm(r, j, T.spikes * .6, dead); ev.push({ who: j, what: 'spiked', on: i, why: 'fit', of: i }); } } });
  all.forEach((c, i) => { if (up(i)) { c.pos += d[i]!; c.last = calls[i]; } }); end(r, dead, ev, (i) => (calls[i] === 'in' ? 'in' : 'wide')); r.k++; return ev;
}
export const over = (r: Race): boolean => r.k >= TURNS || r.all.filter((c) => c.out === undefined).length <= 1;
export const order = (r: Race): number[] => r.all.map((_, i) => i).sort((a, b) => { const x = r.all[a]!, y = r.all[b]!; return (y.out ?? 99) - (x.out ?? 99) || y.pos - x.pos; });
export const HOUSES = ['soup', 'hedge', 'cows', 'noon', 'bills', 'moon', 'blunt'];
const B = (cart: Build['cart'], horses: Build['horses'], fit: Build['fit'], weapon: Build['weapon'], order: Build['order']): Build => ({ cart, horses, fit, weapon, order });
export const USUAL: Record<string, Build> = { soup: B('war', 'heavy', 'sides', 'shield', 'inside'), hedge: B('racer', 'stay', 'axle', 'pole', 'inside'), cows: B('racer', 'stay', 'axle', 'shield', 'save'), noon: B('light', 'sprint', 'sides', 'net', 'save'), bills: B('racer', 'sprint', 'spikes', 'pole', 'inside'), moon: B('light', 'heavy', 'spikes', 'axe', 'hunt'), blunt: B('war', 'heavy', 'beak', 'axe', 'hunt') };
export const any = (R: Rng): Build => Object.fromEntries(Object.entries(SLOTS).map(([k, v]) => [k, v[Math.floor(R() * v.length)]])) as Build;
/** What a house turns up with: its usual, with one thing changed. Lord Grubb copies yours. */
export function turnout(R: Rng, house: string, yours?: Build): Build { if (house === 'hedge' && yours) return { ...yours }; const x = any(R); if (house === 'moon') return x; const b = { ...USUAL[house]! } as Record<string, string>, k = (['cart', 'horses', 'fit', 'weapon'] as const)[Math.floor(R() * 4)]!; b[k] = x[k]; return b as unknown as Build; }
export const flat = (n: number): S => ({ strength: n, speed: n, defense: n, melee: n, piety: n, archery: n });
export function play(r: Race): Race { while (!over(r)) { straight(r); if (over(r)) break; corner(r); } return r; }
