// The very same figures on the horse's card, in the tent and on the day.
import { isHorse, knowsRider, thingIn, type Armoury, type HorseNote } from '../armoury';
import { knightIn } from '../house';
import { filed, fitFor, rideWords, STUD, type RideCard, type RiderStats, type Run, type Stud } from '../stud';
import { kitOn, type Competition } from '../tourney';
import { papers } from './stud';
import type { Game } from './systems';

export function rideCard(g: Game, horse: string | undefined, rider: { id: string; stats: RiderStats }): RideCard | undefined {
  if (!horse) return;
  const p = g.stud.pages.find(o => o.id === horse), track = p?.focus;
  if (!p || !track) return;
  const t = thingIn(g.armoury,horse);
  if (!isHorse(t)) return;
  const { edge } = fitFor(p,track,rider.stats,knowsRider(t,rider.id));
  return { horse, name: p.name, track, edge };
}
export function schoolNote(g: Game, horse: string | undefined, rider: string): HorseNote[] {
  const k = knightIn(g.house,rider), card = k && rideCard(g,horse,k);
  return card ? [{ tone: 'good', text: rideWords(card) }] : [];
}

/** Use rider ids and the kit in each finished bout. Names are only for the written account. */
function recordFor(g:Game,c:Competition,horse:string,turn:number,title:string,cup:boolean):Run|undefined {
  for(const knight of c.mine) {
    const rider=c.entrants.find(r=>r.id===knight);
    if(!rider || (rider.kit?.horse?.id!==horse && rider.spare?.piece.id!==horse)) continue;
    const rode=c.bouts.flatMap((b,i)=>b.toll?.[knight]?[{b,id:kitOn(c,knight,i)?.horse?.id}]:[]);
    const bouts:Run['bouts'][number][]=[];
    let from:string|undefined,to:string|undefined;
    for(const [i,{b,id}] of rode.entries()) {
      if(id!==horse) continue;
      const left=b.left===knight, foe=c.entrants.find(r=>r.id===(left?b.right:b.left));
      if(!foe) continue;
      const before=rode[i-1]?.id,after=rode[i+1]?.id;
      if(before && before!==horse) from=papers(g,before)?.name;
      if(after && after!==horse) to=papers(g,after)?.name;
      const lesson=b.lastPass?.lessons?.[left?'left':'right'];
      bouts.push({...(lesson?{lesson}:{}),label:b.label,foe:foe.name,won:b.winner===knight,us:left?b.score.left:b.score.right,them:left?b.score.right:b.score.left,
        ...(b.fallen?{fallen:b.fallen===knight?'us':'them'}:{}),...(b.fed===knight?{fed:true}:{})});
    }
    const track=rider.trained?.find(s=>s.horse===horse)?.track;
    if(bouts.length) return {knight,rider:rider.name,turn,title,cup,bouts,...(from?{from}:{}),...(to?{to}:{}),...(track?{track}:{})};
  }
  return;
}

/** afterEvent creates exactly one new outing per ridden horse, including a spare that actually took the field.
 * Compare the outing lists, as two tournaments can run in one week and the gear log itself is short. */
export function collectStarts(g: Game, after: Armoury,c:Competition): Stud {
  let pages = g.stud.pages;
  for (const t of after.things) {
    if (!isHorse(t) || thingIn(g.armoury,t.id)?.outings === t.outings) continue;
    const last = t.outings[t.outings.length - 1], page = papers(g,t.id);
    if (!last || !page) continue;
    const run=recordFor(g,c,t.id,last.turn,last.at,last.won);
    const history=run?{runs:[...(page.runs??[]),run].slice(-STUD.remember)}:{};
    const best = !page.best || (last.won && !page.cups) ?
      { turn: last.turn, title: last.at, rider: last.rider,...(run?{knight:run.knight}:{}) } : page.best;
    pages = filed(pages,{ ...page, ...history, best, debut:page.debut ?? page.best?.turn ?? last.turn, starts: page.starts + 1, cups: page.cups + (last.won ? 1 : 0) });
  }
  return pages === g.stud.pages ? g.stud : { ...g.stud, pages };
}
