import { castFor as pick, castFromHash as fromHash, type Cast as Fighter } from '../damage/cast';
import { KNIGHTS, type Knight } from '../src/art/knights/roster';

export interface Cast extends Omit<Fighter, 'quote'> {
  rival: Knight;
}

// Share fighter links with the injury viewer. The rival needs a shield for
// both the block and the bash. The challenger parries with their own weapon.
function pair(fighter: Fighter): Cast {
  const rival = fighter.id === 'torra' ? KNIGHTS.hesper : KNIGHTS.torra;
  return { ...fighter, rival };
}

export const castFor = (id: Cast['id'] = 'bram', seed?: number): Cast => pair(pick(id, seed));
export const castFromHash = (hash: string): Cast => pair(fromHash(hash));

export function meleeHash({ id, seed }: Cast): string {
  // Ordinary lab seeds whose opening exchanges feature the chosen knight.
  // The player can still rearrange the team and call the fight differently.
  const slot = id === 'recruit' ? 'pip' : id;
  const rest = ['cael','osric','pip','hesper'].filter(k=>k!==slot).slice(0,3);
  const bout = id === 'bram' ? 82 : id === 'torra' ? 132 : id === 'aldous' ? 27 : 84;
  const place = id === 'torra' ? 'sbff' : 'fbbs';
  return '#meleelab?team=' + [slot,...rest].join(',') + '&place=' + place + '&seed=' + bout
    + (seed === undefined ? '' : '&recruit=' + seed);
}
