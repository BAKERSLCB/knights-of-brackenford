import { describe,expect,it } from 'vitest';
import { goTo, latest, newStart } from '../../src/labs/knights/stud-review/scenarios';
import { type Call, type JoustMatch } from '../../src/match/joust';
import * as G from '../../src/knights/game';
import { bids, acceptBid } from '../../src/knights/game/buyers';
import { isPage } from '../../src/knights/stud';
import { nextJoust } from '../../src/knights/tourney';

function must(a: G.YardAction) {
  if(!a.ok) throw Error(a.message);
  return a.game;
}
function restored(g:G.Game) {
  const data=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [name,check] of Object.entries(G.CHECKS)) expect(check?.(data[name]),name).toBeNull();
  return G.gameFrom(data)!;
}
function ride(start:'lists'|'lines',calls:Call[]) {
  const first=start==='lines'?goTo(newStart(start),40):newStart(start);
  const horse=latest(first)!.id, offer=G.onThisWeek(first).find(o=>o.competition==='quarterday')!;
  let g=G.toMine(must(G.enterCompetition(first,offer.id,['torra'],{torra:{horse}})));
  let n=0;
  const watched:JoustMatch[]=[];
  while(!G.isOver(g.competitions.running!)){
    const c=g.competitions.running!;
    expect(nextJoust(c)?.yours).toBe(true);
    if(G.tentIn(g)&&!c.calls.length)g=G.doJob(g,'calm');
    const played=G.rideCall(g,calls[(n++)%calls.length]!);
    if(played.joust.verdict)watched.push(played.joust);
    g=restored(G.toMine(played.game));
  }
  const end=restored(G.finish(g).game);
  return {end,page:G.papers(end,horse)!,watched};
}

describe('a first cup in the stud book',()=>{
  it('keeps the actual last pass, mounted figures and calls as seen, even when the rider and horse are later separated',()=>{
    const {end,page,watched}=ride('lists',['brace']);
    expect(page.cups).toBe(1);
    expect(page.film).toBeDefined();
    const m=watched[watched.length-1]!, hit=m.passes[m.passes.length-1]!, film=page.film!;
    expect(film).toMatchObject({field:'quarterday',side:'left',label:'Final',
      left:{name:'Torra',house:'lastlight-teal',mount:{coat:page.coat}},
      right:{id:m.riders.right.id,name:m.riders.right.name,house:m.riders.right.house},
      pass:{number:hit.number,score:m.score,seed:m.seed,calls:hit.calls,fallen:hit.fallen,outcome:hit.outcome,
        strikes:{left:{outcome:hit.strikes.left.outcome},right:{outcome:hit.strikes.right.outcome}},
        speed:{left:m.riders.left.stats.speed,right:m.riders.right.stats.speed}}});
    expect(JSON.stringify(film).length).toBeLessThan(2400);
    const monday=G.nextWeek(end), sale=must(acceptBid(monday,bids(monday)[0]!));
    expect(G.papers(restored(sale),page.id)?.film).toEqual(film);
    expect(page.runs![0]!.bouts.map(b=>b.lesson)).toEqual(watched.map(m=>({
      used:m.passes.filter(p=>p.calls.left==='brace').length,
      applied:m.passes.filter(p=>p.calls.left==='brace'&&p.calls.right==='high').length,
      changed:m.passes.filter(p=>p.fired.some(f=>f.id==='school-balance'&&f.side==='left')).map(p=>p.number),
    })));
  });
  it('keeps parent and child on their own pages. A near miss does not leave a winning replay',()=>{
    const {page}=ride('lines',['spur']);
    expect(page.cups).toBe(0);
    expect(page.film).toBeUndefined();
    const {end,page:winner}=ride('lines',['spur','spur','high','brace']);
    expect(winner.film?.left.mount.coat).toBe(winner.coat);
    const parent=G.papers(end,winner.parents![1])!;
    expect(parent.name).toBe('Bucket');
    expect(parent.film?.left.mount.coat).toBe(parent.coat);
    expect(parent.film).not.toEqual(winner.film);
  });
  it('can show the same pass without just the taught call. Same opponent, exact draw and fall. No false claim that it won the bout',()=>{
    const {page}=ride('lines',['spur','spur','high','brace']);
    const moment=page.proof!;
    expect(moment).toMatchObject({left:{name:'Torra'},right:{name:'Mabel'},side:'left',
      turn:40,field:'quarterday',label:'Semi-final',track:'pace',
      pass:{number:1,calls:{left:'spur',right:'high'},fallen:'right',strikes:{left:{outcome:'unhorse'},right:{outcome:'glance'}}},
      plain:{number:1,calls:{left:'spur',right:'high'},fallen:'right',strikes:{left:{outcome:'unhorse'},right:{outcome:'shatter'}}}});
    expect(moment.plain.seed).toBe(moment.pass.seed);
    expect(moment.plain.speed).toEqual(moment.pass.speed);
    expect(moment.pass.score).toEqual({left:5,right:1});
    expect(moment.plain.score).toEqual({left:5,right:2});
    expect(page.film!.label).toBe('Final');
    expect(page.runs![0]!.bouts[1]!.lesson).toEqual({used:1,applied:1,changed:[1]});
    expect(isPage({...page,proof:{...moment,plain:moment.pass}})).toBe(false);
    expect(isPage({...page,proof:{...moment,plain:{...moment.plain,seed:0}}})).toBe(false);
    expect(isPage({...page,proof:{...moment,plain:{...moment.plain,calls:{left:'brace',right:'high'}}}})).toBe(false);
    expect(isPage({...page,proof:{...moment,track:'balance'}})).toBe(false);
    expect(isPage({...page,proof:{...moment,turn:1}})).toBe(false);
    const missed=ride('lines',['spur']).page;
    expect(missed.proof).toEqual(moment);
    expect(missed.film).toBeUndefined();
  });
  it('accepts an older champion without a clip and rejects a broken performance before drawing it',()=>{
    const p=latest(newStart('bid'))!;
    expect(p.film).toBeDefined();
    const {film,...before}=p;
    expect(isPage(before)).toBe(true);
    expect(isPage({...p,film:{...film,side:'far'}})).toBe(false);
    expect(isPage({...p,film:{...film,left:{...film!.left,house:'unknown'}}})).toBe(false);
    expect(isPage({...p,film:{...film,left:{...film!.left,look:{...film!.left.look,head:'salad'}}}})).toBe(false);
    expect(isPage({...p,film:{...film,pass:{...film!.pass,number:0}}})).toBe(false);
    expect(isPage({...p,film:{...film,pass:{...film!.pass,calls:{left:'eat',right:'eat'}}}})).toBe(false);
    expect(isPage({...p,film:{...film,pass:{...film!.pass,speed:null}}})).toBe(false);
    expect(isPage({...p,cups:0})).toBe(false);
    expect(isPage({...p,film:{...film,field:'none'}})).toBe(false);
    expect(isPage({...p,runs:p.runs?.map(r=>({...r,bouts:r.bouts.map(b=>({...b,lesson:{used:0,applied:0,changed:[1]}}))}))})).toBe(false);
  });
});
