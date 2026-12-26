// A rival can buy the village's first lesson only after seeing a trained mount in the lists.
// Once the fields are known, the rider and horse must have been free all week. No peeking at an entry.
import { horseLegs, isHorse, knowsRider, thingIn, whyNotUse } from '../armoury';
import { WAGES } from '../house/tuning';
import { fitFor, founder, isCard, isPage, STUD, TRACKS, type Page } from '../stud';
import { lesson } from '../stud/lesson';
import type { RivalHouse } from '../tourney/field';
import type { Entrant } from '../tourney/types';
import { HOUSES_TUNING as T } from './tuning';
import type { Books, HouseGear, YardSchool } from './types';

export function validSchool(o:unknown):o is YardSchool {
  const s=o as Partial<YardSchool>|null;
  return !!s?.seen && Number.isSafeInteger(s.seen.turn) && s.seen.turn>0 && !!s.seen.name && typeof s.seen.name==='string' &&
    TRACKS.includes(s.seen.track) && (s.paid===undefined||Number.isSafeInteger(s.paid)&&s.paid>0) &&
    Array.isArray(s.pupils) && s.pupils.every(p=>isPage(p) && p.focus && p.lessons.length===1 && !p.parents) &&
    new Set(s.pupils.map(p=>p.id)).size===s.pupils.length;
}

export function seeSchool(gear:HouseGear, riders:readonly Pick<Entrant,'kit'|'trained'>[], turn:number):HouseGear {
  for(const r of riders) {
    const horse=r.kit?.horse?.id;
    const card=horse && r.trained?.find(c=>isCard(c) && c.horse===horse);
    if(card) return {...gear,school:{pupils:[],...gear.school,seen:{turn,name:card.name,track:card.track}}};
  }
  return gear;
}

/** The ordinary school. No home stables discount, no mastery and no bonus for being a rival. */
export function schoolRival(books:Books, h:RivalHouse, turn:number, busy:ReadonlySet<string>):Books {
  const {gear,purse,plan}=books, {school,armoury}=gear;
  if(!school || school.seen.turn>=turn || (school.paid??0)>=school.seen.turn || turn-school.seen.turn>T.gear.forgets) return books;
  const bill=h.riders.reduce((n,r)=>n+r.wage,0);
  const keep=Math.max(WAGES.leave,bill*T.gear.keeps[plan],(bill-T.purse.income)*T.carries);
  if(purse-STUD.tuition<keep) return books;
  const choices=h.riders.flatMap(k=>{
    const t=thingIn(armoury,k.kit?.horse?.id);
    if(k.trained?.length||busy.has(k.id)||k.legs==='spent'||!isHorse(t)||whyNotUse(t,turn)||horseLegs(t)==='tired'||
      school.pupils.some(p=>p.id===t.id)) return [];
    const p=founder(t.id,t.horse);
    return TRACKS.map(track=>({t,k,p,track,score:fitFor(p,track,k.stats,knowsRider(t,k.id)).edge}));
  });
  const best=choices.sort((a,b)=>b.score-a.score||b.k.overall-a.k.overall)[0];
  if(!best) return books;
  const {k,t,p,track}=best;
  const {schooled,page}=lesson(t,p,k,track,turn);
  const things=armoury.things.map(v=>v===t?schooled:v);
  const pupils:Page[]=[...school.pupils,page];
  return {...books,purse:purse-STUD.tuition,gear:{...gear,armoury:{...armoury,things},school:{...school,pupils,paid:turn}}};
}

/** Once a horse is sold, injured beyond return or out to grass it never wears the house's tack again. */
export function currentPupils(gear:HouseGear):HouseGear {
  if(!gear.school?.pupils.length) return gear;
  const pupils=gear.school.pupils.filter(p=>isHorse(thingIn(gear.armoury,p.id)));
  return pupils.length===gear.school.pupils.length?gear:{...gear,school:{...gear.school,pupils}};
}
