// A named request, earned at last season's table. The host still funds the purse and gives up gate money.
import type { Changes, Sitting } from '../feast';
import { TOURNEY_TUNING } from '../tourney/tuning';
import type { Plan } from './hosting';
import { EXTRAS, HOSTING } from './tuning';

export interface TableStory {
  first:string;
  second:string;
  peace:boolean;
  season:number;
  week:number;
  dish?:string;
}

export function atTable(season:number,week:number,changes:Changes,sat:readonly Sitting[]):TableStory|undefined {
  const peace=changes.mended[0];
  const pair=peace?[peace.a,peace.b] as const:changes.friends;
  if(!pair) return;
  const dish=sat.find(s=>s.dish && pair.some(g=>g.id===s.guest.id))?.dish;
  return {first:pair[0].name,second:pair[1].name,peace:!!peace,season,week,...(dish?{dish}:{})};
}
export function isTable(story:unknown):story is TableStory {
  const t=story as TableStory|null;
  return !!t && typeof t.first==='string' && !!t.first && typeof t.second==='string' && !!t.second &&
    typeof t.peace==='boolean' && Number.isSafeInteger(t.season) && t.season>0 && Number.isSafeInteger(t.week) &&
    t.week>0 && t.week<=TOURNEY_TUNING.season.weeks && (t.dish===undefined || typeof t.dish==='string' && !!t.dish);
}
export const tale=(t:TableStory)=>`${t.first} and ${t.second} ${t.peace?'made peace':'made friends'}${t.dish?' over '+(t.dish.includes('’s ')?t.dish:t.dish.toLowerCase()):''} in week ${t.week} of season ${t.season}.`;
export const hostName=(p:Plan)=>p.table && (p.event==='pies'?p.table.first:p.table.second);
export const fairTitle=(p:Plan)=>`${hostName(p)}’s ${p.event==='pies'?'Pie-Off':'Poetry Prize'}`;
export const tableTerms=(p:Plan)=>p.purse==='handshake' && p.gate==='free' && !p.twist &&
  (p.event==='pies' && p.extra==='pies' || p.event==='poetry' && p.extra==='minstrels');

export function sponsorPays(p:Pick<Plan,'extra'|'table'>):number {
  return p.table?EXTRAS[p.extra].cost+(p.table.dish?HOSTING.dishGift:0):0;
}

export function homeWord(p:Plan,mishap:boolean):string {
  const name=hostName(p);
  if(p.event==='pies') return mishap?`They counted the pies twice at ${name}’s stall. Still none left to sell.`:
    `They put ${name}’s name above the stall. Someone asked if the winner counts as a regular.`;
  return mishap?`The minstrels tried to rhyme orange for ${name}. Three have gone home.`:
    `The ballad of ${name} was a hit. The crowd knew the chorus by the second line.`;
}
