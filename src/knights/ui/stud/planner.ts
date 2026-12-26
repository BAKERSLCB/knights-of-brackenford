import { el } from '../../../ui/dom';
import { HABITS } from '../../armoury';
import { originOf, rivalVisits, partnerFor, suggestPairs } from '../../game';
import { invitations, rideWords, SCHOOL, TRACKS, type Page, type Track } from '../../stud';
import { toned } from '../parts';
import { birth, card, choose, div, label, paper, portrait, press, riderPicker, soft, tag, text, tile, title, today, type Book } from './parts';

export function guestBook(b:Book) {
  const g=b.desk.game();
  const invite=(p:Page)=>b.show({tab:'pair',compare:false,...(partnerFor(g,p.id) ?? (p.sex==='mare'?{dam:p.id}:{sire:p.id}))},true);
  const guests=rivalVisits(g).map(({page:p,fee,why})=>{
    const item=card(div('row sb-space',label('Over the rail'),tag(SCHOOL[p.gift].name)),title(p.name),portrait(b,p),
      soft(birth(p)),text(originOf(p.invitation)),soft(`Pair with a house horse · ${fee} crowns to the owner.`));
    if (why) item.append(toned('mixed',why));
    item.append(press(why?'See pairing':'Choose '+p.name,()=>invite(p)));
    return item;
  });
  return div('grid',...guests,...invitations(g.stud).map(i=>{
    const p=i.horse;
    const to=card(div('row sb-space',label(i.open?'Invitation':'Visiting stock'),tag(SCHOOL[p.gift].name)),title(p.name),
      portrait(b,p),soft(birth(p)),text(i.why));
    if (i.open) to.append(press(`Choose ${p.name}`,()=>invite(p)));
    return to;
  }));
}
export function compareView(b:Book) {
  const g=b.desk.game(), {track}=b.here, lesson=SCHOOL[track], k=today(b);
  const ideas=suggestPairs(g,k.id,track);
  const filters=paper(label('Choose a rider'),riderPicker(b,k,`${lesson.trait} ${k.stats[lesson.stat]}`),
    label('Plan for a call'),choose('Planned call',track,TRACKS.map(id=>({id,text:SCHOOL[id].name+' · '+SCHOOL[id].cue})),id=>b.show({track:id as Track})),
    soft('Compare the first lesson at today’s skill, before groundwork and trust. Picking a pair adds an editable note for the keeper.'));
  const list=card(label('Tap to inspect a pair'),...ideas.map(i=>tile(false,
    ()=>b.show({compare:false,dam:i.dam.id,sire:i.sire.id,aim:{rider:k.id,track}},true),
    b.stall(i.foal),div('stack',el('strong',{text:i.why}),el('span',{text:`${i.dam.name} × ${i.sire.name} · ${i.fee} crowns`}),
      el('small',{text:rideWords({horse:i.foal.id,name:i.foal.name,track,edge:i.edge})}),
      el('small',{text:`${i.trust} steps if led by ${k.name} · ${i.away===0?'all mounts free':i.away===1?'one mount away':'two mounts away'}`})))));
  if(!ideas.length) list.append(toned('mixed','No pair available today. Check the season, your purse and the foaling yard.'));
  const info=card(label('What carries'),title(lesson.cue),text(lesson.lesson),
    soft('This percentage changes the advantage between calls. It never guarantees a win.'));
  const likely=ideas.find(i=>i.trust>2);
  if(likely) info.append(text(`${likely.foal.name} and ${k.name} would understand each other.`),soft(HABITS[likely.foal.habit]));
  b.foot.append(press('Back to pairs',()=>b.show({compare:false},true),null,true));
  return [div('grid',filters,list,info),guestBook(b)];
}
