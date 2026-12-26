import { describe, expect, it } from 'vitest';
import { newStart, goTo, guide } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { checkHosting, costOf, forecast, sponsorPays, type Plan } from '../../src/knights/hosting';
import { openTable, tableTonight } from '../../src/knights/game/openTable';
import { lay } from './feastBots';

const free:Plan={event:'pies',purse:'handshake',gate:'free',extra:'none'};
const base=newStart('lists');
function must(a:G.YardAction){ if(!a.ok) throw Error(a.message);return a.game; }
function save(g:G.Game) {
  const sections=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS)) expect(check?.(sections[id]),id).toBeNull();
  return G.gameFrom(sections)!;
}
function seats(gate:Plan['gate']='free') {
  const invitations=must(G.sendInvitations(base,{...free,gate}));
  const day=G.nextWeek(invitations), fair=G.holdTourney(day)!;
  expect(fair.held.week).toBe(9);
  const baked=must(G.bakeDish(fair.game));
  expect(G.whyNoFeast(baked)).toBeTruthy();
  return lay(G.chooseFood(G.nextWeek(baked),'soup'),['knight:cael','knight:torra','knight:aldous','lord:hedge']);
}
const tonight=seats(), special=must(G.serveGuest(tonight,'knight:aldous'));
const after=must(G.ringBell(special)), spring=goTo(after,37);

describe('the Open Table',()=>{
  it('does not claim a trip from blossom week one to two would miss sowing',()=>{
    const now=newStart('table'), g=goTo(must(G.ringBell(must(G.serveGuest(now,'knight:aldous')))),37);
    const booking=must(G.sendInvitations(g,openTable(g)[0]!));
    expect(guide('table',booking).next).toBe(38);
    expect(guide('table',booking).warning).toBeUndefined();
    expect(G.sowCrop(G.nextWeek(booking),'wheat').ok).toBe(true);
  });
  it('an actual farm dish can tip a friendship at a 60 crown supper. The free fair has to take place too',()=>{
    expect(tableTonight(tonight)).toBeUndefined();
    expect(tableTonight(special)).toMatchObject({first:'Torra',second:'Aldous',season:3,week:10});
    expect(tableTonight(special)?.dish).toBeTruthy();
    expect(after.house.crowns).toBe(tonight.house.crowns-60);
    expect(after.farm.dish).toBeUndefined();
    expect(openTable(after)).toHaveLength(0);
    expect(openTable(save(spring)).map(p=>p.event)).toEqual(['pies','poetry']);
    expect(openTable(goTo(must(G.ringBell(tonight)),37))).toHaveLength(0);
    const paid=must(G.ringBell(must(G.serveGuest(seats('fair'),'knight:aldous'))));
    expect(openTable(goTo(paid,37))).toHaveLength(0);
    expect(openTable(goTo(spring,49))).toHaveLength(0);
  });
  it.each([0,1])('quotes both halves, spends the price once, keeps the public gate free and settles week 2 (%i)',index=>{
    const g=save(spring), p=openTable(g)[index]!;
    const f=forecast(p,g.house.renown,g.hosting.fame);
    expect(costOf(p)).toBe(90);
    expect(f.cost).toBe(costOf(p));
    expect(sponsorPays(p)).toBe(index?70:40);
    const booked=save(must(G.sendInvitations(g,p)));
    expect(booked.house.crowns).toBe(g.house.crowns-f.cost);
    expect(booked.hosting.booked).toMatchObject({...p,week:2});
    expect(G.sendInvitations(booked,free).ok).toBe(false);
    expect(openTable(booked)).toHaveLength(0);
    const day=G.nextWeek(booked), slot=G.onThisWeek(day).find(o=>o.id===booked.hosting.booked?.offerId)!;
    expect(slot.hosted?.title).toContain(index?'Aldous':'Torra');
    const held=G.holdTourney(day)!;
    expect(held.held).toMatchObject({...p,cost:f.cost,gateMoney:0});
    expect(held.game.house.crowns).toBe(day.house.crowns+held.held.stall-held.held.damage);
    expect(G.holdTourney(save(held.game))).toBeNull();
    expect(G.sendInvitations(held.game,p).ok).toBe(false);
  });
  it('uses the actual result of entering a house knight and books the next season normally',()=>{
    const p=openTable(spring)[0]!;
    const day=G.nextWeek(must(G.sendInvitations(spring,p)));
    const offer=G.onThisWeek(day).find(o=>o.id===day.hosting.booked!.offerId)!;
    const k=day.house.knights.find(k=>!G.whyNotEnter(day,offer,[k.id]))!;
    const entered=must(G.enterCompetition(day,offer.id,[k.id]));
    expect(G.holdTourney(entered)).toBeNull();
    let live=save(entered);
    while(!G.isOver(live.competitions.running!)) live=G.leaveThemToIt(live);
    const finished=G.finish(live), receipt=G.holdTourney(save(finished.game))!;
    expect(receipt.held.won).toBe(finished.result.crowns);
    const next=G.nextWeek(save(finished.game));
    expect(next.hosting.held[next.hosting.held.length-1]).toEqual(receipt.held);
    expect(next.hosting.held.filter(h=>h.season===4)).toHaveLength(1);
    const following=goTo(next,49);
    expect(G.whyNoTourney(following)).toBeNull();
    expect(G.whyNotHold(following,free)).toContain('40 crowns short');
    const funded={...following,house:{...following.house,crowns:following.house.crowns+40}};
    expect(must(G.sendInvitations(funded,free)).hosting.booked?.season).toBe(5);
  });

  it('works in either order and the liege only pays the extra without the kitchen dish',()=>{
    const t={season:3,week:3,first:'Aldous',second:'Torra',peace:true};
    const earlier=save({...base,hosting:{...base.hosting,tables:[t]}});
    const event=must(G.sendInvitations(earlier,free));
    const g=save(goTo(event,37));
    const p=openTable(g)[1]!;
    expect(p.table).toEqual(t);
    expect(sponsorPays(p)).toBe(60);
    expect(costOf(p)).toBe(100);
    expect(checkHosting({...g.hosting,tables:[{...t,week:32}]})).toBeTruthy();
    expect(checkHosting({...g.hosting,tables:[t,t]})).toBeTruthy();
  });

  it('cannot transfer the offer to another gate, another season or a different purse. You can always hold a normal fair',()=>{
    const p=openTable(spring)[0]!;
    for(const edit of [{gate:'fair'},{extra:'dragon'},{event:'quarterday'},{purse:'proper'},{table:{...p.table,first:'Invented'}}] as const)
      expect(G.sendInvitations(spring,{...p,...edit} as Plan).ok).toBe(false);
    expect(G.sendInvitations(goTo(spring,49),p).ok).toBe(false);
    expect(G.sendInvitations({...spring,house:{...spring.house,crowns:89}},p).ok).toBe(false);
    const usual={...free,gate:'fair'} as const;
    const booked=must(G.sendInvitations(spring,usual));
    expect(booked.house.crowns).toBe(spring.house.crowns-100);
    expect(checked({...booked.hosting.booked!,table:p.table})).toBeTruthy();
    function checked(booked:unknown){return checkHosting({...spring.hosting,booked});}
  });
});
