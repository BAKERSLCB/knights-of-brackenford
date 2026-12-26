import type { BuildingId } from '../../art/knights';
import type { FamilyId } from '../families';
import type { Trade } from './types';
export const WORKSHOP={
  tack:{name:'Fitted tack',input:'Leather and brass fittings',from:'stables',to:'tiltyard',keeper:'harrow',staff:'Stable hands',
    training:'Schooling reins',quest:'Pack saddle',event:'Quick-release girth'},
  iron:{name:'Tempered iron',input:'Iron strip and charcoal',from:'smithy',to:'armoury',keeper:'pike',staff:'Village smith',
    training:'Training weights',quest:'Ram shoes',event:'Shield splint'},
  ash:{name:'Straight shafts',input:'Ash and goose feathers',from:'fletcher',to:'archeryButts',keeper:'dunnock',staff:'Village fletcher',
    training:'Practice sheaf',quest:'Whistling arrows',event:'Heavy arrow'},
} as const satisfies Record<Trade,{name:string;input:string;from:BuildingId;to:BuildingId;keeper:FamilyId;staff:string;training:string;quest:string;event:string}>;
