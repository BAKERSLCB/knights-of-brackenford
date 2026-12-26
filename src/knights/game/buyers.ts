// A first cup brings a short window to sell a horse to a real opponent. Their books pay the price.
import { HOUSES } from '../../art/knights/palette';
import { add, ARMOURY_TUNING, COAT_KIND, horseLegs, inLastSeason, isHorse, sell, thingIn, whyNotUse, worth, type Armoury } from '../armoury';
import { change, note, SEASON, turnOf, WAGES } from '../house';
import { HOUSES_TUNING as H } from '../houses/tuning';
import { SCHOOL, STUD, type Page, type Sale } from '../stud';
import { kitOn, textOf, type Competition } from '../tourney';
import { promisedTo, soldTheirs } from './minds';
import { whyNotSell } from './smith';
import type { YardAction } from './stud';
import type { Game } from './systems';

const T = STUD.market;
export interface Bid extends Omit<Sale,'horse'|'return'> {
  id: string;
  name: string;
  until: number;
}

/** No new income or reserved money. A bid is only good today. The next morning the same house may have hired somebody. */
export function bids(g: Game): Bid[] {
  if (g.competitions.running || !g.stud.pages.length) return [];
  const turn = turnOf(g.house);
  if (g.stud.pages.some(p => p.sale && Math.ceil(p.sale.turn/SEASON.weeks) === g.house.season)) return [];
  return g.stud.pages.flatMap(p => {
    if (!p.best || !p.parents || !p.focus || p.sale || turn<=p.best.turn || turn>p.best.turn+T.forWeeks) return [];
    const t = thingIn(g.armoury,p.id);
    if (!isHorse(t) || whyNotSell(g,t) || whyNotUse(t,turn) || horseLegs(t)==='tired' ||
        inLastSeason(t.horse,turn) || promisedTo(g,t)) return [];
    const price = worth(t,turn) + T.price + T.lesson*p.lessons.length;
    const stat = SCHOOL[p.focus].stat;
    const buyers = g.houses.houses.flatMap(h => {
      const b = g.houses.books[h.house];
      if (!b || !h.riders.length || b.gear.armoury.things.filter(isHorse).length >= ARMOURY_TUNING.room.withStables) return [];
      const bill = h.riders.reduce((sum,k) => sum+k.wage,0);
      const keep = Math.max(WAGES.leave,bill*H.gear.keeps[b.plan],(bill-H.purse.income)*H.carries);
      const spare = b.purse - keep - price;
      if (spare<0) return [];
      const k = [...h.riders].sort((a,b) => b.stats[stat]-a.stats[stat] || b.overall-a.overall)[0]!;
      return [{house:h.house,knight:k.id,rider:k.name,spare,fit:k.stats[stat]}];
    });
    const buyer = buyers.sort((a,b) => b.fit-a.fit || b.spare-a.spare)[0];
    return buyer ? [{ id:p.id, name:p.name, price, until:p.best.turn+T.forWeeks, turn,
      house:buyer.house, knight:buyer.knight, rider:buyer.rider }] : [];
  });
}

export function acceptBid(g: Game, asked: Bid): YardAction {
  const bid = bids(g).find(b => b.id===asked.id && b.house===asked.house && b.turn===asked.turn &&
    b.price===asked.price && b.knight===asked.knight);
  const t = thingIn(g.armoury,asked.id);
  if (!bid || !isHorse(t)) return {ok:false,message:'That offer has changed. Check the horse and buyer again'};
  const {house,price,turn,rider,knight} = bid, b=g.houses.books[house]!;
  // The new rider earns trust. Age, tiredness, coat, name, habit and schooling travel.
  const {together:_,promised:__,...horse}=t.horse;
  const arrival=add(b.gear.armoury,{slot:'horse',kind:COAT_KIND[horse.coat],step:t.step,horse,paid:price});
  const sale: Sale = {house,price,turn,rider,knight,horse:arrival.thing.id};
  const pages=g.stud.pages.map(p=>p.id===t.id?{...p,sale}:p);
  const buyer = {...b,purse:b.purse-price,gear:{...b.gear,armoury:putUp(arrival.armoury,sale)}};
  const sold: Game = {...g,armoury:sell(g.armoury,t.id,turn).armoury,stud:{...g.stud,pages},
    houses:{...g.houses,books:{...g.houses.books,[house]:buyer}},
    house:change(g.house,{crowns:price},`${HOUSES[house].name} bought ${horse.name} for ${rider}. The lessons go too.`)};
  return {ok:true,game:soldTheirs(sold,g,t)};
}

function putUp(a: Armoury, sale: Sale): Armoury {
  const wearing={...a.wearing};
  for (const [id,on] of Object.entries(wearing)) if(on.horse===sale.horse) {
    const {horse:_,...rest}=on;
    wearing[id]=rest;
  }
  wearing[sale.knight]={...wearing[sale.knight],horse:sale.horse};
  return {...a,wearing};
}

/** A short trial with the named rider. The standard gear checks still apply. */
export function trialHorse(a:Armoury,pages:readonly Page[],turn:number,riders:readonly {id:string}[]):Armoury {
  for (const p of pages) {
    const s=p.sale;
    if (!s || turn<s.turn || turn>=s.turn+T.riderWeeks || !riders.some(r=>r.id===s.knight)) continue;
    const t=thingIn(a,s.horse);
    if(isHorse(t) && !whyNotUse(t,turn) && horseLegs(t)!=='tired') a=putUp(a,s);
  }
  return a;
}

export function underNewColours(g:Game,c:Competition): Game {
  if (!c.mine.length || !g.stud.pages.some(p=>p.sale && !p.sale.return)) return g;
  let house=g.house;
  const pages=g.stud.pages.map(p=>{
    if(!p.sale || p.sale.return) return p;
    for(const [i,b] of c.bouts.entries()) {
      const ours=c.mine.includes(b.left)?b.left:c.mine.includes(b.right)?b.right:null;
      if(!ours) continue;
      const other=ours===b.left?b.right:b.left, rival=c.entrants.find(e=>e.id===other);
      if (!rival || rival.house!==p.sale.house || kitOn(c,other,i)?.horse?.id!==p.sale.horse) continue;
      const against=c.entrants.find(e=>e.id===ours)!.name, won=b.winner===other, title=textOf(c.offer).title;
      house=note(house,{what:'news',text:`We raised ${p.name}. Today ${rival.name} rode ${p.name} ${won?'to beat':'and lost to'} ${against} at ${title.replace(/^The /,'the ')}.`});
      return {...p,sale:{...p.sale,return:{turn:turnOf(g.house),title,against,rider:rival.name,won}}};
    }
    return p;
  });
  return house===g.house?g:{...g,house,stud:{...g.stud,pages}};
}
