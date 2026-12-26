// The village supplies one real draw. A banner gets no family share for a horse left in the spare stall.
import { FARM, type Orchard, type PieReceipt } from '../farm';
import { change } from '../house';
import { kitOn, numbersOf, type Competition } from '../tourney';
import type { Game } from './systems';

const T=FARM.stall;
export const orchardName=(tree?:Orchard)=>`${tree?.name??'Hobb'}’s Orchard`;
export const nameplates=(g:Game)=>g.stud.pages.filter(p=>p.born||p.cups);
export function pieFairs(g:Game) {
  return g.competitions.calendar.filter(o=>o.season===g.house.season && o.week>g.house.week &&
    (numbersOf(o).sport??'joust')==='joust' && numbersOf(o).shape==='knockout' &&
    !g.competitions.finished.some(r=>r.id===o.id));
}
export function pieTally(g:Game,c:Competition|undefined,dedication?:string):PieReceipt {
  let best:PieReceipt={wins:0,total:T.delivery};
  if(!c)return best;
  for(const id of c.mine){
    const rounds=c.bouts.flatMap((b,i)=>b.left===id||b.right===id?[{won:b.winner===id,mount:kitOn(c,id,i)?.horse?.id}]:[]);
    const rider=c.entrants.find(e=>e.id===id)?.name;
    if(!rounds.length||!rider)continue;
    const family=dedication?g.stud.pages.find(p=>(p.id===dedication || p.parents?.includes(dedication))&&rounds.some(b=>b.mount===p.id)):undefined;
    const wins=rounds.filter(b=>b.won).length;
    const total=T.delivery+T.riding+Math.min(wins,T.cap)*T.perWin+(family?T.family:0);
    if(total>best.total || total===best.total && family&&!best.horse)
      best={total,wins,rider,...(family?{horse:family.name}:{})};
  }
  return best;
}
export function pieNotice(g:Game,event?:string):string|undefined {
  const tree=g.farm.orchard, o=tree?.stall;
  if(!o||(event&&o.event!==event))return;
  const r=o.receipt, title=orchardName(tree);
  if(r)return `${title} · ${r.total} crowns for the pies. ${r.rider?`${r.rider} rode. ${r.wins} ${r.wins===1?'win':'wins'}.${r.horse?` ${r.horse} earned the ${T.family} crown family share.`:''}`:'Nobody rode. Delivery only.'}`;
  return `${title} · ${T.delivery} crowns for delivery, ${T.riding} for riding and ${T.perWin} for each of the first ${T.cap} wins.${tree?.horse?` Another ${T.family} for riding ${tree.name} or a foal of theirs.`:''}`;
}

/** Called once when the competition settles, or at the end of the week if we stayed home. */
export function payPies(g:Game,contest?:Competition):Game {
  const tree=g.farm.orchard, o=tree?.stall;
  if(!tree||!o||o.receipt||o.season!==g.house.season||o.week!==g.house.week||
      (contest&&contest.offer.id!==o.event))return g;
  const c=contest??g.competitions.ridden.find(r=>r.offer.id===o.event);
  const receipt=pieTally(g,c,tree.horse);
  const game={...g,farm:{...g.farm,orchard:{...tree,stall:{...o,receipt}}}};
  return {...game,house:change(g.house,{crowns:receipt.total},pieNotice(game)!)};
}
