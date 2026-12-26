// The same real knight and horse on the practice rail and at the entry desk. No cost until a player enters or schools.
import type { Figure } from '../../art/knights';
import type { JoustSetup } from '../../match/joust';
import { isHorse, kitOf, knowsRider, thingIn } from '../armoury';
import { knightIn, overallOf, turnOf, whereabouts } from '../house';
import { branch } from '../people/roll';
import { fitFor, TRACKS, type Track } from '../stud';
import { asJouster, type Offer } from '../tourney';
import { inTheirGear, wantsGear, type Asked } from './armoury';
import { onThisWeek, whyNotEnter } from './competitions';
import { asSeen } from './hats';
import { putOn } from './ready';
import { horseFree, papers } from './stud';
import type { Game } from './systems';

export function entryFromYard(g: Game, horse: string, rider: string, event?: string): { offer: Offer; asked: Asked; rider: string } | null {
  const t = thingIn(g.armoury,horse), k = knightIn(g.house,rider);
  if (!k || !isHorse(t) || horseFree(g,t) || g.competitions.running) return null;
  const offer = onThisWeek(g).find(o => (!event || event===o.id) && wantsGear(o) && !whyNotEnter(g,o,[rider]));
  if (!offer) return null;
  const asked = putOn(g,offer,[rider],{},rider,'horse',{ slot:'horse',id:horse });
  return { offer,asked,rider };
}

export interface Trial extends JoustSetup { figures: { left: Figure; right: Figure } }
/** A friendly demonstration, even of an untaught lesson. The draw stays fixed this week across horses and calls. */
export function practiceRide(g: Game, horse: string, rider: string, track: Track): Trial | null {
  const t = thingIn(g.armoury,horse), k = knightIn(g.house,rider), page = papers(g,horse);
  if (!k || !isHorse(t) || !page || !TRACKS.includes(track) || horseFree(g,t) || whereabouts(g.house,rider).at !== 'home') return null;
  const level = overallOf(k), field = g.houses.houses.flatMap(h=>h.riders);
  const guest = field.sort((a,b)=>Math.abs(a.overall-level)-Math.abs(b.overall-level))[0];
  if (!guest) return null;
  const seed = branch(g.house.seed,'practice rail ' + turnOf(g.house)).int(1,1000000);
  const kit = kitOf(g.armoury,{ horse },rider), edge = fitFor(page,track,k.stats,knowsRider(t,rider)).edge;
  const trained = [{ horse,name:page.name,track,edge }];
  const left = asJouster({ ...k,house:g.house.colours,kit,trained });
  const otherKit = kitOf(g.armoury);
  const right = asJouster({ ...guest,kit:otherKit });
  const figures = { left:inTheirGear(g,asSeen(g,k),k.id,kit,true),right:inTheirGear(g,asSeen(g,guest),guest.id,otherKit,false) };
  return { seed,left,right,figures };
}
