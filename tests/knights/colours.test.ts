import {describe,it,expect} from 'vitest';
import { newStart,goTo,latest } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { isHorse } from '../../src/knights/armoury';
import { checkBook, coloursOf, STUD, type Page } from '../../src/knights/stud';
import { kitOn } from '../../src/knights/tourney';

function ridden(swap:boolean){
  const g=newStart('lists'), event=G.onThisWeek(g).find(e=>e.competition==='quarterday')!;
  const horses=g.armoury.things.filter(isHorse);
  const id=horses.find(t=>t.horse.name==='Bucket')!.id, spare=horses.find(t=>t.horse.name==='Pudding')!.id;
  const pack=G.packOats(g,id,'torra',event.id);
  if(!pack.ok) throw Error(pack.message);
  const entered=G.enterCompetition(pack.game,event.id,['torra'],{torra:{horse:id,spare:{slot:'horse',id:spare}}});
  if(!entered.ok) throw Error(entered.message);
  let game=G.toMine(entered.game), changed=false;
  for(let i=0;i<50 && !G.isOver(game.competitions.running!);i++){
    if(G.tentIn(game) && !game.competitions.running!.calls.length) {
      if(swap&&!changed) {game=G.doJob(game,'swap');changed=true;}
      else game=G.doJob(game,'calm');
    }
    game=G.toMine(G.rideCall(game, !swap && i===0?'spur':'brace').game);
  }
  const played=game.competitions.running!;
  expect(played.bouts.filter(b=>b.toll?.torra).length).toBeGreaterThan(1);
  const end=G.finish(game);
  const outcome=G.gameFrom(JSON.parse(JSON.stringify(G.saveOf(end.game).sections)))!;
  expect(checkBook(outcome.stud)).toBeNull();
  return {played,end,outcome,a:G.papers(outcome,id)!,b:G.papers(outcome,spare)!};
}
describe('where the colours have been',()=>{
  it('writes one account for the right horse, with all bouts, the name on the day, the prepared lesson and the oatcake',()=>{
    const {played,end,a,b}=ridden(false), day=a.runs?.[0];
    expect(day).toMatchObject({turn:32,knight:'torra',rider:'Torra',track:'balance',cup:end.result.finishes[0]!.place===1});
    expect(day?.title).toContain('Quarter');
    const bouts=played.bouts.filter(b=>b.toll?.torra);
    expect(day?.bouts).toHaveLength(bouts.length);
    expect(day?.bouts.filter(r=>r.fed)).toHaveLength(1);
    expect(day?.bouts.map(r=>r.won)).toEqual(bouts.map(r=>r.winner==='torra'));
    expect(day?.bouts.map(r=>r.foe)).toEqual(bouts.map(b=>played.entrants.find(e=>e.id===(b.left==='torra'?b.right:b.left))!.name));
    expect(b.runs).toBeUndefined();
    expect(b.starts).toBe(0);
  });
  it('shows the handover and the exact bouts for each horse after swapping, with a shared result',()=>{
    const {a,b,played}=ridden(true);
    const first=a.runs?.[0], second=b.runs?.[0];
    expect(first?.bouts).toHaveLength(1);
    expect(first?.to).toBe('Pudding');
    expect(second?.from).toBe('Bucket');
    expect(second?.track).toBeUndefined();
    expect(second?.cup).toBe(first?.cup);
    for(const p of [a,b]) {
      expect(p.starts).toBe(1);
      expect(p.runs?.[0]!.bouts.map(r=>r.label)).toEqual(played.bouts.flatMap((j,i)=>j.toll?.torra && kitOn(played,'torra',i)?.horse?.id===p.id?[j.label]:[]));
    }
  });
  it('preserves older totals and rejects bad histories without inventing events for older saves',()=>{
    const {outcome,a}=ridden(false), {runs,...old}=a;
    const book=(page:unknown)=>({...outcome.stud,pages:outcome.stud.pages.map(p=>p.id===a.id?page:p)});
    expect(checkBook(book(old))).toBeNull();
    expect(checkBook(book({...a,runs:[{}]}))).toBeTruthy();
    expect(checkBook(book({...a,runs:[{...runs![0],track:'flying'}]}))).toBeTruthy();
    expect(checkBook(book({...a,runs:[{...runs![0],bouts:[]}]}))).toBeTruthy();
    expect(checkBook(book({...a,runs:Array(STUD.remember+1).fill(runs![0])}))).toBeTruthy();
  });
  it('celebrates a second generation only when the next horse actually wins with the same knight',()=>{
    const g=goTo(newStart('lines'),40),h=latest(g)!;
    const event=G.onThisWeek(g).find(e=>e.competition==='quarterday')!;
    const ride=(calls:('spur'|'high'|'brace')[])=>{
      const enter=G.enterCompetition(g,event.id,['torra'],{torra:{horse:h.id}});
      if(!enter.ok) throw Error(enter.message);
      let t=G.toMine(enter.game);
      for(let i=0;i<50&&!G.isOver(t.competitions.running!);i++) {
        if(G.tentIn(t)&&!t.competitions.running!.calls.length) t=G.doJob(t,'calm');
        t=G.toMine(G.rideCall(t,calls[i%calls.length]!).game);
      }
      return G.finish(t).game;
    };
    const narrow=ride(['spur']),win=ride(['spur','spur','high','brace']);
    expect(G.papers(narrow,h.id)?.cups).toBe(0);
    expect(G.papers(win,h.id)?.cups).toBe(1);
    expect(coloursOf(win.stud.pages,h.id)?.shared).toBe('Torra');
    const words='Torra won the first cups for Bucket and Pickle';
    expect(narrow.house.diary.lines.some(l=>l.text.includes(words))).toBe(false);
    expect(win.house.diary.lines.filter(l=>l.text.includes(words))).toHaveLength(1);
  });
  it('a child and parent can carry the colours. First wins identify the same knight by id, even after a name change',()=>{
    const {outcome,a}=ridden(false);
    const win=(p:Page,turn:number,name:string):Page=>({...p,starts:1,cups:1,best:{turn,rider:name,knight:'torra',title:'Quarter-Day'}});
    const dam=G.papers(outcome,a.parents![0])!, other=G.papers(outcome,a.parents![1])!;
    const pages=[win(dam,9,'The Goose'),other,win(a,32,'Torra')];
    const award=coloursOf(pages,a.id);
    expect(award?.line.map(p=>p.id)).toEqual([dam.id,a.id]);
    expect(award?.shared).toBe('Torra');
    expect(coloursOf([pages[0]!,other,{...a,cups:0}],a.id)?.line).toEqual([]);
    const stranger={...pages[2]!,best:{...pages[2]!.best!,knight:'someone-else',rider:'The Goose'}};
    expect(coloursOf([...pages.slice(0,2),stranger],a.id)?.shared).toBeUndefined();
    expect(coloursOf(pages,'nobody')).toBeUndefined();
  });
});
