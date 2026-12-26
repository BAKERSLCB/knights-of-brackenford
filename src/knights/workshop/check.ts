import { WORK } from './tuning';
import { TRADES, type Order } from './types';

const record=(x:unknown):x is Record<string,unknown>=>x!==null && typeof x==='object' && !Array.isArray(x);
const text=(x:unknown):x is string=>typeof x==='string' && x.trim().length>0;
const turn=(x:unknown):x is number=>Number.isSafeInteger(x) && Number(x)>0;
function receipt(x:unknown):x is Order {
  if(!record(x) || !text(x.maker) || !turn(x.placed) || !turn(x.due) || ![1,2].includes(x.due-x.placed) ||
      (x.used!==undefined && !text(x.used))) return false;
  return TRADES.some(t=>x.trade===t && (x.fee===WORK.fees[t] || (t==='tack' && x.fee===WORK.fees[t]-WORK.patternSaving)));
}
export function checkWorks(v:unknown):string|null {
  if(!record(v)) return 'missing order book';
  const {order,fitting,pattern}=v;
  if(order!==null && !receipt(order)) return 'bad order';
  if(fitting!==undefined && (!record(fitting)||!text(fitting.horse)||!text(fitting.rider) ||
    !receipt(order)||order.trade!=='tack'||!order.used)) return 'invalid fitting';
  if(pattern!==undefined && (!record(pattern)||!text(pattern.rider)||!text(pattern.title)||!turn(pattern.turn))) return 'bad pattern';
  return null;
}
