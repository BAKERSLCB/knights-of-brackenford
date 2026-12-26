// src/knights/game/rivalGear.ts — the seven rival houses' things in the house game: what they ride in this week, what an event does to
// it, and what has changed since you last looked. The rules are in src/knights/houses/gear.ts, and their week in game/houses.ts.
import type { HouseId } from '../../art/knights';
import { EMPTY, type Armoury, type HorseNews } from '../armoury';
import { turnOf } from '../house';
import { gearAfter, kitsNow, watched, type Books, type Got } from '../houses';
import { schoolRival, seeSchool } from '../houses/school';
import { fitFor } from '../stud';
import { kitOn, numbersOf, type Competition, type RivalHouse } from '../tourney';
import { trialHorse, underNewColours } from './buyers';
import { rivalHorsesDied } from './horses';
import { houseOfRider } from './houses';
import type { Game } from './systems';

/** What the rivals ride with this week, out of what each house owns. */
export const rivalsGeared = (game: Pick<Game, 'house' | 'houses'> & Partial<Pick<Game,'stud'>>, houses: readonly RivalHouse[]): RivalHouse[] => houses.map((h) => {
  const gear=game.houses.books[h.house]!.gear, turn=turnOf(game.house);
  const sales=game.stud?.pages.filter(p=>p.sale?.house===h.house) ?? [];
  const armoury=trialHorse(gear.armoury,sales,turn,h.riders), kits=kitsNow({...gear,armoury}, h.riders, turn);
  return { ...h, riders: h.riders.map(({trained:_,...r})=>{
    const kit=kits[r.id]!, horse=kit.horse?.id;
    const p=horse && (sales.find(x=>x.sale?.horse===horse) ?? gear.school?.pupils.find(x=>x.id===horse));
    if(!p || !p.focus) return {...r,kit};
    const {edge}=fitFor(p,p.focus,r.stats,!!kit.horse?.known);
    return {...r,kit,trained:[{horse:horse!,name:p.name,track:p.focus,edge}]};
  }) };
});

/** Everything the house this rival rides for owns. Nothing, for somebody passing through. */
export const theirThings = (game: Pick<Game, 'houses'>, riderId: string): Armoury => { const house = houseOfRider(game, riderId); return house ? game.houses.books[house]!.gear.armoury : EMPTY; };

/** An event is over, yours or one ridden without you: every house with somebody in it sees to what broke, pays for its lances, and remembers what your riders brought. */
export function afterThem(game: Game, c: Competition): Game {
  if ((numbersOf(c.offer).sport ?? 'joust') !== 'joust') return game;
  const turn = turnOf(game.house), there = new Map<HouseId, string[]>(), died: HorseNews[] = [], yours = c.entrants.filter((e) => c.mine.includes(e.id));
  for (const { id } of c.entrants) { const house = c.mine.includes(id) ? null : houseOfRider(game, id); if (house) there.set(house, [...(there.get(house) ?? []), id]); }
  if (!there.size) return game;
  const books: Partial<Record<HouseId, Books>> = { ...game.houses.books };
  const shown=yours.flatMap(r=>r.trained?.length?c.bouts.flatMap((b,i)=>{
    if(b.left!==r.id && b.right!==r.id) return [];
    const kit=kitOn(c,r.id,i);
    return kit?[{...r,kit}]:[];
  }):[]);
  for (const [house, ids] of there) {
    const b=books[house]!, observed=seeSchool(watched(b.gear,yours,turn),shown,turn);
    const {gear,crowns,news}=gearAfter(observed,c,ids,turn);
    books[house]={...b,purse:Math.max(0,b.purse-crowns),gear};
    died.push(...news);
  }
  return rivalHorsesDied(underNewColours({ ...game, houses: { ...game.houses, books } },c), c, died);
}

/** What this rider's house has bought or had made better since that turn, the latest last. Nobody would tell you which of them it is for. */
export const gotSince = (game: Pick<Game, 'houses'>, riderId: string, turn: number): readonly Got[] => { const house = houseOfRider(game, riderId); return house ? game.houses.books[house]!.gear.got.filter((g) => g.turn >= turn) : []; };

/** Settle only after every field is known, including the other county. */
export function theirLessons(game:Game,rivals:readonly RivalHouse[],events:readonly Competition[]):Game {
  if (!rivals.some(h=>game.houses.books[h.house]?.gear.school)) return game;
  const turn=turnOf(game.house), busy=new Set(events.flatMap(c=>c.entrants.map(r=>r.id)));
  const books={...game.houses.books};
  let changed=false;
  for(const h of rivals) {
    const old=books[h.house]!, next=schoolRival(old,h,turn,busy);
    if(next===old) continue;
    books[h.house]=next;
    changed=true;
  }
  return changed?{...game,houses:{...game.houses,books}}:game;
}
