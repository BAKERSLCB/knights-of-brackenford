import { describe, expect, it } from 'vitest';
import { career } from './acreBots';
import { play, PLANS } from './gameBots';

describe('the acre and the stud from a new save',()=>{
  it('leaves the ordinary house alone when the player never opens the farm or stud',()=>{
    const end=play(27,2,PLANS.sensible);
    const base=career(27,2,'ordinary');
    expect(base.crowns).toBe(end.seasons[end.seasons.length-1]!.crowns);
    expect(base.owing).toBe(end.owing);
    expect(base.pairs).toBe(0);
  });
  it('records invitations and teaching without buying a single lesson for a house that never saw one',()=>{
    const ignored=career(27,3,'ordinary'), active=career(27,5,'rivalStud');
    expect(ignored.rivalLessons).toBe(0);
    expect(ignored.invited).toBeGreaterThan(0);
    expect(active.pairs).toBeGreaterThan(0);
    expect(active.visitingParents).toBeGreaterThan(0);
  });
  it('accounts for a herd, a schooling week and the whole cost of using the meadow in place of oats',()=>{
    const house=career(27,6,'meadow');
    expect(house.lambs).toBeGreaterThan(0);
    expect(house.pads).toBeGreaterThan(0);
    expect(house.pads).toBeLessThanOrEqual(house.lambs);
    expect(house.early).toBe(0);
    expect(house.lessons).toBeGreaterThan(0);
  });
  it('measures first-cup bids and real rematches without treating sales as negative farm costs',()=>{
    const kept=career(27,6,'stud'), market=career(27,6,'market');
    expect(kept.sales).toBe(0);
    expect(market.sales).toBeLessThanOrEqual(market.offered);
    expect(market.saleRevenue).toBeGreaterThanOrEqual(market.sales*100);
    expect(market.rematches).toBeLessThanOrEqual(market.sales);
    expect(market.beaten).toBeLessThanOrEqual(market.rematches);
    expect(market.paid).toBeGreaterThanOrEqual(0);
  });
  it('tracks recurring orders and family shares without counting delivery as a ride',()=>{
    const r=career(27,8,'orchard');
    expect(r.orchards).toBe(1);
    expect(r.orders).toBeGreaterThan(0);
    expect(r.riding).toBeLessThanOrEqual(r.orders);
    expect(r.family).toBeLessThanOrEqual(r.riding);
    expect(r.pieRevenue).toBeGreaterThanOrEqual(8*r.orders+4*r.riding+4*r.family);
    expect(r.pieRevenue).toBeLessThanOrEqual(8*r.orders+16*r.riding+4*r.family);
  });
  it('can sow and choose parents from an ordinary starting purse with no extra buildings',()=>{
    const r=career(27,4,'stud');
    expect(r.sown).toBeGreaterThan(0);
    expect(r.pairs).toBeGreaterThan(0);
    expect(r.young).toBeGreaterThan(0);
    expect(r.generation).toBeGreaterThanOrEqual(2);
  });
});
