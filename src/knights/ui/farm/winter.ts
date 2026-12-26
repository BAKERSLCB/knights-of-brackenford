import { el } from '../../../ui/dom';
import { grainPrice, WINTER } from '../../estate';
import { waitingAtCourt, shelterForecast, buyGrain, eatingGrain, foodForecast, harvestSupper, larder, supperTakes, whyNoSupper } from '../../game';
import { toned } from '../parts';
import { cap, card, cut, div, label, paper, press, soft, tag, text, title } from '../stud/parts';
import { plural } from '../words';
import { climate, meals, value, type Counter } from './book';

export function winter(c: Counter) {
  const g=c.desk.game(), l=larder(g), forecasts=foodForecast(g);
  const caller=waitingAtCourt(g).find(v=>v.matter==='askShelter'), risk=caller && shelterForecast(g,caller.who);
  if(risk) c.foot.append(press('At the gate',()=>c.desk.go('court'),null,true,`${risk.extra} more meals`));
  const rows=l.winter?[forecasts[0]!]:forecasts;
  const cards=rows.map(f=>{
    const count=l.needs-f.short;
    const bin=div('stack',el('div',{class:'fm-bin',attrs:{'aria-hidden':'true'}},...Array.from({length:Math.min(42,l.needs)},(_,i)=>
      el('i',{class:i<Math.round(count* Math.min(42,l.needs)/l.needs)?'fm-full':''}))));
    const job=()=>c.review({
      title:`Buy ${plural(f.short,'sack')}`,
      terms:`Cover the ${l.winter?'remaining':f.weather} shortfall for today’s household at ${value(l.price)} per sack. Trade cannot undo a missed meal.`,
      act:g=>buyGrain(g,f.short),after:'winter',
    });
    return (f.weather==='usual' || l.winter?paper:card)(
      label(l.winter?'In the barn':`${cap(f.weather)} · ${f.harvest} coming`),
      title(f.short?`${f.short} short`:f.spare?`${f.spare} spare`:'Exactly enough'),bin,
      ...(f.short?[toned('bad',`First gap in week ${f.hungry}`),
        press('Cover gap',job,f.price>g.house.crowns?'Need '+value(f.price):null,true,value(f.price))]:
        [toned('good','Fed through week 12'),soft('An arrival or a departure changes this count.')]));
  });
  const supp=supperTakes(g), gap=whyNoSupper(g);
  const note=card(label('Through the snow'),text(`${l.mouths} mouths. ${eatingGrain(g)} draw on stores every week. The cook opens jars first, then uses the grain.`),
    soft(`Sacks cost ${grainPrice(8)} crowns through W8, ${grainPrice(9)} in W9–10, then ${grainPrice(11)}. The main harvest comes in after W9. Unserved batches join the count when stored.`),
    ...(g.estate.short===g.house.season?[toned('bad','A meal was missed this winter. Future meals still count.')]:[]));
  const supper=paper(label('Harvest supper'),title(plural(supp,'sack')),
    text('Eat together once. Only grain beyond winter’s need can go on the table.'),cut(),
    press('Hold supper',()=>c.review({title:'Hold harvest supper',terms:`Share ${plural(supp,'sack')} of spare grain with the village. Your formal feast is a separate occasion.`,act:harvestSupper}),gap));
  if(risk) note.append(cut(),label('Asking for shelter'),
    text(`${risk.mouths} people. With them, ${risk.short?`the house needs ${risk.short} more sacks. ${risk.price} crowns today.`:'the grain will last.'}`));
  return [...(l.winter?[]:[climate(g)]),div('banner',div('desc',text(`${l.store} grain + ${g.farm.preserves} in jars · ${meals(l.needs)} needed`)),tag(`Today ${l.price} crowns a sack`)),
    ...(l.winter?[div('grid',cards[0]!,note,supper),climate(g)]:[div('grid',...cards),div('grid sb-half',note,supper)]),
    soft(`Winter means weeks ${WINTER.weeks.join(', ')}. The forecast holds your land and people steady. Changes come through as soon as you make them.`)];
}
