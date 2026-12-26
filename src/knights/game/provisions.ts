// Who gets this year's batch. The ordinary choices are always there if the kitchen is empty.
import { thingIn } from '../armoury';
import { FOOD, type FarmAction, type Source } from '../farm';
import { atHome, knightIn, sendTo, villageOf, weekPart } from '../house';
import { appetite } from '../village';
import { letterFrom, payFor, questDef, type RoadFood } from '../quests';
import { textOf } from '../tourney';
import { packsSpares } from './armoury';
import { millQuote, noOrder, readyFood, useBatch } from './farm';
import { helps } from './brings';
import { feastHeld, seatsNow } from './feast';
import { homeThisWeek, reply } from './quests';
import { entryFromYard } from './trial';
import type { Game } from './systems';

export function packOats(g: Game,horse: string,rider: string,event: string): FarmAction<Game> {
  const sack=readyFood(g,'strip');
  if (sack?.kind!=='oats' && !sack?.mill) return noOrder('No fresh oats left');
  const ticket=entryFromYard(g,horse,rider,event);
  if (!ticket || !packsSpares(ticket.offer)) return noOrder('Choose a pair eligible for a tournament with a tent');
  const name=thingIn(g.armoury,horse)!.horse!.name, knight=knightIn(g.house,rider)!;
  return useBatch(g,'strip',`Oatcakes for ${knight.name} and ${name} at ${textOf(ticket.offer).title}`,{cakes:{horse,rider,event}});
}

interface RoadMeal { food: RoadFood; where: Source; name: string; amount: number; pays: number }
/** Quote only an answer that is still open. Food changes no odds, experience, land or renown. */
export function roadMeal(g: Game,id: string): RoadMeal | null {
  const trip=g.quests.out.find(e=>e.offer.id===id);
  if (!trip || trip.craft || !letterFrom(g.quests,trip)) return null;
  const q=trip.offer.questId, kind=questDef(q).kind;
  if (kind!=='war' && kind!=='search') return null;
  const where=kind==='war'?'strip':'yard', b=readyFood(g,where), mill=millQuote(g);
  if (!b || (kind==='war' ? b.kind!=='wheat' || (!b.mill && (!mill.active || mill.ready>g.house.week)) : b.kind!=='cattle')) return null;
  const food=kind==='war'?'loaves':'cheese';
  const coins=(item?: RoadFood)=>payFor(q,'safe',trip.extraCoins,item).find(r=>r.kind==='coins')?.amount ?? 0;
  const pays=coins(food), amount=pays-coins();
  return amount>0?{food,where,name:FOOD[b.kind].food,amount,pays}:null;
}
export function replyWithFood(g: Game,id: string): FarmAction<Game> {
  const meal=roadMeal(g,id);
  if (!meal) return noOrder('No matching parcel or open letter');
  const told=reply(g,id,'safe');
  if (!told.ok) return told;
  const {quests}=told.game;
  const out=quests.out.map(t=>t.offer.id===id?{...t,food:meal.food}:t);
  return useBatch({...told.game,quests:{...quests,out}},meal.where,`${meal.name} sent with a safe reply · ${meal.amount} crowns recovered on success`);
}

/** Choose a recipient, never a second pie. The normal most tired rider gets it if this one goes out later. */
export const pieTargets = (g: Game) => atHome(g.house).filter(k=>(g.legs.tiredness[k.id]??0)>0)
  .sort((a,b)=>g.legs.tiredness[b.id]!-g.legs.tiredness[a.id]!);
export function servePie(g: Game,rider: string): FarmAction<Game> {
  const k=pieTargets(g).find(k=>k.id===rider);
  if (readyFood(g,'strip')?.kind!=='turnips' || !helps(g,'hobb') || !k) return noOrder('Nan needs turnips and a tired knight at home');
  return useBatch(g,'strip',`Nan’s one pie goes to ${k.name} this week if still at home and tired`,{pie:rider});
}

export function serveBarley(g: Game,rider: string): FarmAction<Game> {
  const k=knightIn(g.house,rider), b=readyFood(g,'strip');
  const resident=villageOf(g).residents.find(r=>r.id===rider);
  if (b?.kind!=='barley' && !b?.mill) return noOrder('No porridge left');
  if (!k || !resident || k.stats.melee >= (resident.ceilings?.melee ?? k.ceilings.melee) || g.house.owed) return noOrder('Choose a knight at home with room to learn Melee and wages paid');
  if (appetite(resident)<=0 || weekPart(g)>=1) return noOrder('No time for another lesson today');
  if (!g.village.buildings.some(b=>b.id==='sparringRing' && !g.village.shut?.some(s=>s.uid===b.uid))) return noOrder('Needs an open sparring ring');
  if(g.village.work?.rider===rider) return noOrder('This knight already has an exercise from the workshop');
  const village={ ...g.village,porridge:{rider,left:2} };
  return useBatch({...g,village},'strip',`Yard porridge for ${k.name} · up to two ordinary lessons go to Melee today`);
}
export function servePeas(g: Game,rider: string): FarmAction<Game> {
  if (readyFood(g,'strip')?.kind!=='peas' || !homeThisWeek(g).some(n=>n.party.some(k=>k.id===rider))) return noOrder('Choose a knight back from a quest this week');
  if (weekPart(g)>=1) return noOrder('The mess has shut for today');
  for (const b of g.village.buildings) {
    if (b.id!=='messHall' || g.village.shut?.some(s=>s.uid===b.uid)) continue;
    const doing=g.village.residents.find(r=>r.id===rider)?.doing;
    const here=doing?.kind==='use' && doing.at===b.uid && !!atHome(g.house).find(k=>k.id===rider);
    const next=here ? g : sendTo(g,rider,b.uid);
    if (here || next!==g) return useBatch({...next,village:{...next.village,pudding:{rider}}},'strip',`Pease pudding at the mess for ${knightIn(g.house,rider)!.name}`);
  }
  return noOrder('No open mess place for this knight right now');
}

export function bakeDish(g: Game): FarmAction<Game> {
  if(g.farm.dish)return noOrder('One special dish per feast');
  const where=readyFood(g,'strip')?.kind==='apples'?'strip':'yard';
  const b=readyFood(g,where);
  if (!b || !['hens','ducks','bees','apples'].includes(b.kind) || feastHeld(g)) return noOrder('Needs apples, eggs or honey, and a feast still to hold');
  const name=FOOD[b.kind].food;
  return useBatch(g,where,`${name} ready for one guest at the feast`,{dish:{name}});
}
export function serveGuest(g: Game,id: string): FarmAction<Game> {
  const dish=g.farm.dish;
  if (!dish || !seatsNow(g).some(s=>s?.id===id)) return noOrder('Choose a seated guest and a prepared dish');
  return { ok:true,game:{ ...g,farm:{...g.farm,dish:{name:dish.name,guest:id}} } };
}
