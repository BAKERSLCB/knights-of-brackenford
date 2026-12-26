import { describe,it,expect } from 'vitest';
import { guide,latest,goTo,newStart } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { checkFarm } from '../../src/knights/farm';
import { change,turnOf } from '../../src/knights/house';
import { pieTally, payPies } from '../../src/knights/game/pieStall';
import { kitOn } from '../../src/knights/tourney';

const must=(a:G.YardAction)=>{if(!a.ok)throw Error(a.message);return a.game;};
function reload(g:G.Game) {
  const data=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [name,check] of Object.entries(G.CHECKS)) expect(check?.(data[name]),name).toBeNull();
  return G.gameFrom(data)!;
}
const spring=()=>newStart('orchard');
const planted=()=>{const g=spring();return must(G.sowCrop(g,'apples',latest(g)!.id));};
const grown=()=>goTo(planted(),37);
function summer(){
  const g=grown();
  return goTo(must(G.tendYard(must(G.sowCrop(g,'apples')),'pigs')),43);
}
const kept=()=>goTo(must(G.holdApples(summer())),45);
function reserved(){
  const g=kept(), f=G.pieFairs(g).find(o=>o.competition==='heavies')!;
  return must(G.bakePies(g,f.id));
}

describe('an orchard that remembers a horse',()=>{
  it('takes an actual foal and its orchard to a chosen tournament and follows a missed entry to its receipt',()=>{
    const first=spring();
    expect(guide('orchard',first)).toMatchObject({screen:'farm',next:28});
    expect(guide('orchard',first).warning).toBeTruthy();
    expect(guide('orchard',planted()).warning).toBeUndefined();
    expect(guide('orchard',grown()).next).toBe(43);
    expect(guide('orchard',summer()).warning).toBeTruthy();
    expect(guide('orchard',kept()).warning).toBeTruthy();
    const ordered=reserved();
    expect(guide('orchard',ordered).next).toBe(47);
    const day=goTo(ordered,47);
    expect(guide('orchard',day)).toMatchObject({screen:'entry',about:'s4-w11-heavies|torra|'+latest(day)!.id});
    expect(guide('orchard',G.nextWeek(day)).text).toContain('8 crowns');
  });
  it('waits a whole year. The trees remember the horse, occupy only the chosen strip and never charge a second time',()=>{
    const g=spring(), tree=reload(planted());
    expect(turnOf(g.house)).toBe(25);
    expect(tree.farm.orchard).toEqual({planted:3,horse:latest(g)!.id,name:'Bucket'});
    expect(tree.house.crowns).toBe(g.house.crowns-6);
    expect(G.sowCrop(g,'apples','gone').ok).toBe(false);
    expect(G.sowCrop(tree,'oats').ok).toBe(false);
    const young=goTo(tree,31);
    expect(G.readyFood(young,'strip')).toBeUndefined();
    expect(G.keepFood(young,'strip').ok).toBe(false);
    expect(goTo(young,33).farm.preserves).toBe(0);
    const fourth=reload(goTo(young,37));
    const paid=must(G.sowCrop(fourth,'apples'));
    expect(paid.house.crowns).toBe(fourth.house.crowns);
    expect(G.readyFood(goTo(paid,43),'strip')).toMatchObject({kind:'apples',maker:'Bucket’s Orchard',paid:0});
    const fallow=reload(goTo(must(G.sowCrop(fourth,'oats')),49));
    expect(fallow.farm.orchard).toEqual(tree.farm.orchard);
    expect(G.cropCost(fallow,'apples')).toBe(0);
    expect(G.sowCrop(fourth,'apples','gone').ok).toBe(false);
  });
  it('counts an unspent pig and apples once. Kept fruit dries in time for winter if the baker never comes',()=>{
    const g=summer();
    expect(goTo(g,46).farm.preserves).toBe(4);
    const hold=must(G.holdApples(g));
    expect(G.holdApples(hold).ok).toBe(false);
    expect(G.keepFood(hold,'strip').ok).toBe(false);
    const harvest=reload(goTo(hold,45));
    expect(harvest.farm.preserves).toBe(0);
    expect(reload(G.nextWeek(harvest)).farm.preserves).toBe(4);
    const young=must(G.keepYoung(harvest));
    expect(G.bakePies(young,'s4-w11-heavies').ok).toBe(false);
    expect(reload(young).farm.preserves).toBe(2);
    expect(young.farm.fruit).toBeUndefined();
    const salted=reload(must(G.keepFood(harvest,'yard')));
    expect(salted.farm.preserves).toBe(4);
    expect(salted.farm.fruit).toBeUndefined();
    expect(G.nextWeek(salted).farm.preserves).toBe(4);
    expect(G.nextWeek(young).farm.preserves).toBe(2);
    expect(G.yardCost(goTo(young,49),'pigs')).toBe(0);
    expect(G.holdApples(goTo(must(G.sowCrop(grown(),'apples')),43)).ok).toBe(false);
  });
  it('makes an apple tart possible by itself. Eggs cannot overwrite it later in the year',()=>{
    const g=goTo(must(G.tendYard(must(G.sowCrop(grown(),'apples')),'hens')),43);
    const tart=reload(must(G.bakeDish(g)));
    expect(tart.farm.dish?.name).toContain('Apple tart');
    expect(checkFarm({...tart.farm,dish:{name:'Egg pie'}})).toBeTruthy();
    expect(G.holdApples(tart).ok).toBe(false);
    expect(G.bakeDish(goTo(tart,45)).ok).toBe(false);
    expect(goTo(tart,46).farm.preserves).toBe(1);
  });
});

describe('apple and pork pies go to one real tournament',()=>{
  it('needs both batches and a future joust. A missed entry pays one small delivery and no rider bonus',()=>{
    const g=kept(),booked=reload(reserved());
    expect(G.bakePies(summer(),'s4-w11-heavies').ok).toBe(false);
    expect(G.bakePies(g,'s4-w9-ogre').ok).toBe(false);
    expect(G.bakePies(g,'unknown').ok).toBe(false);
    expect(G.bakePies(booked,'s4-w12-grand').ok).toBe(false);
    expect(G.keepYoung(booked).ok).toBe(false);
    const day=goTo(booked,47),next=reload(G.nextWeek(day));
    expect(day.farm.preserves).toBe(0);
    expect(day.farm.orchard?.stall?.receipt).toBeUndefined();
    expect(next.farm.orchard?.stall?.receipt).toEqual({total:8,wins:0});
    expect(payPies(next)).toBe(next);
    expect(goTo(next,49).farm.orchard?.stall?.receipt).toEqual({total:8,wins:0});
    const grand=must(G.bakePies(g,'s4-w12-grand'));
    expect(reload(goTo(grand,49)).farm.orchard?.stall?.receipt).toEqual({total:8,wins:0});
  });
  it('pays the family share for a daughter actually ridden and pays once. Prize money stays separate',()=>{
    const day=reload(goTo(reserved(),47)), order=day.farm.orchard!.stall!, girl=latest(day)!;
    expect(girl.name).toBe('Pickle');
    const offer=G.onThisWeek(day).find(e=>e.id===order.event)!;
    const rider=day.house.knights.find(k=>G.entryFromYard(day,girl.id,k.id,offer.id))!;
    const entered=must(G.enterCompetition(day,offer.id,[rider.id],{[rider.id]:{horse:girl.id}}));
    const finished=G.toMine(reload(entered));
    let play=finished;
    while(!G.isOver(play.competitions.running!))play=G.toMine(G.rideCall(play,'spur').game);
    const c=play.competitions.running!;
    expect(kitOn(c,rider.id)?.horse?.id).toBe(girl.id);
    const {game:paid,result}=G.finish(play);
    const {orchard,...rest}=play.farm;
    const without=G.finish({...play,farm:{...rest,orchard:{planted:orchard!.planted}}});
    const wins=c.bouts.filter(b=>b.winner===rider.id).length;
    const receipt={total:16+4*Math.min(wins,3),wins,rider:rider.name,horse:'Pickle'};
    expect(paid.farm.orchard?.stall?.receipt).toEqual(receipt);
    expect(paid.house.crowns-without.game.house.crowns).toBe(receipt.total);
    expect(without.result).toEqual(result);
    expect(payPies(paid,c)).toBe(paid);
    expect(reload(G.nextWeek(paid)).farm.orchard?.stall?.receipt).toEqual(receipt);
    const other=pieTally(play,c,'visiting/outsider');
    expect(other.total).toBe(receipt.total-4);
    expect(other.horse).toBeUndefined();
    expect(pieTally(play,{...c,mine:[]},orchard!.horse)).toEqual({wins:0,total:8});
    expect(pieTally(play,{...c,bouts:[]},orchard!.horse)).toEqual({wins:0,total:8});
  });
  it('pays the best single rider and checks the horse in the saddle after tent swaps',()=>{
    const g=goTo(reserved(),47);
    const event=g.farm.orchard!.stall!.event;
    const child=latest(g)!, gate=g.farm.orchard!.horse!;
    const first='torra';
    const started=must(G.enterCompetition(g,event,[first],{[first]:{horse:child.id}}));
    const c=G.toMine(started).competitions.running!;
    const me=c.entrants.find(e=>e.id===first)!, other=c.entrants.find(e=>e.id!==first)!;
    const spare=me.kit!.horse!;
    const kit={...me.kit!,horse:{...spare,id:'unrelated'}};
    const entrants=[{...me,kit,spare:{slot:'horse' as const,piece:spare}},{...other,kit}];
    const result={label:'Bout',by:'Points',score:{left:5,right:4},fallen:null,left:first,right:other.id,winner:first};
    // Two riders win one bout apiece. Neither has ridden the orchard horse.
    const draw={...c,entrants,mine:[first,other.id],bouts:[result,{...result,score:{left:4,right:5},winner:other.id}]};
    expect(pieTally(g,draw,gate)).toEqual({total:16,wins:1,rider:me.name});
    const swap={...draw,bouts:[draw.bouts[0]!,{...draw.bouts[1]!,swapped:first}]};
    expect(kitOn(swap,first,1)?.horse?.id).toBe(child.id);
    expect(pieTally(g,swap,gate)).toEqual({total:20,wins:1,rider:me.name,horse:child.name});
    const second=Array.from({length:4},()=>draw.bouts[1]!);
    expect(pieTally(g,{...swap,bouts:[...swap.bouts,...second]},gate)).toEqual({total:24,wins:5,rider:other.name});
  });
  it('replaces a settled order only with a new apple crop and fresh pork in the following year',()=>{
    const week=reserved();
    const g=reload(goTo({...week,house:change(week.house,{crowns:500},'Two seasons of wages')},49));
    const season=g.house.season;
    const pick=must(G.sowCrop(g,'apples'));
    const summer=goTo(must(G.tendYard(pick,'pigs')),55);
    const next=reload(goTo(must(G.holdApples(summer)),57));
    expect(next.farm.orchard?.stall?.receipt?.total).toBe(8);
    const day=G.pieFairs(next)[0]!;
    const repeat=reload(must(G.bakePies(next,day.id)));
    expect(repeat.farm.orchard?.stall?.receipt).toBeUndefined();
    expect(repeat.farm.orchard?.stall?.season).toBe(season);
    expect(reload(goTo(repeat,61)).farm.orchard?.stall?.receipt?.total).toBe(8);
  });
  it('rejects a forged name, missing ingredients and a second sale of saved fruit',()=>{
    expect(checkFarm({orchard:{planted:0},preserves:0})).toBeTruthy();
    expect(checkFarm({orchard:{planted:1,name:'Bucket'},preserves:0})).toBeTruthy();
    expect(checkFarm({fruit:true,preserves:0})).toBeTruthy();
    expect(checkFarm({...reserved().farm,fruit:true})).toBeTruthy();
    const orchard=reserved().farm.orchard!;
    expect(checkFarm({preserves:0,orchard})).toBeTruthy();
    expect(checkFarm({...reserved().farm,yard:{...reserved().farm.yard,used:undefined}})).toBeTruthy();
    expect(checkFarm({...kept().farm,yard:{...kept().farm.yard,used:'Sold twice'}})).toBeTruthy();
    expect(checkFarm({preserves:0,orchard:{...orchard,stall:{...orchard.stall,receipt:{total:100,wins:0}}}})).toBeTruthy();
  });
});
