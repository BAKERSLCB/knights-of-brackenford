import type { StorageLike } from '../../src/core/storage/local';
import { CHECKS } from '../../src/knights/game';
import { HouseSaves } from '../../src/knights/save';
import type { Story } from './scenarios';

const memory=new Map<string,string>();
const local:StorageLike={getItem:k=>memory.get(k) ?? null,setItem:(k,v)=>{memory.set(k,v);},removeItem:k=>{memory.delete(k);}};
const prefix='brackenford-stud-review-v1-';
function findStore() {
  try {
    const probe=prefix+'probe';
    localStorage.setItem(probe,'1');
    const ok=localStorage.getItem(probe)==='1';
    localStorage.removeItem(probe);
    if(ok) return localStorage;
  } catch { /* Some browsers keep file URLs private. The game remains playable. */ }
  return local;
}
const place=findStore();
export const temporary=place===local;
const slots=new Map<Story,HouseSaves>();
export function shelf(id:Story) {
  const past=slots.get(id);
  if(past) return past;
  const tag=prefix+id+'-';
  const saves=new HouseSaves({checks:CHECKS,storage:()=>({
    getItem:k=>place.getItem(tag+k),setItem:(k,v)=>place.setItem(tag+k,v),removeItem:k=>place.removeItem(tag+k),
  })});
  slots.set(id,saves);
  return saves;
}
