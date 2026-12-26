// The very same figures on the horse's card, in the tent and on the day.
import { isHorse, knowsRider, thingIn, type Armoury, type HorseNote } from '../armoury';
import { knightIn } from '../house';
import { filed, fitFor, rideWords, type RideCard, type RiderStats, type Stud } from '../stud';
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

/** afterEvent creates exactly one new outing per ridden horse, including a spare that actually took the field.
 * Compare the outing lists, as two tournaments can run in one week and the gear log itself is short. */
export function collectStarts(g: Game, after: Armoury): Stud {
  let pages = g.stud.pages;
  for (const t of after.things) {
    if (!isHorse(t) || thingIn(g.armoury,t.id)?.outings === t.outings) continue;
    const last = t.outings[t.outings.length - 1], page = papers(g,t.id);
    if (!last || !page) continue;
    const best = !page.best || (last.won && !page.cups) ? { turn: last.turn, title: last.at, rider: last.rider } : page.best;
    pages = filed(pages,{ ...page, best, debut:page.debut ?? page.best?.turn ?? last.turn, starts: page.starts + 1, cups: page.cups + (last.won ? 1 : 0) });
  }
  return pages === g.stud.pages ? g.stud : { ...g.stud, pages };
}
