import {describe,it,expect} from 'vitest';
import { isHorse, thingIn } from '../../src/knights/armoury';
import * as G from '../../src/knights/game';
import { rivalsGeared } from '../../src/knights/game/rivalGear';
import { turnOf } from '../../src/knights/house';
import { checkHouses } from '../../src/knights/houses';
import { schoolRival, seeSchool } from '../../src/knights/houses/school';
import { fitFor, STUD, type RideCard } from '../../src/knights/stud';
import { newStart, goTo } from '../../src/labs/knights/stud-review/scenarios';
import { rideOut } from '../../src/knights/tourney';
import { checkBook, familyOf } from '../../src/knights/stud';

function setup() {
  const g=newStart('lists'), turn=turnOf(g.house);
  const h=G.ridersNow(g).find(h=>h.riders.some(r=>r.kit?.horse?.id))!;
  const books={...g.houses.books[h.house]!,purse:3000};
  const ride:RideCard={horse:'home',name:'Orchard',track:'pace',edge:23};
  const yourKnight={kit:{horse:{id:'home',kind:'fast' as const}},id:'torra',trained:[ride]};
  const shown=seeSchool(books.gear,[yourKnight],turn-1);
  const interested={...books,gear:shown};
  return {g,h,books,interested,turn,ride,yourKnight};
}
describe('the other stables',()=>{
  it('only learns from a mount actually shown by your house, never a trick in a bag',()=>{
    const {books,turn,yourKnight,ride}=setup();
    const wrong={...yourKnight,trained:[{...ride,horse:'in-the-bag'}]};
    expect(seeSchool(books.gear,[wrong],turn)).toBe(books.gear);
    expect(seeSchool(books.gear,[],turn)).toBe(books.gear);
    expect(seeSchool(books.gear,[yourKnight],turn).school?.seen).toEqual({turn,name:ride.name,track:'pace'});
  });
  it('must wait and find a free rider, owned horse and the fee beyond its reserves',()=>{
    const {h,books,interested,turn}=setup(), none=new Set<string>();
    expect(schoolRival(books,h,turn,none)).toBe(books);
    expect(schoolRival(interested,h,turn-1,none)).toBe(interested);
    expect(schoolRival(interested,h,turn+12,none)).toBe(interested);
    const poor={...interested,purse:STUD.tuition}, all=new Set(h.riders.map(k=>k.id));
    expect(schoolRival(poor,h,turn,none)).toBe(poor);
    expect(schoolRival(interested,h,turn,all)).toBe(interested);
    expect(schoolRival(interested,{...h,riders:h.riders.map(k=>({...k,legs:'spent'}))},turn,none)).toBe(interested);
    const busy={...interested,gear:{...interested.gear,armoury:{...interested.gear.armoury,things:interested.gear.armoury.things.map(t=>({...t,used:turn}))}}};
    expect(schoolRival(busy,h,turn,none)).toBe(busy);
  });
  it('uses their purse, weekly commitment, same fatigue, trust, and call formula, once per observation',()=>{
    const {h,g,books,interested,turn}=setup(), none=new Set<string>();
    const done=schoolRival(interested,h,turn,none), trained=done.gear.school!;
    expect(done.purse).toBe(books.purse-STUD.tuition);
    expect(trained.pupils).toHaveLength(1);
    const p=trained.pupils[0]!, rider=h.riders.find(r=>r.id===p.lessons[0]!.rider)!;
    const before=thingIn(books.gear.armoury,p.id)!, after=thingIn(done.gear.armoury,p.id)!;
    expect(after.used).toBe(turn);
    expect(after.away).toEqual({why:'schooling',until:turn+1});
    expect(after.horse!.together![rider.id]).toBe((before.horse!.together?.[rider.id]??0)+1);
    expect(after.horse!.tired).toBe((before.horse!.tired??0)+STUD.effort);
    expect(schoolRival(done,h,turn+1,none)).toBe(done);
    const houses={...g.houses,books:{...g.houses.books,[h.house]:done}};
    expect(checkHouses(houses)).toBeNull();
    expect(checkHouses({...houses,books:{...houses.books,[h.house]:{...done,gear:{...done.gear,school:{...trained,pupils:[{...p,focus:'wrong'}]}}}}})).toBeTruthy();
    const tomorrow={houses,house:{...g.house,week:g.house.week+1}};
    const withLesson=rivalsGeared(tomorrow,[h])[0]!.riders.find(k=>k.kit?.horse?.id===p.id)!;
    expect(withLesson.trained).toHaveLength(1);
    expect(withLesson.trained![0]).toEqual({horse:p.id,name:after.horse!.name,track:p.focus,edge:fitFor(p,p.focus!,withLesson.stats,!!withLesson.kit?.horse?.known).edge});
    expect(rivalsGeared(tomorrow,[h])[0]!.riders.filter(k=>k.trained?.length)).toHaveLength(1);
  });
  it('connects real appearances to later paid lessons and saves them with the right house',()=>{
    const {g}=setup(), id=G.onThisWeek(g).find(o=>o.competition==='quarterday')!.id;
    const mount=g.armoury.things.filter(isHorse).find(t=>t.horse.name==='Bucket')!;
    const entered=G.enterCompetition(g,id,['torra'],{torra:{horse:mount.id}});
    if(!entered.ok) throw Error(entered.message);
    const seen=new Set(entered.game.competitions.running!.entrants.filter(k=>!k.id.startsWith('wanderer')&&k.id!=='torra').map(k=>k.house));
    let game=G.nextWeek(entered.game);
    const notes=Object.entries(game.houses.books).filter(([,b])=>b.gear.school);
    expect(notes.length).toBeGreaterThan(0);
    for(const [id,b] of notes){
      expect(seen.has(id as typeof g.house.colours)).toBe(true);
      expect(b.gear.school?.seen.name).toBe('Bucket');
      expect(b.gear.school?.pupils).toHaveLength(0);
    }
    for(let i=0;i<4;i++) game=G.nextWeek(game);
    expect(Object.values(game.houses.books).some(b=>b.gear.school?.pupils.length)).toBe(true);
    expect(checkHouses(game.houses)).toBeNull();
  });
});

function loss(inLists=true) {
  const g=inLists?newStart('lists'):goTo(newStart('tack'),16);
  const match=G.onThisWeek(g).find(o=>o.competition==='quarterday')!;
  const entered=G.enterCompetition(g,match.id,[inLists?'cael':'torra']);
  if(!entered.ok) throw Error(entered.message);
  const c=rideOut(entered.game.competitions.running!);
  return G.finish({...entered.game,competitions:{...entered.game.competitions,running:c}}).game;
}
describe('a horse that beat us',()=>{
  it('records the mount, opponent and our knight from the actual joust, only in events we rode',()=>{
    const g=loss();
    expect(G.rivalVisits(newStart('lists'))).toEqual([]);
    expect(checkBook(g.stud)).toBeNull();
    const visit=G.rivalVisits(g)[0]!;
    expect(visit.page.name).toBe('Old Regret');
    expect(visit.page.invitation).toMatchObject({rider:'Gosbert',beat:'Cael',turn:32,house:'shadow',horse:'thing-14'});
    expect(visit.page.id).not.toBe('thing-14');
    expect(visit.why).toMatch(/weeks 1–2/);
    expect(checkBook({...g.stud,visits:[{...visit.page.invitation,house:'missing'}]})).toBeTruthy();
    expect(G.rivalVisits(goTo(g,39))).toEqual([]);
  });
  it('keeps this spring open if a second loss has already invited the same horse for next year',()=>{
    const g=goTo(loss(),37), [first]=G.rivalVisits(g);
    const early=first!.page.invitation, later={...early,turn:37,title:'An early joust'};
    const overlap={...g,stud:{...g.stud,visits:[later,early]}};
    expect(checkBook(overlap.stud)).toBeNull();
    const now=G.rivalVisits(overlap);
    expect(now).toHaveLength(1);
    expect(now[0]!.why).toBeNull();
    expect(now[0]!.page.invitation.turn).toBe(early.turn);
    expect(G.coverQuote(overlap,first!.page.id,'thing-1').why).toBeNull();
    const after=G.rivalVisits(goTo(overlap,39));
    expect(after[0]!.page.invitation.turn).toBe(37);
    expect(after[0]!.why).toMatch(/season 5/);
  });
  it('settles the fee with the actual owner, keeps the mare out of its lists until week four and remembers her in a descendant',()=>{
    const g=goTo(loss(),37), [visit]=G.rivalVisits(g);
    const sire=g.armoury.things.filter(isHorse).find(t=>t.horse.name==='Bramble')!;
    expect(visit?.why).toBeNull();
    const dam=visit!.page, note=dam.invitation!, books=g.houses.books[note.house]!;
    expect(G.coverQuote(g,dam.id,'visitor-finch').why).toMatch(/your own/);
    const quote=G.coverQuote(g,dam.id,sire.id);
    expect(quote.why).toBeNull();
    const done=G.bookCover(g,dam.id,sire.id);
    if(!done.ok) throw Error(done.message);
    expect(done.game.house.crowns).toBe(g.house.crowns-quote.fee);
    expect(quote.fee).toBe(G.keeperFee(g)+STUD.dam);
    const owner=done.game.houses.books[note.house]!;
    expect(owner.purse).toBe(books.purse+STUD.dam);
    expect(thingIn(owner.gear.armoury,note.horse)?.away).toEqual({why:'brood',until:40});
    for(let t=37;t<=39;t++) {
      const week=goTo(done.game,t);
      const house=G.ridersNow(week).find(h=>h.house===note.house)!;
      expect(house.riders.some(r=>r.kit?.horse?.id===note.horse)).toBe(false);
    }
    const next=goTo(done.game,40);
    expect(thingIn(next.houses.books[note.house]!.gear.armoury,note.horse)?.away).toBeUndefined();
    expect(G.youngster(next)?.parents).toEqual([dam.id,sire.id]);
    const grown=goTo(next,49), family=familyOf(grown.stud.pages,dam.id)!;
    expect(family.descendants).toHaveLength(1);
    expect(G.papers(grown,dam.id)?.invitation).toEqual(note);
    expect(checkBook(grown.stud)).toBeNull();
  });
  it('withdraws a horse that has left its owner before blossom and never assigns it to our stable',()=>{
    const g=loss(false);
    expect(G.rivalVisits(g)[0]!.page.name).toBe('Treacle');
    const id=G.rivalVisits(g)[0]!.page.id, next=goTo(g,25);
    expect(G.rivalVisits(next)).toEqual([]);
    expect(G.papers(next,id)).toBeUndefined();
    expect(G.bookCover(next,'thing-2',id).ok).toBe(false);
    expect(G.bookCover(next,'thing-2','thing-1').ok).toBe(true);
  });
});
