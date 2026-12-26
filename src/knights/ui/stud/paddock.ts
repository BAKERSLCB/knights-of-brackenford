// The same youngster is in the foaling yard, in the book and on the map.
import { building, livery, PLOTS, type HouseId } from '../../../art/knights';
import { foalFrame, type YoungPose } from '../../../art/knights/foal';
import { PixelBuffer } from '../../../art/pixel';
import { reduce } from '../../../labs/art/chibi/scale';
import { homeOf, yardStage, youngster, type Game } from '../../game';
import type { Page } from '../../stud';

export const FOAL='harrow/foal';

export function foalPose(g:Game,p:Page):YoungPose|undefined {
  if(!p.id.startsWith('foal-')) return;
  const stage=youngster(g)?.id===p.id ? yardStage(g):'booked';
  return {coat:p.coat,saddle:!!p.lessons.length || !!p.pad,goose:p.habit==='goose',
    age:stage==='waiting'||stage==='wean'?2:stage==='ground'?1:0};
}

export function atGrass(g:Game) {
  const p=youngster(g);
  if(!p) return;
  const pose=foalPose(g,p)!;
  const home=homeOf(g,'harrow') ?? homeOf(g,'hobb');
  if(home) return {name:p.name,pose,gx:PLOTS[home].gx+2.6,gy:PLOTS[home].gy+2.9};
  const stall=g.village.buildings.find(b=>b.id==='stables') ?? g.village.buildings.find(b=>b.id==='keep');
  if(stall) return {name:p.name,pose,gx:stall.gx+0.75,gy:stall.gy+building(stall.id).h+0.5};
  return;
}

export function foalPixels(p:YoungPose,frame:number,walking:boolean,colours:HouseId) {
  const sprite=foalFrame(p.coat,p.age,frame,p.saddle?livery(colours):undefined,walking);
  const feet=new PixelBuffer(sprite.w,68);
  feet.blit(sprite);
  return reduce(feet,2);
}
