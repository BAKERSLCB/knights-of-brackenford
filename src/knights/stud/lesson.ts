// Both yards pay for an ordinary first lesson. Its physical cost and the way it is remembered are identical.
import type { HorseThing } from '../armoury/horses';
import { tireBy } from '../tourney/legs';
import { STUD } from './tuning';
import type { Page, Track } from './types';

export function lesson(t:HorseThing, page:Page, k:{id:string;name:string}, track:Track, turn:number) {
  const h=t.horse, together={...h.together,[k.id]:(h.together?.[k.id]??0)+1};
  const horse={...h,together,tired:tireBy(h.tired,STUD.effort)};
  const schooled={...t,horse,used:turn,away:{why:'schooling' as const,until:turn+1}};
  const lessons=[...page.lessons,{turn,rider:k.id,name:k.name,track}];
  return {schooled,page:{...page,lessons,focus:track}};
}
