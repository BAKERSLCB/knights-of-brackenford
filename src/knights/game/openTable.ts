import { atTable, nextDay, tableTerms, type Plan } from '../hosting';
import { tableNow } from './feast';
import type { Game } from './systems';

export function tableTonight(g:Game) {
  const {changes,sat}=tableNow(g);
  return atTable(g.house.season,g.house.week,changes,sat);
}

/** Only a feast and a completed free fair in the same year count. A booking is not a fair. */
export function openTable(g:Game):Plan[] {
  const {house:{season,week},hosting:h}=g;
  if(h.booked || h.held.some(e=>e.season===season) || nextDay(week)===null) return [];
  const table=h.tables?.find(t=>t.season===season-1);
  if(!table || !h.held.some(e=>e.season===season-1 && e.gate==='free')) return [];
  const terms={purse:'handshake',gate:'free',table} as const;
  return [{...terms,event:'pies',extra:'pies'},{...terms,event:'poetry',extra:'minstrels'}];
}

export function stillOffered(g:Game,p:Plan):boolean {
  const a=p.table;
  if(!a || !tableTerms(p)) return false;
  return openTable(g).some(o=>{
    const b=o.table!;
    return o.event===p.event && b.first===a.first && b.second===a.second && b.peace===a.peace &&
      b.season===a.season && b.week===a.week && b.dish===a.dish;
  });
}
