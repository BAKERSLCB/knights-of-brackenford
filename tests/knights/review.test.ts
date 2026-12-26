import { describe,expect,it } from 'vitest';
import { newStart,goTo,guide,latest,travelTarget,STORIES, type Story } from '../../src/labs/knights/stud-review/scenarios';
import { isHorse } from '../../src/knights/armoury';
import * as G from '../../src/knights/game';
import { turnOf } from '../../src/knights/house';
import { familyOf } from '../../src/knights/stud';
import { lastMonday } from './lastMonday';

function must(a:{ok:true;game:G.Game}|{ok:false;message:string}) {if(!a.ok) throw Error(a.message);return a.game;}
const load=(id:Story)=>newStart(id,'Tall Oaks',27,id==='race'?lastMonday():undefined);
const saved=(g:G.Game)=>{
  const parts=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,test] of Object.entries(G.CHECKS)) expect(test?.(parts[id]),id).toBeNull();
  return G.gameFrom(parts)!;
};
describe('morning play routes',()=>{
  it('travels on live state after reading the calendar and refuses a stale confirmation',()=>{
    const start=load('race');
    const live={...start,house:{...start.house,crowns:593}};
    expect(travelTarget('race',start,live)).toBe(12);
    expect(travelTarget('race',start,G.nextWeek(live))).toBeUndefined();
    const r=G.enterCompetition(live,G.onThisWeek(live)[0]!.id,['torra']);
    if(!r.ok)throw Error(r.message);
    expect(travelTarget('race',live,r.game)).toBeUndefined();
    const snow=load('snow');
    expect(travelTarget('snow',snow,must(G.keepFood(snow,'yard')))).toBeUndefined();
  });

  it('gives the player a genuine late draw, a rest option, and a way in to see all the invitations',()=>{
    const g=saved(load('race'));
    expect(g.house).toMatchObject({ name:'Tall Oaks', crowns:554, week:11 });
    expect(guide('race',g)).toMatchObject({ screen:'calendar', step:'Invitations', next:12 });
    expect(guide('race',g).warning).toContain('rest');
    const rested=saved(G.nextWeek(g));
    const offer=G.onThisWeek(rested).find(o=>o.competition==='grand')!;
    expect(guide('race',rested)).toMatchObject({ screen:'entry', about:offer.id });
    expect(G.whyNotEnter(rested,offer,[G.raceIn(g).find(r=>r.yours && r.name==='Corbert')!.id])).toBeTruthy();
    expect(()=>newStart('race')).toThrow(/Monday/);
  });

  it('starts Pickle’s story on a real first cup and an earlier pass in which her lesson changed Mabel’s strike',()=>{
    const g=saved(load('stride')), page=latest(g)!;
    expect(guide('stride',g)).toMatchObject({screen:'stud',about:'results|'+page.id});
    expect(page.name).toBe('Pickle');
    expect(page.film?.right.name).toBe('Vivian');
    expect(page.proof?.right.name).toBe('Mabel');
    expect(page.proof!.pass.score.left).toBe(page.proof!.plain.score.left);
    expect(page.proof!.pass.score.right).not.toBe(page.proof!.plain.score.right);
  });
  it('uses genuine games for the previews and leaves the ordinary career alone',()=>{
    for (const story of STORIES) {
      const g=saved(load(story.id)), s=guide(story.id,g);
      if (s.screen!=='village') expect(G.SCREENS.some(d=>d.id===s.screen && (!d.when || d.when(g)))).toBe(true);
    }
    expect(load('career')).toEqual(G.newGame({seed:27,name:'Tall Oaks',colours:'lastlight-teal'}));
    const road=load('ford');
    expect(G.roadMeal(road,'ford')?.amount).toBe(25);
    expect(G.homeThisWeek(goTo(must(G.replyWithFood(road,'ford')),21))[0]?.questId).toBe('geese');
    const ride=load('lists'), horse=latest(ride)!;
    expect(horse.focus).toBe('balance');
    expect(G.entryFromYard(ride,horse.id,'torra')).toBeTruthy();
    expect(G.readyFood(ride,'strip')?.kind).toBe('oats');
    const lost=load('regret'), visit=G.rivalVisits(lost)[0]!;
    expect(turnOf(lost.house)).toBe(37);
    expect(visit.page.name).toBe('Old Regret');
    const start=guide('regret',lost);
    expect(start.about).toBe('breed|'+visit.page.id);
    const booked=must(G.bookCover(lost,visit.page.id,'thing-1'));
    expect(guide('regret',booked).next).toBe(40);
    expect(G.youngster(goTo(booked,40))?.parents?.[0]).toBe(visit.page.id);
    let fourth=goTo(must(G.sowCrop(booked,'oats')),40);
    fourth=goTo(must(G.handleFoal(fourth,'cael')),43);
    fourth=goTo(must(G.saveFoalOats(must(G.teachGround(fourth,'pace')))),46);
    fourth=goTo(must(G.firstSaddle(fourth,'cael')),52);
    expect(fourth.house.owed).toBe(0);
    expect(G.entryFromYard(fourth,latest(fourth)!.id,'cael')?.offer.competition).toBe('quarterday');
    const family=load('lines');
    const youngest=latest(family)!;
    expect(familyOf(family.stud.pages,youngest.id)!.generation).toBe(3);
    const winner=family.stud.pages.find(p=>p.name==='Bucket')!;
    expect(youngest.parents).toContain(winner.id);
    expect(winner.cups).toBe(1);
    expect(winner.runs?.[0]).toMatchObject({cup:true,knight:'torra'});
    expect(youngest.focus).toBe('pace');
    expect(guide('lines',family).next).toBe(40);
    expect(G.entryFromYard(goTo(family,40),youngest.id,'torra')?.offer.competition).toBe('quarterday');
  });
  it('uses the chosen parents, foal name and lesson through the actual calendar and cannot jump a live contest',()=>{
    const a=load('tour'), [sire,dam]=a.armoury.things.filter(isHorse);
    const step=(g:G.Game,n:number)=>{
      const hint=guide('tour',g);
      expect(hint.next,hint.text).toBe(n);
      return saved(goTo(g,n));
    };
    const spring=step(must(G.bookCover(a,dam!.id,sire!.id)),13);
    const yard=step(must(G.sowCrop(spring,'oats')),16);
    const myFoal=must(G.nameFoal(yard,'Morning Bell'));
    const ground=step(must(G.handleFoal(myFoal,'torra')),19);
    const autumn=step(must(G.saveFoalOats(must(G.teachGround(ground,'nerve')))),22);
    const grown=step(must(G.firstSaddle(autumn,'torra')),25);
    const p=latest(grown)!;
    expect(p.name).toBe('Morning Bell');
    expect(p.focus).toBe('nerve');
    expect(p.parents).toEqual([dam!.id,sire!.id]);
    const at=step(grown,28), entry=G.entryFromYard(at,p.id,'torra')!;
    const live=must(G.enterCompetition(at,entry.offer.id,['torra'],entry.asked));
    expect(goTo(live,34)).toBe(live);
    expect(guide('tour',live).next).toBeUndefined();
    expect(goTo(grown,10)).toBe(grown);
    expect(guide('tour',at).warning).toMatch(/tournament/i);
    expect(turnOf(guide('tour',at).next?goTo(at,34).house:at.house)).toBe(34);
    expect(guide('tour',goTo(at,34)).about).toBe('breed|'+p.id);
  });
});

describe('workshop days with existing buildings and events',()=>{
  for(const story of ['tack','iron','ash'] as const) it(story+' can be ordered in time for a live choice',()=>{
    const a=load(story), s=guide(story,a);
    expect(s.screen).toBe('workshop');
    const g=saved(goTo(must(G.commission(a,story)),s.next!));
    expect(G.delivery(g)?.trade).toBe(story);
    expect(G.onThisWeek(g).some(o=>o.competition===(story==='ash'?'popinjay':'quarterday'))).toBe(true);
    if(story==='tack') {
      expect(g.armoury.things.some(t=>t.slot==='saddle')).toBe(true);
      expect(G.toolsFor(g,'errand',['torra'])?.kind).toBe('pack');
      expect(G.fitReins(g,g.armoury.things.filter(isHorse)[0]!.id,'aldous').ok).toBe(true);
    }
    if(story==='iron') expect(G.ramOffer(g,'errand')).toBeTruthy();
    if(story==='ash') {
      expect(G.toolsFor(g,'errand',['pip'])?.kind).toBe('signal');
      expect(G.directPractice(g,'pip','cael').ok).toBe(true);
    }
  });
});
