import {describe, expect, it} from 'vitest';
import { newStart, goTo } from '../../src/labs/knights/stud-review/scenarios';
import {heavyAim, nextTurn, shoot} from '../../src/knights/archery';
import * as G from '../../src/knights/game';
import {currentPopinjay, type Competition} from '../../src/knights/tourney';
import {open,flat} from './tourneyBots';

const match=(c:Competition)=>currentPopinjay(c)!.game;
function example(windy=true,miss=false) {
  for(let i=1;i<120;i++){
    const c=open('popinjay',i,[flat('torra',55)]);
    const m=match(c), turn=nextTurn(m);
    if(!turn || !!turn.wind!==windy) continue;
    if(miss && shoot(m,'far',true).shots[m.shots.length].hit) continue;
    return c;
  }
  throw Error('no such wind');
}
const start=(c:Competition):G.Game=>{
  const g=goTo(newStart('tour'),12);
  return {...g,works:{order:{trade:'ash',maker:'Fletcher',placed:10,due:12,fee:8}},
    competitions:{...g.competitions,running:c}};
};

describe('one ash shaft',()=>{
  it('decides before rolling and spends it on a miss. Replays with the same wind and odds',()=>{
    const c=example(true,true), before=match(c), turn=nextTurn(before)!;
    const aimed=heavyAim(turn);
    expect(aimed.wind).toBe(turn.wind-1);
    expect(aimed.chances.near).toBe(turn.chances.near);
    expect(aimed.chances.far).toBeGreaterThan(turn.chances.far);
    const g=start(c), done=G.callIn(g,'far+heavy').game;
    const after=match(done.competitions.running!), shot=after.shots[before.shots.length];
    expect(shot).toMatchObject({heavy:true,hit:false,stand:'far',wind:aimed.wind,chance:aimed.chances.far});
    expect(done.works.order?.used).toMatch(/Heavy arrow/);
    const saved=JSON.parse(JSON.stringify(G.saveOf(done).sections));
    expect(G.CHECKS.competitions?.(saved.competitions)).toBeNull();
    expect(match(G.gameFrom(saved)!.competitions.running!)).toEqual(after);
    expect(()=>G.callIn(done,'far+heavy')).toThrow();
    expect(G.delivery(done)).toBeUndefined();
  });
  it('cannot improve a near shot, a still day or a shot made without an order',()=>{
    const c=example(),g=start(c);
    expect(()=>G.callIn(g,'near+heavy')).toThrow();
    expect(()=>G.callIn(start(example(false)),'far+heavy')).toThrow();
    expect(()=>G.callIn({...g,works:{order:null}},'middle+heavy')).toThrow();
    expect(G.callIn(g,'middle').game.works).toEqual(g.works);
    expect(G.callIn(g,'middle+heavy').game.works.order?.used).toMatch(/Heavy/);
  });
});
