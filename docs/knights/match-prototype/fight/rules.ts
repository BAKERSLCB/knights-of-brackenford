// Two against two on foot, fighting for themselves: no drawing. You choose who, what they carry, and what they've been told.
import TUNED from './tuned.json';
export const F = structuredClone(TUNED);
export const KIT = { weapon: ['sword', 'axe', 'spear', 'mace'], armour: ['light', 'mail', 'plate'] } as const, SAY = { plan: ['gang', 'split', 'cover'], down: ['haul', 'press', 'yield'] } as const;
export type Weapon = (typeof KIT.weapon)[number]; export type Armour = (typeof KIT.armour)[number]; export type Tactic = (typeof SAY.plan)[number]; export type Down = (typeof SAY.down)[number]; export type Plan = Tactic | Down; export type Side = 0 | 1;
export interface Man { side: Side; power: number; guard: number; weapon: Weapon; armour: Armour; hp: number; wind: number; down: boolean; hauled: boolean; falls: number; kicked: number }
export type Why = 'weapon' | 'armour' | 'plan' | 'down' | 'wind';
/** `why` is the choice behind it, and `of` is the side whose choice it was. */
export interface Blow { by: number; on: number; dmg: number; floor?: boolean; hard?: boolean; what?: 'haul' | 'fail' | 'boot'; why?: Why; of?: Side; turned?: boolean }
export interface Fight { men: Man[]; beat: number; R: () => number; say: [{ plan: Tactic; down: Down }, { plan: Tactic; down: Down }]; bond: number; did: [Plan, Plan]; done?: { won: Side; how: 'floored' | 'yield' | 'judges' } }
export const man = (side: Side, power: number, guard: number, weapon: Weapon, armour: Armour): Man => ({ side, power, guard, weapon, armour, hp: F.hp, wind: 100, down: false, hauled: false, falls: 0, kicked: 0 });
export const mates = (f: Fight, s: Side): number[] => f.men.flatMap((m, i) => (m.side === s ? [i] : [])), up = (f: Fight, s: Side): number[] => mates(f, s).filter((i) => !f.men[i]!.down);
export const begin = (R: () => number, men: Man[], say: Fight['say'], bond = 0): Fight => ({ men, beat: 0, R, say, bond, did: [say[0].plan, say[1].plan] });
function choose(f: Fight, s: Side): Plan { const us = up(f, s), them = up(f, (1 - s) as Side), o = f.say[s], r = f.R();
  if (us.length === 1) { const lost = mates(f, s).find((i) => f.men[i]!.down)!; if (o.down === 'yield') return 'yield'; return o.down === 'haul' && !f.men[lost]!.hauled ? 'haul' : 'press'; }
  if (them.length === 1) return 'gang'; if (r < F.own) return o.plan; const rest = SAY.plan.filter((p) => p !== o.plan); return rest[r < F.own + (1 - F.own) / 2 ? 0 : 1]!; }
const heavy = (m: Man): number => (m.weapon === 'axe' ? F.axeWind : 1) * (m.armour === 'plate' ? F.plateWind : m.armour === 'light' ? F.lightWind : 1);
export function beat(f: Fight): Blow[] {
  const plan = f.did = [choose(f, 0), choose(f, 1)], out: Blow[] = [], R = f.R, { men } = f; f.beat++;
  for (const s of [0, 1] as const) if (plan[s] === 'yield') { f.done = { won: (1 - s) as Side, how: 'yield' }; return out; }
  const start = [up(f, 0), up(f, 1)] as const, weak = (s: Side): number => start[s].reduce((a, b) => (men[b]!.hp < men[a]!.hp ? b : a)), order: { by: number; on: number; p: number; k: number; first: number; why?: Why }[] = [];
  for (const s of [0, 1] as const) { const o = (1 - s) as Side, us = start[s], them = start[o], p = plan[s]!, q = plan[o]!; if (p === 'haul') continue;
    us.forEach((i, n) => { const m = men[i]!, on = q === 'haul' || them.length === 1 ? them[0]! : p === 'gang' || p === 'press' ? weak(o) : them[n % them.length]!, t = men[on]!; let chance = F.hit, k = 1, why: Why | undefined;
      if (p === 'gang' && them.length > 1) { if (q === 'cover') chance -= F.blunt; else { chance += F.crowd + (m.weapon === 'spear' ? F.spearGang : 0); k *= F.crowdDmg; why = 'plan'; } } if (p === 'gang' && them.length === 1) chance += F.crowd;
      if (p === 'cover') { if (q === 'gang') { chance += F.counter; why = 'plan'; } else k *= F.turtle; } if (p === 'press') k *= F.press; if (q === 'press') chance += .06; if (q === 'haul') chance += .2;
      if (q === 'gang' && p === 'split') chance += weak(s) === i ? -F.swamped : F.free; if (q === 'cover' && p === 'split') { chance += F.chase; why = 'plan'; }
      const shield = t.weapon === 'sword'; if (shield) chance -= F.shield; if (m.weapon === 'axe') { chance += F.axeHit; k *= F.axeDmg; why ??= 'weapon'; } if (m.weapon === 'spear') { chance += F.spearHit - (shield ? F.spearShield : 0) - (p === 'cover' ? F.spearClose : 0); k *= F.spearDmg; if (!shield) why ??= 'weapon'; } if (m.weapon === 'mace') { k *= F.mace; if (t.armour === 'plate') why = 'weapon'; }
      if (t.armour === 'light') chance -= F.dodge * (t.wind > 30 ? 1 : .3); if (m.wind < 30) chance -= F.puffed; if (t.wind < 30) { chance += F.puffed * .7; why = 'wind'; }
      order.push({ by: i, on, p: chance + (m.power - t.guard) / F.stat, k, first: R() - (m.weapon === 'spear' ? .6 : 0) + (m.weapon === 'axe' ? .3 : 0) + (m.armour === 'plate' ? .15 : 0), why }); }); }
  for (const s of [0, 1] as const) if (plan[s] === 'haul') { const i = start[s][0]!, j = mates(f, s).find((x) => men[x]!.down)!; if (R() < F.haul + (s === 0 ? f.bond : 0)) { const m = men[j]!; m.down = false; m.hauled = true; m.hp = F.up; m.wind = 60; out.push({ by: i, on: j, dmg: 0, what: 'haul', why: 'down', of: s }); } else out.push({ by: i, on: j, dmg: 0, what: 'fail', why: 'down', of: s }); }
  for (const a of order.sort((x, y) => x.first - y.first)) { const m = men[a.by]!; if (m.down) continue; let on = a.on; if (men[on]!.down) { const alt = up(f, men[on]!.side); if (!alt.length) break; on = alt[0]!; } const t = men[on]!; m.wind = Math.max(0, m.wind - F.wind * heavy(m)); const x = R(), mine = m.side, his = t.side;
    if (x < a.p) { const soak = (t.armour === 'plate' ? F.plate : t.armour === 'mail' ? F.mail : 0) * (m.weapon === 'mace' ? 1 - F.maceDent : 1), hew = m.weapon === 'axe' && R() < F.hew ? 1.7 : 1, raw = (F.lo + R() * (F.hi - F.lo)) * a.k * hew, d = Math.max(1, Math.round(raw - soak)); t.hp = Math.max(0, t.hp - d); const b: Blow = { by: a.by, on, dmg: d, hard: d >= 4, why: a.why, of: a.why ? (a.why === 'wind' ? his : mine) : undefined }; if (soak > 1 && d <= 2) { b.why = 'armour'; b.of = his; b.turned = true; } if (t.hp <= 0) { t.down = true; t.falls++; b.floor = true; } out.push(b); }
    else { const why: Why | undefined = t.weapon === 'sword' && x < a.p + F.shield ? 'weapon' : t.armour === 'light' && x < a.p + F.dodge ? 'armour' : m.wind < 30 ? 'wind' : undefined; out.push({ by: a.by, on, dmg: 0, why, of: why === 'wind' ? mine : his }); } }
  for (const s of [0, 1] as const) if (plan[s] === 'press' && up(f, (1 - s) as Side).length === 2) { const j = mates(f, s).find((x) => men[x]!.down); if (j !== undefined && R() < .4) { men[j]!.kicked++; out.push({ by: up(f, (1 - s) as Side)[0]!, on: j, dmg: 0, what: 'boot', why: 'down', of: s }); } }
  men.forEach((m, i) => { if (!m.down) m.wind = Math.min(100, m.wind + F.back + (plan[m.side] === 'cover' ? F.rest : 0)); void i; });
  for (const s of [0, 1] as const) if (!up(f, s).length) { f.done = { won: (1 - s) as Side, how: 'floored' }; return out; }
  if (f.beat >= F.beats) { const sum = (s: Side): number => up(f, s).reduce((n, i) => n + men[i]!.hp, 0); f.done = { won: sum(0) >= sum(1) ? 0 : 1, how: 'judges' }; } return out;
}
