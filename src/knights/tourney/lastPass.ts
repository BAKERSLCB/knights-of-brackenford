// Keep only the finished pass and, when a lesson changed a strike, that single comparison.
// All the normal state still belongs to the live contest. A film cannot advance it.
import {
  CALLS, callEdge, fullCallOf, isSplit, other, OUTCOMES, ridePass, SIDES, startJoust,
  type JoustMatch, type Outcome, type PassResult, type Side,
} from '../../match/joust';

export interface LessonReport { used:number; applied:number; changed:readonly number[] }
type Both<T> = Readonly<Record<Side,T>>;
export interface LastPass extends Pick<PassResult,'number'|'calls'|'fallen'|'score'|'outcome'|'edge'> {
  seed:number;
  speed:Both<number>;
  strikes:Both<{outcome:Outcome}>;
  winner:Side|null;
  bare?:readonly Side[];
  lessons?:Readonly<Partial<Both<LessonReport>>>;
}
export interface Contrast { pass:LastPass; plain:LastPass }
export type Comparisons = Readonly<Partial<Both<Contrast>>>;

function picture(m:JoustMatch):LastPass {
  const pass=m.passes[m.passes.length-1]!;
  const {number,calls,fallen,outcome,edge,score}=pass;
  const bare=SIDES.filter(side=>{
    const wasCracked=pass.strikes[other(side)].outcome==='crack';
    return m.riders[side].kit && isSplit({...m.condition[side],cracks:m.condition[side].cracks-Number(wasCracked)});
  });
  return {number,calls,fallen,outcome,edge,score,winner:m.verdict?.winner??null,seed:m.seed,
    speed:{left:m.riders.left.stats.speed,right:m.riders.right.stats.speed},
    strikes:{left:{outcome:pass.strikes.left.outcome},right:{outcome:pass.strikes.right.outcome}},
    ...(bare.length?{bare}:{})};
}

/** Replay the prefix with both riders' original calls and moves. Remove one effect on this pass
 * alone. If a saddle, another trait or a double fall cancelled the difference, show no comparison. */
function contrast(m:JoustMatch,side:Side,id:string,no:number):Contrast|undefined {
  let before=startJoust({seed:m.seed,...m.riders});
  for(const p of m.passes){
    const both={left:fullCallOf(p,'left'),right:fullCallOf(p,'right')};
    const after=ridePass(before,both);
    if(p.number===no) {
      const k=before.riders[side];
      const without={...k,effects:k.effects?.filter(e=>e.id!==id)};
      const untrained=ridePass({...before,riders:{...before.riders,[side]:without}},both);
      const actual=after.passes[no-1]!, plain=untrained.passes[no-1]!;
      if(!SIDES.every(s=>actual.calls[s]===p.calls[s] && plain.calls[s]===p.calls[s] &&
          actual.strikes[s].outcome===p.strikes[s].outcome && actual.score[s]===p.score[s] &&
          plain.strikes[s].roll===p.strikes[s].roll))return;
      if(!SIDES.some(s=>plain.strikes[s].outcome!==p.strikes[s].outcome))return;
      return {pass:picture(after),plain:picture(untrained)};
    }
    before=after;
  }
  return;
}

export function recordPass(m:JoustMatch,mine:readonly string[]):{lastPass:LastPass; comparisons?:Comparisons} {
  const lessons:Partial<Record<Side,LessonReport>>={}, comparisons:Partial<Record<Side,Contrast>>={};
  for(const side of SIDES) {
    if(!mine.includes(m.riders[side].id))continue;
    const effect=m.riders[side].effects?.find(e=>e.id.startsWith('school-'));
    if(!effect)continue;
    const used=m.passes.filter(p=>effect.when?.calls?.includes(p.calls[side]));
    const applied=used.filter(p=>{
      const edge=callEdge(p.calls[side],p.calls[other(side)]);
      return edge!==0 && effect.rules.some(r=>r.kind==='edge' && (edge>0?r.won:r.lost)!==undefined);
    });
    const changed:number[]=[];
    for(const p of applied) {
      if(!p.fired.some(f=>f.side===side&&f.id===effect.id))continue;
      const sample=contrast(m,side,effect.id,p.number);
      if(sample){changed.push(p.number);comparisons[side]=sample;}
    }
    lessons[side]={used:used.length,applied:applied.length,changed};
  }
  const lastPass=picture(m);
  if(lessons.left||lessons.right)lastPass.lessons=lessons;
  return {lastPass,...(comparisons.left||comparisons.right?{comparisons}:{})};
}

const object=(v:unknown):v is Record<string,unknown>=>v!==null && typeof v==='object' && !Array.isArray(v);
const count=(n:unknown):n is number=>Number.isSafeInteger(n) && (n as number)>=0;
const one=(v:unknown,choices:readonly unknown[])=>choices.includes(v);
export function isLessonReport(v:unknown,through=Number.MAX_SAFE_INTEGER):v is LessonReport {
  return object(v)&&count(v.used)&&v.used<=through&&count(v.applied)&&v.applied<=v.used&&
    Array.isArray(v.changed)&&v.changed.length<=v.applied&&v.changed.every((n,i,a)=>count(n)&&n>0&&n<=through&&(!i||n>a[i-1]));
}
export function isLastPass(v:unknown):v is LastPass {
  if(!object(v)||!count(v.number)||!v.number||!count(v.seed)||!one(v.outcome,OUTCOMES)||
      (v.winner!==null&&!one(v.winner,SIDES))||(v.edge!==null&&!one(v.edge,SIDES))||
      (v.fallen!==null&&(!one(v.fallen,SIDES)||v.winner!==other(v.fallen as Side))))return false;
  const {number,calls,speed,strikes,bare,lessons,score}=v;
  if(!object(calls)||!object(speed)||!object(strikes)||!object(score))return false;
  if(bare!==undefined&&(!Array.isArray(bare)||!bare.every(s=>one(s,SIDES))))return false;
  if(lessons!==undefined&&!object(lessons))return false;
  return SIDES.every(s=>{
    const strike=strikes[s];
    return one(calls[s],CALLS)&&Number.isFinite(speed[s])&&count(score[s])&&object(strike)&&one(strike.outcome,OUTCOMES)&&
      ((strike.outcome==='unhorse')===(v.fallen===other(s)))&&
      (lessons?.[s]===undefined||isLessonReport(lessons[s],number));
  });
}
export function isContrast(v:unknown):v is Contrast {
  if(!object(v))return false;
  const a=v.pass,b=v.plain;
  return isLastPass(a)&&isLastPass(b)&&a.number===b.number&&a.seed===b.seed&&
    SIDES.every(s=>a.calls[s]===b.calls[s]&&a.speed[s]===b.speed[s]) &&
    SIDES.some(s=>a.strikes[s].outcome!==b.strikes[s].outcome);
}
export const isComparisons=(v:unknown)=>object(v)&&SIDES.every(s=>v[s]===undefined || isContrast(v[s]));
