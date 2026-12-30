import { toCanvas } from '../src/knights/joust/canvas';
import { ease } from '../src/art/knights/looseKit';
import { prepare } from '../damage/yard';
import { BLOCK, PARRY, DUCK, BASH, HELM, STEP, END } from './timing';
import { cx, cy, duel, sprite, hits, ground, RELEASE } from './film';
import { impacts, trails } from './effects';

type Context = CanvasRenderingContext2D;
import type { Cast } from './cast';
type Actor = Parameters<typeof sprite>[0];
const round = Math.round;
function renderer(cast: Cast) {
  const {locate,edge,contact,helm} = duel(cast);
  const left = locate('bram',0), right = locate('torra',0);
  const arena = prepare(left.c,right.c,left.figure.look.emblem,right.figure.look.emblem);
  const scene = document.createElement('canvas');
  scene.width = 320; scene.height = 160;
  const ctx = scene.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  function shadow(c:Context,x:number,y:number,r:number) {
    c.fillStyle = '#45192555'; c.fillRect(round(x-r),y-2,2*r,5);
    c.fillStyle = '#49192e55'; c.fillRect(round(x-r+4),y-3,2*r-8,8);
  }

  function knight(c:Context,k:Actor) {
    c.save(); c.translate(k.x,k.y); c.scale(k.dir,1);
    c.drawImage(toCanvas(sprite(k)),-cx,-cy);
    c.restore();
  }

  // A heel throws dust only when it actually lands. Anchor each puff to the
  // ground so it stays behind when the knight is already taking the next step.
  const dust: {at:number;x:number;y:number;dir:number;size:number}[] = [];
  for (const id of ['bram','torra'] as const) {
    let before = locate(id,0);
    for(let at=STEP;at<=END;at+=STEP) {
      const now = locate(id,at);
      for (const foot of ['nearFoot','farFoot'] as const) {
        const boot = now.pose[foot];
        if (boot.y===0 && before.pose[foot].y<0) {
          const dir = Math.sign(now.x-locate(id,at-150).x) || now.dir;
          dust.push({at,dir,x:now.x+now.dir*boot.x,y:now.y,
            size:id==='bram' && (at>4400 || at===1225) ? 1.2 : .7});
        }
      }
      before = now;
    }
  }
  if (helm) dust.push({at:6050,x:helm(6050).x,y:ground,dir:-1,size:1.3});

  function scuff(c:Context,t:number) {
    for (const k of dust) {
      if (t<k.at || t>k.at+300) continue;
      for(let i=0;i<8;i++) {
        const p=(t-k.at)/(150+20*i);
        if(p>=1) continue;
        const x=k.x-k.dir*(i-3+p*k.size*((i*7)%21));
        const y=k.y-p*k.size*(2+(i*17)%11);
        c.fillStyle=p>.6?'#ffce8638':i%2?'#ffdf9c99':'#fff3ba65';
        c.fillRect(round(x),round(y),round(k.size*(5-4*p)),i%3+1);
      }
    }
  }

  function render(c:Context,t:number) {
    const bram = locate('bram',t), torra = locate('torra',t);
    const age = t - hits.reduce((last,hit)=>t>=hit ? hit : last,-1000);
    const cheer = age<90 || age>575 ? 0 : age<190 || age>450 ? 1 : 2;
    c.drawImage(arena.stands[cheer],0,0);
    c.drawImage(arena.flags[round(1.5+1.5*Math.sin(t*Math.PI/625))],0,0);
    c.drawImage(arena.edges,0,0);
    shadow(c,bram.x,bram.y,23); shadow(c,torra.x,torra.y,23);
    const hat = t>RELEASE && helm ? helm(t) : null;
    if(hat) shadow(c,hat.x,ground,round(8+7*ease(hat.y,60,120)));
    trails(c,t,edge);
    const bramInFront = bram.y>torra.y || (bram.y===torra.y && t<PARRY-200 || (t>=DUCK-400 && t<BASH-350));
    knight(c,bramInFront?torra:bram);
    knight(c,bramInFront?bram:torra);
    if(hat) c.drawImage(toCanvas(hat.art),round(hat.x)-38,round(hat.y)-38);
    scuff(c,t);
    impacts(c,t,contact);
  }

  return function draw(c:Context,ms:number,calm:boolean) {
    const t = Math.min(END,Math.max(0,Math.floor(ms/STEP)*STEP));
    render(ctx,t);
    // Keep the focus between faces. Lead the helmet back to the wide frame.
    const push = calm ? 0 : ease(t,100,1125)-ease(t,HELM,6000);
    const follow = 18*ease(t,800,1600) + 10*ease(t,PARRY,DUCK) - 45*ease(t,BASH,5100);
    const hit = hits.find(h=>t>=h && t<h+160);
    const kick = !calm && hit ? (hit===BLOCK?3:hit===BASH?-3:-2)*Math.cos((t-hit)/15)*(1-(t-hit)/160) : 0;
    const crop = round(29*push);
    c.imageSmoothingEnabled = false;
    c.drawImage(scene,2*crop+round(follow*push+kick),round(crop*1.31+kick*.5),
      320-4*crop,160-2*crop,0,0,320,160);
  }
}

let last: { cast: Cast; draw: ReturnType<typeof renderer> } | undefined;
export function paint(c: Context, ms: number, calm: boolean, cast: Cast) {
  if (last?.cast !== cast) last = {cast, draw: renderer(cast)};
  last.draw(c,ms,calm);
}
