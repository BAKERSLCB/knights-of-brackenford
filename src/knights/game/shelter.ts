// The kitchen can answer 'what if we took them in?' without answering the court summons.
import { isFamilyId } from '../families';
import { waitingAtCourt } from './court';
import { larder } from './estate';
import { takeOnFamily } from './families';
import { foodForecast } from './farm';
import type { Game } from './systems';

export function shelterForecast(g:Game,who:string) {
  if(!isFamilyId(who) || g.estate.harvest?.season!==g.house.season ||
    !waitingAtCourt(g).some(v=>v.who===who && v.matter==='askShelter')) return;
  const before=larder(g), housed=takeOnFamily(g,who), after=larder(housed);
  if(!before.winter || housed===g) return;
  const forecast=foodForecast(housed)[0]!;
  return {mouths:after.mouths-before.mouths,extra:after.needs-before.needs,
    short:forecast.short,price:forecast.price,hungry:forecast.hungry,previous:before.short};
}
