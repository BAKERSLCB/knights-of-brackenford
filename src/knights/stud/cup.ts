// One small film per homebred or schooled champion. It has its own cast, so a change of colours,
// a lapsed contract, a worn shield or a horse leaving the yard cannot rewrite this memory.
import { isBadge,isPattern } from '../../art/knights/arms';
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { BEARDS, EXPRESSIONS, HAIR_COLOURS, HAIR_STYLES, HEADGEAR, IRISES, MARKS, SKINS, TEMPERS } from '../../art/knights/people/face';
import type { Figure } from '../../art/knights/roster';
import { SIDES, type Side } from '../../match/joust/types';
import { COAT_KIND } from '../armoury/tuning';
import { COMPETITION_IDS, type CompetitionId } from '../tourney/content';
import { SCHOOL } from './content';
import { TRACKS, type Track } from './types';
import { isContrast, isLastPass, type LastPass } from '../tourney/lastPass';

export interface Sitter extends Figure { id:string; name:string; house:HouseId }
export interface CupFilm {
  field:CompetitionId;
  label:string;
  side:Side;
  left:Sitter;
  right:Sitter;
  pass:LastPass;
}
export interface LessonFilm extends CupFilm {
  turn:number;
  title:string;
  track:Track;
  plain:LastPass;
}

const obj=(v:unknown):v is Record<string,unknown>=>v!==null && typeof v==='object' && !Array.isArray(v);
const among=(v:unknown,choices:readonly unknown[])=>choices.includes(v);
const maybe=(v:unknown,choices:readonly unknown[])=>v===undefined || among(v,choices);
const metals=['iron','silver','steel'];
function sitter(v:unknown):v is Sitter {
  if(!obj(v)||typeof v.id!=='string'||!v.id||typeof v.name!=='string'||!v.name.trim()||!isHouseId(v.house)||
      !obj(v.mount)||typeof v.mount.coat!=='string'||!Object.prototype.hasOwnProperty.call(COAT_KIND,v.mount.coat)||
      !obj(v.look)||(v.traits!==undefined&&(!Array.isArray(v.traits)||!v.traits.every(t=>typeof t==='string'))))return false;
  const k=v.look,f=k.face;
  if(f!==undefined && !(obj(f)&&among(f.skin,SKINS)&&among(f.hair,HAIR_STYLES)&&among(f.hairColour,HAIR_COLOURS)&&
    among(f.beard,BEARDS)&&among(f.expression,EXPRESSIONS)&&among(f.iris,IRISES)&&among(f.mark,MARKS)&&among(f.headgear,HEADGEAR)&&
    (f.hatHouse===undefined||isHouseId(f.hatHouse))&&maybe(f.hatMetal,metals)&&maybe(f.temper,TEMPERS)))return false;
  return among(k.build,['heavy','balanced','nimble','compact']) && among(k.metal,metals) && isBadge(k.emblem) &&
    (k.pattern===undefined||isPattern(k.pattern)) && among(k.head,['bascinet','hood','cap','winged','greatHelm','horned','tonsure','crowned']) &&
    among(k.weapon,['broadsword','longsword','shortsword','dagger','axe','mace','spear','net']) &&
    maybe(k.shield,['tower','kite','heater','round','buckler']) && maybe(k.armour,['light','mail','plate']) &&
    maybe(k.lance,['long','oak','hollow']) && maybe(k.saddle,['high','straps']) && among(k.raises,['weapon','banner']) &&
    (k.made===undefined || (obj(k.made)&&Object.values(k.made).every(n=>n===1||n===2)));
}
export function isFilm(v:unknown):v is CupFilm {
  return obj(v)&&typeof v.label==='string'&&among(v.field,COMPETITION_IDS)&&among(v.side,SIDES)&&
      isLastPass(v.pass)&&sitter(v.left)&&sitter(v.right)&&v.left.id!==v.right.id;
}
export function isLessonFilm(v:unknown):v is LessonFilm {
  if(!obj(v)||!Number.isSafeInteger(v.turn)||(v.turn as number)<1||typeof v.title!=='string'||!v.title.trim()||
      !among(v.track,TRACKS)||!isFilm(v)||!isContrast(v))return false;
  return SCHOOL[v.track as Track].call===v.pass.calls[v.side];
}
