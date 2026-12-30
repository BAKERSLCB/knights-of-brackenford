// src/knights/pairs/pairs.ts — two against two on foot, from the first swing to the verdict.
//
// Everything is chosen before it starts. It is plain data and every exchange returns a new one. Each
// exchange has its own dice, made from the seed and its number, and always throws the same number of
// them: a different weapon changes what the dice mean, never which dice come next.
import { other, SIDES } from '../../match/joust';
import { branch } from '../people/roll';
import { isSolo, soloExchange } from './solo';
import { PAIRS_TUNING as T, SOLO_TUNING } from './tuning';
import {
  IF_DOWN, PAIR, PAIR_ARMOURS, PAIR_WEAPONS, STANCES, WAYS_TO_FIGHT,
  type Because, type Doing, type Exchange, type Fetch, type PairBlow, type PairFighter, type PairMan, type PairsFight, type PairsSetup, type PairsSide, type PairsVerdict, type Reason, type Side,
} from './types';

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
const isUp = (m: PairMan): boolean => m.health > 0;

/** How good somebody is at hitting, out of 100, before what they carry. */
export const hitting = ({ stats: s }: Pick<PairFighter, 'stats'>): number => (s.strength + s.melee) / 2;
/** And at not being hit. */
export const guarding = ({ stats: s }: Pick<PairFighter, 'stats'>): number => (s.defense + s.speed) / 2;

/** The hurt somebody takes into the next round. */
export const stillHurt = ({ full, health }: Pick<PairMan, 'full' | 'health'>, healer: boolean): number =>
  (healer ? Math.min(T.between.healed, full - health) : Math.ceil((full - health) * T.between.stays));

export function startPairs({ seed, left, right }: PairsSetup): PairsFight {
  if (!Number.isInteger(seed)) throw new Error('A pairs fight needs a whole-number seed');
  const solo = isSolo({ orders: { left: left.orders, right: right.orders }, men: [...left.team, ...right.team] }), full = solo ? SOLO_TUNING.health : T.health;
  const line = ({ team, orders }: PairsSide, side: Side): PairMan[] => {
    if (team.length < 1 || team.length > PAIR) throw new Error(`A side is one or ${PAIR} knights`);
    if (!WAYS_TO_FIGHT.includes(orders.way) || !IF_DOWN.includes(orders.down) || (orders.stance && !STANCES.includes(orders.stance))) throw new Error('Not something you can tell a pair to do');
    return team.map((who) => {
      if (!PAIR_WEAPONS.includes(who.weapon.kind) || !PAIR_ARMOURS.includes(who.armour.kind)) throw new Error(`${who.name} can’t fight on foot with that`);
      return { who, side, health: clamp(full - (who.hurt ?? 0), 1, full), full, wind: T.wind.full, falls: 0, kicked: 0, fetchedBy: null, floored: 0 };
    });
  };
  const men = [...line(left, 'left'), ...line(right, 'right')];
  if (new Set(men.map((m) => m.who.id)).size < men.length) throw new Error('Nobody can fight twice in one pairs fight');
  return { seed: seed >>> 0, orders: { left: left.orders, right: right.orders }, feeling: { left: left.feeling ?? null, right: right.feeling ?? null }, men, exchanges: [], verdict: null };
}

/** Something that made a swing likelier to land (or less), and whose choice it was. No reason means it was nobody's. */
interface Push { by: number; reason: Reason | null }
/** Something that made a hit take more off. */
interface Force { times: number; reason: Reason }
interface Swing { odds: number; pushes: readonly Push[]; forces: readonly Force[] }

/** One swing before the dice: how likely it is to land, how hard, and everything that went into it. */
function swingOf(f: PairsFight, did: Readonly<Record<Side, Doing>>, m: PairMan, t: PairMan): Swing {
  const mine = m.side, theirs = t.side, us = f.men.filter((k) => k.side === mine && isUp(k)), them = f.men.filter((k) => k.side === theirs && isUp(k));
  const pushes: Push[] = [], forces: Force[] = [], way = did[mine], against = did[theirs], arm = m.who.weapon.kind, shield = t.who.weapon.kind === 'sword', coat = t.who.armour.kind;
  const push = (by: number, why?: Because, side: Side = mine): void => { pushes.push({ by, reason: why ? { why, side } : null }); };
  const force = (times: number, why: Because): void => { forces.push({ times, reason: { why, side: mine } }); };

  if (way === 'both') {
    // Two against whoever is left is only sums. Two against two was a choice.
    if (them.length === 1) push(T.both.hit);
    else if (against === 'backs') push(-T.backs.blunts, 'way', theirs);
    else { push(T.both.hit, 'way'); force(T.both.force, 'way'); if (arm === 'spear') push(T.spear.both, 'weapon'); }
  }
  if (way === 'backs') { if (against === 'both') push(T.backs.counter, 'way'); else force(T.backs.force, 'way'); }
  if (way === 'each' && against === 'both') { if (weakest(us) === m) push(-T.both.swamped, 'way', theirs); else push(T.both.free, 'way'); }
  if (way === 'each' && against === 'backs') push(T.each.chase, 'way');
  if (way === 'leave') force(T.leave.force, 'down');
  if (against === 'leave') push(T.leave.open, 'down', theirs);
  if (against === 'fetch') push(T.fetch.open, 'down', theirs);

  if (shield) push(-T.shield - (arm === 'spear' ? T.spear.shield : 0), 'shield', theirs);
  if (arm === 'axe') { push(T.axe.hit, 'weapon'); force(T.axe.force, 'weapon'); }
  if (arm === 'spear') { push(T.spear.hit - (way === 'backs' ? T.spear.close : 0), 'weapon'); force(T.spear.force, 'weapon'); }
  if (arm === 'mace') force(T.mace.force, 'weapon');
  if (coat === 'light') push(-T.light.dodge * (t.wind > T.wind.low ? 1 : T.light.puffed), 'armour', theirs);
  if (m.wind < T.wind.low) push(-T.wind.aim, 'wind');
  if (t.wind < T.wind.low) push(T.wind.open, 'wind', theirs);

  const feel = (side: Side): { hits: number; guard: number } => { const is = f.feeling[side]; return is ? T.feeling[is] : { hits: 0, guard: 0 }; };
  const skill = hitting(m.who) + feel(mine).hits + (m.who.weapon.step ?? 0) * T.step - guarding(t.who) - feel(theirs).guard - (t.who.armour.step ?? 0) * T.step;
  return { odds: clamp(T.hit.base + pushes.reduce((n, p) => n + p.by, 0) + skill / T.stat, T.hit.min, T.hit.max), pushes, forces };
}
/** The one two people would go for: whoever has least left, and if that's level whoever is easier to hit. */
const weakest = (men: readonly PairMan[]): PairMan => men.reduce((a, b) => (b.health < a.health || (b.health === a.health && guarding(b.who) < guarding(a.who)) ? b : a));

const heavy = ({ who: { weapon, armour } }: PairMan): number => (weapon.kind === 'axe' ? T.axe.wind : 1) * (armour.kind === 'plate' ? T.plate.wind : armour.kind === 'light' ? T.light.wind : 1);

interface Dice { first: number; hit: number; hurt: number; hew: number }

/** Fight one exchange. Throws if it is already decided. */
export function fightExchange(f: PairsFight): PairsFight {
  if (f.verdict) throw new Error('This fight is over');
  if (isSolo(f)) return soloExchange(f);
  const number = f.exchanges.length + 1, rng = branch(f.seed, `exchange ${number}`);
  const sides = { left: { obey: rng.next(), fetch: rng.next(), boot: rng.next() }, right: { obey: rng.next(), fetch: rng.next(), boot: rng.next() } }, coin = rng.next();
  const dice = f.men.map((): Dice => ({ first: rng.next(), hit: rng.next(), hurt: rng.next(), hew: rng.next() }));

  const men: PairMan[] = f.men.map((m) => ({ ...m })), of = (side: Side): PairMan[] => men.filter((m) => m.side === side), up = (side: Side): PairMan[] => of(side).filter(isUp), fallen = (side: Side): PairMan | undefined => of(side).find((m) => !isUp(m));
  const choose = (side: Side): Doing => {
    const { way, down } = f.orders[side], lost = fallen(side);
    if (lost) return down === 'fetch' && lost.fetchedBy ? 'leave' : down;
    if (up(other(side)).length < PAIR) return 'both';
    const { obey } = sides[side], rest = WAYS_TO_FIGHT.filter((w) => w !== way);
    return obey < T.obey ? way : rest[obey < (1 + T.obey) / 2 ? 0 : 1]!;
  };
  const did = { left: choose('left'), right: choose('right') };
  const finish = (verdict: PairsVerdict | null, exchange: Omit<Exchange, 'number' | 'did' | 'wind'>): PairsFight =>
    ({ ...f, men, exchanges: [...f.exchanges, { number, did, ...exchange, wind: Object.fromEntries(men.map((m) => [m.who.id, m.wind])) }], verdict });
  // If both had one down and both had been told to stop, the first hand up is the coin's.
  const quits = SIDES.filter((s) => did[s] === 'yield');
  if (quits.length) return finish({ winner: other(quits.length > 1 && coin < 0.5 ? 'right' : quits[0]!), by: 'yield' }, { fetches: [], blows: [], boots: [] });

  // Everybody picks who they are going for, and how good a swing it is, from how things stood before any of it.
  const before: PairsFight = { ...f, men: men.map((m) => ({ ...m })) }, stood = (m: PairMan): PairMan => before.men[men.indexOf(m)]!;
  const start = { left: up('left'), right: up('right') };
  const swings = SIDES.flatMap((side) => (did[side] === 'fetch' ? [] : start[side].map((m, n) => {
    const them = start[other(side)], together = did[side] === 'both' || did[side] === 'leave', d = dice[men.indexOf(m)]!, { weapon, armour } = m.who;
    return { m, mark: together ? weakest(them) : them[n % them.length]!, d, first: d.first + (weapon.kind === 'spear' ? T.first.spear : weapon.kind === 'axe' ? T.first.axe : 0) + (armour.kind === 'plate' ? T.first.plate : 0) };
  }))).sort((a, b) => a.first - b.first);

  const fetches: Fetch[] = [];
  for (const side of SIDES) {
    if (did[side] !== 'fetch') continue;
    const by = start[side][0]!, on = fallen(side)!, feeling = f.feeling[side];
    const odds = clamp(T.fetch.chance + (by.who.stats.piety - 50) * T.fetch.piety + (feeling ? T.feeling[feeling].fetch : 0), T.fetch.min, T.fetch.max), works = sides[side].fetch < odds;
    if (works) { on.health = T.fetch.health; on.wind = T.fetch.wind; on.fetchedBy = by.who.id; }
    fetches.push({ by: by.who.id, on: on.who.id, up: works });
  }

  const blows: PairBlow[] = [];
  for (const { m, mark, d } of swings) {
    if (!isUp(m)) continue;
    const t = isUp(mark) ? mark : up(mark.side)[0];
    if (!t) break;
    // Somebody just dragged up wasn't standing when this began, so take them as they are now.
    const s = swingOf(before, did, stood(m), isUp(stood(t)) ? stood(t) : t);
    m.wind = Math.max(0, m.wind - T.wind.swing * heavy(m));
    const blow = land(s, m, t, d);
    t.health = blow.left;
    if (blow.floored) { t.falls++; m.floored++; }
    blows.push(blow);
  }

  const boots: { by: string; on: string }[] = [];
  for (const side of SIDES) {
    const lost = fallen(side), them = up(other(side));
    if (did[side] !== 'leave' || !lost || them.length < PAIR || sides[side].boot >= T.leave.boot) continue;
    lost.kicked++; boots.push({ by: them[0]!.who.id, on: lost.who.id });
  }
  for (const m of men) if (isUp(m)) m.wind = Math.min(T.wind.full, m.wind + T.wind.back + (m.who.stats.piety - 50) * T.wind.piety + (did[m.side] === 'backs' ? T.backs.rest : 0));

  return finish(judge(men, number, coin), { fetches, blows, boots });
}

/** One swing, once the dice are down. */
function land({ odds, pushes, forces }: Swing, m: PairMan, t: PairMan, d: Dice): PairBlow {
  const base = { by: m.who.id, on: t.who.id }, most = (all: readonly Push[]): Reason | null => all.reduce<Push | null>((a, b) => (!a || Math.abs(b.by) > Math.abs(a.by) ? b : a), null)?.reason ?? null;
  // A miss was somebody's doing if the swing would have landed without it.
  if (d.hit >= odds) return { ...base, hurt: 0, left: t.health, hard: false, floored: false, turned: false, because: most(pushes.filter((p) => p.by < 0 && d.hit < odds - p.by)) };

  const coat = t.who.armour.kind, mace = m.who.weapon.kind === 'mace', hewn = m.who.weapon.kind === 'axe' && d.hew < T.axe.hew;
  const soak = coat === 'plate' ? T.plate.soak : coat === 'mail' ? T.mail.soak : 0, spoiled = mace ? soak * T.mace.dent : 0, stops = soak - spoiled;
  const raw = (T.hurt.low + d.hurt * (T.hurt.high - T.hurt.low)) * forces.reduce((n, x) => n * x.times, 1) * (hewn ? T.axe.hewForce : 1);
  const hurt = Math.max(1, Math.round(raw - stops)), left = Math.max(0, t.health - hurt), hard = hurt >= T.hurt.hard, turned = stops > 1 && hurt <= 2;
  // Otherwise: what took the most off, if it was worth a point, or what the swing would have missed without.
  const worth = forces.map((x) => ({ by: raw * (1 - 1 / (x.times * (hewn && x.reason.why === 'weapon' ? T.axe.hewForce : 1))) + (x.reason.why === 'weapon' ? spoiled : 0), reason: x.reason })).filter((x) => x.by >= 1);
  const got = pushes.filter((p) => p.by > 0 && d.hit >= odds - p.by);
  const because = turned ? { why: 'armour' as const, side: t.side } : hard ? most(worth) ?? most(got) : most(got) ?? most(worth);
  return { ...base, hurt, left, hard, floored: left <= 0, turned, because };
}

function judge(men: readonly PairMan[], number: number, coin: number): PairsVerdict | null {
  const left = (side: Side): number => men.filter((m) => m.side === side).reduce((n, m) => n + m.health, 0);
  for (const side of SIDES) if (!left(side)) return { winner: other(side), by: 'floored' };
  if (number < T.exchanges) return null;
  const gap = left('left') - left('right') || coin - 0.5;
  return { winner: gap > 0 ? 'left' : 'right', by: 'judges' };
}

/** The whole fight. */
export function fightPairs(setup: PairsSetup): PairsFight {
  let f = startPairs(setup);
  while (!f.verdict) f = fightExchange(f);
  return f;
}
