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
  it('can sow and choose parents from an ordinary starting purse with no extra buildings',()=>{
    const r=career(27,4,'stud');
    expect(r.sown).toBeGreaterThan(0);
    expect(r.pairs).toBeGreaterThan(0);
    expect(r.young).toBeGreaterThan(0);
    expect(r.generation).toBeGreaterThanOrEqual(2);
  });
});
