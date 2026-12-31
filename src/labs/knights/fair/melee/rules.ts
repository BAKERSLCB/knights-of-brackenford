import { KNIGHT_IDS, type KnightId } from '../../../../art/knights/roster';
import { makeRng } from '../../../../utils/rng';
import { RING as T } from './tuning';

export interface Fighter { id: KnightId; guard: number; hits: number }
export interface Blow { from: KnightId; to: KnightId; force: number }
export interface Ring {
  seed: number;
  beat: number;
  wind: number;
  field: Fighter[];
  blows: Blow[];
  call?: number;
  end?: { champion: KnightId; place: number; bell: boolean; fallen: boolean };
}
export const remaining = (r: Ring) => r.field.filter((f) => f.guard > 0);
export const pip = (r: Ring) => r.field[0]!;
export function start(seed: number): Ring {
  const others = makeRng(seed).shuffle(KNIGHT_IDS.filter((id) => id !== 'pip'));
  const field: Fighter[] = ['pip' as const, ...others].map((id) => ({ id, guard: id === 'pip' ? T.pip : T.guard, hits: 0 }));
  return { seed, beat: 0, wind: T.start, field, blows: [] };
}

/** Re-form in the lists each exchange. Two who fought together may face one another next time. */
export function line(r: Ring) {
  const rng = makeRng(r.seed ^ Math.imul(r.beat + 9, 0x9b35));
  const [foe, ...others] = rng.shuffle(remaining(r).filter((f) => f.id !== 'pip'));
  const plan = rng.pick(T.plans);
  const prey = others.find((f) => f.guard === 1) ?? others[0] ?? foe!;
  return { foe: foe!, others, plan, prey: prey!, hurt: T.hit[plan] };
}
function swing(attacker: Fighter, target: Fighter, strength: number, blows: Blow[]): void {
  const force = Math.min(target.guard, strength);
  if (!attacker.guard || force <= 0) return;
  attacker.hits += force; target.guard -= force;
  blows.push({ from: attacker.id, to: target.id, force });
}
/** One clean hit in each other skirmish. The order is drawn with the next challenger.
 * An odd one out gets a breather. An interrupted strike cannot knock out the charger. */
function skirmish(field: Fighter[], hits: Blow[]): void {
  for (let i = 0; i + 1 < field.length; i += 2) swing(field[i]!, field[i + 1]!, 1, hits);
}
function leader(field: Fighter[]): Fighter {
  return [...field].sort((a, b) => b.guard - a.guard || b.hits - a.hits)[0]!;
}

export function play(r: Ring, call: number): Ring {
  if (r.end || !Number.isInteger(call) || T.cost[call] === undefined || r.wind < T.cost[call]! || (call === 3 && r.wind === T.wind)) return r;
  const next: Ring = { ...r, field: r.field.map((f) => ({ ...f })), blows: [], call,
    wind: Math.min(T.wind, r.wind - T.cost[call]! + (call === 3 ? T.recover : 0)) };
  const me = pip(next);
  const { foe, prey, plan, others, hurt } = line(next);
  next.beat++;
  const hits = next.blows;
  if (call === 0) swing(me, foe, plan === 'rest' ? 2 : 1, hits);
  if (call === 1 && plan === 'rush') swing(me, foe, T.brace, hits);
  if (call === 2) swing(me, prey, T.charge, hits);
  // A charge leaves the old lane clear, except when a hook catches Pip in the back.
  const away = call === 2 && prey !== foe && plan === 'rush';
  if (!away && !(call === 1 && plan === 'rush')) swing(foe, me, hurt, hits);
  skirmish(others, hits);

  const stillUp = remaining(next), fell = !me.guard;
  if (fell || stillUp.length === 1 || next.beat === T.lastBell) {
    // If Pip falls, play the remaining exchanges off screen to find the actual champion.
    const rng = makeRng(r.seed ^ Math.imul(next.beat, 0x93253));
    let finalists = stillUp.map((f) => ({ ...f }));
    for (let i = next.beat; i < T.lastBell && finalists.length > 1; i++) {
      skirmish(rng.shuffle(finalists), []);
      finalists = finalists.filter((f) => f.guard > 0);
    }
    const winner = leader(finalists), ranked = [me, ...stillUp.filter((f) => f !== me)];
    const place = fell ? stillUp.length + 1 : 1 + ranked.filter((f) => f !== me && leader([me, f]) !== me).length;
    next.end = { champion: winner.id, place, bell: finalists.length > 1, fallen: fell };
  }
  return next;
}
