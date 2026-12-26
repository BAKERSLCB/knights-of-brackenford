import { describe, expect, it } from 'vitest';
import { newStart, goTo } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { buildAt, moveBuilding, turnOf, whereabouts } from '../../src/knights/house';
import { neighbours } from '../../src/knights/village';
import { isHorse, thingIn } from '../../src/knights/armoury';
import { checkWorks } from '../../src/knights/workshop';
import type { BuildingId } from '../../src/art/knights';

const must=(r:G.YardAction)=>{if(!r.ok) throw Error(r.message); return r.game;};
const start=()=>newStart('tour');
const first=(g:G.Game)=>g.armoury.things.filter(isHorse)[0]!;
const save=(g:G.Game)=>{
  const s=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS)) expect(check?.(s[id]),id).toBeNull();
  return G.gameFrom(s)!;
};
function build(g:G.Game,id:BuildingId,nextTo?:BuildingId) {
  const partner=g.village.buildings.find(b=>b.id===nextTo);
  for(let gy=0;gy<g.village.land.h;gy++) for(let gx=0;gx<g.village.land.w;gx++) {
    if(partner && !neighbours(partner,{gx,gy,id})) continue;
    const b=buildAt(g,id,gx,gy);
    if(b.ok) return b.game;
  }
  throw Error('no room for '+id);
}
function closer(g:G.Game) {
  const h=build(g,'tiltyard');
  const yard=h.village.buildings.find(b=>b.id==='tiltyard')!;
  const stable=h.village.buildings.find(b=>b.id==='stables')!;
  for(let gy=0;gy<h.village.land.h;gy++) for(let gx=0;gx<h.village.land.w;gx++) {
    if(!neighbours(yard,{id:'stables',gx,gy})) continue;
    const done=moveBuilding(h,stable.uid,gx,gy);
    if(done.ok) return done.game;
  }
  throw Error('No neighbouring stables');
}
describe('village work orders',()=>{
  it('shows the fee and travel time. No work without a maker, no hidden charge or double order',()=>{
    const g=start(), x=G.workQuote(g,'tack');
    expect(x).toMatchObject({fee:10,near:false,due:12,why:null});
    expect(G.workQuote(g,'iron').why).toMatch(/smithy/i);
    const h=must(G.commission(g,'tack'));
    expect(h.house.crowns).toBe(g.house.crowns-10);
    expect(G.commission(h,'tack').ok).toBe(false);
    expect(G.delivery(h)).toBeUndefined();
    const poor={...g,house:{...g.house,crowns:69}};
    expect(G.commission(poor,'tack').ok).toBe(false);
    expect(G.commission({...g,house:{...g.house,owed:1}},'tack').ok).toBe(false);
    expect(checkWorks({order:{...h.works.order,fee:-1}})).toBeTruthy();
    expect(checkWorks({order:{...h.works.order,due:10}})).toBeTruthy();
    expect(checkWorks({order:{...h.works.order,trade:'constructor'}})).toBeTruthy();
  });
  it('pays once, uses the promised route even when the village changes and closes after two Mondays',()=>{
    const g=must(G.commission(start(),'tack')), near=closer(g);
    const open=goTo(save(near),12);
    expect(G.delivery(G.nextWeek(near))).toBeUndefined();
    expect(G.delivery(open)?.due).toBe(12);
    expect(G.delivery(G.nextWeek(open))?.due).toBe(12);
    expect(G.delivery(goTo(open,14))).toBeUndefined();
    const sale=must(G.sellOrder(open));
    expect(sale.house.crowns).toBe(open.house.crowns+5);
    expect(G.sellOrder(sale).ok).toBe(false);
    expect(G.commission(sale,'tack').ok).toBe(false);
    expect(G.commission(G.nextWeek(sale),'tack').ok).toBe(true);
    expect(G.workQuote(closer(start()),'tack')).toMatchObject({near:true,due:11});
  });
  it('a mill job and a special order share the same quarter',()=>{
    const g=build(goTo(start(),18),'mill');
    expect(G.orderFlour(g).ok).toBe(true);
    expect(G.orderFlour(must(G.commission(g,'tack'))).ok).toBe(false);
    expect(G.commission(must(G.orderFlour(g)),'tack').ok).toBe(false);
  });
});

describe('fitted leather',()=>{
  const ready=()=>goTo(must(G.commission(start(),'tack')),12);
  it('commits a horse and rider to a real week and gives one step of trust, once per partnership',()=>{
    const g=ready(), h=first(g).id, k='aldous', b=first(g).horse.together?.[k]??0;
    const use=save(must(G.fitReins(g,h,k)));
    expect(thingIn(use.armoury,h)?.horse?.together?.[k]??0).toBe(b);
    expect(whereabouts(use.house,k).at).not.toBe('home');
    expect(G.schoolHorse(use,first(use).id,'cael','pace').ok).toBe(false);
    expect(G.schoolHorse(use,use.armoury.things.filter(isHorse)[1].id,'cael','pace').ok).toBe(false);
    expect(G.bookCover(use,g.armoury.things.filter(isHorse)[1].id,h).ok).toBe(false);
    expect(G.sellOrder(use).ok).toBe(false);
    const grown=save(G.nextWeek(use));
    expect(G.papers(grown,h)?.reins).toContain(k);
    expect(thingIn(grown.armoury,h)?.horse?.together?.[k]).toBe(b+1);
    expect(thingIn(grown.armoury,h)?.outings).toHaveLength(0);
    const again=goTo(must(G.commission(grown,'tack')),15);
    expect(G.fitReins(again,h,k).ok).toBe(false);
    expect(G.fitReins(again,h,'cael').ok).toBe(true);
  });
  it('respects the same horse, promise, rider and school constraints as lessons',()=>{
    const g=ready(), h=first(g).id;
    const school=must(G.schoolHorse(g,h,'torra','pace'));
    expect(G.fitReins(school,h,'torra').ok).toBe(false);
    expect(G.fitReins(g,'visitor-willow','torra').ok).toBe(false);
    expect(G.fitReins(g,h,'ghost').ok).toBe(false);
    expect(G.delivery(school)?.trade).toBe('tack');
    expect(turnOf(g.house)).toBe(12);
  });
});

function board(g:G.Game,questId:'heir'|'griffin'|'siege'|'geese') {
  const week=g.quests.week, offer={id:questId,questId,since:week,lastWeek:week+3};
  return {...g,quests:{...g.quests,offers:[offer]}} as G.Game;
}
describe('materials for the road',()=>{
  it('trades all the cash, including the extra purse, for a pattern. A safe return keeps the find',()=>{
    const base=goTo(must(G.commission(start(),'tack')),12);
    const g=board(base,'heir'), selection=['torra','cael'];
    const plain=must(G.sendParty(g,'heir',selection));
    const withBag=save(must(G.sendWithTools(g,'heir',selection)));
    const trips=withBag.quests.out;
    expect(trips[0].chance).toBe(plain.quests.out[0].chance);
    expect(trips[0].craft).toBe('pack');
    expect(G.delivery(withBag)).toBeUndefined();
    const next=G.nextWeek(withBag);
    const letter=G.mail(next)[0]!;
    for(const answer of ['safe','push'] as const) {
      expect(letter.after[answer].pays.some(p=>p.kind==='coins')).toBe(false);
      expect(letter.after[answer].pays.some(p=>p.kind==='gear')).toBe(true);
    }
    const recalled=G.nextWeek(must(G.reply(next,'heir','home')));
    expect(recalled.works.pattern).toBeUndefined();
    const sent=must(G.reply(next,'heir','safe'));
    const luck=(chance:number)=>({...sent,quests:{...sent.quests,out:sent.quests.out.map(t=>({...t,chance}))}});
    const back=save(goTo(luck(1),15)), news=G.homeThisWeek(back)[0];
    expect(news.success).toBe(true);
    expect(news.reward.some(p=>p.kind==='gear')).toBe(true);
    expect(news.reward.some(p=>p.kind==='coins')).toBe(false);
    expect(back.quests.purse.coins).toBe(g.quests.purse.coins);
    expect(back.works.pattern?.title).toMatch(/heir/i);
    expect(G.workQuote(back,'tack').fee).toBe(6);
    const failed=goTo(luck(0),15);
    expect(failed.works.pattern).toBeUndefined();
    expect(G.homeThisWeek(failed)[0].success).toBe(false);
    expect(G.sendWithTools(board(base,'geese'),'geese',selection).ok).toBe(false);
  });
  it('uses ram shoes for an intermediate siege letter. The preview is the actual pay and chance',()=>{
    const g=board(build(start(),'smithy'),'siege');
    const paid=must(G.commission(g,'iron'));
    const letter=save(goTo(must(G.sendParty(paid,'siege',['torra','cael'])),12));
    const options=G.mail(letter)[0].after, middle=G.ramOffer(letter,'siege')!;
    expect(middle.chance).toBeLessThanOrEqual(options.safe.chance);
    expect(middle.chance).toBeGreaterThan(options.push.chance);
    expect(middle.pays.find(p=>p.kind==='coins')?.amount).toBe(125);
    expect(middle.pays.find(p=>p.kind==='renown')?.amount).toBe(7);
    expect(middle.pays.find(p=>p.kind==='land')?.amount).toBe(1);
    const answered=save(must(G.answerWithRam(letter,'siege')));
    expect(G.answerWithRam(answered,'siege').ok).toBe(false);
    expect(answered.quests.out[0].chance).toBe(middle.chance);
    expect(G.mail(answered)).toHaveLength(0);
    const certain={...answered,quests:{...answered.quests,out:answered.quests.out.map(t=>({...t,chance:1}))}};
    expect(G.homeThisWeek(goTo(certain,15))[0].reward).toEqual(middle.pays);
  });
  it('keeps a named archer at home for one week. Neither the party nor a second search can reuse that archer',()=>{
    const base=goTo(must(G.commission(build(start(),'fletcher'),'ash')),12);
    const g=board(base,'griffin');
    expect(G.sendWithTools(g,'griffin',['cael'],'cael').ok).toBe(false);
    expect(G.sendWithTools(board(base,'heir'),'heir',['cael'],'torra').ok).toBe(false);
    const alone=must(G.sendParty(g,'griffin',['cael']));
    const watch=save(must(G.sendWithTools(g,'griffin',['cael'],'torra')));
    const trip=watch.quests.out[0]!;
    expect(trip.chance).toBeCloseTo(Math.min(.95,alone.quests.out[0].chance+.04));
    expect(trip.party).toHaveLength(1);
    expect(whereabouts(watch.house,'torra').at).not.toBe('home');
    expect(whereabouts(G.nextWeek(watch).house,'torra').at).toBe('home');
    expect(G.sellOrder(watch).ok).toBe(false);
  });
});

import {passTime} from '../../src/knights/house';
describe('use a batch for training',()=>{
  function justFinishing(g:G.Game,building:BuildingId) {
    const at=g.village.buildings.find(b=>b.id===building)!.uid;
    const house={...g.house,knights:g.house.knights.map(k=>k.id==='pip'?{...k,stats:{...k.stats,
      strength:k.ceilings.strength-2,archery:5,melee:k.ceilings.melee-2}}:k)};
    const village={...g.village,residents:g.village.residents.map(r=>r.id==='pip'?{...r,doing:{kind:'use' as const,at,left:1,total:7}}:r)};
    return {...g,house,village};
  }
  it('redirects earned lessons, leaves nothing to farm by reloading and clears the plan next morning',()=>{
    const g=justFinishing(goTo(must(G.commission(build(build(start(),'smithy'),'sparringRing'),'iron')),12),'sparringRing');
    expect(G.directPractice(g,'aldous').ok).toBe(false);
    const weighted=save(must(G.directPractice(g,'pip')));
    const a=passTime(g,1), b=passTime(weighted,1);
    expect(b.game.house.taught?.pip).toBe(a.game.house.taught?.pip);
    const used=b.events.find(e=>e.kind==='leave' && e.resident==='pip');
    expect(used?.kind==='leave' && used.gains.lessons?.strength).toBeGreaterThan(0);
    expect(save(b.game).village.work?.left).toBeLessThan(2);
    expect(G.sellOrder(b.game).ok).toBe(false);
    expect(G.nextWeek(b.game).village.work).toBeUndefined();
  });
  it('the practice sheaf needs an open range and a better archer for a teacher, who gives up a week',()=>{
    const begin=goTo(must(G.commission(build(start(),'fletcher'),'ash')),12);
    expect(G.directPractice(begin,'pip','cael').ok).toBe(false);
    const g=justFinishing(build(begin,'archeryButts'),'pellYard');
    expect(G.directPractice(g,'pip','pip').ok).toBe(false);
    const plan=save(must(G.directPractice(g,'pip','cael')));
    expect(whereabouts(plan.house,'cael').at).not.toBe('home');
    const result=passTime(plan,1);
    const use=result.events.find(e=>e.kind==='leave' && e.resident==='pip');
    expect(use?.kind==='leave' && use.gains.lessons?.archery).toBeGreaterThan(0);
    expect(result.game.village.work?.left).toBe(0);
    expect(G.nextWeek(result.game).village.work).toBeUndefined();
  });
});
