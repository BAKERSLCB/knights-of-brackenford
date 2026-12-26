// Optional workshop finishes for expeditions. Each preview is computed from a legal departure.
import { atHome, send } from '../house';
import { letterAfter, letterFrom, payFor, questDef, QUEST_TUNING, type Expedition } from '../quests';
import { WORK } from '../workshop';
import { legsIn } from './legs';
import { questOffer, reply, sendParty } from './quests';
import type { YardAction } from './stud';
import type { Game } from './systems';
import { delivery, finishOrder, noWork } from './workshop';

const aid=(t:Expedition,plus:number)=>Math.min(QUEST_TUNING.odds.max,Math.round((t.chance+plus)*100)/100);
export function toolsFor(g:Game,id:string,party:readonly string[]) {
  const item=delivery(g), offer=questOffer(g,id);
  if(!item || !offer || questDef(offer.questId).kind!=='search') return null;
  const def=questDef(offer.questId), sent=sendParty(g,id,party);
  if(!sent.ok) return null;
  const trip=sent.game.quests.out.find(t=>t.offer.id===id)!;
  if(item.trade==='tack' && !g.works.pattern && !g.quests.out.some(t=>t.craft==='pack')) {
    const pay=payFor(offer.questId,undefined,trip.extraCoins), gear=pay.find(r=>r.kind==='gear'), coins=pay.find(r=>r.kind==='coins');
    if(!gear || !coins) return null;
    return {kind:'pack' as const,sent,trip,coins:coins.amount,name:gear.gear.name};
  }
  if(item.trade==='ash' && !letterAfter(offer.questId) && def.stats.archery) {
    const chance=aid(trip,WORK.signal);
    if(chance<=trip.chance) return null;
    const helpers=atHome(sent.game.house).filter(k=>legsIn(sent.game,k.id)!=='spent')
      .sort((a,b)=>b.stats.archery-a.stats.archery);
    if(helpers.length) return {kind:'signal' as const,sent,trip,chance,helpers};
  }
  return null;
}

export function sendWithTools(g:Game,id:string,party:readonly string[],helper?:string):YardAction {
  const tools=toolsFor(g,id,party);
  if(!tools) return noWork('No workshop finish for this party');
  const {sent,trip,kind}=tools, game=sent.game;
  const replace=(next:Expedition)=>({...game.quests,out:game.quests.out.map(t=>t===trip?next:t)});
  if(kind==='pack') return finishOrder({...game,quests:replace({...trip,craft:kind})},'tack',
    `Pack saddle · trade the reward in crowns for a pattern if ${trip.party[0].name} brings home ${tools.name}`);
  const k=tools.helpers.find(k=>k.id===helper);
  if(!k) return noWork('Choose a free archer outside the party');
  const duty=send(game.house,[k.id],{kind:'duty',id:'signal-'+id,title:'Watching the road'});
  if(!duty.ok) return duty;
  return finishOrder({...game,house:duty.house,quests:replace({...trip,craft:kind,chance:tools.chance})},'ash',
    `Whistling arrows · ${k.name} watches the road for ${trip.party[0].name} this week`);
}

export function ramOffer(g:Game,id:string) {
  if(delivery(g)?.trade!=='iron') return null;
  const trip=g.quests.out.find(t=>t.offer.id===id);
  if(!trip || trip.offer.questId!=='siege' || !letterFrom(g.quests,trip)) return null;
  return {chance:aid(trip,WORK.ram.chance),pays:payFor('siege','safe',trip.extraCoins,undefined,'ram')};
}
export function answerWithRam(g:Game,id:string):YardAction {
  const route=ramOffer(g,id);
  if(!route) return noWork('No unanswered siege letter for these shoes');
  const done=reply(g,id,'safe');
  if(!done.ok) return done;
  const {game}=done, out=game.quests.out.map(t=>t.offer.id===id?{...t,craft:'ram' as const,chance:route.chance}:t);
  return finishOrder({...game,quests:{...game.quests,out}},'iron','Ram shoes · shelter behind the ram, then press the siege');
}
