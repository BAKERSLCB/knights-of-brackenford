import { describe, expect, it } from 'vitest';
import { newStart, latest, goTo, guide } from '../../src/labs/knights/stud-review/scenarios';
import { isHorse, thingIn } from '../../src/knights/armoury';
import * as G from '../../src/knights/game';
import { bids, acceptBid } from '../../src/knights/game/buyers';
import { turnOf } from '../../src/knights/house';
import { checkBook, related } from '../../src/knights/stud';

function must(a: G.YardAction) { if(!a.ok) throw Error(a.message); return a.game; }
function champion() {
  let g=newStart('lists');
  const id=latest(g)!.id, event=G.onThisWeek(g).find(o=>o.competition==='quarterday')!;
  g=G.toMine(must(G.enterCompetition(g,event.id,['torra'],{torra:{horse:id}})));
  while (!G.isOver(g.competitions.running!)) {
    if(G.tentIn(g) && !g.competitions.running!.calls.length)g=G.doJob(g,'calm');
    g=G.toMine(G.rideCall(g,'brace').game);
  }
  return G.finish(g).game;
}
const won=champion(), g=G.nextWeek(won), id=latest(g)!.id;
const first=()=>bids(g).find(b=>b.id===id)!;
function sold() {return must(acceptBid(g,first()));}
function reload(g:G.Game) {
  const sections=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS))expect(check?.(sections[id]),id).toBeNull();
  return G.gameFrom(sections)!;
}

describe('a rival buys a champion',()=>{
  it('needs a schooled homebred with a first cup, a free horse and a willing bidder',()=>{
    expect(bids(newStart('lists'))).toHaveLength(0);
    expect(bids(won)).toHaveLength(0);
    const b=first();
    expect(b).toMatchObject({name:'Bucket',house:'lastlight-ruby',id,price:100,until:36});
    expect(bids(goTo(g,37))).toHaveLength(0);
    expect(bids({...g,stud:{...g.stud,pages:g.stud.pages.map(({focus:_,...p})=>({...p,lessons:[]}))}})).toHaveLength(0);
    expect(bids({...g,house:{...g.house,season:4,week:7}})).toHaveLength(0);
  });
  it('moves one real horse and the exact money, clears trust and preserves the taught call and whole family',()=>{
    const b=first(), old=thingIn(g.armoury,id)!, before=structuredClone(g);
    const live=reload(sold());
    expect(g).toEqual(before);
    expect(thingIn(live.armoury,id)).toBeUndefined();
    expect(acceptBid(live,b).ok).toBe(false);
    const line=G.papers(live,id)!, sale=line.sale!;
    expect(sale).toMatchObject({horse:expect.any(String),house:b.house,price:b.price,turn:33});
    expect(line.parents).toEqual(G.papers(g,id)?.parents);
    expect(line.best).toEqual(G.papers(g,id)?.best);
    expect(live.house.crowns-g.house.crowns).toBe(b.price);
    const book=live.houses.books[b.house]!;
    expect(g.houses.books[b.house]!.purse-book.purse).toBe(b.price);
    const t=thingIn(book.gear.armoury,sale.horse)!;
    expect(t.horse?.name).toBe(old.horse?.name);
    expect(t.horse?.since).toBe(old.horse?.since);
    expect(t.horse?.tired).toBe(old.horse?.tired);
    expect(t.horse?.together).toBeUndefined();
    const h=G.ridersNow(live).find(h=>h.house===sale.house)!;
    const rider=h.riders.find(r=>r.id===sale.knight)!;
    expect(rider.kit?.horse?.id).toBe(sale.horse);
    expect(rider.trained).toMatchObject([{name:'Bucket',track:'balance',horse:sale.horse}]);
    expect(h.riders.filter(r=>r.kit?.horse?.id===sale.horse)).toHaveLength(1);
  });
  it('rechecks price, buyer, rider, promise, rest, stall, wages, date and actual ownership at the point of sale',()=>{
    const b=first(), buyer=g.houses.books[b.house]!, a=buyer.gear.armoury;
    for(const asked of [{...b,price:b.price+1},{...b,knight:'no'},{...b,turn:40}]) expect(acceptBid(g,asked).ok).toBe(false);
    for(const blocked of [{...buyer,purse:0},{...buyer,gear:{...buyer.gear,armoury:{...a,things:[...a.things,...a.things]}}}]) {
      expect(acceptBid({...g,houses:{...g.houses,books:{...g.houses.books,[b.house]:blocked}}},b).ok).toBe(false);
    }
    const changed=(edit:object)=>({...g,armoury:{...g.armoury,things:g.armoury.things.map(t=>t.id!==id?t:{...t,...edit})}});
    for(const edit of [{used:turnOf(g.house)},{away:{why:'schooling',until:37}},
      {horse:{...thingIn(g.armoury,id)!.horse,promised:{to:'torra',until:35}}}])
      expect(acceptBid(changed(edit),b).ok).toBe(false);
    expect(acceptBid(G.nextWeek(g),b).ok).toBe(false);
    expect(acceptBid(must(G.sellThing(g,id)),b).ok).toBe(false);
  });
  it('lets the old horse beat us, accept a real visit, and sire a foal with a new mare, keeping both grandparents',()=>{
    const start=newStart('bid'), p=latest(start)!;
    const a=must(acceptBid(start,bids(start)[0]!));
    expect(guide('bid',a)).toMatchObject({next:34});
    const next=G.nextWeek(reload(a));
    const party=G.onThisWeek(next).find(o=>o.competition==='garden')!;
    expect(guide('bid',next)).toMatchObject({screen:'entry',about:party.id});
    let at=G.toMine(must(G.enterCompetition(next,party.id,['aldous'],{aldous:{lance:'hollow'}})));
    while(!G.isOver(at.competitions.running!)) {
      if(G.tentIn(at) && !at.competitions.running!.calls.length) at=G.doJob(at,'calm');
      at=G.toMine(G.rideCall(at,'high').game);
    }
    const f=G.finish(at), done=reload(f.game);
    expect(f.result.finishes[0]!.place).toBe(1);
    expect(G.papers(done,p.id)?.sale?.return).toMatchObject({turn:34,won:true,against:'Aldous',rider:'Robin'});
    expect(guide('bid',done)).toMatchObject({next:35});
    const fair=G.nextWeek(done), catapult=G.atDealer(fair)!.find(d=>d.horse.name==='Catapult')!;
    expect(guide('bid',fair)).toMatchObject({screen:'armoury',about:'dealer'});
    const mare=must(G.buyHorse(fair,catapult.id));
    const spring=goTo(reload(mare),37);
    const own=spring.armoury.things.find(t=>t.horse?.name==='Catapult')!.id;
    expect(G.coverQuote(spring,own,p.id)).toMatchObject({fee:74,why:null,foal:{name:'Thunderbum',parents:[own,p.id]}});
    const visit=reload(must(G.bookCover(spring,own,p.id)));
    const s=G.papers(visit,p.id)!.sale!;
    expect(visit.houses.books[s.house]!.purse-spring.houses.books[s.house]!.purse).toBe(24);
    expect(visit.stud.pages.filter(v=>v.id===p.id)).toHaveLength(1);
    const foal=G.youngster(reload(goTo(visit,40)))!;
    expect(foal.parents).toEqual([own,p.id]);
    expect(G.papers(visit,p.id)!.parents).toEqual(p.parents);
  });
  it('recognises the horse under the other colours and cannot disguise it as an unrelated parent',()=>{
    const live=sold(), p=G.papers(live,id)!, sale=p.sale!;
    const v={house:sale.house,horse:sale.horse,turn:34,title:'The bridge',rider:sale.rider,beat:'Torra'};
    const spring=goTo({...live,stud:{...live.stud,visits:[v]}},37);
    const back=G.rivalVisits(spring).find(r=>r.page.name===p.name)!;
    expect(back.page.id).toBe(id);
    expect(back.page.parents).toEqual(p.parents);
    expect(back.page.sex).toBe(p.sex);
    const dam=G.papers(spring,p.parents![0])!;
    expect(related(spring.stud.pages,dam,p)).toBe(true);
    expect(G.coverQuote(spring,dam.id,id).why).toMatch(/closely related/);
    expect(spring.armoury.things.filter(isHorse).some(t=>t.horse.name==='Bucket')).toBe(false);
    expect(checkBook({...live.stud,pages:live.stud.pages.map(q=>q.id!==id?q:{...p,sale:{...sale,price:-5}})})).toBeTruthy();
  });
});
