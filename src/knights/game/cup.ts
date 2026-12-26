import { SIDES, type Side } from '../../match/joust/types';
import { turnOf } from '../house';
import type { Sitter } from '../stud/cup';
import { kitOn, textOf, type Competition } from '../tourney';
import type { LastPass } from '../tourney/lastPass';
import type { Game } from './systems';

/** A shared cup can have two horses. Keep each one's own last winning ride on the way there.
 * A substitute never takes the starter's picture. Keep the most recent useful lesson independently. */
export function keepFilms(start:Game,paid:Game,c:Competition,paint:(id:string,bout:number)=>Sitter):Game {
  if(!c.bouts.some(b=>b.lastPass))return paid;
  const pages=[...paid.stud.pages], kept=new Set<string>(), turn=turnOf(start.house);
  for(let i=c.bouts.length-1;i>=0;i--){
    const bout=c.bouts[i]!, last=bout.lastPass;
    if(!last)continue;
    for(const side of SIDES) {
      const k=bout[side];
      if(!c.mine.includes(k))continue;
      const horse=kitOn(c,k,i)?.horse?.id;
      if(!horse)continue;
      const index=pages.findIndex(p=>p.id===horse), p=pages[index];
      if(!p||!(p.born||p.focus))continue;
      const capture=(pass:LastPass)=>{
        const actor=(s:Side)=>{
          const {id,name,house,look,mount,traits}=paint(bout[s],i);
          const {shield:_,...bare}=look;
          return {id,name,house,look:pass.bare?.includes(s)?bare:look,mount,...(traits?{traits}:{})};
        };
        return {field:c.offer.competition,label:bout.label,side,pass,left:actor('left'),right:actor('right')};
      };
      const first=!p.film&&p.cups&&p.best?.knight===k&&bout.winner===k&&!start.stud.pages.find(q=>q.id===p.id)?.cups;
      const clip=bout.comparisons?.[side];
      const track=c.entrants.find(e=>e.id===k)?.trained?.find(t=>t.horse===horse)?.track;
      // A display or an imported lineup can have lessons dated later than the fixture.
      // Attach evidence only for a lesson this horse had already learnt on that date.
      const learnt=track && p.lessons.some(l=>l.track===track&&l.turn<=turn);
      const proof=clip&&track&&learnt&&!kept.has(horse)?{...capture(clip.pass),turn,title:textOf(c.offer).title,
        track,plain:clip.plain}:undefined;
      if(proof)kept.add(horse);
      if(first||proof)pages[index]={...p,...(first?{film:capture(last)}:{}),...(proof?{proof}:{})};
    }
  }
  return pages.some((p,i)=>p!==paid.stud.pages[i])?{...paid,stud:{...paid.stud,pages}}:paid;
}
