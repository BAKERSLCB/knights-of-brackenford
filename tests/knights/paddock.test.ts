import {describe,it,expect} from 'vitest';
import { newStart, goTo } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { foalPose, atGrass, foalPixels } from '../../src/knights/ui/stud/paddock';
import {isHorse} from '../../src/knights/armoury';

function booked() {
  const g=newStart('tour'), [s,d]=g.armoury.things.filter(isHorse);
  const r=G.bookCover(g,d.id,s.id);
  if(!r.ok) throw Error(r.message);
  return r.game;
}
describe('one youngster in the village and the book',()=>{
  it('keeps an unborn foal off the map and shows the correct age at every visit',()=>{
    const g=booked();
    expect(atGrass(g)).toBeUndefined();
    for(const [turn,age] of [[16,0],[19,1],[22,2]]) {
      const now=goTo(g,turn), f=G.youngster(now)!, actual=atGrass(now)!;
      expect(actual.pose).toEqual(foalPose(now,f));
      expect(actual.pose).toMatchObject({age,coat:f.coat,goose:true});
      expect(actual.name).toBe(f.name);
      expect(foalPose(now,G.papers(now,f.parents![0])!)).toBeUndefined();
    }
    const grown=goTo(g,25);
    expect(atGrass(grown)).toBeUndefined();
    expect(foalPose(grown,grown.stud.pages.find(p=>p.born)!)).toBeUndefined();
  });
  it('a new prospect stays tiny beside an older foal that is waiting for a stall',()=>{
    const g=booked(), now=goTo(g,19);
    const waiting={...now,house:{...now.house,season:now.house.season+1,week:4}};
    expect(atGrass(waiting)?.pose.age).toBe(2);
    expect(foalPose(waiting,{...g.stud.plan!.foal,id:'foal-999',born:999})?.age).toBe(0);
  });
  it('keeps the hooves on the field during a trot',()=>{
    for(const age of [0,1,2] as const) {
      const seen=new Set<string>();
      for(let i=0;i<8;i++) {
        const {w,h,data}=foalPixels({age,coat:'bay'},i,true,'emerald');
        expect(data.slice((h-2)*w*4).some(Boolean)).toBe(true);
        seen.add(data.join(''));
      }
      expect(seen.size).toBe(8);
    }
  });
});
