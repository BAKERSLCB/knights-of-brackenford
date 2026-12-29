// The viewer and the fight use the same poses, kit, trajectory and hand transfer.
import { Brush, type Vec } from '../src/art/knights/brush';
import { drawKnight, kit, torsoAt } from '../src/art/knights/body';
import { dressed } from '../src/art/knights/arms';
import { bareheaded, helmetFrame, helmetTurn } from '../src/art/knights/helmet';
import { KNIGHTS } from '../src/art/knights/roster';
import { REACH } from '../src/art/knights/gear';
import { fighterPose, opponentPose, counterStep } from '../src/art/knights/fightOn';
import { drawFighter } from '../src/art/knights/injury';
import { CUT, GRIP, clamp, ease, lerp, hop, bounce, release, stagger } from '../src/art/knights/looseKit';
import type { Cast } from './cast';

export { CUT, GRIP, ease };
export const HIT = 3050, HELM = 3790, END = 5550, STEP = 25;
export const ground = 130, centre = 84, baseline = 108, origin = 124;

export function duel({ figure, house, id }: Cast) {
  const rival = id === 'torra' ? KNIGHTS.hesper : KNIGHTS.torra;
  const { shield: _shield, ...look } = rival.look;
  const foe = { ...rival, look };
  const colours = dressed(foe.house), ff = kit(foe, colours).f;
  const f = kit(figure, dressed(house, figure.look.pattern)).f;
  const drop = release(figure, house);
  const cut: Vec = [origin+drop.cut[0], ground+drop.cut[1]];
  const grip: Vec = [origin+drop.grip[0], ground+drop.grip[1]];
  function roots(t: number) {
    const bx = origin + stagger(t) + 12 * ease(t, 2770, 3020) + 16 * ease(t, 3510, 3770)
      + counterStep(figure) * ease(t, 2580, 3020);
    const tx = 188 - 19 * ease(t, 600, 835) + 18 * ease(t, 1130, 1370) + 11 * ease(t, 2580, 2840)
      + 16 * ease(t, 3140, 3350) + 27 * ease(t, 3860, 4180);
    return { bx: Math.round(bx), tx: Math.round(tx) };
  }
  const cap = torsoAt(ff, opponentPose(HELM,figure)).head;
  const crown: Vec = [roots(HELM).tx - cap[0], ground + cap[1]];
  function helmAt(t: number) {
    const ms = t - 3860, p = clamp(ms / 535), q = 1 - (1 - clamp(ms / 905)) ** 1.55;
    return { x: lerp(crown[0], 283, q), y: lerp(crown[1], 120, p) - hop(p, 57) - bounce(ms - 535, 235, 135, 15), angle: 640*q };
  }
  function actors(t: number) {
    const left = new Brush(168, 124, centre, baseline), right = new Brush(168, 124, centre, baseline);
    const mode = t < CUT ? 'whole' : t < GRIP ? 'lost' : 'rearmed';
    const bp = fighterPose(figure,t), tp = opponentPose(t,figure);
    const a = drawFighter(left,figure,house,bp,mode);
    const b = drawKnight(right, t < HELM ? foe : bareheaded(foe), colours, tp);
    return { left:left.out, right:right.out, a, b, bp, tp, mode, ...roots(t) };
  }
  function loose(t: number) {
    if (t < CUT) return {};
    const {arm,weapon,shield} = drop.parts(t), helm = helmAt(t);
    const place = <T extends {x:number;y:number}>(part:T) => ({...part,x:origin+part.x,y:ground+part.y});
    return {
      arm: place(arm), weapon: weapon && place(weapon), shield: shield && place(shield),
      helmet: t >= HELM ? {...helm, art: helmetFrame(foe,foe.house,helmetTurn(helm.angle),true)} : undefined,
    };
  }
  function edge(t: number, sword: boolean) {
    const pose = sword ? opponentPose(t,figure) : fighterPose(figure,t), a = pose.aim*Math.PI/180;
    const body = torsoAt(sword ? ff : f,pose);
    const s = sword ? body.nearShoulder : body.farShoulder, d = sword ? pose.near : pose.far;
    const {bx,tx} = roots(t);
    const length = REACH[sword ? foe.look.weapon : figure.look.build === 'compact' && figure.look.weapon === 'dagger' ? 'shortsword' : figure.look.weapon];
    return [(sword ? tx : bx) + (sword ? -1 : 1)*(s[0]+d[0]+length*Math.cos(a)), ground+s[1]+d[1]+length*Math.sin(a)];
  }
  return { cut, grip, crown, helmAt, actors, loose, edge, drop, rival };
}
