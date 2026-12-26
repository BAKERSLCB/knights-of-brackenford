import { describe,expect,it } from 'vitest';
import { cropSign, acreage } from '../../src/art/knights/village/acre';
import { isHome, isTilled, isTrodden } from '../../src/art/knights/village/plots';
import { CROPS, STOCK } from '../../src/knights/farm';
import { acreAt, animalsAt } from '../../src/knights/ui/farm/field';
import * as G from '../../src/knights/game';
import { goTo, newStart } from '../../src/labs/knights/stud-review/scenarios';
const must=(r:G.YardAction)=>{if(!r.ok) throw Error(r.message);return r.game;};

describe('visible farm orders',()=>{
  it('leaves an ordinary village untouched and grows the exact order on the family’s eligible tiles',()=>{
    let g=goTo(newStart('tour'),13);
    expect(acreAt(g)).toBeUndefined();
    expect(animalsAt(g)).toBeUndefined();
    g=must(G.tendYard(must(G.sowCrop(g,'turnips')),'sheep'));
    const field=acreAt(g)!, yard=animalsAt(g)!;
    expect(field.plot).toBe(G.homeOf(g,'hobb'));
    expect(field.kind).toBe('turnips');
    expect(yard.kind).toBe('sheep');
    expect(field.tiles!.length).toBeGreaterThan(1);
    for(const {gx,gy} of field.tiles!) {
      expect(isHome(field.plot!,gx,gy)).toBe(false);
      expect(isTrodden(field.plot!,gx,gy)).toBe(false);
      expect(isTilled(gx,gy)).toBe(true);
    }
    const cache=new Set([13,16,19,21,22].map(t=>acreAt(goTo(g,t))!.key));
    expect(cache.size).toBe(5);
    expect(acreAt(goTo(g,21))!.cut).toBe(true);
    expect(animalsAt(goTo(g,22))).toBeUndefined();
    expect(animalsAt(goTo(must(G.keepYoung(goTo(g,21))),22))?.young).toBe(true);
    expect(acreAt(goTo(g,25))).toBeUndefined();
  });
  it('draws unique harvests, growing and cut rows, clear signposts and snow without touching any save',()=>{
    const fields=new Set<string>();
    for(const crop of CROPS) {
      const stages=new Set<string>();
      for(const phase of ['blossom','summer','harvest','snow'] as const) {
        const tile=acreage(crop,phase,false,0);
        expect([tile.w,tile.h]).toEqual([64,42]);
        expect(tile.opaqueCount()).toBeGreaterThan(980);
        stages.add(tile.data.join(','));
        if(phase==='harvest') fields.add(tile.data.join(','));
      }
      stages.add(acreage(crop,'harvest',true,1).data.join(','));
      expect(stages.size).toBe(5);
    }
    expect(fields.size).toBe(CROPS.length);
    for(const kind of [...CROPS,...STOCK]) expect(cropSign(kind).opaqueCount()).toBeGreaterThan(200);
  });
});
