// A note to the keeper sets defaults. Every duty and lesson still needs the player's choice.
import { coverQuote, type Game } from '../../game';
import { whereabouts } from '../../house';
import { SCHOOL, TRACKS, type Aim, type Page } from '../../stud';

/** Like "breed|id", this only places the cursor. Recheck all four suggestions against this house. */
export function beforeBirth(g:Game,about?:string) {
  if(!about?.startsWith('pair?') || g.stud.plan || g.brings.foal || about.length>512)return;
  const query=new URLSearchParams(about.slice(5));
  const dam=query.get('dam'), sire=query.get('sire');
  const rider=g.house.knights.find(k=>k.id===query.get('rider'))?.id;
  const track=TRACKS.find(t=>t===query.get('track'));
  if(!dam||!sire||!rider||!track||coverQuote(g,dam,sire).why)return;
  return {dam,sire,rider,track,aim:{rider,track}};
}

/** What happened after booking takes priority over the initial idea. */
export function yardPreference(g:Game):Partial<Aim> {
  const page=g.brings.foal?.page??g.stud.plan?.foal;
  if(!page?.aim)return {};
  const candidates=[page.foster?.id,page.aim.rider,...g.house.knights.map(k=>k.id)];
  const rider=candidates.find(id=>id&&g.house.knights.some(k=>k.id===id)&&whereabouts(g.house,id).at==='home');
  return {track:page.ground??page.aim.track,...(rider?{rider}:{})};
}

export function firstAim(page:Page) {
  const goal=page.aim;
  if(!goal)return;
  const held=page.cups && page.best?.knight===goal.rider;
  return `Bred for ${goal.name} · ${SCHOOL[goal.track].cue}${held?'. They won their first cup together.':''}`;
}
