import { describe, expect, it } from 'vitest';
import * as G from '../../src/knights/game';
import { grainPrice } from '../../src/knights/estate';
import { turnOf } from '../../src/knights/house';
import { signedForGood } from './forGood';

const advance = (game:G.Game,n:number) => {
  let now = game;
  while(n-->0) now = G.nextWeek(now);
  return now;
};
function start(turn=13,seed=27) {
  const g=advance(signedForGood(G.newGame({seed,name:'Farm',colours:'lastlight-teal'})),turn-1);
  return { ...g,house:{ ...g.house,crowns:1200,owed:0 } } as G.Game;
}
const must = (r: {ok:true;game:G.Game}|{ok:false;message:string})=>{if(!r.ok) throw Error(r.message);return r.game;};
const save = (g:G.Game) => {
  const s=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS)) expect(check?.(s[id]),id).toBeNull();
  return G.gameFrom(s)!;
};

describe('one strip and one yard',()=>{
  it('does nothing for an untouched house. Nan has a free batch only when Land opens in week 8',()=>{
    const first = start(1), eight=start(8);
    const {farm: ignored,...before}=G.saveOf(first).sections;
    expect(ignored).toBeTruthy();
    expect(G.gameFrom(before)?.farm).toEqual(first.farm);
    expect(G.sowCrop(first,'barley').ok).toBe(false);
    expect(G.sowCrop(eight,'wheat').ok).toBe(false);
    expect(G.tendYard(eight,'ducks').ok).toBe(false);
    expect(G.keepFood(eight,'strip').ok).toBe(false);
    const trial=must(G.sowCrop(eight,'turnips'));
    expect(trial.house.crowns).toBe(eight.house.crowns);
    expect(G.sowCrop(trial,'barley').ok).toBe(false);
    expect(G.nextWeek(eight).farm.preserves).toBe(0);
    expect(G.nextWeek(trial).farm.preserves).toBe(3);
  });
  it('takes a single annual payment and preserves unused batches on the right night exactly once',()=>{
    const g=start(), a=must(G.sowCrop(g,'oats')), b=save(must(G.tendYard(a,'cattle')));
    expect(b.house.crowns).toBe(g.house.crowns-10);
    expect(G.tendYard(b,'ducks').ok).toBe(false);
    expect(G.sowCrop(b,'turnips').ok).toBe(false);
    expect(G.keepFood(b,'strip').ok).toBe(false);
    expect(G.keepFood(advance(b,5),'strip').ok).toBe(false);
    expect(G.keepFood(advance(b,6),'strip').ok).toBe(true);
    const autumn=save(advance(b,8));
    expect(autumn.farm.preserves).toBe(1);
    expect(G.keepFood(autumn,'strip').ok).toBe(false);
    const snow=save(G.nextWeek(autumn));
    expect(snow.farm.preserves).toBe(3);
    expect(G.keepFood(snow,'yard').ok).toBe(false);
    expect(G.larder(snow).short).toBe(Math.max(0,G.larder(snow).needs-snow.estate.store-3));
    const bit=G.nextWeek(snow);
    expect(bit.farm.preserves).toBe(0);
    expect(bit.estate.store).toBe(Math.max(0,snow.estate.store-G.eatingGrain(snow)+3));
    const spring=save(advance(snow,3));
    expect(spring.house.week).toBe(1);
    expect(spring.farm.strip).toBeUndefined();
    expect(spring.farm.yard).toBeUndefined();
    expect(spring.farm.preserves).toBe(0);
    expect(spring.farm.last).toMatchObject({crop:'oats',animal:'cattle'});
  });
  it('keeps a replacement animal or takes the food. Never both',()=>{
    const g=must(G.tendYard(start(),'ducks'));
    expect(G.keepYoung(g).ok).toBe(false);
    const hatch=must(G.keepYoung(advance(g,8)));
    expect(G.keepFood(hatch,'yard').ok).toBe(false);
    const next=advance(hatch,4);
    expect(next.farm.replacement).toBe('ducks');
    const ducks=must(G.tendYard(next,'ducks'));
    expect(ducks.house.crowns).toBe(next.house.crowns);
    expect(G.tendYard(ducks,'ducks').ok).toBe(false);
    expect(must(G.tendYard(next,'cattle')).house.crowns).toBe(next.house.crowns-4);
  });
  it('does not sell food twice, raid the entry reserve, or place orders after blossom',()=>{
    const g=start(), poor={...g,house:{...g.house,crowns:65}}, unpaid={...g,house:{...g.house,owed:8}};
    expect(G.sowCrop(unpaid,'wheat').ok).toBe(false);
    expect(G.tendYard(unpaid,'cattle').ok).toBe(false);
    expect(G.sowCrop(poor,'wheat').ok).toBe(false);
    expect(G.sowCrop(advance(g,3),'wheat').ok).toBe(false);
    const summer=advance(must(G.sowCrop(g,'wheat')),6);
    const cash=save(must(G.sellFlour(summer)));
    expect(cash.house.crowns).toBe(summer.house.crowns+9);
    expect(G.keepFood(cash,'strip').ok).toBe(false);
    expect(G.sellFlour(cash).ok).toBe(false);
    expect(advance(cash,2).farm.preserves).toBe(0);
    const preserved=save(must(G.keepFood(summer,'strip')));
    expect(G.sellFlour(preserved).ok).toBe(false);
    expect(G.keepFood(preserved,'strip').ok).toBe(false);
    expect(preserved.farm.preserves).toBe(2);
  });
  it('counts all mouths against wet, ordinary and golden harvests and preserves before permitting a supper',()=>{
    const first = start(8), g=must(G.keepFood(must(G.sowCrop(first,'turnips')),'strip'));
    const f=G.foodForecast(g);
    expect(f.map(r=>r.weather)).toEqual(['wet','usual','golden']);
    for(const row of f){
      expect(row.short).toBe(Math.max(0,G.eatingGrain(g)*3-G.harvestNow(g,row.weather).sacks-3-g.estate.store));
      expect(row.price).toBe(row.short*grainPrice(8));
    }
    const snow=advance(g,2), need=G.larder(snow).needs, cost=G.supperTakes(snow);
    const exact={...snow,estate:{...snow.estate,store:cost+need-3}};
    expect(G.whyNoSupper(exact)).toBeNull();
    expect(G.whyNoSupper({...exact,estate:{...exact.estate,store:exact.estate.store-1}})).toBeTruthy();
    const fed=must(G.harvestSupper(exact));
    expect(fed.estate.store).toBe(need-3);
    expect(fed.farm.preserves).toBe(3);
    expect(advance(fed,3).estate.short).not.toBe(snow.house.season);
  });
  it('checks the save rather than trust endless jars, bad orders or impossible replacements',()=>{
    const g=start();
    expect(G.CHECKS.farm!(g.farm)).toBeNull();
    for(const edit of [{preserves:-1},{preserves:99},{strip:{kind:'turnips',paid:-2}},{yard:{kind:'rye'}},{replacement:'rye'}]) {
      expect(G.CHECKS.farm!({...g.farm,...edit})).toBeTruthy();
    }
    expect(turnOf(g.house)).toBe(13);
  });
});

import { chooseJob, currentJoust, makeCall, rideNext, skipToMine, tentNow, type Competition } from '../../src/knights/tourney';
import { open, flat } from './tourneyBots';
import { kitOf, EMPTY, isHorse } from '../../src/knights/armoury';

const fieldWithOats=(seed=27) => advance(must(G.sowCrop(start(13,seed),'oats')),7);
describe('one sack of oats',()=>{
  it('packs for a named pair once, never for a guest, and never moves with a new rider',()=>{
    const g = fieldWithOats(), t=g.armoury.things.filter(isHorse)[0]!, id=t.id;
    const day = G.entryFromYard(g,id,'torra')!;
    expect(day.offer.competition).toBe('quarterday');
    expect(G.packOats(g,'visitor-oak','torra',day.offer.id).ok).toBe(false);
    const packed=save(must(G.packOats(g,id,'torra',day.offer.id)));
    expect(G.keepFood(packed,'strip').ok).toBe(false);
    expect(G.packOats(packed,id,'torra',day.offer.id).ok).toBe(false);
    const mine=save(must(G.enterCompetition(packed,day.offer.id,['torra'],day.asked)));
    expect(mine.competitions.running?.entrants.find(e=>e.id==='torra')?.oatcake).toBe(id);
    const elsewhere=must(G.enterCompetition(packed,day.offer.id,['torra'],{torra:{horse:g.armoury.things.filter(isHorse)[1]!.id}}));
    expect(elsewhere.competitions.running?.entrants.every(e=>!e.oatcake)).toBe(true);
    expect(G.nextWeek(packed).farm.preserves).toBe(0);
    expect(G.nextWeek(packed).farm.cakes).toBeUndefined();
  });

  it('takes exactly one spur off at an eligible stop, even when reloaded. A rest or a swapped horse never spends it',()=>{
    let stop:Competition|undefined;
    for(let i=1;i<=84&&!stop;i++) {
      const raw=open('quarterday',i,[flat('rider',70)]);
      const c={ ...raw,entrants:raw.entrants.map(e=>({ ...e,kit:{...kitOf(EMPTY),horse:{id:'H'+e.id,kind:'steady' as const}},
        ...(e.id==='rider'?{oatcake:'Hrider',spare:{slot:'horse' as const,piece:{id:'other',kind:'fast' as const}}}:{}) })) };
      let at=skipToMine(c);
      while(currentJoust(at) && !at.bouts.some(b=>b.left==='rider'||b.right==='rider')) at=makeCall(at,'spur').competition;
      at=skipToMine(at);
      if(tentNow(at)?.wear.spurs) stop=at;
    }
    expect(stop).toBeTruthy();
    const w=tentNow(stop!)!.wear.spurs;
    expect(tentNow(stop!)!.oats).toBe(true);
    const eat=chooseJob(stop!,'calm');
    expect(currentJoust(eat)!.condition.left.spurs).toBe(w-1);
    const done=rideNext(eat);
    expect(done.bouts.filter(b=>b.fed==='rider')).toHaveLength(1);
    expect(rideNext(JSON.parse(JSON.stringify(eat)))).toEqual(done);
    expect(rideNext(chooseJob(stop!,'swap')).bouts.some(b=>b.fed)).toBe(false);
    expect(rideNext(chooseJob(stop!,'rest')).bouts.some(b=>b.fed)).toBe(false);
    expect(rideNext(chooseJob(stop!,'spy')).bouts.some(b=>b.fed==='rider')).toBe(true);
    expect(rideNext({...eat,bouts:eat.bouts.map((b,i)=>i?b:{...b,fed:'rider'})}).bouts.filter(b=>b.fed)).toHaveLength(1);
  });

  it('uses the same oats for an early first saddle instead. The knight works and the foal starts with exactly one lesson',()=>{
    const g = start(10), [s,d]=g.armoury.things.filter(isHorse);
    let next=advance(must(G.bookCover(g,d!.id,s!.id)),3);
    next=advance(must(G.sowCrop(next,'oats')),6);
    expect(G.saveFoalOats(next).ok).toBe(false);
    next=must(G.teachGround(next,'balance'));
    const held=save(must(G.saveFoalOats(next)));
    expect(G.keepFood(held,'strip').ok).toBe(false);
    expect(G.firstSaddle(held,'torra').ok).toBe(false);
    const snow=advance(held,3), taught=save(must(G.firstSaddle(snow,'torra')));
    expect(taught.house.busy.torra?.freeFrom).toBe(turnOf(snow.house)+1);
    expect(G.firstSaddle(taught,'torra').ok).toBe(false);
    expect(G.schoolHorse(taught,s!.id,'cael','nerve').ok).toBe(false);
    const nextYear=save(advance(taught,3)), horse=nextYear.armoury.things.filter(isHorse)[2]!;
    expect(G.papers(nextYear,horse.id)).toMatchObject({focus:'balance',lessons:[{track:'balance',rider:'torra'}]});
    expect(horse.horse.together?.torra).toBe(1);
  });
});

import { buildAt } from '../../src/knights/house';
import { neighbours } from '../../src/knights/village';
import { payFor } from '../../src/knights/quests';

function millTown(near:boolean,seed=27) {
  const g=start(17,seed), field=g.village.buildings.find(b=>b.id==='field')!;
  for(let d=1;d<12;d++) for(let x=field.gx-d;x<=field.gx+d;x++) for(let y=field.gy-d;y<=field.gy+d;y++){
    if(neighbours(field,{id:'mill',gx:x,gy:y})!==near) continue;
    const done=buildAt(g,'mill',x,y);
    if(done.ok) return done.game;
  }
  throw Error('No legal mill');
}
const geese=(g:G.Game) => {
  const week=g.quests.week, offer={ id:'ford',questId:'geese' as const,since:week,lastWeek:week+3 };
  return must(G.sendParty({...g,quests:{...g.quests,offers:[offer]}},offer.id,['cael','aldous']));
};

describe('a sack to the ford',()=>{
  it('uses real mill adjacency for delivery, shares the season’s strip, and keeps the same underlying safe odds',()=>{
    const far=G.nextWeek(geese(millTown(false))), near=G.nextWeek(geese(millTown(true)));
    expect(G.millQuote(near)).toMatchObject({ready:7,why:null});
    expect(G.millQuote(far)).toMatchObject({ready:8,why:null});
    expect(G.millQuote(start(18)).why).toBeTruthy();
    const paid=must(G.orderFlour(near));
    expect(paid.house.crowns).toBe(near.house.crowns-6);
    expect(G.orderFlour(paid).ok).toBe(false);
    const before=save(G.nextWeek(paid));
    const late=G.nextWeek(must(G.orderFlour(far)));
    expect(G.roadMeal(late,'ford')).toBeNull();
    expect(G.roadMeal(G.nextWeek(late),'ford')?.amount).toBe(25);
    expect(G.roadMeal(before,'ford')?.amount).toBe(25);
    const plain=must(G.reply(before,'ford','safe'));
    expect(G.replyWithFood(plain,'ford').ok).toBe(false);
    const fed=save(must(G.replyWithFood(before,'ford')));
    expect(G.sellFlour(fed).ok).toBe(false);
    expect(G.keepFood(fed,'strip').ok).toBe(false);
    expect(G.replyWithFood(fed,'ford').ok).toBe(false);
    expect(fed.quests.out[0]!.chance).toBe(plain.quests.out[0]!.chance);
    expect(fed.quests.out[0]!.food).toBe('loaves');
    expect(G.replyWithFood(must(G.reply(before,'ford','home')),'ford').ok).toBe(false);
    expect(G.replyWithFood(must(G.sellFlour(before)),'ford').ok).toBe(false);
  });
  it('saves 25 crowns only on success with no change to renown, injuries, land or the random roll',()=>{
    const near=G.nextWeek(geese(millTown(true)));
    const ready=G.nextWeek(must(G.orderFlour(near)));
    for(const success of [true,false]) {
      const run=(food:boolean) => {
        const state=must(food?G.replyWithFood(ready,'ford'):G.reply(ready,'ford','safe'));
        const out=state.quests.out.map(o=>({...o,chance:success?1:0}));
        return advance(save({...state,quests:{...state.quests,out}}),2);
      };
      const fed=run(true), plain=run(false);
      expect(fed.house.crowns-plain.house.crowns).toBe(success?25:0);
      expect(fed.house.renown).toBe(plain.house.renown);
      expect(fed.house.land).toEqual(plain.house.land);
      expect(fed.house.hurt).toEqual(plain.house.hurt);
      expect(G.homeThisWeek(fed)[0]?.success).toBe(success);
    }
    expect(payFor('geese','safe',0,'loaves').find(r=>r.kind==='coins')!.amount).toBe(payFor('geese','safe').find(r=>r.kind==='coins')!.amount+25);
    expect(payFor('geese','push',0,'loaves')).toEqual(payFor('geese','push'));
  });
});

import { passTime } from '../../src/knights/house';
import { lay } from './feastBots';

describe('a kitchen full of choices',()=>{
  it('directs the one existing pie and never doubles the rest or feeds an absent knight',()=>{
    const g=start(8);
    const h=must(G.sowCrop({...g,legs:{tiredness:{torra:70,cael:54}}},'turnips'));
    const before=G.nextWeek(h), paid=save(must(G.servePie(h,'cael'))), after=G.nextWeek(paid);
    expect(G.servePie(paid,'torra').ok).toBe(false);
    expect(G.servePie(h,'absent').ok).toBe(false);
    expect(after.legs.tiredness.torra!-before.legs.tiredness.torra!).toBe(12);
    expect(before.legs.tiredness.cael!-after.legs.tiredness.cael!).toBe(12);
    expect(after.farm.pie).toBeUndefined();
  });
  it('steers existing village lessons only, spending no extra training and preserving fractional progress across saves',()=>{
    const g=advance(must(G.sowCrop(start(),'barley')),6);
    expect(G.serveBarley(g,'pip').ok).toBe(false);
    const ring=addToTown(g,'sparringRing');
    const at=ring.village.buildings.find(b=>b.id==='pellYard')!.uid;
    expect(G.serveBarley(ring,'aldous').ok).toBe(false); // too old to learn
    const training={...ring,house:{...ring.house,knights:ring.house.knights.map(k=>k.id==='pip'?{...k,stats:{...k.stats,strength:k.ceilings.strength-2}}:k)},village:{...ring.village,residents:ring.village.residents.map(r=>r.id==='pip'?{...r,doing:{kind:'use' as const,at,left:1,total:7}}:r)}};
    const direct=save(must(G.serveBarley(training,'pip')));
    const a=passTime(training,1),b=passTime(direct,1);
    expect(a.game.house.taught?.pip).toBeGreaterThan(0);
    expect(a.game.house.taught?.pip).toBe(b.game.house.taught?.pip);
    const lesson=b.events.find(e=>e.kind==='leave' && e.resident==='pip');
    expect(lesson?.kind==='leave' && lesson.gains.lessons?.melee).toBeGreaterThan(0);
    expect(b.game.village.porridge!.left).toBeLessThan(2);
    expect(save(b.game).village.porridge).toEqual(b.game.village.porridge);
    expect(G.nextWeek(b.game).village.porridge).toBeUndefined();
    expect(G.serveBarley(direct,'cael').ok).toBe(false);
  });
  it('reserves one dish for a named seat and still charges for the spread. No seat or second batch, no extra point',()=>{
    const g=advance(must(G.tendYard(start(),'ducks')),8);
    const baked=save(must(G.bakeDish(g)));
    expect(G.keepFood(baked,'yard').ok).toBe(false);
    expect(G.serveGuest(baked,'knight:torra').ok).toBe(false);
    const seated=lay(G.chooseFood(baked,'soup'),['knight:torra','knight:cael','knight:pip','knight:aldous']);
    const t=G.tableNow(seated), ready=save(must(G.serveGuest(seated,'knight:torra')));
    expect(G.tableNow(ready).sat.map(s=>s.points)).toEqual(t.sat.map(s=>s.points+(s.guest.id==='knight:torra'?1:0)));
    const changed=must(G.serveGuest(ready,'knight:cael'));
    expect(G.tableNow(changed).sat.map(s=>s.points)).toEqual(t.sat.map(s=>s.points+(s.guest.id==='knight:cael'?1:0)));
    const paid=save(must(G.ringBell(ready)));
    expect(paid.house.crowns).toBe(ready.house.crowns-G.spreadCost(ready,'soup'));
    expect(paid.farm.dish).toBeUndefined();
    expect(G.serveGuest(paid,'knight:torra').ok).toBe(false);
  });
});

function addToTown(g:G.Game,id:'sparringRing'|'messHall') {
  for(let y=0;y<g.village.land.h;y++) for(let x=0;x<g.village.land.w;x++) {
    const built=buildAt(g,id,x,y);
    if(built.ok) return built.game;
  }
  throw new Error('No room');
}

describe('the open market', () => {
  it('opens with land, offers one gift, then posts only a timely request the player can act on',()=>{
    const s=G.SCREENS.find(screen=>screen.id==='farm')!;
    expect(s).toBeTruthy();
    expect(s.at).toEqual(['field','mill']);
    expect(s.when?.(start(7))).toBe(false);
    expect(s.when?.(start(8))).toBe(true);
    expect(s.notice?.(start(8))).toMatch(/Nan/);
    const a=must(G.sowCrop(start(8),'barley'));
    expect(s.notice?.(a)).toMatch(/Barley/);
    expect(s.notice?.(must(G.keepFood(a,'strip')))).toBeNull();
    const g=start();
    expect(s.notice?.(g)).toMatch(/Sow/);
    const yard=must(G.tendYard(g,'cattle')), crop=must(G.sowCrop(yard,'oats'));
    expect(s.notice?.(crop)).toBeNull();
    expect(s.notice?.(advance(crop,6))).toMatch(/Oats/);
    expect(s.notice?.(advance(crop,8))).toMatch(/Dairy/);
    expect(s.notice?.(advance(crop,9))).toBeNull();
  });
});

import { marketArt } from '../../src/art/knights/village/produce';
import { CROPS, STOCK } from '../../src/knights/farm';
import { comfortProblems } from '../../src/knights/ui/rules';
import { MARKET_CSS } from '../../src/knights/ui/farm/style';

describe('market tiles',()=>{
  it('gives every crop and every animal a distinct, readable token and honours comfort settings',()=>{
    const art=[...CROPS,...STOCK].map(marketArt);
    expect(new Set(art.map(a=>a.data.join(' '))).size).toBe(art.length);
    for (const a of art) expect(a.opaqueCount()).toBeGreaterThan(20);
    expect(comfortProblems(MARKET_CSS)).toEqual([]);
  });
});

describe('the journey back',()=>{
  function departure(g:G.Game,id:'heir'|'griffin',somebody='cael') {
    const week=g.quests.week, offer={id,questId:id,since:week,lastWeek:week+3};
    return must(G.sendParty({...g,quests:{...g.quests,offers:[offer]}},offer.id,[somebody]));
  }
  it('takes cheese on an actual search letter. It never covers a bold answer and never pays more than the original offer',()=>{
    const dairy=advance(must(G.tendYard(start(),'cattle')),7), out=departure(dairy,'heir');
    expect(G.roadMeal(out,'heir')).toBeNull();
    const wait=G.nextWeek(out);
    expect(G.roadMeal(wait,'heir')).toMatchObject({food:'cheese',amount:10});
    expect(G.replyWithFood(must(G.reply(wait,'heir','push')),'heir').ok).toBe(false);
    const fed=save(must(G.replyWithFood(wait,'heir')));
    expect(fed.quests.out[0]).toMatchObject({food:'cheese',answer:'safe'});
    expect(G.keepYoung(fed).ok).toBe(false);
    expect(payFor('heir','safe',0,'cheese').find(p=>p.kind==='coins')!.amount).toBeLessThanOrEqual(payFor('heir').find(p=>p.kind==='coins')!.amount);
    expect(payFor('heir','safe',0,'loaves')).toEqual(payFor('heir','safe'));
    expect(G.roadMeal(advance(out,2),'heir')).toBeNull();
  });
  it('saves a returning knight a seat and restores six fatigue only after a real mess visit. Recovery cannot be claimed twice',()=>{
    const peas=advance(must(G.sowCrop(start(),'peas')),4);
    const home=advance(departure(peas,'griffin'),2);
    const fit={...home,house:{...home.house,hurt:{}},legs:{tiredness:{cael:85}}};
    const hall=addToTown(fit,'messHall');
    expect(G.servePeas(hall,'torra').ok).toBe(false);
    const queued=save(must(G.servePeas(hall,'cael')));
    expect(queued.village).toHaveProperty('pudding',{rider:'cael'});
    expect(G.servePeas(queued,'cael').ok).toBe(false);
    const passed=save(passTime(queued,9999).game);
    expect(passed.village).toHaveProperty('pudding',{rider:'cael',served:true});
    const {pudding,...village}=passed.village as G.Game['village'] & {pudding:unknown};
    expect(pudding).toBeTruthy();
    const empty=G.nextWeek({...passed,village}), ate=save(G.nextWeek(passed));
    expect(empty.legs.tiredness.cael!-ate.legs.tiredness.cael!).toBe(6);
    expect(ate.village).not.toHaveProperty('pudding');
    expect(G.nextWeek(queued).legs).toEqual(ate.legs);
  });
});

describe('meadow hay, new stock and a wool pad',()=>{
  const spring=()=>must(G.sowCrop(start(),'hay'));
  const dairy=()=>must(G.tendYard(spring(),'cattle'));
  it('mows the strip and fills the loft before snow without inventing a single human meal',()=>{
    const plants=dairy(), hay=advance(plants,6), cut=save(must(G.keepFood(hay,'strip')));
    expect(G.hayFor(hay,'young').ok).toBe(false);
    expect(cut.farm.preserves).toBe(0);
    expect(cut.farm.hay).toBe('ready');
    expect(G.foodForecast(cut)).toEqual(G.foodForecast(hay));
    expect(G.keepFood(cut,'strip').ok).toBe(false);
    const left=save(advance(plants,8));
    expect(left.farm.hay).toBe('ready');
    expect(advance(left,4).farm.hay).toBeUndefined();
  });
  it('keeps a calf AND the milk, exactly once, for the cost of the entire strip',()=>{
    const g=save(advance(dairy(),8)), next=save(must(G.hayFor(g,'young')));
    expect(next.farm.retained).toBe('cattle');
    expect(G.readyFood(next,'yard')?.kind).toBe('cattle');
    expect(G.keepYoung(next).ok).toBe(false);
    expect(G.hayFor(next,'young').ok).toBe(false);
    const fed=save(must(G.keepFood(next,'yard')));
    expect(fed.farm.preserves).toBe(2);
    const year=save(advance(fed,4));
    expect(G.yardCost(year,'cattle')).toBe(0);
    expect(G.yardCost(year,'hens')).toBe(3);
    expect(G.hayFor(advance(must(G.tendYard(spring(),'ducks')),8),'young').ok).toBe(false);
  });
  it('a tired horse can recover in the yard but cannot ride that week or eat the same hay twice',()=>{
    const g=advance(dairy(),8);
    const animals=g.armoury.things.map(t=>t.horse?{...t,horse:{...t.horse,tired:75}}:t);
    const tired={...g,armoury:{...g.armoury,things:animals}};
    expect(G.hayFor(g,'thing-1').ok).toBe(false);
    expect(G.hayFor(tired,'missing').ok).toBe(false);
    const resting=save(must(G.hayFor(tired,'thing-1')));
    expect(G.hayFor(resting,'thing-2').ok).toBe(false);
    expect(G.hayFor(resting,'young').ok).toBe(false);
    expect(G.practiceRide(resting,'thing-1','torra','pace')).toBeNull();
    expect(G.schoolHorse(resting,'thing-1','torra','pace').ok).toBe(false);
    const after=save(G.nextWeek(resting)), horses=after.armoury.things.filter(t=>t.horse);
    expect(horses[1]!.horse!.tired!-horses[0]!.horse!.tired!).toBe(18);
    expect(horses[0]!.away).toBeUndefined();
    expect(after.farm.preserves).toBe(2);
  });
  it('paid sheep offer a meal, a lamb, or a single named week of work with the foal',()=>{
    const g=advance(must(G.bookCover(start(10),'thing-2','thing-1')),3);
    const withLamb=must(G.tendYard(g,'sheep'));
    expect(g.house.crowns-withLamb.house.crowns).toBe(5);
    const led=must(G.handleFoal(advance(withLamb,3),'torra'));
    const ready=save(advance(led,5));
    expect(G.bakeDish(ready).ok).toBe(false);
    const pad=save(must(G.fitPad(ready,'cael')));
    expect(G.keepYoung(pad).ok).toBe(false);
    expect(G.fitPad(pad,'torra').ok).toBe(false);
    expect(G.youngster(pad)?.pad?.name).toBe('Cael');
    expect(G.schoolHorse(pad,'thing-1','pip','pace').ok).toBe(false);
    const grown=save(advance(pad,4));
    const t=grown.armoury.things.filter(t=>t.horse).reverse()[0]!;
    expect(t.horse!.together!.cael).toBe(1);
    expect(t.horse!.together!.torra).toBeGreaterThanOrEqual(2);
    const p=G.papers(grown,t.id)!;
    expect(p.pad).toMatchObject({maker:'Village keeper',name:'Cael',turn:21});
    expect(p.lessons).toHaveLength(0);
    expect(must(G.keepFood(ready,'yard')).farm.preserves).toBe(2);
    expect(must(G.keepYoung(ready)).farm.retained).toBe('sheep');
  });
});
