// The dice have already been rolled. Dress each exchange once, using the kit
// brought to this bout. No game randomness or extra state in the save.
import type { Figure } from '../../../art/knights';
import { combatPose, type Exchange } from '../../../art/knights/combatPose';
import { measureExchange } from '../../../art/knights/exchange';
import type { Beat, Blow, Man, Melee } from '..';
import type { Hit } from './film';

export type Clash = ReturnType<typeof measureExchange> & {move: Exchange; tempo: number};

export function clashesFor(m: Melee, figures: Readonly<Record<string, Figure>>, missing?: string) {
  const beat: Beat = m.beats[m.beats.length - 1]!;
  const strikes = new Map<Blow, Clash>();
  for (const [i, b] of beat.blows.entries()) {
    if (b.kind !== 'blow' || b.by === missing || b.on === missing) continue;
    const a = figures[b.by], d = figures[b.on];
    if (!a || !d || a.look.unarmed || d.look.unarmed) continue;
    const pick = (m.seed + beat.number + i) % 3;
    const counter = beat.blows.slice(0,i).some(x => x.by === b.on && x.on === b.by && !x.landed);
    let move: Exchange;
    if (b.landed) move = a.look.shield && (counter || pick === 0) ? 'bash' : 'strike';
    else if (a.look.weapon === 'axe' || pick === 1) move = 'duck';
    else move = d.look.shield && pick === 0 ? 'block' : 'parry';
    strikes.set(b, {move,tempo:1,...measureExchange(a,d,move)});
  }
  return strikes;
}

// The rules resolve the two sides simultaneously. Keep the damage order
// on each target, but let a knight finish their own swing before they fall.
// A mutual knockout is a single trade, using the simultaneous slash frames.
export function stageClashes(hits: Hit[], mid: readonly Man[], pairs: ReadonlyMap<Blow, Clash>, cut: boolean) {
  const last = cut ? hits[hits.length-1] : null;
  const pending = hits.filter(h=>!h.late && h!==last);
  const place = (h:Hit) => mid.find(k=>k.who.id===h.blow.on)!.at;
  const lanes = new Map<Man['at'],number>(), targets = new Map<string,number>();
  const duration = (h:Hit) => {
    const count = hits.filter(x=>!x.late && x.blow.kind==='blow' && place(x)===place(h)).length;
    return count <= 2 ? 500 : count <= 4 ? 400 : 325;
  };
  function stage(h: Hit, tradeAt?: number) {
    const {on,kind} = h.blow;
    const lane = place(h), melee = kind === 'blow';
    // An archer in another lane can otherwise floor somebody before
    // their already-recorded swing has been seen.
    const answer = h.blow.floored && hits.find(x => !x.late && x.blow.by === on);
    const at = tradeAt ?? Math.max(h.at, targets.get(on) ?? 0,
      melee && !h.late ? lanes.get(lane) ?? 0 : 0, answer ? answer.at + 180 : 0);
    h.start += at - h.at;
    h.at = at;
    targets.set(on,at+85);
    if (!melee || h.late || tradeAt !== undefined || h===last) return;
    const gap = duration(h);
    lanes.set(lane,at+gap);
    const pair = pairs.get(h.blow);
    if (pair) h.clash = {...pair, tempo:700/gap};
  }
  while (pending.length) {
    const i = pending.findIndex((h,index) =>
      !pending.some((other,j)=> (j<index && other.blow.on===h.blow.on) ||
        (h.blow.floored && other.blow.by===h.blow.on)));
    if (i<0) {
      const at = Math.max(...pending.map(h=>Math.max(h.at,lanes.get(place(h)) ?? 0,targets.get(h.blow.on) ?? 0)));
      for (const h of pending) stage(h,at);
      break;
    }
    stage(pending.splice(i,1)[0]!);
  }
  for (const h of hits) if (h.late) stage(h);
  if (last) {
    stage(last);
    const wait = Math.max(0,...hits.filter(h=>h!==last).map(h=>h.at-last.at+160));
    last.at += wait;
    last.start += wait;
  }
  hits.sort((a,b)=>a.at-b.at);
}

export function clashAt(hits: readonly Hit[], id: string, t: number) {
  for (const hit of hits) {
    const {blow, clash, at} = hit;
    if (!clash || (blow.by !== id && blow.on !== id)) continue;
    const ms = Math.round((t-at)*clash.tempo/25)*25 || 0;
    if (ms >= -300 && ms <= 375) return {move: clash.move, attacking: blow.by === id, ms};
  }
  return null;
}

export function poseFor(figure: Figure, action: NonNullable<ReturnType<typeof clashAt>>) {
  return combatPose(figure,action.move,action.attacking,action.ms);
}

export function connects({late,blow,clash}: Hit) {
  return !late && (blow.landed || clash?.move === 'block' || clash?.move === 'parry');
}
