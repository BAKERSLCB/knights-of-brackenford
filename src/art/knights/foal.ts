// A lanky youngster in the same stall as an adult. The cannon bones are long at first,
// the barrel fills out with age and the feet stay on the stable floor as the head turns.
import type { PixelBuffer } from '../pixel';
import { STALL_ART, stallFloor } from './armoury';
import { dim } from './body';
import { Brush, type Vec } from './brush';
import { COATS } from './horse';
import { LEATHER, type Livery } from './palette';
import type { Coat } from './roster';
import { keepsakeArt } from './village/keepsakes';

export type Age=0|1|2;
export interface YoungPose {coat:Coat;age:Age;goose?:boolean;saddle?:boolean}
export function foalFrame(coat:Coat,age:Age,frame:number,saddle?:Livery,walking=false):PixelBuffer {
  const {w,h}=STALL_ART, b=new Brush(w,h,41,66);
  const {hide,mane,sock}=COATS[coat], far=dim(hide);
  const phase=(frame%8)*Math.PI/4, pocket=Math.cos(phase), flick=Math.sin(phase);
  const rump=-8-age*1.8, chest=7+age*1.9, back=-23-age*1.25, width=6.4+age*1.35;
  function leg(x:number,hind:boolean,distant:boolean) {
    const r=distant?far:hide, spread=distant?2.6:-2.1;
    const stride=phase+(hind?Math.PI:0)+(distant?Math.PI:0);
    const lift=walking?Math.max(0,Math.sin(stride))*3.4:0;
    const z=(distant?-2:0)-lift, shift=hind && age===0?spread*.5:0;
    const hoof=x+spread+shift+(walking?Math.cos(stride)*4:0);
    const knee:Vec=[hoof+(hind?-2:0)+lift*(hind?-.5:.5),-10+z];
    const base:Vec=[hoof,-2.2+z];
    b.limb(r,[x+(distant?1:-1),back],knee,3.45+age*.6,1.55+age*.2);
    b.limb(sock?(distant?dim(COATS.white.hide):COATS.white.hide):r,knee,base,1.5+age*.25,1.35+age*.2);
    b.ball(LEATHER,hoof+0.6,-1+z,1.9+age*.3,1.2);b.stamp();
  }
  leg(rump,true,true);leg(chest,false,true);
  const tail:Vec=[rump-width-3,back+flick];
  b.limb(mane,[rump-2,back-width*.45],tail,2,2.55);
  b.limb(mane,tail,[tail[0]-3-2*pocket,back+7+age*2+flick],2.55,.9);b.stamp();
  leg(rump,true,false);leg(chest,false,false);
  b.ball(hide,rump,back,width+.8,width);
  b.limb(hide,[rump+1,back],[chest,back],width-.8,width-.45);
  b.ball(hide,chest,back,width,width);
  b.stamp();
  if(saddle) {
    b.poly(saddle.cloth,2,-7,back-width,6,back-width,6,back+2,-6,back+3);b.stamp();
    b.line(saddle.trim[3],-6,back+2,5,back+1);b.stamp(null);
    b.limb(LEATHER,[-6,back-width-1],[6,back-width-1],2,1.5);b.stamp();
  }
  b.at(chest,back-3,2+flick*2.9,()=>{
    const neck=-12-age*1.9;
    b.limb(hide,[1,0],[8,neck],width*.74,4.2+age*.34);b.stamp();
    for(let n=0;n<4;n++)b.limb(mane,[3+n*1.35,neck*.25*n-5],[-4+n*1.8,neck*.25*n-1],1.85,.6);
    b.stamp();
    b.at(8,neck,20+flick*4,()=>{
      b.limb(far,[0,-3],[1,-10],1.9,.55);b.limb(hide,[-3,-3],[-5+pocket,-10],1.75,.7);b.stamp();
      b.limb(hide,[0,0],[11.3+age*.9,1],5.5+age*.5,3.5+age*.3);b.ball(hide,-.3,.4,5.9+age*.48,5.8+age*.3);b.stamp();
      b.limb(mane,[-3,-5],[4,-4],1.75,.6);b.stamp();
      b.grid(frame%8===5?['kkk']:['kkk','kwk','kkk'],{k:0x251826,w:0xfff8e6},2,-1);
      b.line(hide[0],12+age,0,13+age,.8);b.dot(hide[0],11+age,3);b.stamp(null);
    });
  });
  return b.out;
}
export function foalInStall(c:Livery,p:YoungPose,frame:number):PixelBuffer {
  const stall=stallFloor(c);
  stall.blit(foalFrame(p.coat,p.age,frame,p.saddle?c:undefined));
  if(p.goose) {
    const bird=keepsakeArt({id:'goose',honk:frame===3});
    stall.blit(bird,6,68-bird.h);
  }
  return stall;
}
