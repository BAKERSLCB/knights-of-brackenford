import {describe,it,expect} from 'vitest';
import { COATS } from '../../src/art/knights/horse';
import { livery, type Coat } from '../../src/art/knights';
import { foalFrame, foalInStall, type Age } from '../../src/art/knights/foal';

describe('youngstock on the land',()=>{
  it('draws every coat at every age. Feet touch ground, no lost heads or tails and eight frames of movement',()=>{
    for(const age of [0,1,2] as Age[]) {
      const pictures: string[]=[];
      for(const coat of Object.keys(COATS) as Coat[]) {
        const poses=new Set<string>();
        for (let i=0;i<8;i++) {
          const p=foalFrame(coat,age,i);
          let nose=0, top=0, bottom=0, clipped=0;
          for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++)if(p.data[(y*p.w+x)*4+3]){
            if(!top) top=y;
            bottom=y;nose=Math.max(nose,x);
            if(x===0 || x===p.w-1 || !y || y===p.h-1) clipped++;
          }
          expect(clipped,coat+' · '+age+' · '+i).toBe(0);
          expect(nose).toBeGreaterThan(64);
          expect(top).toBeLessThan(30);
          expect(bottom).toBeGreaterThanOrEqual(66);
          poses.add(p.data.join(''));
        }
        expect(poses.size).toBeGreaterThan(4);
        pictures.push([...poses][0]!);
      }
      expect(new Set(pictures).size).toBe(pictures.length);
    }
  });
  it('grows through three visibly different stages. The first saddle and the goose belong to the right foal',()=>{
    const ink=livery('lastlight-teal');
    const sizes=[0,1,2].map(age=>foalFrame('dun',age as Age,0).opaqueCount());
    expect(sizes[0]).toBeLessThan(sizes[1]);
    expect(sizes[1]).toBeLessThan(sizes[2]);
    const horse={coat:'dun' as const,age:2 as const};
    const p=foalInStall(ink,horse,0);
    expect(foalInStall(ink,{...horse,goose:true},0).data).not.toEqual(p.data);
    expect(foalInStall(ink,{...horse,saddle:true},0).data).not.toEqual(p.data);
  });
});
