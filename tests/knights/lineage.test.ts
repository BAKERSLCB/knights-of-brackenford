import { describe, expect, it } from 'vitest';
import { isHorse } from '../../src/knights/armoury';
import * as G from '../../src/knights/game';
import { buildAt, turnOf } from '../../src/knights/house';
import { cross, familyOf, invitations, related, visitors } from '../../src/knights/stud';
import { nextJoust } from '../../src/knights/tourney';
import { signedForGood } from './forGood';

function play(g:G.Game,count:number) {
  for(let w=0;w<count;w++) g=G.nextWeek(g);
  return g;
}
function game() {
  const g=play(signedForGood(G.newGame({seed:27,name:'Broom',colours:'lastlight-teal'})),9);
  const paid={...g,house:{...g.house,crowns:4000,owed:0}};
  for(let y=0;y<g.village.land.h;y++) for(let x=0;x<g.village.land.w;x++) {
    const built=buildAt(paid,'stables',x,y);
    if(built.ok) return built.game;
  }
  throw Error('No stables');
}
function must(r:{ok:true;game:G.Game}|{ok:false;message:string}) {
  if (!r.ok) throw Error(r.message);
  return r.game;
}
function saved(g:G.Game) {
  const data=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for (const [id,check] of Object.entries(G.CHECKS)) expect(check?.(data[id]),id).toBeNull();
  return G.gameFrom(data)!;
}
function foalAtHome() {
  const g=game(), [s,d]=g.armoury.things.filter(isHorse);
  return saved(play(must(G.bookCover(g,d!.id,s!.id)),15));
}
describe('a family, its riders and the doors they open',()=>{
  it('goes through two actual foaling seasons with the same family, records gift ancestry and rules out a grandparent',()=>{
    const house=foalAtHome(), [sire,dam,son]=house.armoury.things.filter(isHorse);
    expect(turnOf(house.house)).toBe(25);
    const paired=must(G.bookCover(house,'visitor-willow',son!.id));
    const next=saved(play(paired,12)), grown=next.armoury.things.filter(isHorse)[3]!;
    const page=G.papers(next,grown.id)!, line=familyOf(next.stud.pages,page.id)!;
    expect(line.generation).toBe(3);
    expect(line.ancestors.map(p=>p.id)).toEqual(['visitor-willow',son!.id,dam!.id,sire!.id]);
    expect(line.giftLine[0]!.id).toBe(page.giftFrom);
    expect(line.giftLine.every(p=>p.gift===page.gift)).toBe(true);
    expect(familyOf(next.stud.pages,sire!.id)?.descendants.map(p=>p.id)).toEqual([son!.id,grown.id]);
    expect(related(next.stud.pages,page,G.papers(next,dam!.id)!)).toBe(true);
    const blocked=page.sex==='mare'?G.coverQuote(next,page.id,sire!.id):G.coverQuote(next,dam!.id,page.id);
    expect(blocked.why).toMatch(/related/);
    expect(blocked.why).toContain(page.name);
    expect(blocked.foal).toBeUndefined();
  });
  it('deduplicates a shared ancestor, handles a missing page and keeps a branch alive without its stall',()=>{
    const [root,f1,f2]=visitors;
    const a={...cross(1,15,root!,f1!,[]),id:'a',sex:'mare' as const,starts:4,cups:1};
    const b={...cross(5,15,root!,f2!,[]),id:'b',sex:'stallion' as const,starts:1,cups:1};
    const leaf={...cross(4,27,a,b,[]),starts:1,cups:1};
    // Deliberate diamond to test counting once, regardless of whether that precise cross is legal.
    const pages=[root!,f1!,f2!,a,b,leaf];
    expect(familyOf(pages,'lost')).toBeUndefined();
    expect(familyOf(pages,root!.id)).toMatchObject({starts:6,wins:3});
    expect(familyOf(pages,leaf.id)!.ancestors.filter(p=>p===root)).toHaveLength(1);
    const broken={...leaf,parents:['a','lost'] as const};
    expect(familyOf([broken],broken.id)?.ancestors).toEqual([]);
  });
  it('opens the guest list on a real competitive debut. Practice has no effect, the entry alone earns nothing',()=>{
    const before=play(foalAtHome(),3), kid=before.armoury.things.filter(isHorse)[2]!;
    const open=(g:G.Game)=>invitations(g.stud).filter(i=>i.open).map(i=>i.for);
    expect(open(before)).toEqual([]);
    expect(G.practiceRide(before,kid.id,'torra','pace')).toBeTruthy();
    const entry=G.entryFromYard(before,kid.id,'torra')!;
    let g=G.toMine(must(G.enterCompetition(before,entry.offer.id,['torra'],entry.asked)));
    expect(open(g)).toEqual([]);
    while (!G.isOver(g.competitions.running!)) {
      g=G.rideCall(g,'spur').game;
      if(!nextJoust(g.competitions.running!)?.yours) g=G.toMine(g);
    }
    const played=saved(G.finish(g).game), p=G.papers(played,kid.id)!;
    expect(p.starts).toBe(1);
    expect(open(played)).toContain('debut');
    expect(open(played).includes('win')).toBe(p.cups>0);
    const prizes={...played.stud,pages:played.stud.pages.map(o=>o.id===p.id?{...o,cups:1}:o)};
    expect(invitations(prizes).find(i=>i.for==='win')?.open).toBe(true);
    const guest=invitations(played.stud).find(i=>i.for==='debut')!.horse;
    expect(G.studList(before,guest.sex).some(c=>c.page.id===guest.id)).toBe(false);
    expect(G.studList(played,guest.sex).some(c=>c.page.id===guest.id)).toBe(true);
  });
  it('brings one invitation home from a successful search, keeps it through a booking and checks it on disk',()=>{
    const start=game(), week=start.quests.week, quest={id:'track',questId:'griffin' as const,since:week,lastWeek:week+3};
    const sent=must(G.sendParty({...start,quests:{...start.quests,offers:[quest]}},'track',['cael']));
    const back=(chance:number)=>saved(play({...sent,quests:{...sent.quests,out:sent.quests.out.map(t=>({...t,chance}))}},2));
    const won=back(1), lost=back(0);
    const invite=(g:G.Game)=>invitations(g.stud).find(i=>i.for==='search')!;
    expect(invite(lost).open).toBe(false);
    expect(invite(won).open).toBe(true);
    const mare=invite(won).horse;
    expect(mare.sex).toBe('mare');
    const booked=saved(must(G.bookCover(won,mare.id,'visitor-oak')));
    expect(invite(booked).open).toBe(true);
    expect(invite(booked).why).toMatch(/Cael/);
    expect(G.CHECKS.stud?.({...won.stud,search:{turn:0}})).toBeTruthy();
    expect(G.coverQuote(lost,mare.id,'visitor-oak').foal).toBeUndefined();
    expect(G.papers(booked,mare.id)?.name).toBe(mare.name);
  });
});

describe('looking for a mount',()=>{
  it('previews distinct real pairs, charging and reserving nobody. Each recommendation must deliver its own quoted foal',()=>{
    const g=game(), snapshot=structuredClone(g);
    const list=G.suggestPairs(g,'torra','balance');
    expect(list.length).toBeGreaterThanOrEqual(2);
    expect(new Set(list.map(o=>o.dam.id+'/'+o.sire.id)).size).toBe(list.length);
    expect(list.some(o=>o.fee===50)).toBe(true);
    expect(list.some(o=>o.away===0)).toBe(true);
    for (const pick of list) {
      const result=must(G.bookCover(g,pick.dam.id,pick.sire.id));
      expect(result.stud.plan?.foal).toEqual(pick.foal);
      expect(result.house.crowns).toBe(g.house.crowns-pick.fee);
      expect(pick.edge).toBeGreaterThan(0);
    }
    expect(g).toEqual(snapshot);
    expect(G.suggestPairs(g,'outsider','nerve')).toEqual([]);
    const next=must(G.bookCover(g,list[0]!.dam.id,list[0]!.sire.id));
    expect(G.suggestPairs(next,'torra','balance')).toEqual([]);
  });
  it('leaves an accurate reason on the invitation even when an older horse earns its first start later',()=>{
    const [dam,sire]=visitors, page=cross(9,15,dam!,sire!,[]);
    const younger={...page,id:'b',name:'Bittern',starts:3,cups:1,debut:33,best:{turn:37,title:'Grand',rider:'Pip'}};
    const older={...page,id:'a',name:'Grouse',starts:3,cups:1,debut:34,best:{turn:35,title:'Bridge',rider:'Torra'}};
    const friends=invitations({pages:[older,younger],plan:null});
    expect(friends.find(i=>i.for==='debut')?.why).toContain('Bittern');
    expect(friends.find(i=>i.for==='win')?.why).toContain('Grouse');
  });
});

describe('choosing a safe second generation',()=>{
  it('selects a valid counterpart for a specific horse without silently substituting another parent',()=>{
    const g=foalAtHome(), young=g.armoury.things.filter(isHorse)[2]!;
    const match=G.partnerFor(g,young.id)!;
    expect(match.sire).toBe(young.id);
    expect(match.dam).toBe('visitor-willow');
    expect(G.coverQuote(g,match.dam,match.sire).why).toBeNull();
    expect(G.partnerFor(g,'removed')).toBeUndefined();
    const [sire,dam]=g.armoury.things.filter(isHorse);
    expect(G.partnerFor(g,dam!.id)).toEqual({dam:dam!.id,sire:sire!.id});
  });
});
