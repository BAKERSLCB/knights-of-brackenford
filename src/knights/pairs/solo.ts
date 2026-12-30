// src/knights/pairs/solo.ts — one against one on foot, when both have been told how to fight. One of them swings, and if it misses the
// other may hit straight back. It comes out as the same kind of fight as two against two, so the same screen plays it.
//
// Each exchange throws the same dice whatever anybody is carrying, for the reasons in pairs.ts.
import { other, SIDES } from '../../match/joust';
import { branch } from '../people/roll';
import { PAIRS_TUNING, SOLO_TUNING as T } from './tuning';
import type { Because, Exchange, PairBlow, PairMan, PairsFight, PairsVerdict, Reason, Side, Stance } from './types';

/** Whether this is one against one with something for each of them to do about it. */
export const isSolo = (f: { orders: PairsFight['orders']; men: readonly unknown[] }): boolean => f.men.length === 2 && SIDES.every((s) => f.orders[s].stance !== undefined);

/** What each way of fighting is good against. */
const BEATS: Readonly<Record<Stance, Stance>> = { rush: 'wear', wait: 'rush', wear: 'wait' };
interface Push { by: number; reason: Reason | null }
interface Dice { hit: number; hurt: number }
const biggest = (all: readonly Push[]): Reason | null => all.reduce<Push | null>((a, b) => (!a || Math.abs(b.by) > Math.abs(a.by) ? b : a), null)?.reason ?? null;
const skill = (a: number, b: number, step = 0): number => (a + b) / 2 + step * PAIRS_TUNING.step;

const effort = ({ who: { weapon, armour } }: PairMan, stance: Stance): number =>
  (weapon.kind === 'axe' ? T.axe.wind : weapon.kind === 'mace' ? T.mace.wind : 1) * (armour.kind === 'plate' ? T.plate.wind : armour.kind === 'light' ? T.light.wind : 1) * (stance === 'rush' ? T.rush.wind : 1);
const eager = (m: PairMan, stance: Stance): number => T.first[stance] * (m.who.weapon.kind === 'spear' ? T.first.spear : m.who.weapon.kind === 'axe' ? T.first.axe : 1) * (m.wind < T.wind.low ? T.first.puffed : 1);

/** One swing. It changes both of them, and says what it did and whose choice that was. */
function swing(m: PairMan, t: PairMan, stance: Stance, against: Stance, counter: boolean, d: Dice): PairBlow {
  const { weapon: { kind: arm, step: sharp }, armour: _, stats: a } = m.who, { weapon: { kind: guard }, armour: { kind: coat, step: thick }, stats: b } = t.who, shield = guard === 'sword', pushes: Push[] = [], forces: { times: number; why: Because }[] = [];
  const push = (by: number, why: Because, side: Side = m.side): void => { pushes.push({ by, reason: { why, side } }); };
  if (counter) { pushes.push({ by: T.counter.hit, reason: null }); if (stance === 'wait') forces.push({ times: T.wait.force, why: 'stance' }); }
  else if (stance === 'rush') { push(T.rush.hit, 'stance'); forces.push({ times: T.rush.force, why: 'stance' }); }
  else if (stance === 'wear') forces.push({ times: T.wear.force, why: 'stance' });
  if (BEATS[stance] === against) push(T.beats[stance], 'stance');
  // Whoever wore them out gets the credit for it.
  if (t.wind < T.wind.low) { if (stance === 'wear') push(T.puffed, 'stance'); else push(T.puffed, 'wind', t.side); }
  if (m.wind < T.wind.low) { if (against === 'wear') push(-T.puffed, 'stance', t.side); else push(-T.puffed, 'wind'); }
  if (shield) push(-T.shield - (arm === 'spear' ? T.spear.shield : 0), 'shield', t.side);
  if (coat === 'light') push(-T.light.dodge * (t.wind < T.wind.low ? T.light.puffed : 1), 'armour', t.side);
  if (arm === 'axe') { push(T.axe.hit, 'weapon'); forces.push({ times: T.axe.force, why: 'weapon' }); }
  if (arm === 'spear') { push(T.spear.hit, 'weapon'); forces.push({ times: T.spear.force, why: 'weapon' }); }
  if (arm === 'mace') forces.push({ times: T.mace.force, why: 'weapon' });

  const odds = T.hit + (skill(a.strength, a.melee, sharp) - skill(b.defense, b.speed, thick)) / T.stat + pushes.reduce((n, p) => n + p.by, 0), base = { by: m.who.id, on: t.who.id, ...(counter ? { counter: true as const } : {}) };
  m.wind = Math.max(0, m.wind - T.wind.swing * effort(m, stance));
  if (d.hit >= odds) {
    if (against === 'wear') m.wind = Math.max(0, m.wind - T.wear.drain);
    return { ...base, hurt: 0, left: t.health, hard: false, floored: false, turned: false, because: biggest(pushes.filter((p) => p.by < 0 && d.hit < odds - p.by)) };
  }
  const soak = coat === 'plate' ? T.plate.soak : coat === 'mail' ? T.mail.soak : 0, spoiled = arm === 'mace' ? soak * T.mace.dent : 0, stops = soak - spoiled;
  const raw = (T.hurt.low + d.hurt * (T.hurt.high - T.hurt.low)) * forces.reduce((n, x) => n * x.times, 1), hurt = Math.max(1, Math.round(raw - stops));
  t.health = Math.max(0, t.health - hurt);
  const hard = hurt >= PAIRS_TUNING.hurt.hard, turned = stops > 1 && hurt <= 1, floored = t.health <= 0;
  if (floored) { t.falls++; m.floored++; }
  const worth = forces.map((x) => ({ by: raw * (1 - 1 / x.times) + (x.why === 'weapon' ? spoiled : 0), reason: { why: x.why, side: m.side } })).filter((x) => x.by >= 1), got = pushes.filter((p) => p.by > 0 && d.hit >= odds - p.by);
  return { ...base, hurt, left: t.health, hard, floored, turned, because: turned ? { why: 'armour', side: t.side } : hard ? biggest(worth) ?? biggest(got) : biggest(got) ?? biggest(worth) };
}

/** Fight one exchange of one against one. */
export function soloExchange(f: PairsFight): PairsFight {
  const number = f.exchanges.length + 1, rng = branch(f.seed, `one on one ${number}`), dice = { first: rng.next(), back: rng.next(), coin: rng.next(), swing: { hit: rng.next(), hurt: rng.next() }, answer: { hit: rng.next(), hurt: rng.next() } };
  const men = f.men.map((m): PairMan => ({ ...m })) as [PairMan, PairMan], stances = SIDES.map((s) => f.orders[s].stance!) as [Stance, Stance], did = { left: 'each', right: 'each' } as const;
  const finish = (verdict: PairsVerdict | null, blows: readonly PairBlow[], doing: Exchange['did'] = did): PairsFight =>
    ({ ...f, men, exchanges: [...f.exchanges, { number, did: doing, fetches: [], blows, boots: [], wind: Object.fromEntries(men.map((m) => [m.who.id, m.wind])) }], verdict });
  // Somebody told to stop does it before the next one, not in the middle of the last.
  const quits = men.filter((m) => f.orders[m.side].down === 'yield' && m.health <= T.yields).sort((a, b) => a.health - b.health || (dice.coin < 0.5 ? 1 : -1))[0];
  if (quits) return finish({ winner: other(quits.side), by: 'yield' }, [], { ...did, [quits.side]: 'yield' });

  const [l, r] = [eager(men[0], stances[0]), eager(men[1], stances[1])], by = dice.first < l / (l + r) ? 0 : 1, on = by ? 0 : 1, m = men[by], t = men[on], mine = stances[by], theirs = stances[on], blows = [swing(m, t, mine, theirs, false, dice.swing)];
  if (mine === 'wear') t.wind = Math.max(0, t.wind - T.wear.drain);
  if (!blows[0]!.hurt && t.wind >= T.counter.spent) {
    const C = T.counter, chance = C.chance + (theirs === 'wait' ? C.wait : 0) + (mine === 'rush' ? C.rushed : mine === 'wear' ? C.wear : 0) + (m.who.weapon.kind === 'spear' ? C.spear : m.who.weapon.kind === 'axe' ? C.axe : 0);
    if (dice.back < chance) blows.push(swing(t, m, theirs, mine, true, dice.answer));
  }
  men.forEach((k, i) => { if (k.health > 0) k.wind = Math.min(T.wind.full, k.wind + T.wind.back + (k.who.stats.piety - 50) * T.wind.piety + (stances[i] === 'wait' ? T.wait.rest : 0)); });
  const [a, b] = men, gap = a.health - b.health || dice.coin - 0.5;
  return finish(!a.health || !b.health ? { winner: a.health ? 'left' : 'right', by: 'floored' } : number >= T.exchanges ? { winner: gap > 0 ? 'left' : 'right', by: 'judges' } : null, blows);
}
