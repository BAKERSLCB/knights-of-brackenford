import { describe, expect, it } from 'vitest';
import { newStart, goTo } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { EMPTY, kitOf } from '../../src/knights/armoury';
import { chooseJob, currentJoust, makeCall, skipToMine, tentNow, wearOf, type Competition } from '../../src/knights/tourney';
import { flat, open } from './tourneyBots';

function stop(saddle=true) {
  for(let i=1;i<=80;i++) {
    const base=open('quarterday',i,[flat('torra',80)]);
    const riders=base.entrants.map(e=>({...e,kit:{...kitOf(EMPTY),saddle:{id:'old',kind:'low' as const}},
      ...(e.id==='torra' && saddle ?{spare:{slot:'saddle' as const,piece:{id:'other',kind:'high' as const}}}:{})}));
    let c=skipToMine({...base,entrants:riders});
    while(currentJoust(c) && !c.bouts.some(b=>b.left==='torra'||b.right==='torra')) c=makeCall(c,'brace').competition;
    c=skipToMine(c);
    const bout=tentNow(c);
    if(bout?.knight.id!=='torra' || bout.wear.spurs) continue;
    // Need a second call to prove the one-use part. A first-pass unhorsing has none.
    if(!saddle || !makeCall(chooseJob(c,'swap'),'spur').joust.verdict) return c;
  }
  throw Error('No semi-final');
}
const ready=(c:Competition,trade:'iron'|'tack')=>{
  const g=goTo(newStart('tour'),12);
  return {...g,works:{order:{trade,maker:'Hands',placed:10,due:12,fee:trade==='iron'?12:10}},
    competitions:{...g.competitions,running:c}};
};
const now=(g:G.Game)=>currentJoust(g.competitions.running!)!;
const reload=(g:G.Game)=>{
  const s=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS)) expect(check?.(s[id]),id).toBeNull();
  return G.gameFrom(s)!;
};
describe('a single use of the delivery in a real tent',()=>{
  it('gives the smith three real uses in the siege story, including a crack earned at Quarter-Day',()=>{
    const order=G.commission(newStart('iron'),'iron');
    if(!order.ok)throw Error(order.message);
    const day=goTo(order.game,16);
    expect(G.delivery(day)?.trade).toBe('iron');
    expect(G.directPractice(day,'pip').ok).toBe(true);
    expect(G.ramOffer(day,'errand')).toBeTruthy();
    const event=G.onThisWeek(day).find(e=>e.competition==='quarterday')!;
    const entered=G.enterCompetition(day,event.id,['torra']);
    if(!entered.ok)throw Error(entered.message);
    let g=G.toMine(entered.game);
    for(const call of ['high','brace','brace'] as const)g=G.toMine(G.rideCall(g,call).game);
    expect(G.tentIn(g)?.finish).toBe('splint');
    const fitted=reload(G.doJob(g,'calm',true));
    const finished=G.leaveThemToIt(fitted);
    expect(finished.works.order?.used).toMatch(/splint/i);
    expect(finished.competitions.running!.bouts.filter(b=>b.finish==='splint')).toHaveLength(1);
  });
  it('the girth goes only on a saddle swap. Changing the job releases it, and only one spur is saved',()=>{
    const g=ready(stop(),'tack');
    expect(G.tentIn(g)?.finish).toBe('girth');
    expect(G.doJob(g,'calm',true)).toBe(g);
    expect(G.tentIn(ready(stop(false),'tack'))?.finish).toBeUndefined();
    const swapped=reload(G.doJob(g,'swap',true));
    expect(now(swapped).riders.left.kit?.saddle?.id).toBe('other');
    expect(G.sellOrder(swapped).ok).toBe(false);
    expect(G.tentIn(swapped)?.using).toBe(true);
    const back=G.doJob(swapped,'calm');
    expect(G.sellOrder(back).ok).toBe(true);
    expect(now(back).riders.left.kit?.saddle?.id).toBe('old');
    const first=G.rideCall(swapped,'spur');
    expect(first.joust.condition.left.spurs).toBe(0);
    expect(first.joust.condition.left.used).toContain('tent-girth');
    const again=reload(first.game);
    expect(now(again).condition.left.spurs).toBe(0);
    expect(G.rideCall(again,'spur').joust.condition.left.spurs).toBe(1);
    const after=G.leaveThemToIt(again);
    expect(after.works.order?.used).toMatch(/girth/i);
    expect(G.sellOrder(after).ok).toBe(false);
    expect(after.competitions.running?.bouts.filter(b=>b.finish==='girth')).toHaveLength(1);
    expect(G.leaveThemToIt(reload(again)).competitions).toEqual(after.competitions);
  });
  it('braces a cracked shield for one bout, then restores the original crack and the repair bill',()=>{
    const c=stop(), id='torra';
    const g=ready({...c,bouts:c.bouts.map(b=>b.left===id || b.right===id ?
      {...b,worn:{...b.worn,[id]:{cracks:2,spurs:0}}}:b)},'iron');
    expect(G.tentIn(g)?.finish).toBe('splint');
    expect(G.doJob(g,'mend',true)).toBe(g);
    const prepared=reload(G.doJob(g,'calm',true));
    expect(now(prepared).condition.left.cracks).toBe(1);
    const after=G.leaveThemToIt(prepared);
    const day=after.competitions.running!;
    expect(wearOf(day,id).cracks).toBeGreaterThanOrEqual(2);
    expect(day.bouts[day.bouts.length-1]!.toll?.[id].split).toBe(true);
    expect(after.works.order?.used).toMatch(/splint/i);
  });
});
