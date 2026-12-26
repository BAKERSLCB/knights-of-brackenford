// Keep the face and the score together. The rider and their opponent might both have left the circuit.
import { el } from '../../../ui/dom';
import { SEASON } from '../../house';
import { coloursOf, SCHOOL, STUD, type Page, type Run } from '../../stud';
import { toned } from '../parts';
import { plural } from '../words';
import { card, choose, cut, div, label, paper, press, soft, tag, text, title, type Book } from './parts';

export const date = (turn: number) => `S${Math.ceil(turn/SEASON.weeks)} · W${1+(turn-1)%SEASON.weeks}`;

function round(row:Run['bouts'][number]) {
  const how=row.fallen==='us'?'Rider fell':row.fallen==='them'?'Opponent fell':'';
  const notes=[how,row.fed?'Ate the oatcake':''].filter(Boolean).join(' · ');
  return div('row sb-space',div('row sb-wrap sb-outcome',soft(row.label||'Joust'),el('strong',{text:row.foe}),...(notes?[soft(notes)]:[])),
    toned(row.won?'good':'bad',`${row.won?'Won':'Lost'} · ${row.us}–${row.them}`));
}

function account(r:Run) {
  const day=card(div('row sb-space',label(date(r.turn)),...(r.cup?[tag('Cup winner')]:[])),
    title(r.title),text(`${r.rider} · ${r.track?SCHOOL[r.track].cue+' trained':'No trained call'}`));
  if(r.from) day.append(soft(`Took over from ${r.from}.`));
  for(const bout of r.bouts) day.append(cut(),round(bout));
  if(r.to) day.append(soft(`Handed over to ${r.to}.`));
  return day;
}

/** Titles follow the facts. No extra points for winning the family silver. */
export function honours(pages:readonly Page[],p:Page) {
  const parents=pages.filter(o=>p.parents?.includes(o.id) && o.cups);
  const prize=coloursOf(pages,p.id);
  if(prize && prize.line.length>1) return div('stack',label(`${prize.line.length} generations of champions`),
    title(prize.line.map(q=>q.name).join(' → ')),
    text(prize.shared?`${prize.shared} brought home each horse’s first cup.`:
      prize.line.map(h=>h.best?`${h.name} with ${h.best.rider}`:h.name).join(' · ')));
  if(!p.cups && parents.length) {
    const q=parents[0]!;
    return div('stack',label('A cup in the family'),
      text(`${q.name} won ${q.best?.title ?? 'a tournament'}${q.best?' with '+q.best.rider:''}. Win with ${p.name} for another generation of champions.`));
  }
  const children=pages.filter(o=>o.parents?.includes(p.id) && o.cups);
  if(children.length) return div('stack',label('Raised a champion'),text(children.map(h=>h.best?`${h.name} with ${h.best.rider}`:h.name).join(' · ')));
  if(p.cups) return div('stack',label('A cup for the house'),text(`Win with a foal of ${p.name} to carry the colours into the next generation.`));
  return;
}

export function resultsView(b:Book,pages:Page[],p:Page) {
  const line=(id:string)=>b.show({line:id},true);
  const left=paper(label('Tournament record'),
    div('row sb-history',b.stall(p),div('stack sb-grow',choose('Bloodline',p.id,pages.map(q=>({id:q.id,text:q.name})),line),
    text(`${plural(p.cups,'win')} · ${plural(p.starts,'start')}`))));
  const prize=honours(pages,p);
  if(prize) left.append(cut(),prize);
  if(p.best && (p.starts>1 || !p.runs?.length)) left.append(cut(),soft(`${p.cups?'First win':'Debut'} · ${p.best.title} with ${p.best.rider} · ${date(p.best.turn)}`));
  const runs=[...(p.runs??[])].reverse();
  const days=runs.length?runs.map(account):[card(label('In the lists'),title(p.starts?'Earlier seasons':'No starts here'),
    soft(p.starts?'Earlier results are included in the totals.':'Take this horse out in a joust for the house to record the riders, opponents and scores.'))];
  if(p.starts>runs.length) days.push(soft(`We keep up to ${STUD.remember} recent outings. Lifetime totals include every one recorded.`));
  b.foot.append(press('Family tree',()=>b.show({results:false},true),null,true));
  return [div('grid sb-days',left,div('list',...days))];
}
