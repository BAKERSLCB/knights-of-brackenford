// A rival offers one introduction per season. The house must still own this horse in blossom.
import { HOUSES } from '../../art/knights/palette';
import { horseLegs, isHorse, thingIn, whyNotUse } from '../armoury';
import { note, SEASON, turnOf } from '../house';
import { founder, STUD, visitingId, type Invitation, type Page } from '../stud';
import { kitOn, numbersOf, textOf, type Competition } from '../tourney';
import { houseOfRider } from './houses';
import type { Game } from './systems';

const year=(v:Invitation)=>Math.ceil(v.turn/SEASON.weeks);
export const originOf=(v:Invitation)=>`${HOUSES[v.house].name} · ${v.rider} beat ${v.beat} at ${v.title.replace(/^The /,'the ')}`;

export function afterLoss(g:Game,c:Competition):Game {
  const {season}=g.house, turn=turnOf(g.house);
  if(!c.mine.length || (numbersOf(c.offer).sport??'joust')!=='joust') return g;
  const records=g.stud.visits??[], newOnes:Invitation[]=[];
  for(const [i,b] of c.bouts.entries()) {
    const mine=b.winner===b.left?b.right:b.left;
    if(!c.mine.includes(mine)||c.mine.includes(b.winner)) continue;
    const rider=c.entrants.find(e=>e.id===b.winner), lost=c.entrants.find(e=>e.id===mine);
    const house=houseOfRider(g,b.winner), id=kitOn(c,b.winner,i)?.horse?.id;
    if(!rider||!lost||!house||house!==rider.house||!id) continue;
    const books=g.houses.books[house];
    if(!books || !isHorse(thingIn(books.gear.armoury,id))) continue;
    if([...records,...newOnes].some(v=>v.house===house && year(v)===season)) continue;
    newOnes.push({house,horse:id,rider:rider.name,beat:lost.name,turn,title:textOf(c.offer).title});
  }
  if(!newOnes.length) return g;
  const visits=[...newOnes,...records.filter(v=>year(v)>=season-1)];
  const v=newOnes[0]!, h=thingIn(g.houses.books[v.house]!.gear.armoury,v.horse)!.horse!;
  const house=note(g.house,{what:'news',text:`${v.rider} beat ${v.beat} on ${h.name}. ${HOUSES[v.house].name} will lend the horse in weeks 1–2 next year if still in the stable.`});
  return {...g,house,stud:{...g.stud,visits}};
}

export interface Visiting {
  page:Page & {invitation:Invitation};
  fee:number;
  why:string|null;
  from:'rival';
}
/** The winner's permanent id is scoped to the owning stable. Two houses can each have "thing-1". */
export function rivalVisits(g:Game):Visiting[] {
  const {season,week}=g.house, results:Visiting[]=[];
  // A second defeat in early spring can invite the same horse twice. Honour the earliest open date.
  const visits=[...g.stud.visits??[]].sort((a,b)=>year(a)-year(b));
  for(const invitation of visits) {
    const {house,horse}=invitation, books=g.houses.books[house];
    const seasonDue=year(invitation)+1;
    if(!books||seasonDue<season||seasonDue===season && week>STUD.blossom) continue;
    const mount=thingIn(books.gear.armoury,horse);
    if(!isHorse(mount)) continue;
    // A sale changes the stable id. It cannot change which animals are close relations.
    const returned=g.stud.pages.find(p=>p.sale?.house===house && p.sale.horse===horse);
    const id=returned?.id ?? visitingId(invitation);
    if(results.some(v=>v.page.id===id)) continue;
    const page={...(returned ?? founder(id,mount.horse)),invitation};
    const why=seasonDue!==season ? `Visits in season ${seasonDue}, weeks 1–2 if still there` :
      whyNotUse(mount,turnOf(g.house)) ?? (horseLegs(mount)==='tired'?'This horse needs a rest':null);
    results.push({page,fee:page.sex==='mare'?STUD.dam:STUD.sire,why,from:'rival'});
  }
  return results;
}

/** Called only after confirming ownership, availability and the total charged by the desk. */
export function payOwner(g:Game,guest:Visiting,due:number):Game {
  const {house,horse}=guest.page.invitation, b=g.houses.books[house]!;
  const until=(guest.page.sex==='mare'?due:turnOf(g.house))+1;
  const things=b.gear.armoury.things.map(t=>t.id===horse?{...t,away:{why:'brood' as const,until}}:t);
  const paid={...b,purse:b.purse+guest.fee,gear:{...b.gear,armoury:{...b.gear.armoury,things}}};
  return {...g,houses:{...g.houses,books:{...g.houses.books,[house]:paid}}};
}
