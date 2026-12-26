// A market sign at the end of the strip leads to the kitchen. These coordinates never own or reserve land.
import { PixelBuffer } from '../../../art/pixel';
import { acreage } from '../../../art/knights/village/acre';
import { building, isHome, isTilled, isTrodden, PLOTS, seasonOf } from '../../../art/knights';
import { type Crop, type Stock } from '../../farm';
import { homeOf, type Game } from '../../game';

export const FIELD='farm/strip', HERD='farm/yard';
function corner(g:Game) {
  const home=homeOf(g,'hobb');
  if(home) return PLOTS[home];
  const stall=g.village.buildings.find(b=>b.id==='field') ?? g.village.buildings.find(b=>b.id==='keep')!;
  return {gx:stall.gx,gy:stall.gy,w:building(stall.id).w,h:building(stall.id).h+1};
}
export function acreAt(g:Game) {
  const batch=g.farm.strip;
  if(!batch) return;
  const plot=homeOf(g,'hobb'), {gx,gy,w,h}=corner(g);
  const season=seasonOf(g.house.week), cut=!!batch.used, kind=batch.kind as Crop;
  const tiles:{gx:number;gy:number}[]=[];
  if(plot && !batch.mill) for(let i=1;i<w-1;i++) {
    const x=gx+i,y=gy+h-2;
    if(isTilled(x,y)&&!isHome(plot,x,y)&&!isTrodden(plot,x,y)) tiles.push({gx:x,gy:y});
  }
  const sapling=kind==='apples'&&g.farm.orchard?.planted===g.house.season;
  const key=[plot,kind,season,cut,batch.mill,sapling].join('/');
  return {plot,kind,tiles,cut,key,gx:gx+(plot?1.85:.5),gy:gy+h-.48,
    paint:(variant:number)=>acreage(kind,season,cut,variant,sapling)};
}

export function animalsAt(g:Game) {
  const batch=g.farm.yard;
  if(!batch) return;
  const young=!!g.farm.retained;
  if(batch.used && !young) return;
  const {gx,gy,w,h}=corner(g);
  return {kind:batch.kind as Stock,young,gx:gx+w-.58,gy:gy+h-1.35};
}

/** Smaller winter replacement, retaining the palette of the flock. */
export function youngStock(image:PixelBuffer) {
  const w=Math.ceil(image.w*.72), h=Math.ceil(image.h*.72), small=new PixelBuffer(w,h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const old=4*(Math.floor(y*image.h/h)*image.w+Math.floor(x*image.w/w));
    small.data.set(image.data.subarray(old,old+4),4*(y*w+x));
  }
  return small;
}
