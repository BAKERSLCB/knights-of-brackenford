import { dressed } from '../src/art/knights/arms';
import type { Vec } from '../src/art/knights/brush';
import { combatArt, combatAnchors, COMBAT_SIZE } from '../src/art/knights/combatArt';
import { combatPose, type Exchange } from '../src/art/knights/combatPose';
import { measureExchange } from '../src/art/knights/exchange';
import { bareheaded, helmetFrame, helmetTurn, HELMET_STEPS } from '../src/art/knights/helmet';
import { clamp, ease, hop, lerp, bounce } from '../src/art/knights/looseKit';
import type { Cast } from './cast';
import { footwork, type Fighter } from './feet';
import { BLOCK, PARRY, DUCK, BASH, HELM } from './timing';

export const { x: cx, y: cy } = COMBAT_SIZE;
export const ground = 130, RELEASE = HELM + 75;
export const hits = [BLOCK,PARRY,BASH,HELM];

// Bram and Torra are the left and right tracks in the original footwork.
export function duel(cast: Cast) {
  const {figure: hero, house, rival} = cast;
  const exposed = bareheaded(hero);
  const cue = (at: number, move: Exchange, left: boolean, spacing: number) => {
    const {reach} = left ? measureExchange(hero,rival,move) : measureExchange(rival,hero,move);
    return {at,move,left,offset:(reach-spacing)/2};
  };
  const beats = [cue(BLOCK,'block',true,69), cue(PARRY,'parry',false,67),
    cue(DUCK,'duck',true,66), cue(BASH,'bash',false,62), cue(HELM,'strike',false,49)];
  const feet = footwork(t => {
    let shift = 0;
    for (const b of beats) shift = lerp(shift,b.offset,ease(t,b.at-525,b.at-50));
    return shift*(1-ease(t,HELM+125,HELM+500));
  });
  function locate(who: Fighter, t: number) {
    const {x,nearFoot,farFoot,bob} = feet(who,t);
    const left = who === 'bram', dir = left ? 1 : -1;
    const depth = 5*(1-ease(t,350,1150))-4*(ease(t,1520,1775)-ease(t,1950,2275))
      + 4*(ease(t,2510,3020)-ease(t,3140,3450));
    const y = ground + dir*Math.round(depth);
    const figure = left ? t > RELEASE ? exposed : hero : rival;
    const colour = left ? house : rival.house;
    const beat = beats.reduce((a,b)=>Math.abs(t-a.at)<Math.abs(t-b.at)?a:b);
    // Give the miss its full follow-through before the shield comes forward.
    const ms = (t-beat.at)*(beat.move==='duck' ? .95 : beat.move==='bash' ? .82 : .69);
    const pose = combatPose(figure,beat.move,left===beat.left,ms);
    pose.hip = [pose.hip[0],pose.hip[1]+bob];
    pose.nearFoot = nearFoot;
    pose.farFoot = farFoot;
    const place = ([u,v]: Vec): Vec => [x+dir*u, y+v];
    const {head,edge,guard} = combatAnchors(figure,pose);
    return { x,y,dir,figure,house:colour,c:dressed(colour,figure.look.pattern),pose,
      edge:place(edge), head:place(head),guard:place(guard) };
  }
  const edge = (who:Fighter,t:number) => locate(who,t).edge;
  function contact(t:number): Vec {
    const b = beats.find(b=>b.at===t)!;
    const k = locate(b.left?'bram':'torra',t);
    if (b.move!=='bash') return k.edge;
    const {contact:[u,v]} = measureExchange(rival,hero,'bash');
    return [k.x+k.dir*u,k.y+v];
  }

  function flight() {
    // A horn can project farther than the dome when the helmet rolls over.
    // Measure each of the 16 painted silhouettes once to keep it above the dirt.
    const turns = Array.from({length:HELMET_STEPS},(_,i)=>{
      const art = helmetFrame(hero,house,i);
      let bottom = 0;
      for(let j=3;j<art.data.length;j+=4) if(art.data[j]) bottom=Math.floor((j>>2)/art.w)-art.h/2;
      return {art,base:ground-bottom};
    });
    const crown = locate('bram',RELEASE).head;
    const spin = (ms:number) => 720*(1-(1-clamp(ms/900))**1.5);
    const firstLanding = turns[helmetTurn(spin(500))].base;
    return function helm(t:number) {
      const ms = Math.max(0,t-RELEASE);
      const p = clamp(ms/500);
      const x = lerp(crown[0],46,1-(1-p)**1.25) - 10*clamp((ms-500)/400);

      const angle = spin(ms) + 23*(ease(ms,900,975)-ease(ms,975,1080));
      const {art,base} = turns[helmetTurn(angle)];
      const y = ms < 500 ? lerp(crown[1],firstLanding,p)-hop(p,53) : base-bounce(ms-500,250,150,16);
      return { x,y,art };
    }
  }
  return {locate,edge,contact,helm: exposed===hero ? null : flight()};
}

export function sprite(k: ReturnType<ReturnType<typeof duel>['locate']>) {
  return combatArt(k.figure,k.house,k.pose);
}
