// A strip beside Hobb's main crop, and one seasonal animal contract. Nothing is planted or paid by default.
import { isHorse, thingIn } from '../armoury';
import { eatenBy, HARVEST, WEATHER_IDS, type WeatherId } from '../estate';
import { checkFarm, CROPS, FARM as T, FOOD, STOCK, type Batch, type Crop, type Farm, type FarmAction, type Source, type Stock } from '../farm';
import { change, knightIn, note, spend, turnOf } from '../house';
import { textOf } from '../tourney';
import { nameplates, orchardName, payPies, pieFairs } from './pieStall';
import { neighbours } from '../village';
import { helps } from './brings';
import { eatingGrain, harvestNow, larder } from './estate';
import { isOpen } from './opening';
import { atDealer, isOut } from './smith';
import { keepEntry } from './stud';
import { orderTaken } from './workshop';
import type { System } from './system';
import type { Game } from './systems';

type Done = FarmAction<Game>;
export const noOrder = (message: string): Done => ({ ok:false,message });
const update = (g: Game,values: Partial<Farm>,text: string): Game =>
  ({ ...g, farm:{...g.farm,...values}, house:note(g.house,{what:'news',text}) });
export const firstHelping = (g: Game): boolean => g.house.season===1 && g.house.week===T.trial;
export const inBlossom = (g: Game): boolean => g.house.season>1 && g.house.week<=T.lastSowing;
const farmer = (g: Game,animal: Stock) => animal==='ducks' && helps(g,'tull') ? 'Bet Tull' :
  animal==='bees' && helps(g,'crabb') ? 'Widow Crabb' :
  animal==='sheep' && helps(g,'sallow') ? 'The Sallows' : null;
export const yardCost = (g: Game,s: Stock): number => g.farm.replacement===s || farmer(g,s) ? 0 : T.contract[s];

export const cropCost = (g:Game,crop:Crop):number =>
  firstHelping(g)||crop==='apples'&&g.farm.orchard?0:T.cost;
export function whyNoOrder(g: Game,where: Source,which: string): string | null {
  if (!isOpen(g,'court')) return 'The land book opens in week 8';
  if (g.farm[where]) return where==='strip'?'This year’s strip is taken':'The yard is taken this year';
  if (where==='strip' && firstHelping(g)) return which==='barley' || which==='turnips'?null:'Nan offers one batch of barley or turnips';
  if (!inBlossom(g)) return 'Order in weeks 1–3 from the second season';
  if (where==='strip') return CROPS.includes(which as Crop) ? keepEntry(g,cropCost(g,which as Crop)) : 'Unknown seed';
  return STOCK.includes(which as Stock) ? keepEntry(g,yardCost(g,which as Stock)) : 'Unknown animal';
}

function order(g: Game,where: Source,b: Batch): Done {
  const why = whyNoOrder(g,where,b.kind);
  if (why) return noOrder(why);
  const title=b.used ?? `${b.maker} · ${FOOD[b.kind].name} ${firstHelping(g)?'ready now':`due in week ${T[where].first}`}`;
  const paid=spend(g.house,b.paid,title);
  if (!paid.ok) return paid;
  const house=b.paid?paid.house:note(g.house,{ what:'news',text:title });
  return { ok:true,game:{ ...g,house,farm:{ ...g.farm,[where]:b } } };
}
export function sowCrop(g:Game,kind:Crop,horse?:string):Done {
  const paid=cropCost(g,kind);
  if(kind!=='apples') return order(g,'strip',{kind,maker:firstHelping(g)?'Nan Hobb':'Hobb’s Acre',paid});
  const planted=g.farm.orchard;
  if(planted){
    if(horse&&horse!==planted.horse)return noOrder('The orchard already has a name');
    if(planted.planted>=g.house.season)return noOrder('First apples next year');
    return order(g,'strip',{kind,maker:orchardName(planted),paid});
  }
  const p=horse?nameplates(g).find(h=>h.id===horse):undefined;
  if(horse&&!p)return noOrder('Choose a horse raised here or a cup winner from the book');
  const tree={planted:g.house.season,...(p?{horse:p.id,name:p.name}:{})};
  const maker=orchardName(tree), used=`Planted ${maker}. First harvest next year in week 7.`;
  return order({...g,farm:{...g.farm,orchard:tree}},'strip',{kind,maker,paid,used});
}
export const tendYard = (g: Game,kind: Stock): Done =>
  order(g,'yard',{kind,maker:g.farm.replacement===kind?'Home raised':farmer(g,kind)??'Village keeper',paid:yardCost(g,kind)});

/** What can be used right now. A pre-paid future harvest can never be spent. */
export function readyFood(g: Game,where: Source): Batch | undefined {
  const b = g.farm[where], w=g.house.week;
  return b && !b.used && w>=(b.mill ?? T[where].first) && w<=T[where].last ? b : undefined;
}
export function useBatch(g: Game,where: Source,used: string,values: Partial<Farm>={}): Done {
  const b=readyFood(g,where);
  if (!b) return noOrder('No fresh batch left');
  let game=update(g,{...values,[where]:{...b,used}},`${b.maker} · ${used}`);
  // A piglet kept or pork salted ends the reservation immediately. Pie orders already spent the fruit.
  if(b.kind==='pigs' && game.farm.fruit) {
    const {fruit:_,...farm}=game.farm;
    game=update({...game,farm},{preserves:farm.preserves+T.rations.apples},'No pies this week. The keeper dried the apples for winter.');
  }
  return {ok:true,game};
}
export function keepFood(g: Game,where: Source): Done {
  const b=readyFood(g,where);
  if (!b) return noOrder('No fresh batch left');
  if (b.kind==='hay') return useBatch(g,where,'Hay in the loft for a lamb, calf or horse',{hay:'ready'});
  const n=T.rations[b.kind];
  return useBatch(g,where,`${FOOD[b.kind].stored} set aside for ${n} winter ${n===1?'meal':'meals'}`,{preserves:g.farm.preserves+n});
}
export function holdApples(g:Game):Done {
  if(readyFood(g,'strip')?.kind!=='apples'||!g.farm.orchard||g.farm.yard?.kind!=='pigs'||g.farm.yard.used||g.farm.fruit)
    return noOrder('Needs this year’s apples and pigs for the pie stall');
  return useBatch(g,'strip','Apples held for pork pies in week 9',{fruit:true});
}
export function bakePies(g:Game,event:string):Done {
  const tree=g.farm.orchard, season=g.house.season;
  if(!g.farm.fruit||!tree||tree.stall?.season===season||readyFood(g,'yard')?.kind!=='pigs')return noOrder('Both fruit and fresh pork are needed');
  const day=pieFairs(g).find(o=>o.id===event);
  if(!day)return noOrder('Choose an upcoming knockout joust this year');
  const {fruit:_,...farm}=g.farm;
  const stall={event,season,week:day.week,title:textOf(day).title};
  const used=`Pork and apple pies for ${stall.title} in week ${day.week}`;
  return useBatch({...g,farm},'yard',used,{orchard:{...tree,stall}});
}
export function keepYoung(g: Game): Done {
  if(g.farm.retained) return noOrder('Young stock already fed for next year');
  const b=readyFood(g,'yard');
  return b ? useBatch(g,'yard',`${FOOD[b.kind].name} kept for next year’s yard`,{retained:b.kind as Stock}) : noOrder('Choose when the young are ready in week 9');
}
export function sellFlour(g: Game): Done {
  const b=readyFood(g,'strip');
  if (b?.kind!=='wheat' || !atDealer(g)) return noOrder('The horse dealer buys one wheat batch while here');
  const used=useBatch(g,'strip',`Sold to the horse dealer for ${T.buyer} crowns`);
  return used.ok ? { ok:true,game:{ ...used.game,house:change(used.game.house,{crowns:T.buyer},'The dealer’s wheat') } } : used;
}

export interface Forecast { weather: WeatherId; harvest: number; short: number; price: number; spare: number; hungry?: number }
/** No assumed future purchases or family arrivals. Never count a growing or uncommitted batch as food. */
export function foodForecast(g: Game): Forecast[] {
  const l=larder(g), meal=eatenBy(eatingGrain(g),1);
  return WEATHER_IDS.map(weather=>{
    const harvest=l.winter ? 0 : harvestNow(g,weather).sacks, have=l.store+g.farm.preserves+harvest;
    const short=Math.max(0,l.needs-have), spare=Math.max(0,have-l.needs);
    return { weather,harvest,short,spare,price:l.price*short,
      ...(short&&meal?{hungry:Math.max(g.house.week,HARVEST.week+1)+Math.floor(have/meal)}:{}) };
  });
}

function kitchen(start: Game,last: boolean): Game {
  let g=start;
  for (const where of ['strip','yard'] as const) {
    const order=g.farm[where];
    if (!order || order.used) continue;
    if (g.house.week===(order.mill ?? T[where].first)-1) g=update(g,{},`${order.maker} has ${FOOD[order.kind].name.toLowerCase()} ready. Visit the farm.`);
    if (g.house.week===T[where].last) {
      const jar=keepFood(g,where);
      if (jar.ok) g=jar.game;
    }
  }
  g=payPies(g);
  if (g.village.pudding) {
    const {pudding,...village}=g.village, {rider,served}=pudding;
    const { [rider]:before=0, ...others }=g.legs.tiredness, rest=served ? Math.min(before,T.puddingRest) : 0;
    const tiredness=rest<before ? {...others,[rider]:before-rest} : others;
    const name=knightIn(g.house,rider)?.name ?? 'The returning rider';
    g=update({...g,village,legs:{tiredness}}, {},served ? `${name} ate at the mess and shook off ${rest} fatigue.` : `${name} missed the pudding.`);
  }
  if (g.village.porridge) {
    const { porridge,...village }=g.village;
    const used=Math.round((2-porridge.left)*100)/100;
    g=update({...g,village},{},`Yard porridge · ${used} lessons towards Melee this week`);
  }
  if (g.farm.cakes || g.farm.pie) {
    const { cakes:_,pie:__,...rest }=g.farm;
    g={ ...g,farm:rest };
  }
  if (!last) return g;
  const { strip,yard,retained,preserves }=g.farm;
  const previous = { ...(strip?{crop:strip.kind as Crop}:{}),...(yard?{animal:yard.kind as Stock}:{}) };
  const farm: Farm = { preserves:0,...(g.farm.orchard?{orchard:g.farm.orchard}:{}),...(strip || yard ? {last:previous}:{}),...(retained?{replacement:retained}:{}) };
  return { ...g,farm,house:preserves?note(g.house,{what:'news',text:'The last winter jars were emptied before blossom.'}):g.house };
}
export const farm: System<Game,'farm'> = {
  id:'farm',fresh:()=>({ preserves:0 }),check:checkFarm,
  screens:[{ id:'farm', label:'Farm & food', place:'inside', at:['field','mill'], when:g=>isOpen(g,'court'),
    notice:g=>{
      if (!isOpen(g,'court')) return null;
      const b=readyFood(g,'strip') ?? readyFood(g,'yard');
      if (b) return `${FOOD[b.kind].name} ready`;
      if (firstHelping(g) && !g.farm.strip) return 'Nan’s first batch';
      if (inBlossom(g) && g.house.week!==2 && (!g.farm.strip || !g.farm.yard))
        return g.farm.strip?'Stock the yard':g.farm.yard?'Sow the strip':'Sow & stock';
      return g.house.week===T.millWeek && !millQuote(g).why?'Mill order':null;
    },
    load:()=>import('../ui/screens/farm') }],
  steps:[{ id:'farm',when:'season',run:(g,at)=>kitchen(g,at.lastOfSeason) }],
};

/** A real supplier. The quote survives moving a building or losing its keeper after dispatch. */
export function millQuote(g: Game) {
  const open=g.village.buildings.filter(b=>!g.village.shut?.some(s=>s.uid===b.uid));
  const fields=open.filter(b=>b.id==='field'), mills=open.filter(b=>b.id==='mill');
  const near=mills.find(m=>fields.some(f=>neighbours(m,f))), mill=near ?? mills[0];
  const ready=near?T.strip.first:T.strip.last, active=!!mill && !!fields.length;
  const why=!active?'A working field and mill are needed' : g.farm.strip?'The crop already uses this year’s order' :
    g.house.season<2 || g.house.week!==T.millWeek?'Ask the miller in week 6 from the second season':
    orderTaken(g)?'The village has another order this quarter':keepEntry(g,T.cost);
  return { active,ready,why };
}
export function orderFlour(g: Game): Done {
  const {ready,why}=millQuote(g);
  if(why) return noOrder(why);
  const paid=spend(g.house,T.cost,`Mill order · one sack in week ${ready}`);
  if(!paid.ok) return paid;
  const strip: Batch={kind:'wheat',paid:T.cost,maker:'The village mill',mill:ready};
  return {ok:true,game:{...g,house:paid.house,farm:{...g.farm,strip}}};
}

/** One bale, two uses. The horse stays out of the lists so ordinary rest applies as well. */
export function hayFor(g:Game,id:string):Done {
  if(g.farm.hay!=='ready') return noOrder('No hay in the loft');
  if(id==='young') {
    const b=readyFood(g,'yard');
    if(!b || (b.kind!=='cattle' && b.kind!=='sheep') || g.farm.retained)
      return noOrder('Needs a calf or lamb before the yard harvest is used');
    const name=b.kind==='sheep'?'lamb':'calf';
    return {ok:true,game:update(g,{retained:b.kind,hay:'young'},`Hay for the ${name}. The yard harvest is still yours.`)};
  }
  const t=thingIn(g.armoury,id), turn=turnOf(g.house);
  if(!isHorse(t) || !t.horse.tired) return noOrder('Choose a horse that needs a rest');
  if(isOut(g,id)||t.away&&t.away.until>turn||t.used===turn||t.horse.promised&&t.horse.promised.until>=turn)
    return noOrder('This horse already has plans this week');
  const {name}=t.horse, tired=Math.max(0,t.horse.tired-T.hayRest);
  const thing={...t,horse:{...t.horse,tired},away:{why:'resting' as const,until:turn+1}};
  const armoury={...g.armoury,things:g.armoury.things.map(a=>a===t?thing:a)};
  return {ok:true,game:update({...g,armoury},{hay:{horse:id,name}},`${name} stays in the yard. Hay takes off ${t.horse.tired-tired} fatigue on top of the week’s rest.`)};
}
