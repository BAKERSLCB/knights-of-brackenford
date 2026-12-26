// The house will tell you what it learnt, never who's about to ride against you.
import { el } from '../../ui/dom';
import { rivalVisits } from '../game';
import { SCHOOL } from '../stud';
import type { RivalPart } from './rivalParts';

export const yard:RivalPart={
  house(g,h) {
    const school=g.houses.books[h.house]?.gear.school;
    const visitor=rivalVisits(g).find(v=>v.page.invitation.house===h.house);
    if(!school?.pupils.length && !visitor) return null;
    const lines:string[]=[];
    if(school) for(const page of school.pupils) {
      const taught=page.lessons[0]!;
      lines.push(`${taught.name} taught ${page.name} to ${SCHOOL[taught.track].cue.toLowerCase()}.`);
    }
    if(visitor) lines.push(`${visitor.page.name} beat ${visitor.page.invitation.beat}. ${visitor.why??'Available for a pairing in the stud book.'}`);
    return el('p',{},el('b',{text:'In the yard · '}), ...lines.map(s=>s+' '));
  },
};
