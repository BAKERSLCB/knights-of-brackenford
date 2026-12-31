import { KNIGHTS, type KnightId } from '../../../../art/knights/roster';
import { ordinal } from '../../../../utils/ordinal';
import type { Card } from '../trial';
import { line, pip, remaining, type Ring } from './rules';
import { RING as T } from './tuning';

const name = (id: KnightId) => KNIGHTS[id].name;
function atBell(r: Ring): string {
  const [best, other] = remaining(r).sort((a, b) => b.guard - a.guard || b.hits - a.hits);
  if (best!.guard !== other!.guard) return `The bell! ${name(best!.id)} had ${best!.guard} guard to ${name(other!.id)}’s ${other!.guard}.`;
  if (best!.hits !== other!.hits) return `Guard level. ${name(best!.id)} landed ${best!.hits} hits to ${name(other!.id)}’s ${other!.hits}.`;
  return best!.id === 'pip' ? 'Guard and hits level at the bell. Exact ties favour Pip.' : 'Guard and hits level. The draw order broke the tie.';
}
function last(r: Ring): string {
  const theirs = r.blows.find((b) => b.to === 'pip'), ours = r.blows.find((b) => b.from === 'pip');
  const out = r.field.filter((f) => !f.guard && r.blows.some((b) => b.to === f.id));
  const first = theirs ? `${name(theirs.from)} hit Pip for ${theirs.force}.`
    : ours ? `Pip hit ${name(ours.to)} for ${ours.force}.` : r.call === 1 ? 'Pip braced. Nobody hit him.' : 'Pip caught his breath.';
  return first + (out.length ? ` ${out.map((f) => name(f.id)).join(' and ')} down.` : '');
}
export function card(r: Ring): Card {
  const me = pip(r), n = remaining(r).length;
  const status: [string, string] = [`Pip · ${me.guard} guard · ${r.wind} wind`, `${n} standing`];
  if (r.end) {
    const { champion, place, bell, fallen } = r.end, won = champion === 'pip';
    const title = won ? 'Pip takes the field!' : `${name(champion)} wins · Pip came ${ordinal(place)}`;
    const hit = r.blows.find((b) => b.to === 'pip');
    const detail = fallen && hit ? `${name(hit.from)} dropped Pip with a ${hit.force}-point hit. The crowd felt it.`
      : bell ? atBell(r) : 'Seven dented helmets. One very surprised squire.';
    return { status: [status[0], r.beat === 1 ? '1 exchange' : `${r.beat} exchanges`], prompt: '', calls: [], result: { title, detail, won } };
  }
  const { foe, prey, plan } = line(r), who = name(foe.id), solo = prey === foe;
  const fast = foe.guard === 1 ? 'One clean hit will stop it.'
    : solo && r.wind >= T.charge ? 'A charge can land two hits first.'
    : me.guard > 1 ? 'Pip can take one hit.' : 'One hit will floor Pip!';
  const advice = {
    rush: `${who} rushes for 2. ${foe.guard === 1 ? fast : r.wind ? 'Brace to counter.' : 'Pip is out of wind!'}`,
    hook: `${who} hooks past a brace for 1. ${fast}`,
    rest: `${who} drops guard. Two free hits or time to breathe?`,
  };
  const beat = r.beat === 0 ? 'Eight enter. Last knight standing wins.' : r.beat === T.lastBell - 1
    ? 'Last bell. Most guard wins, then hits. Exact ties favour Pip.' : last(r);
  return {
    status: [status[0], `${n} left · ${who} ${foe.guard} guard`], beat, prompt: advice[plan],
    calls: [
      { label: `Strike ${who}`, hint: plan === 'rest' ? '2 hits · go first' : '1 hit · go first' },
      { label: 'Brace', hint: r.wind === 0 ? 'Need 1 wind' : '−1 wind · vs rush', blocked: !r.wind },
      { label: `Charge ${name(prey.id)}`, hint: r.wind < T.charge ? 'Need 2 wind' : solo ? '−2 wind · 2 hits' : '−2 wind · switch', blocked: r.wind < T.charge },
      { label: 'Recover', hint: r.wind === T.wind ? 'Full wind' : `+${Math.min(T.wind - r.wind, T.recover)} wind · exposed`, blocked: r.wind === T.wind },
    ],
  };
}
