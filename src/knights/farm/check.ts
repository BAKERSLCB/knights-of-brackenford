import { FOOD } from './content';
import { FARM } from './tuning';
import { CROPS, STOCK, type Batch, type Produce } from './types';

const record = (v: unknown): v is Record<string,unknown> => !!v && typeof v==='object' && !Array.isArray(v);
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number)>=0;
const name = (v: unknown): v is string => typeof v==='string' && !!v.trim();
const within = (v: unknown, values: readonly string[]) => name(v) && values.includes(v);
const batch = (v: unknown,allowed: readonly Produce[]): v is Batch => record(v) && within(v.kind,allowed) && name(v.maker) &&
  count(v.paid) && (v.mill===undefined || (v.kind==='wheat' && (v.mill===7 || v.mill===8))) && v.paid<=FARM.cost && (v.used===undefined || name(v.used));

function validOrchard(v:unknown):boolean {
  if(!record(v)||!count(v.planted)||v.planted<2||((v.name!==undefined||v.horse!==undefined)&&(!name(v.name)||!name(v.horse))))return false;
  const s=v.stall;
  if(s===undefined)return true;
  if(!record(s)||!count(s.season)||s.season<=v.planted||!count(s.week)||s.week<=FARM.yard.last||s.week>12||!name(s.title)||!name(s.event))return false;
  const r=s.receipt;
  if(r===undefined)return true;
  if(!record(r)||!count(r.total)||!count(r.wins)||r.rider!==undefined&&!name(r.rider)||
     r.horse!==undefined&&(!name(r.horse)||!v.horse||!r.rider)||!r.rider&&r.wins)return false;
  const t=FARM.stall;
  return r.total===t.delivery+(r.rider?t.riding:0)+Math.min(t.cap,r.wins)*t.perWin+(r.horse?t.family:0);
}
export function checkFarm(v: unknown): string | null {
  if (!record(v) || !count(v.preserves) || v.preserves>FARM.maxRations) return 'The winter jars are miscounted';
  if ((v.strip!==undefined && !batch(v.strip,CROPS)) || (v.yard!==undefined && !batch(v.yard,STOCK))) return 'Unrecognised farm order';
  if((v.orchard!==undefined&&!validOrchard(v.orchard))||(record(v.strip)&&v.strip.kind==='apples'&&!v.orchard))
    return 'The orchard has lost its name or account';
  if(record(v.orchard)&&record(v.orchard.stall)&&!v.orchard.stall.receipt&&(
     !record(v.strip)||v.strip.kind!=='apples'||!v.strip.used||!record(v.yard)||v.yard.kind!=='pigs'||!v.yard.used||
     v.retained||v.dish||v.preserves))return 'A booked stall needs both batches';
  if(v.fruit!==undefined&&(v.fruit!==true||!record(v.strip)||v.strip.kind!=='apples'||!v.strip.used||
     !record(v.yard)||v.yard.kind!=='pigs'||v.yard.used||v.preserves||v.dish||!record(v.orchard)||
     record(v.orchard.stall)&&!v.orchard.stall.receipt))return 'The pie basket is missing its fruit or pork';
  if (v.last!==undefined && (!record(v.last) || (v.last.crop!==undefined && !within(v.last.crop,CROPS)) ||
    (v.last.animal!==undefined && !within(v.last.animal,STOCK)))) return 'Last year’s farm orders are missing';
  if (v.replacement!==undefined && !within(v.replacement,STOCK)) return 'Unrecognised young stock';
  if(v.hay!==undefined && (!batch(v.strip,CROPS) || v.strip.kind!=='hay' || !v.strip.used ||
      !(v.hay==='ready' || v.hay==='young' && (v.retained==='sheep'||v.retained==='cattle') ||
        record(v.hay) && name(v.hay.horse) && name(v.hay.name)))) return 'The hayloft is missing a bale';
  if (v.retained!==undefined && (!within(v.retained,STOCK) || !batch(v.yard,STOCK) ||
    v.yard.kind!==v.retained || !v.yard.used && v.hay!=='young')) return 'The retained animal is missing';
  if (v.cakes!==undefined || v.foalOats!==undefined) {
    if (!batch(v.strip,CROPS) || (v.strip.kind!=='oats' && !v.strip.mill) || !v.strip.used) return 'Oats have been spent twice';
    if (v.cakes!==undefined && (!record(v.cakes) || !name(v.cakes.horse) || !name(v.cakes.rider) || !name(v.cakes.event) || v.foalOats!==undefined)) return 'Oatcakes have no destination';
    if (v.foalOats!==undefined && !name(v.foalOats)) return 'The foal has no feed';
  }
  if (v.pie!==undefined && (!name(v.pie) || !batch(v.strip,CROPS) || v.strip.kind!=='turnips' || !v.strip.used)) return 'The pie has no recipient';
  if (v.dish!==undefined && (!record(v.dish) || !name(v.dish.name) || (v.dish.guest!==undefined && !name(v.dish.guest)) ||
    !((batch(v.yard,STOCK)&&v.yard.used&&['hens','ducks','bees'].includes(v.yard.kind)&&v.dish.name===FOOD[v.yard.kind].food)||
      (batch(v.strip,CROPS)&&v.strip.used&&v.strip.kind==='apples'&&v.dish.name===FOOD.apples.food)))) return 'Something is wrong with the feast dish';
  return null;
}
