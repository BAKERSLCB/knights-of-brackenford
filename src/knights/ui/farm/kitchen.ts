// Every button quotes a real destination. The only action performed by a glance is reading.
import { isHorse, thingIn } from '../../armoury';
import { FARM, FOOD, type Batch, type FarmAction, type Source } from '../../farm';
import {
  bakeDish, bakePies, holdApples, orchardName, pieFairs, pieNotice, fitPad, hayFor, entryFromYard, firstHelping, homeThisWeek, inBlossom, isOpen, keepFood, keepYoung, mail,
  millQuote, onThisWeek, packOats, packsSpares, pieTargets, readyFood, roadMeal, saveFoalOats, sellFlour,
  serveBarley, servePeas, servePie, youngster, type Game,
} from '../../game';
import { knightIn } from '../../house';
import { textOf } from '../../tourney';
import { card, choose, cut, div, label, paper, press, soft, tag, text, title } from '../stud/parts';
import { available, forecastBar, lineAbout, lot, meals, outlook, saved, type Counter, type Ticket } from './book';

type Dish = (g: Game,rider: string) => FarmAction<Game>;
function job(c: Counter,t: Ticket,why: string | null=null) {
  return press(t.title,()=>c.review(t),why);
}
function loft(c:Counter,alongside=false) {
  const g=c.desk.game(), {hay,retained}=g.farm;
  if(!hay) return [];
  const area=alongside?div('stack',label('One bale · The hayloft')):card(lot('hay','One bale','The hayloft'));
  if(hay==='young') area.append(text(`${retained==='sheep'?'Lamb':'Calf'} fed for next year. Stock the yard for free next blossom.`));
  else if(hay!=='ready') area.append(text(`${hay.name} rested on this hay.`));
  else {
    const young=readyFood(g,'yard')?.kind;
    if(young==='cattle'||young==='sheep') {
      const calf=young==='cattle'?'calf':'lamb';
      area.append(job(c,{title:'Feed the '+calf,food:'hay',terms:`Stock the same yard free next year and keep this year’s harvest. No hay left for the horses.`,act:g=>hayFor(g,'young')}));
    } else area.append(soft(g.house.week<9?'Feed a lamb or calf before using the yard harvest in week 9.':'Only a horse can use the hay now.'));
    const horses=g.armoury.things.filter(isHorse).filter(t=>hayFor(g,t.id).ok);
    const t=horses.find(t=>t.id===c.horse)??horses[0];
    if(t) area.append(choose('Rest on hay',t.id,horses.map(t=>({id:t.id,text:t.horse.name})),id=>{c.horse=id;c.show('kitchen');}),
      job(c,{title:'Rest '+t.horse.name,food:'hay',terms:`${t.horse.name} stays home this week. The bale takes off ${Math.min(t.horse.tired!,FARM.hayRest)} fatigue, plus the normal rest.`,act:g=>hayFor(g,t.id)}));
    else if(!alongside) area.append(soft('No tired horse free at present. Keep the hay until the end of week 12.'));
  }
  return [area];
}

function portion(c: Counter,b: Batch,where: Source) {
  const g=c.desk.game(), kind=b.kind, f=FOOD[kind];
  const dish=card(lot(kind,`${b.maker} · through W${FARM[where].last}`,b.mill?'Miller’s sack':f.food),
    text(b.mill?'One sack. Bake, mill for porridge, pack for the tent, sell or keep it.':
      kind==='apples'?'First, choose who gets the apples. A pie stall at a tournament needs pigs in the yard too.':f.note));
  if(kind==='hay') return [div('grid',dish,card(label('One bale'),title('Feed the animals'),
    text('After mowing, use the loft to rest a horse now or to keep a lamb or calf in week 9. Any uncut hay is mown after week 8.')),
    paper(label('The hayloft'),outlook(g),job(c,{title:'Mow the meadow',food:'hay',terms:'Keep one bale through week 12. Hay feeds animals only.',act:g=>keepFood(g,'strip')}))),forecastBar(c)];
  const hold=paper(label('Leave it for winter'),title(saved(kind)),outlook(g,FARM.rations[kind]),
    soft(`Stored automatically after week ${FARM[where].last}. Either way, one jar feeds one person for one week.`),
    job(c,{title:'Store now',food:kind,terms:`Set aside ${meals(FARM.rations[kind])}. Jars are opened before grain in the snow.`,
      act:g=>keepFood(g,where),after:'winter'}));
  const work=card(label('One batch · pick one'));
  const add=(name: string,terms: string,act: Ticket['act'],target=work)=>{
    const result=act(g);
    target.append(job(c,{title:name,terms,act,food:kind},result.ok?null:result.message));
  };
  const toRider=(name: string,desc: string,act: Dish,ids: string[])=>{
    const candidates=ids.map(id=>({id,text:knightIn(g.house,id)?.name ?? id,trial:act(g,id)}));
    const eligible=candidates.filter(k=>k.trial.ok);
    const who=eligible.find(k=>k.id===c.rider) ?? eligible[0];
    if (!who) {
      const first=candidates[0]?.trial;
      work.append(soft(first && !first.ok?first.message:desc));
      return;
    }
    work.append(choose(name,who.id,eligible,id=>{c.rider=id;c.show('kitchen');}));
    add(`${name} · ${who.text}`,desc,g=>act(g,who.id));
  };
  if(kind==='apples') {
    if(g.farm.yard?.kind==='pigs')work.append(job(c,{
      title:'Save for pork pies',food:'apples',terms:'Keep the whole basket until week 9. Send the pies to one upcoming knockout joust in that week.',
      choice:'The basket can still feed two people. It dries automatically at the end of week 9 if you do not bake.',
      act:holdApples}));
    else work.append(soft('Keeping pigs in the same year opens the pie stall.'));
    add('Bake apple tart','One guest at the feast gets +1. The spread still costs crowns. The tart takes the place of any other special dish.',bakeDish);
  }
  if(kind==='pigs'&&g.farm.fruit){
    const name=orchardName(g.farm.orchard), horse=g.farm.orchard?.name;
    dish.append(label(name),text('One basket and one pig. Choose the day. Only your best seller counts.'));
    for(const o of pieFairs(g)){
      const title=textOf(o).title;
      work.append(job(c,{title:`W${o.week} · ${title}`,food:'pigs',
        terms:`${name} supplies ${title} even if you stay home. Delivery pays 8 crowns. Add 4 for entering and 4 per win, up to three wins.${horse?` Ride ${horse} or a direct offspring for 4 more.`:''} Take the best single rider’s total. Entry is separate.`,
        choice:'Gives up 4 winter meals. No dried fruit, salt pork or piglet for next year.',
        act:day=>bakePies(day,o.id)}));
    }
    hold.append(soft('The apples also dry into two meals if no pies are made.'));
  }
  if (kind==='turnips') toRider('Serve pie','Nan directs her usual pie to the chosen tired knight if still home. Otherwise the weariest gets it.',servePie,pieTargets(g).map(k=>k.id));
  if (kind==='barley' || b.mill) toRider('Serve porridge','The next two lessons this knight earns today go towards Melee, up to the limit. Unused help expires at week’s end.',serveBarley,g.house.knights.map(k=>k.id));
  if (kind==='peas') toRider('Serve pudding',`Recover up to ${FARM.puddingRest} extra fatigue if the returning knight finishes a visit to the mess this week.`,servePeas,homeThisWeek(g).flatMap(n=>n.party.map(k=>k.id)));
  if (kind==='wheat' || kind==='cattle') {
    const letters=mail(g).filter(m=>roadMeal(g,m.trip.offer.id)?.where===where);
    if (!letters.length) {
      const q=millQuote(g);
      work.append(soft(kind==='wheat' && !b.mill && (!q.active || q.ready>g.house.week)?
        (q.active?'Mill ready in week 8.':'Loaves need an open field and mill.'):
        `No ${kind==='wheat'?'war':'search'} letter asking for help today.`));
    }
    for (const {trip} of letters) {
      const id=trip.offer.id, meal=roadMeal(g,id)!;
      work.append(press(`Read ${trip.party[0]?.name ?? 'the party'}’s letter`,()=>c.desk.go('quests','out-'+id),null,true,
        `Safe + ${meal.food} · ${meal.amount} more crowns on success`));
    }
    if (kind==='wheat') add(`Sell · ${FARM.buyer} crowns`,'Sell the entire batch to the horse dealer.',sellFlour);
  }
  if (kind==='oats' || b.mill) {
    const foal=youngster(g);
    if (kind==='oats' && foal) {
      if (!foal.ground) work.append(press('Choose groundwork',()=>c.desk.go('stud','foal')));
      else add(`Keep for ${foal.name}`,'A knight can spend one week giving the first riding lesson in weeks 10–12. It costs no crowns and counts as one of three lessons.',saveFoalOats);
    }
    const routes=onThisWeek(g).filter(packsSpares);
    const horses=g.armoury.things.filter(isHorse).filter(t=>g.house.knights.some(k=>routes.some(o=>entryFromYard(g,t.id,k.id,o.id))));
    const horse=horses.find(t=>t.id===c.horse) ?? horses[0];
    if (horse) {
      const riders=g.house.knights.filter(k=>routes.some(o=>entryFromYard(g,horse.id,k.id,o.id)));
      const k=riders.find(r=>r.id===c.rider) ?? riders[0]!;
      const target=b.mill?dish:work;
      target.append(label('One stop in the tent'),
        choose('Horse to feed',horse.id,horses.map(t=>({id:t.id,text:t.horse.name})),id=>{c.horse=id;c.show('kitchen');}),
        choose('Who rides',k.id,riders.map(k=>({id:k.id,text:k.name})),id=>{c.rider=id;c.show('kitchen');}));
      for (const event of routes.filter(o=>entryFromYard(g,horse.id,k.id,o.id))) {
        add(`Pack · ${textOf(event).title}`,`Only ${k.name} on ${horse.horse.name} this week. Recover one spent spur while doing another job in the tent. No use on a rest or swap. Enter separately.`,
          game=>packOats(game,horse.id,k.id,event.id),target);
      }
    } else work.append(soft('Oatcakes need an eligible pair and a tournament with a tent. Check the week 8 draw.'));
  }
  if (where==='yard') {
    if (kind==='sheep') toRider('Fit wool pad','One knight spends the week with the foal. They start one step closer to trust when it grows up. This uses the yard’s teaching time.',fitPad,g.house.knights.map(k=>k.id));
    if (kind==='hens'||kind==='ducks'||kind==='bees') add('Cook for the feast','Save this for a seated guest. Give them +1 before ringing the bell at this season’s feast. The spread still costs crowns.',bakeDish);
    if (g.farm.hay) {
      const note=dish.lastChild!;
      dish.append(cut(),...loft(c,true),note);
    }
    if (!g.farm.retained) add('Keep the young',`Stock the same yard for free next blossom. You give up this year’s food.`,keepYoung);
  }
  return [div('grid',dish,work,hold),forecastBar(c)];
}

export function kitchen(c: Counter) {
  const g=c.desk.game(), {cakes,dish,foalOats}=g.farm, young=youngster(g);
  const status=div('banner',div('desc',text(`${available(g,'strip')}   ·   ${available(g,'yard')}`)),tag(`${g.farm.preserves} in jars`));
  for(const w of ['strip','yard'] as const) {
    const b=readyFood(g,w);
    if (b) return g.farm.hay?portion(c,b,w):[status,...portion(c,b,w)];
  }
  const spot=paper(label('Ready to serve'),title('The kitchen'));
  const orchard=g.farm.orchard, stall=orchard?.stall;
  if(g.farm.fruit)spot.append(text('Apples held for pork pies. Use in week 9 or they will dry into two meals.'));
  if(stall){
    spot.append(label(`S${stall.season} · W${stall.week} · ${stall.title}`),text(pieNotice(g)!));
    if(!stall.receipt)spot.append(press(stall.week===g.house.week?'Enter the joust':'Calendar',
      ()=>stall.week===g.house.week?c.desk.go('entry',stall.event):c.desk.go('calendar')));
  }
  if (cakes) {
    const horse=thingIn(g.armoury,cakes.horse), k=knightIn(g.house,cakes.rider);
    spot.append(text(`Tent oatcakes · ${k?.name ?? 'rider away'} & ${horse?.horse?.name ?? 'horse away'}`));
    if (entryFromYard(g,cakes.horse,cakes.rider,cakes.event))
      spot.append(press('Entry desk',()=>c.desk.go('entry',[cakes.event,cakes.rider,cakes.horse].join('|')),null,true));
  }
  if (dish) spot.append(text(`${dish.name} · choose a guest at the table`),press('Go to feast',()=>c.desk.go('feast'),isOpen(g,'feast')?null:'Opens week 11',true));
  if (foalOats && young) spot.append(text(`First saddle for ${young.name} in weeks 10–12.`),press('Foaling yard',()=>c.desk.go('stud','foal'),null,true));
  if (!(cakes || dish || foalOats || g.farm.fruit || stall)) spot.append(soft('Ordinary meals carry on. Serve an extra dish from the field in weeks 7–8 or from the yard in week 9.'));
  const ledger=(where:Source) => {
    const b=g.farm[where];
    return card(label(where==='strip'?'Field':'Yard'),
      ...(b?[lot(b.kind,b.maker,FOOD[b.kind].name),lineAbout(c,where)]:[text(where==='strip' && firstHelping(g)?'Nan has a free batch today.':inBlossom(g)?'Taking orders this week.':'No batch on the way.')]),
      cut(),press(where==='strip'?'Visit field':'Visit yard',()=>c.show(where,true)));
  };
  return [status,...loft(c),div('grid',ledger('strip'),ledger('yard'),spot),forecastBar(c)];
}
