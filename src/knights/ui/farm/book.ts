import { marketArt } from '../../../art/knights/village/produce';
import { el } from '../../../ui/dom';
import { FARM, FOOD, type Crop, type FarmAction, type Produce, type Source, type Stock } from '../../farm';
import { firstHelping, foodForecast, inBlossom, larder, readyFood, type Desk, type Game } from '../../game';
import { toCanvas } from '../../joust/canvas';
import { toned } from '../parts';
import { cap, div, label, press, soft, text, title } from '../stud/parts';
import { plural } from '../words';

export const PAGES = [
  { id:'strip', label:'Field' }, { id:'yard', label:'Yard' },
  { id:'kitchen', label:'Kitchen' }, { id:'winter', label:'Winter' },
] as const;
export type Leaf = typeof PAGES[number]['id'];
export interface Ticket {
  title: string;
  terms: string;
  choice?:string;
  act(g: Game): FarmAction<Game>;
  after?: Leaf;
  food?: Produce;
}
export interface Counter {
  desk: Desk<Game>;
  foot: HTMLElement;
  leaf: Leaf;
  crop: Crop;
  animal: Stock;
  rider: string;
  horse: string;
  dedicate?: string;
  show(leaf: Leaf,top?: boolean): void;
  review(ticket: Ticket): void;
}
export const meals = (n: number) => plural(n,'meal');
export const saved = (kind: Produce) => kind==='hay' ? 'Livestock only' : `${FOOD[kind].stored} · ${meals(FARM.rations[kind])}`;
export const value = (n: number) => n ? plural(n,'crown') : 'Free';
export const sign = (kind: Produce) => {
  const art=toCanvas(marketArt(kind));
  art.className='fm-art'; art.setAttribute('aria-hidden','true');
  return art;
};
export function lot(kind: Produce,top: string,heading: string) {
  return el('div',{class:'fm-lot'},sign(kind),div('stack',label(top), title(heading)));
}
export function climate(g: Game) {
  const what=['Blossom','Summer','Harvest','Snow'];
  return div('milestones',...what.map((word,i)=>el('div',{class:'sb-step',attrs:Math.floor((g.house.week-1)/3)===i?{'aria-current':'step'}:{}},
    el('small',{text:`W${1+3*i}–${3+3*i}`}),el('strong',{text:word}))));
}
export function outlook(g: Game,extra=0): HTMLElement {
  const { winter }=larder(g), all=foodForecast(g);
  const cases=winter?all.slice(0,1):all.slice(0,2);
  const report=div('stack',label(extra?'If you store it':'If winter came now'));
  for (const f of cases) {
    const n=f.spare-f.short+extra;
    const name=winter?'Through the snow':cap(f.weather);
    report.append(toned(n<0?'bad':'good',`${name} · ${n<0?`${-n} short`:n===0?'just enough':`${n} spare`}`));
  }
  return report;
}
export function available(g: Game,where: Source) {
  const b=g.farm[where], word=where==='strip'?'Field':'Yard';
  if (!b) return (inBlossom(g) || where==='strip' && firstHelping(g)) ? word+' open' : word+' · no order';
  if(b.kind==='apples'&&g.farm.orchard?.planted===g.house.season)return 'Orchard · planted';
  return `${FOOD[b.kind].name} · ${b.used?'sent':readyFood(g,where)?'ready':`week ${b.mill ?? FARM[where].first}`}`;
}
export function forecastBar(c: Counter) {
  const g=c.desk.game(), f=foodForecast(g)[0]!, l=larder(g);
  const caution=f.short>0 ? toned('bad',`${l.winter?'Snow':'Wet harvest'} · ${f.short} short in all · first gap W${f.hungry}`)
    : toned('good',f.spare ? `${f.spare} spare even ${l.winter?'now':'if wet'}`:'Just enough through the snow');
  return div('banner',div('desc',caution,soft(`${l.store} grain · ${g.farm.preserves} in jars · ${l.needs} winter meals needed`)),
    press('See winter',()=>c.show('winter',true)));
}
export function lineAbout(c: Counter,where: Source) {
  const g=c.desk.game(), b=g.farm[where];
  if (!b) return text('No order this year.');
  return b.used ? text(b.used) : readyFood(g,where)
    ? press(`Use ${FOOD[b.kind].name.toLowerCase()}`,()=>c.show('kitchen',true),null,true)
    : b.kind==='hay' ? soft('Mow in week 7 or 8. Any uncut hay goes to the loft at the end of week 8.') : soft(`Ready week ${b.mill ?? FARM[where].first}. If left alone, the kitchen stores ${meals(FARM.rations[b.kind])} at the end of week ${FARM[where].last}.`);
}
