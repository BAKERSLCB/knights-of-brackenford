// One order per stretch of three Mondays. An accepted quote is a contract, even if a building moves.
import { ARMOURY_TUNING, isHorse, thingIn } from '../armoury';
import { FAMILIES } from '../families';
import { FARM } from '../farm';
import { atHome, change, knightIn, note, SEASON, send, spend, turnOf, villageOf, weekPart } from '../house';
import { questDef } from '../quests';
import { filed } from '../stud';
import { appetite, nameOf, neighbours } from '../village';
import { checkWorks, period, TRADES, WORK, WORKSHOP, type Order, type Trade, type Works } from '../workshop';
import { helps } from './brings';
import { legsIn } from './legs';
import { keepEntry, papers, type YardAction } from './stud';
import type { System } from './system';
import type { Game } from './systems';

export const workDay=(turn:number)=>`S${Math.ceil(turn/SEASON.weeks)} · W${1+(turn-1)%SEASON.weeks}`;
export const noWork=(message:string):YardAction=>({ok:false,message});
export const delivery=(g:Game):Order|undefined=>{
  if(g.competitions.running?.tent?.finish) return;
  const o=g.works.order, turn=turnOf(g.house);
  return o && !o.used && turn>=o.due && turn<=o.due+1 ? o : undefined;
};
export const orderTaken=(g:Game)=>!!g.works.order && period(g.works.order.placed)===period(turnOf(g.house));
export const workOpen=(g:Game)=>turnOf(g.house)>=ARMOURY_TUNING.opens;
export const resell=(o:Order)=>Math.floor(o.fee*WORK.sell);
export function workQuote(g:Game,trade:Trade) {
  const turn=turnOf(g.house), recipe=WORKSHOP[trade], last=g.works.order;
  const open=g.village.buildings.filter(b=>!g.village.shut?.some(s=>s.uid===b.uid));
  const sources=open.filter(b=>b.id===recipe.from), ends=open.filter(b=>b.id===recipe.to);
  const near=ends.some(b=>sources.some(a=>neighbours(a,b))), due=turn+(near?1:2);
  const maker=helps(g,recipe.keeper)?FAMILIES[recipe.keeper].head:recipe.staff;
  const fee=WORK.fees[trade]-(trade==='tack' && g.works.pattern?WORK.patternSaving:0);
  const busy=orderTaken(g) || !!g.farm.strip?.mill && period(g.house.week)===period(FARM.millWeek);
  const next=(period(turn)+1)*WORK.stretch+1;
  const why=!workOpen(g)?'The workbench opens with the armoury':
    !sources.length ? `Needs an open ${nameOf(recipe.from).toLowerCase()}` :
    busy?`Next order ${workDay(next)}` : last && !last.used?'Finish or sell the current batch first':
    g.works.fitting?'The fitter is in the yard this week':keepEntry(g,fee);
  return {trade,fee,maker,due,near,active:!!sources.length,why};
}
export function commission(g:Game,trade:Trade):YardAction {
  if(!TRADES.includes(trade)) return noWork('Choose a trade');
  const {why,fee,due,maker}=workQuote(g,trade);
  if(why) return noWork(why);
  const receipt=`${maker} · ${WORKSHOP[trade].name} · due ${workDay(due)}`;
  const paid=spend(g.house,fee,receipt);
  if(!paid.ok) return paid;
  const order={trade,maker,placed:turnOf(g.house),due,fee};
  return {ok:true,game:{...g,works:{...g.works,order},house:paid.house}};
}

export function finishOrder(g:Game,trade:Trade,used:string,patch:Partial<Works>={}):YardAction {
  const o=delivery(g);
  if(!o || o.trade!==trade) return noWork(`${WORKSHOP[trade].name} is not ready`);
  const works={...g.works,...patch,order:{...o,used}};
  return {ok:true,game:{...g,works,house:note(g.house,{what:'news',text:`${o.maker} · ${used}`})}};
}
export function sellOrder(g:Game):YardAction {
  const order=delivery(g);
  if(!order) return noWork('No delivery to sell');
  const coins=resell(order);
  const result=finishOrder(g,order.trade,`Sold to the village for ${coins} crowns`);
  if(!result.ok) return result;
  return {ok:true,game:{...result.game,house:change(result.game.house,{crowns:coins},WORKSHOP[order.trade].name)}};
}

export function teachers(g:Game,pupil:string) {
  const p=knightIn(g.house,pupil);
  if(!p) return [];
  return atHome(g.house).filter(k=>k.id!==pupil && k.stats.archery>p.stats.archery && legsIn(g,k.id)!=='spent')
    .sort((a,b)=>b.stats.archery-a.stats.archery);
}

export function directPractice(g:Game,rider:string,teacher?:string):YardAction {
  const trade=delivery(g)?.trade;
  if(trade!=='iron' && trade!=='ash') return noWork('No training materials on the bench');
  const place=trade==='iron'?'pellYard':'archeryButts';
  if(!g.village.buildings.some(b=>b.id===place && !g.village.shut?.some(s=>s.uid===b.uid)))
    return noWork(`Open the ${nameOf(place).toLowerCase()} first`);
  const k=knightIn(g.house,rider), r=villageOf(g).residents.find(o=>o.id===rider);
  const stat=trade==='iron'?'strength':'archery', left=WORK.lessons[trade];
  if(!k || !r) return noWork('Choose a knight at home');
  if(k.stats[stat]>=(r.ceilings?.[stat]??k.ceilings[stat])) return noWork(`${k.name} cannot improve here`);
  if(weekPart(g)>=1 || appetite(r)<=0 || g.house.owed) return noWork('No more training today');
  if(g.village.porridge?.rider===rider || g.village.work) return noWork('There is another exercise today');
  const tutor=trade==='ash'?teachers(g,rider).find(t=>t.id===teacher):undefined;
  if(trade==='ash' && !tutor) return noWork('Choose a better archer at home to teach');
  const work={rider,left,stat,...(tutor?{teacher:tutor.id}:{})} as const;
  const village={...g.village,work};
  let house=g.house;
  if(tutor) {
    const busy=send(house,[tutor.id],{kind:'duty',id:'arrows-'+rider,title:`Teaching ${k.name} at the butts`});
    if(!busy.ok) return busy;
    house=busy.house;
  }
  return finishOrder({...g,house,village},trade,`${WORKSHOP[trade].training} · ${k.name}${tutor?' with '+tutor.name:''}`);
}

function finishPractice(g:Game):Game {
  const {work,...village}=g.village;
  if(!work) return g;
  const used=WORK.lessons[work.stat==='archery'?'ash':'iron']-work.left;
  const who=knightIn(g.house,work.rider)?.name??'The pupil';
  return {...g,village,house:note(g.house,{what:'news',text:`${who} put ${+used.toFixed(2)} lesson credit into ${work.stat} today.`})};
}
function complete(g:Game) {
  const {fitting,...works}=g.works;
  if(!fitting) return g;
  const {horse:id,rider}=fitting, t=thingIn(g.armoury,id), k=knightIn(g.house,rider), p=papers(g,id);
  if(!isHorse(t) || !p || !k) return {...g,works,house:note(g.house,{what:'news',text:'The fitting stopped before the pair could earn trust.'})};
  const together={...t.horse.together,[rider]:(t.horse.together?.[rider]??0)+WORK.together};
  const things=g.armoury.things.map(a=>a===t?{...a,horse:{...t.horse,together}}:a);
  const pages=filed(g.stud.pages,{...p,reins:[...p.reins??[],rider]});
  const house=note(g.house,{what:'news',text:`${k.name} and ${p.name} tried the new reins. One step closer to trust.`});
  return {...g,works,house,armoury:{...g.armoury,things},stud:{...g.stud,pages}};
}

function pattern(g:Game):Game {
  if(g.works.pattern) return g;
  for(const n of g.quests.news) if(n.kind==='returned' && n.craft==='pack' && n.success && n.reward.some(r=>r.kind==='gear')) {
    const rider=n.party[0].name;
    const plan={rider,title:questDef(n.questId).title,turn:turnOf(g.house)};
    const house=note(g.house,{what:'news',text:`${rider} brought the field harness pattern home. All future tack costs ${WORK.patternSaving} crowns less.`});
    return {...g,house,works:{...g.works,pattern:plan}};
  }
  return g;
}
function settle(g:Game):Game {
  const o=g.works.order, turn=turnOf(g.house);
  if(!o || o.used) return g;
  if(turn===o.due-1) return {...g,house:note(g.house,{what:'news',text:`${o.maker} delivered ${WORKSHOP[o.trade].name.toLowerCase()}. Finish it by ${workDay(o.due+1)}.`})};
  if(turn===o.due+1) {
    const sale=sellOrder(g);
    if(sale.ok) return sale.game;
  }
  return g;
}

export const works:System<Game,'works'>={
  id:'works',fresh:()=>({order:null}),check:checkWorks,
  steps:[{id:'work-pattern',when:'quests',run:pattern},{id:'work-reins',when:'training',run:complete},{id:'work-teach',when:'training',run:finishPractice},{id:'delivery',when:'season',run:settle}],
  screens:[{id:'workshop',label:'Work orders',place:'inside',at:['stables','smithy','fletcher'],when:workOpen,
    notice:g=>{const o=delivery(g);return o ? `${WORKSHOP[o.trade].name} ready`:null;},
    load:()=>import('../ui/screens/workshop')}],
};
