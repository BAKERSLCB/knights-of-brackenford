import { el } from '../../../ui/dom';
import { CROPS, FARM, FOOD, STOCK, type Crop, type Produce, type Source, type Stock } from '../../farm';
import {
  cropCost, nameplates, orchardName, firstHelping, helps, inBlossom, millQuote, orderFlour, readyFood, sowCrop, tendYard,
  whyNoOrder, yardCost, type Game,
} from '../../game';
import { toned } from '../parts';
import { card, choose, cut, div, label, paper, press, soft, tag, text, tile, title } from '../stud/parts';
import { available, climate, forecastBar, lineAbout, lot, outlook, saved, sign, value, type Counter } from './book';

const needs: Record<Produce,string> = {
  apples:'In weeks 7–8 set fruit aside for the pigs, dry it for two meals or make a tart for one feast guest.',
  pigs:'Keep apples in week 7 or 8 for pork pies. In week 9 send them to a later knockout joust. The horse on the sign or its foal earns a family share.',
  hay:'A bale saves the cost of next year’s lamb or calf without giving up this year’s food. Or take a horse out for a week of extra rest.',
  sheep:'Keep a lamb for a free yard next year, feed the village or send a knight to the foal for one week.',
  wheat:'For loaves you need a working field, mill and a war letter. A visiting horse dealer will buy wheat.',
  barley:'Needs a sparring ring and a knight still learning. Only lessons earned that week can move.',
  oats:'Groundwork first for a foal. For an adult choose a tournament with a tent.',
  turnips:'Nan must still be helping. The usual pie goes to the most tired knight otherwise.',
  peas:'Needs an open mess hall and a rider just back from a quest.',
  ducks:'Egg pie gives one seated guest +1 at this year’s feast. The spread still costs crowns.',
  cattle:'Choose the safe reply to a search letter to send cheese. Only a successful search pays extra.',
  hens:'Set an egg pie before a seated guest for +1. You can wait until later in the year to serve it.',
  bees:'A feast guest gets +1 with a honey cake. You can keep a colony for next year instead.',
};
const keeper = (g: Game,k: Stock) => g.farm.replacement===k?'Raised here last year' :
  (k==='ducks' && helps(g,'tull'))?'Bet Tull lends a hand':(k==='bees' && helps(g,'crabb'))?'Widow Crabb lends a hand':(k==='sheep' && helps(g,'sallow'))?'The Sallows lend a hand':'Village keeper';

export function market(c: Counter,where: Source) {
  const g=c.desk.game(), field=where==='strip', other=field?'yard':'strip';
  const gift=field && firstHelping(g), b=g.farm[where], open=gift || inBlossom(g);
  const pick=b?.kind ?? (field?c.crop:c.animal), f=FOOD[pick];
  const apples=pick==='apples', tree=g.farm.orchard;
  const planting=apples && (!tree||tree.planted===g.house.season);
  const names=apples&&!tree?nameplates(g):[];
  const chosen=c.dedicate??(names[names.length-1]?.id??'');
  const dedication=names.find(p=>p.id===chosen);
  const name=tree?orchardName(tree):`${dedication?.name??'Hobb'}’s Orchard`;
  const price=b?.paid ?? (field?cropCost(g,pick as Crop):yardCost(g,pick as Stock));
  const maker=b?.maker ?? (apples?name:gift?'Nan Hobb':field?'Hobb’s Acre':keeper(g,pick as Stock));
  const why=whyNoOrder(g,where,pick), mill=millQuote(g);
  const last=field?g.farm.last?.crop:g.farm.last?.animal;
  const list: readonly Produce[]=gift?['turnips','barley']:field?CROPS:STOCK;
  const before=field?(gift?'Nan’s gift':'One strip'):'One yard';
  const line=field?(gift?'Pick a free batch for the kitchen.':'The village still grows its usual grain.'):'Keep young in week 9 to stock the same yard for free next year.';
  const aside=card(label(before),div('seeds',...list.map(k=>tile(pick===k,()=>{
    if(field) c.crop=k as Crop; else c.animal=k as Stock;
    c.show(where,true);
  },sign(k),div('stack',el('strong',{text:FOOD[k].name}),
    el('small',{text:`${last===k?'Last · ':''}${field?(k==='apples'?(tree?'Free':'Next year'):k==='hay'?'Feed':FARM.rations[k]+' meal'+(FARM.rations[k]===1?'':'s')):value(yardCost(g,k as Stock))}`}))))));
  const notes=planting?'The strip gives no food this season. From next year choose apples for free or let the village have them and sow a different crop.':
    apples?'Pick for free this year. The grove stays even if you use the strip for another crop next year.':f.note;
  const hero=paper(lot(pick,maker,f.name),text(notes));
  if(names.length)hero.append(label('Name on the gate'),choose('Orchard dedication',chosen,
    [{id:'',text:'Hobb’s Orchard'},...names.map(p=>({id:p.id,text:`${p.name} · ${p.cups?'cup winner':'homebred'}`}))],
    id=>{c.dedicate=id;c.show(where);}),
    soft('The horse on the sign or its foal can earn an extra 4 crowns at the pie stall. The name stays if the horse leaves.'));
  hero.append(cut(),label('For winter'),title(planting?'First harvest next year':saved(pick)),
    soft(needs[pick]),...(b?[lineAbout(c,where)]:[]));
  if(apples&&tree?.horse)hero.append(press('See '+tree.name,()=>c.desk.go('stud','line|'+tree.horse)));
  const due=b?.mill ?? FARM[where].first;
  const quote=card(div('row sb-space',label(b?'Ordered':open?'Order':'Next blossom'),tag(value(price))),
    title(planting?(b?'Trees planted':'Next year · W7'):b?.used?'Delivered':gift||readyFood(g,where)?'Ready today':`Week ${due}`),
    ...(b?[soft(`${b.maker} · ${b.paid} crowns paid`)]:[text(line)]),...(!b && why?[toned('mixed',why)]:[]),
    ...(!b?.used?[outlook(g,planting?0:FARM.rations[pick])]:[]),
    press(available(g,other),()=>c.show(other,true)));
  if (b && (field || !b.used || g.farm.retained)) c.foot.append(press(field?'Visit field':'Visit animals',()=>{
    c.desk.home(where);c.desk.say(field?'Tap the painted sign to visit the farm.':'Tap the animals to return to the farm.');
  }));
  if (b) c.foot.append(press('To the kitchen',()=>c.show('kitchen',true),null,true));
  else if (open) {
    const action=gift?'Take':pick==='hay'?'Grow':field?'Sow':'Raise';
    const headline=apples?(planting?'Plant orchard':'Pick apples'):`${action} ${f.name.toLowerCase()}`;
    c.foot.append(press(headline,()=>c.review({
      title:headline,food:pick,terms:planting?
        `The sign will read “${name}”. This takes the strip and keeps its name. No food this year. First pick in week 7 of season ${g.house.season+1}. From then on, choose free apples or another crop each spring.`:`${maker}. ${gift?'Ready now.':`Ready in week ${due}.`} Only one ${where} this year. ${pick==='hay'?'No human food from this meadow. Unused hay goes to the loft in week 8.':`The kitchen stores any unused batch after week ${FARM[where].last}.`}`,
      act:g=>field?sowCrop(g,pick as Crop,apples?dedication?.id:undefined):tendYard(g,pick as Stock),after:gift?'kitchen':!g.farm[other] && inBlossom(g)?other:where,
    }),why,true,value(price)));
  } else c.foot.append(press('Kitchen',()=>c.show('kitchen',true)));
  const commission = () => c.review({
    title:'Commission one sack',food:'wheat',terms:`The mill fills the year’s open strip. Week ${mill.ready} delivery. Make bread, porridge or oatcakes, sell it to the dealer or store the flour.`,
    act:orderFlour,after:'strip',
  });
  const slip=card(label('Field & mill · week 6'),title(mill.active?`Delivery W${mill.ready}`:'The miller’s offer'),
    text(mill.active ? (mill.ready===7?'The two work side by side. The sack arrives a week early.':'A long walk. Put the mill by the field to save a week.'):'Build a mill and a field. Leave the spring strip empty to order one flexible sack in week 6.'),
    soft('Flour, loaves, porridge or oatcakes. Use it once by the end of week 8.'),
    ...(!mill.why?[press('Order flour',commission,null,true,value(FARM.cost))]:[soft(mill.why)]));
  if (!mill.why && field) c.foot.replaceChildren(press('Order flour',commission,null,true,value(FARM.cost)));
  if (b) return [climate(g),div('grid',hero,quote,field?slip:card(label('At the gate'),title('Keep the young'),text(line),soft('A home-raised animal takes the same yard. A new contract is always optional.'))),forecastBar(c)];
  return [div('grid sb-market',aside,hero,field && !open?slip:quote),climate(g),forecastBar(c),...(field && !gift && open?[slip]:[])];
}
