// Standalone review only. No shortcuts are imported by the shipping game.
import { isHorse } from '../../../knights/armoury';
import * as G from '../../../knights/game';
import { FARM } from '../../../knights/farm';
import { buildAt, SEASON, turnOf } from '../../../knights/house';
import { SCHOOL } from '../../../knights/stud';
import { neighbours } from '../../../knights/village';

export const STORIES=[
  {id:'tour',title:'Raise a champion',tip:'Choose a pair, name the foal and ride together. Follow your own family into the next generation.'},
  {id:'lists',title:'Quarter-Day',tip:'Take Torra and Bucket to the rail. Spend the oats in the tent or keep a winter meal.'},
  {id:'ford',title:'The Goose War',tip:'Cael needs bread at the ford. The mill has one sack. The horse dealer has nine crowns.'},
  {id:'pantry',title:'Nan’s kitchen',tip:'Choose a free first batch. See what a wet harvest would mean. Stock a yard next spring.'},
  {id:'lines',title:'Three generations',tip:'Bucket won here with Torra. Can the next generation carry the colours to another cup?'},
  {id:'career',title:'A new house',tip:'Start in week one with the ordinary purse, contracts and village. Choose your own pace.'},
  {id:'tack',title:'The saddler',tip:'Fit reins, send a pack saddle or swap saddles in a joust.'},
  {id:'iron',title:'Under siege',tip:'Commission iron for training, a siege letter or a cracked shield.'},
  {id:'ash',title:'One heavy arrow',tip:'Order ash shafts. Take an apprentice, post a lookout or shoot at the parrot.'},
  {id:'regret',title:'Old Regret',tip:'Gosbert knocked Cael out of Quarter-Day. His mare is still in the yard. Pair her with a horse of your own.'},
  {id:'lamb',title:'The first fleece',tip:'One bale and a lamb. Keep next year’s flock and fit the foal with a wool pad, or feed the village.'},
  {id:'snow',title:'Five more bowls',tip:'Cael needs cheese. A calf needs feeding. The Coles are on the road and snow is coming.'},
  {id:'race',title:'One place left',tip:'Corbert is ninth and exhausted. A goose, a cup or a week’s rest? See who gets the last invitation to the Grand Tourney.'},
  {id:'bid',title:'The price of Bucket',tip:'Take 100 crowns from Lastlight Ruby for a champion, or keep your stallion. If he goes, look for him at the Duke’s Garden Party.'},
  {id:'table',title:'The Open Table',tip:'The fair let everyone in free. There is one egg pie left. Can a friendship at supper bring a patron next spring?'},
  {id:'stride',title:'What Pickle learnt',tip:'Watch Torra’s winning ride. Replay one pass with and without Pace, then follow Pickle back to her sire.'},
  {id:'orchard',title:'Bucket’s Orchard',tip:'Plant an apple tree for a horse. Raise his daughter, bake the first pies and take her to the Immovable Cup.'},
] as const;
export type Story=typeof STORIES[number]['id'];
type Game=G.Game;
export const latest=(g:Game)=>[...g.stud.pages].reverse().find(p=>p.born && g.armoury.things.some(t=>t.id===p.id));
export function goTo(start:Game,turn:number):Game {
  if (start.competitions.running || !Number.isSafeInteger(turn) || turn-turnOf(start.house)>24) return start;
  let g=start;
  for(let w=turnOf(start.house);w<turn;w++) g=G.nextWeek(g);
  return g;
}
function muster(g:Game) {
  return {...g,house:{...g.house,knights:g.house.knights.map(k=>({...k,contract:{signed:1,until:1188}}))}};
}
function must(result:{ok:true;game:Game}|{ok:false;message:string}) {
  if(!result.ok) throw Error(result.message);
  return result.game;
}
function lot(g:Game,id:'mill'|'stables'|'sparringRing'|'messHall'|'smithy'|'archeryButts'|'fletcher') {
  const field=g.village.buildings.find(b=>b.id==='field')!;
  for (let y=0;y<g.village.land.h;y++) for(let x=0;x<g.village.land.w;x++){
    if (id==='mill' && !neighbours(field,{id,gx:x,gy:y})) continue;
    const b=buildAt(g,id,x,y);
    if (b.ok) return b.game;
  }
  throw Error('Could not place '+id);
}

// Under siege has an opener where the default kit can pick up a crack and still reach the tent.
export function newStart(id:Story,name='House of the Oak',seed=id==='iron'?29:27,monday?:Game):Game {
  if(id==='race') {
    if(!monday || monday.house.season!==1 || monday.house.week!==11) throw Error('Need the last Monday before the Grand Tourney');
    return {...monday,house:{...monday.house,name}};
  }
  if(id==='stride') {
    let end=goTo(newStart('lines',name,seed),40);
    const event=G.onThisWeek(end).find(o=>o.competition==='quarterday')!;
    end=G.toMine(must(G.enterCompetition(end,event.id,['torra'],{torra:{horse:latest(end)!.id}})));
    const order=['spur','spur','high','brace'] as const;
    let n=0;
    while(!G.isOver(end.competitions.running!)) {
      if(G.tentIn(end)&&!end.competitions.running!.calls.length)end=G.doJob(end,'calm');
      end=G.toMine(G.rideCall(end,order[n++%order.length]!).game);
    }
    return G.finish(end).game;
  }
  const base=G.newGame({seed,name,colours:'lastlight-teal'});
  if(id==='career') return base;
  const at=goTo(muster(base),id==='pantry'?8:10);
  // The shortcuts have a test purse, long contracts and enough renown to see the systems.
  let g:Game={...at,house:{...at.house,crowns:id==='regret'?1790:1550,renown:120,owed:0}};
  if (id==='pantry') return lot(lot(g,'sparringRing'),'messHall');
  if(id==='snow') {
    g=goTo(must(G.tendYard(goTo(lot(lot(g,'sparringRing'),'messHall'),13),'cattle')),20);
    const week=g.quests.week,offer={id:'heir',questId:'heir' as const,since:week,lastWeek:week+3};
    g=G.nextWeek(must(G.sendParty({...g,quests:{...g.quests,offers:[offer]}},offer.id,['cael'])));
    // The Coles come to the gate in this draw, entirely through the regular court system.
    return {...g,house:{...g.house,crowns:120}};
  }
  if(id==='tack' || id==='iron' || id==='ash') {
    g=goTo(g,id==='ash'?19:14);
    if(id==='ash') g=lot(lot(g,'archeryButts'),'fletcher');
    else if(id==='iron') g=lot(g,'smithy');
    else g=must(G.buyThing(lot(g,'stables'),'saddle','high'));
    const week=g.quests.week, questId=id==='ash'?'griffin' as const:id==='iron'?'siege' as const:'heir' as const;
    const offer={id:'errand',questId,since:week,lastWeek:week+4};
    g={...g,quests:{...g.quests,offers:[offer]}};
    return id==='iron'?must(G.sendParty(g,'errand',['aldous','cael'])):g;
  }
  if (id==='ford') {
    g=lot(goTo(g,17),'mill');
    const week=g.quests.week, offer={id:'ford',questId:'geese' as const,since:week,lastWeek:week+3};
    const onRoad=must(G.sendParty({...g,quests:{...g.quests,offers:[offer]}},offer.id,['cael','aldous']));
    return G.nextWeek(must(G.orderFlour(G.nextWeek(onRoad))));
  }
  g=lot(g,'stables');
  if(id==='tour') return g;
  const [sire,dam]=g.armoury.things.filter(isHorse);
  g=goTo(must(G.bookCover(g,dam.id,sire.id)),13);
  if(id==='lamb'){
    const spring=must(G.tendYard(must(G.sowCrop(g,'hay')),'sheep'));
    g=goTo(must(G.handleFoal(goTo(spring,16),'torra')),19);
    return must(G.teachGround(g,'balance'));
  }
  g=goTo(must(G.sowCrop(g,'oats')),16);
  g=goTo(must(G.handleFoal(g,'torra')),19);
  g=goTo(must(G.saveFoalOats(must(G.teachGround(g,'balance')))),22);
  g=goTo(must(G.firstSaddle(g,'torra')),25);
  const grown=latest(g)!;
  if (id==='lines' || id==='orchard') {
    const paired=grown.sex==='stallion'?G.bookCover(g,'visitor-willow',grown.id):G.bookCover(g,grown.id,'visitor-finch');
    if (id==='orchard') return must(paired);
    g=goTo(must(G.sowCrop(must(paired),'oats')),28);
    g=goTo(must(G.handleFoal(g,'torra')),31);
    g=goTo(must(G.saveFoalOats(must(G.teachGround(g,'pace')))),32);
    // Ride the parent's Quarter-Day with the same calls a player can make in the lists.
    const event=G.onThisWeek(g).find(o=>o.competition==='quarterday')!;
    g=G.toMine(must(G.enterCompetition(g,event.id,['torra'],{torra:{horse:grown.id}})));
    while(!G.isOver(g.competitions.running!)) {
      if(G.tentIn(g) && !g.competitions.running!.calls.length) g=G.doJob(g,'calm');
      g=G.toMine(G.rideCall(g,'brace').game);
    }
    g=goTo(G.finish(g).game,34);
    return goTo(must(G.firstSaddle(g,'torra')),37);
  }
  const listed=goTo(must(G.tendYard(must(G.sowCrop(g,'oats')),'ducks')),32);
  if(id==='table') {
    const invite=must(G.sendInvitations(listed,{event:'pies',purse:'handshake',gate:'free',extra:'none'}));
    const held=G.holdTourney(G.nextWeek(invite))!;
    g=G.chooseFood(G.nextWeek(must(G.bakeDish(held.game))),'soup');
    return ['knight:cael','knight:torra','knight:aldous','lord:hedge'].reduce((s,k,i)=>G.seat(s,i,k),g);
  }
  if(id==='bid') {
    const event=G.onThisWeek(listed).find(o=>o.competition==='quarterday')!;
    g=G.toMine(must(G.enterCompetition(listed,event.id,['torra'],{torra:{horse:grown.id}})));
    while(!G.isOver(g.competitions.running!)) {
      if(G.tentIn(g) && !g.competitions.running!.calls.length) g=G.doJob(g,'calm');
      g=G.toMine(G.rideCall(g,'brace').game);
    }
    return G.nextWeek(G.finish(g).game);
  }
  if(id!=='regret') return listed;
  // The mare, the defeat and her continued availability all come from the played season.
  const match=G.onThisWeek(listed).find(e=>e.competition==='quarterday')!;
  return goTo(G.nextWeek(must(G.enterCompetition(listed,match.id,['cael']))),37);
}

export interface Stop {screen:string; about?:string; title:string; text:string; next?:number; step?:string; warning?:string}
export function guide(id:Story,g:Game):Stop {
  const target=station(id,g);
  if (!target.next) return target;
  const stage=G.yardStage(g), f=G.youngster(g);
  const workshop=id==='tack'||id==='iron'||id==='ash';
  const baskets=id==='orchard'&&g.farm.fruit;
  const warning=id==='orchard'&&G.readyFood(g,'strip')?.kind==='apples'?'The apples will dry into two meals. There will be no pork pies.':
    baskets&&G.readyFood(g,'yard')?'The kitchen will store four meals. No pies will go to the tournament.':
    id==='orchard'&&g.house.season===4&&G.inBlossom(g)&&g.farm.strip?.kind==='apples'&&!g.farm.yard?'No pigs in the yard. The apples can still go to supper or into the winter store.':
    id==='orchard'&&target.screen==='entry'?'This will skip the tournament. The stall will earn 8 crowns for delivery.':
    id==='table' && turnOf(g.house)===34 && !G.feastHeld(g)?'The egg pie will go to waste. Skip the feast?':
    id==='bid' && turnOf(g.house)===34 && !g.competitions.ridden.some(o=>o.offer.competition==='garden') && target.screen==='entry'?
    'This will skip the tournament. Enter Aldous to ride against Robin and Bucket first.':
    id==='race' && turnOf(g.house)===11 && !g.competitions.ridden.length?'Everyone will rest. The other houses still ride. Skip both events?':
    id==='lamb' && G.readyFood(g,'yard')?'The flock will supply mutton. There will be no wool pad this year.':
    id==='snow' && turnOf(g.house)===21 && G.readyFood(g,'yard')?'The kitchen will store two winter meals. No cheese for Cael or calf for next year.':
    id==='snow' && g.house.week>=10 && G.larder(g).short>0?
      (g.house.week===10?'Sacks rise from four to six crowns next week. Wait for the party to return?':
      `The household is ${G.larder(g).short} sacks short. The next meal is at risk if you leave it too late.`):
    workshop && target.screen==='workshop' && !g.works.order?'No order placed. Travel without the materials?':
    workshop && G.delivery(g)?'This batch is still on your bench. The village will buy it back if you leave it too long.':
    target.title==='Quarter-Day'?'This will skip the tournament. Choose Entry desk to compete first.':
    target.title==='One sack'?'Cael’s letter will go unanswered. Your unused flour will be stored for winter.':
    stage==='lead' && f && !f.foster?'The keeper will lead the foal. No knight will earn early trust.':
    stage==='ground' && f && !f.ground?'The foal will grow up without a chosen exercise.':
    stage==='ground' && f?.ground && G.readyFood(g,'strip')?.kind==='oats'?'The oats will feed the village. There will be no early saddle lesson.':
    stage==='wean' && g.farm.foalOats?'The oats are ready for a free lesson. Travelling on will miss it.':
    G.firstHelping(g) && !g.farm.strip?'Nan’s free first batch is still waiting.':
    !workshop && G.inBlossom(g) && !g.farm.strip && target.next>turnOf(g.house)-g.house.week+FARM.lastSowing?'You will miss sowing this year. The ordinary harvest continues.':null;
  return warning?{...target,warning}:target;
}

/** A page greeting or the village clock can change the save under a travel button.
 * Only the same decision on the same morning may carry on. Use the live save to do it. */
export function travelTarget(id:Story,seen:Game,live:Game):number|undefined {
  if(live.competitions.running || turnOf(seen.house)!==turnOf(live.house)) return;
  const a=guide(id,seen), b=guide(id,live);
  if(a.next!==b.next || a.warning!==b.warning || a.title!==b.title) return;
  return b.next;
}

function station(id:Story,g:Game):Stop {
  const turn=turnOf(g.house), w=g.house.week, plan=g.stud.plan, f=G.youngster(g), horse=latest(g);
  const page=(title:string,text:string,screen:string,about?:string,next?:number,step?:string):Stop=>
    ({title,text,screen,...(about?{about}:{}),...(next && turn<next?{next}:{}),...(step?{step}:{})});
  if (g.competitions.running) return page('At the lists','Finish the event before travelling on. The star marks a trained call.','contest');
  if(id==='orchard'){
    const tree=g.farm.orchard, sales=tree?.stall, harvest=g.farm.strip?.kind==='apples', pigs=g.farm.yard?.kind==='pigs';
    if(turn<28)return page('A name on the gate',tree?
      `${G.orchardName(tree)} will fruit next year. The foal is due at the end of week 3.`:
      'Choose Apples. Plant an orchard for Bucket. No oats for the first saddle this year.','farm','strip|orchard',28,'First lead');
    if(turn<31)return page('The orchard foal','Lead the foal with Torra. Look in the Field to see the saplings.','stud','foal',31,'Groundwork');
    if(turn<37)return page('A year to grow',f?.ground?
      'The foal will grow up at the end of week 12. With no oats you can teach a lesson in the new year.':
      'Choose groundwork. The saplings give no apples yet.','stud','foal',37,'First fruit');
    if(turn<43)return page('The first crop',harvest?
      pigs?'Both orders taken. Check the growing trees and pigs.':'Choose Pigs for a pie stall or raise something else.':
      tree?'Choose Pick apples for free. Then stock the yard with pigs.':'No orchard yet. Plant apples for next year or try another crop.',
      'farm',harvest?'yard|orchard':'strip|orchard',43,'Harvest');
    if(turn<45)return page('One basket',g.farm.fruit?'The apples will keep until the pork arrives.':harvest&&pigs?
      'Choose Save for pork pies. Or dry two meals or bake a tart for a feast guest.':'Use your field batch or let the kitchen store it.',
      'farm','kitchen',45,'Pie day');
    if(turn===45&&!sales)return page('The travelling stall',g.farm.fruit&&G.readyFood(g,'yard')?
      'Book the Immovable Cup in week 11. It costs four winter meals to bake the pies. Or keep the food.':'Unused food goes to the winter store.',
      'farm','kitchen',46,'Snow');
    if(sales&&!sales.receipt){
      const when=12*(sales.season-1)+sales.week;
      if(turn<when)return page('Pies on the road',`The stall is going to ${sales.title}. Check the winter shortfall before you leave.`,
        'farm','kitchen',when,'Fair day');
      if(turn===when && G.onThisWeek(g).some(e=>e.id===sales.event)){
        const mount=horse&&G.entryFromYard(g,horse.id,'torra',sales.event);
        return page('The family share',mount?`Enter Torra on ${horse.name} for the family share. Or stay home for the delivery fee.`:
          'Choose a rider and a horse. Staying home brings the delivery fee.','entry',sales.event+(mount?`|torra|${horse!.id}`:''),turn+1,'Stay home');
      }
    }
    return page('An orchard in the family',G.pieNotice(g)??'Check your winter meals. Next spring the orchard can give free fruit.',
      tree?.horse?'stud':'farm',tree?.horse?'line|'+tree.horse:'winter');
  }
  if(id==='stride') {
    const pick=g.stud.pages.find(p=>p.proof);
    return page('What Pickle learnt','Try With and without Pace. Watch Mabel’s lance on the right. The score changes by a point. Pickle’s first cup is below.', 'stud',pick?'results|'+pick.id:'lines');
  }
  if (id==='career') return page('Your house','Play the normal calendar. The stud book opens with the armoury in week 4. Farm & food opens with Land in week 8.','village');
  if(id==='table') {
    if(turn<37) {
      const held=G.feastHeld(g), met=g.hosting.tables?.find(t=>t.season===3);
      return page(held?'Who will come?':'One pie between four',held?(met?
        'The free fair and a friendship earned a visit. See whose request you prefer next spring.':
        'No request this year. Try again and serve the egg pie to a different guest.'):
        'A free fair last week. Give the egg pie to Aldous in the third chair, then ring the bell. Or find another pair.','feast',undefined,37,'Spring');
    }
    const held=g.hosting.held.find(h=>h.season===g.house.season);
    const booked=g.hosting.booked, visit=g.hosting.tables?.some(t=>t.season===g.house.season-1);
    if(held) return page('The count','Look at the turnout, who won, who paid and what the fair left in the purse.','hosting');
    if(booked) {
      const target=(booked.season-1)*SEASON.weeks+booked.week;
      return page('Fair day',target>turn?'The invitations are out. Travel to the fair.':'Choose a knight or let the visitors have this one.','hosting',undefined,target,'Fair day');
    }
    return page(visit?'The Open Table':'This year’s fair',visit?'The stall brings in money. Music adds to your name. Both offers need a free gate. Or set your own terms.':
      'Try a free fair and bring two knights together at a feast. They must be in different weeks of the same season.','hosting');
  }
  if(id==='bid' && turn<40) {
    const winner=g.stud.pages.find(p=>p.name==='Bucket' && p.best);
    const sale=winner?.sale;
    if(turn===33 && !sale) return page('The price of Bucket','Review the bid from Lastlight Ruby. Selling frees a stall. Keep him to breed again this winter.','stud',winner?.id,34,'Keep him');
    if(!sale) return page('In your colours','The ordinary pairing window is open. Try a new match or ride another season with Torra.','stud','pair');
    if(turn===33) return page('In new colours','Robin will try the horse. Aldous can meet them at the Garden Party next week.','stud','line|'+winner.id,34,'Garden Party');
    if(turn===34 && !g.competitions.ridden.some(o=>o.offer.competition==='garden')) {
      const o=G.onThisWeek(g).find(o=>o.competition==='garden');
      if(o) return page('Against Bucket','Enter Aldous. On the kit page, try hollow lances. Robin has Bucket’s lesson. Whoever wins, check the result.','entry',o.id,35,'The dealer');
    }
    const visitor=G.rivalVisits(g).find(v=>v.page.id===winner.id);
    if(!visitor && !plan) return page('From our yard',sale.return?
      'Look up the rematch on Bucket’s page. A defeat against one of their horses can earn a visit in a later season.':
      'Bucket is with Lastlight Ruby. Open his page after a rematch to see who won.','stud','line|'+winner.id);
    if(turn===34 && !plan) return page('A stallion returns','Lastlight Ruby offers a spring visit. Pudding is his dam. Look for an unrelated mare at next week’s fair.','stud','line|'+winner.id,35,'The dealer');
    if(turn<37 && !plan) return page('Choose a mare','Catapult and Chestnut Dave are both mares. Compare their natural gifts. Any purchase is permanent.','armoury','dealer',37,'Blossom');
    if(plan && turn<37) return page('Booked for spring','Your next foal is on the way.','stud','foal',37,'Blossom');
    if(!plan && w<=2) return page('The return','Pick a mare from your own stable. The house that bought Bucket collects his fee.','stud','breed|'+winner.id);
  }
  if(id==='race') {
    if(turn===11) return page('One place left',g.competitions.ridden.length?
      'Your points are provisional. Try another event or open the invitations once the other houses finish.':
      'Look closer at either prize. Corbert is two short but others can still score. Open Invitations now to rest the house.','calendar',undefined,12,'Invitations');
    const grand=turn===12 && G.onThisWeek(g).find(o=>o.competition==='grand' && !G.finishedIn(g,o.id));
    if(grand) return page('The invitations','Check Corbert’s position, legs and fitness. Decide who gets to wear your colours this week.','entry',grand.id);
    return page('The Grand Tourney','Find the riders, the horses and their results in the house records. Play on or restart to try another route.','village');
  }
  if(id==='snow') {
    if(turn===21) return page('A winter choice','Keep a calf, set aside two meals or send Cael the cheese with a safe answer. This household has 120 crowns before winter.','farm','kitchen',22,'Snow');
    if(turn===22 && G.waitingAtCourt(g).some(v=>v.matter==='askShelter')) return page('Five more bowls',
      'Hear the family out. Read the cost before answering. You can still decide when to buy the grain.','court');
    const gap=G.larder(g).short;
    if(turn<25) return page(turn===24?'The last meal':turn===23?'Cael is back':'Winter stores',gap?
      `${gap} sacks short. Cover the gap or try to earn more first. Check the entry fee and the price of grain.`:
      'The stores will last. Look in the village to see what became of the party and the family.',
      'farm','winter',turn+1,turn===22?'Homecoming':turn===23?'Grand':'Blossom');
    const stayed=!!G.settlerIn(g,'cole');
    return page(g.estate.short===2?'A hungry winter':'Through the snow',
      `${stayed?'The Coles stayed.':'The Coles went on.'} ${g.farm.replacement==='cattle'?'The calf makes this spring’s dairy free.':'A new dairy costs four crowns.'}`,'farm','yard');
  }
  if(id==='lamb') {
    if(turn<21) return page('Mow the meadow','Get the bale into the loft for the lamb. If the hay is left out, the keeper will mow it as week 8 ends.','farm','kitchen',21,'First fleece');
    if(turn===21) return page('The first fleece','Feed the lamb first. That leaves a choice of two winter meals or a wool pad for the foal.','farm','kitchen',22,'Snow');
    if(turn<25) return page('Back to the paddock','Look for a lamb in the village and see which knight fitted the wool pad.','stud','foal',25,'Graduation');
    return page('The fitter','Look at Life in the yard, follow the parents or see who knows this horse.','stud','lines');
  }
  if(id==='tack' || id==='iron' || id==='ash') {
    const ready=id==='ash'?21:16, due=G.delivery(g), ordered=g.works.order;
    const story=id==='tack'?'The saddler':id==='iron'?'Under siege':'One heavy arrow';
    if(turn<ready) return page(story,ordered?'Travel to the contest and decide who gets this batch.':
      'Order one batch. It travels automatically. Choose one of three uses when it reaches you.', 'workshop',id,ready,'Delivery');
    if(due) return page('Choose a finish',id==='tack'?
      'Pick a new rider and mount, take the pack saddle on a search or enter Quarter-Day. Put Torra on Pudding, pack the high saddle as a spare and get through the first round to try the girth.':
      id==='iron'?'Train at home, answer the letter or enter Torra at Quarter-Day. Try Aim high, Set shield, Set shield. In the tent, calm her and fit the splint.':
      'Choose a pupil, help a local search or enter the Popinjay. In a wind, arm the heavy arrow and choose Back or Far.',
      'workshop',due.trade,ordered!.due+2,'Move on');
    const trip=g.quests.out.find(o=>o.offer.id==='errand');
    if(trip) {
      const left=trip.backWeek-g.quests.week;
      const midway=turn===ready && trip.craft==='pack';
      return page('On the road',midway?'Move on a week to hear from the party.':'Check the letter and the payout. Return to the village for the result.',
        'quests','out-errand',turn+(midway?1:left),midway?'Letter':'Homecoming');
    }
    if(G.homeThisWeek(g).length) return page('Homecoming',g.works.pattern?'The pattern will save four crowns on every order of tack.':'See what the party brought home.','quests');
    return turn===ready?page('At work','The receipt stays on the bench. Turn the week for any training or trust earned.','workshop',id,turn+1,'Next week'):
      page('The village','Orders continue in a normal career. Visit the buildings or use Land to open the workbench.','village');
  }
  if (id==='ford') {
    if (turn<21) {
      const meal=G.roadMeal(g,'ford'), sent=g.quests.out.find(o=>o.offer.id==='ford');
      return meal?page('One sack','Read Cael’s letter or sell the flour. You can also leave it for the kitchen.','farm','kitchen',21,'Homecoming'):
        page('On the road',sent?.food?'The loaves are on their way. Twenty-five extra crowns only if the party succeeds.':'Check the order or ride on to see how the party fared.','quests','out-ford',21,'Homecoming');
    }
    return page('Homecoming','Read the return. The food has gone, whatever the result. Continue the house or try a different start.','quests','home-geese');
  }
  if (id==='pantry') {
    if(turn<10) return page('Nan’s gift','Take turnips or barley. Store it now or try a dish. The Winter page shows who would go short.','farm',g.farm.strip?'kitchen':'strip',10,'Snow');
    if(turn<13) return page('The winter count','Check the harvest, buy a shortfall or hold a supper if there is enough grain.','farm','winter',13,'Blossom');
    if(turn<19) return page('Spring orders','Choose one strip and one animal. Each order has its own harvest.','farm',g.farm.strip?'yard':'strip',19,'Kitchen');
    if(turn<21) return page('The crop','Choose one destination for the crop. A batch left alone goes into winter jars.','farm','kitchen',21,'Yard harvest');
    if(turn<22) return page('The yard','Keep the young, pack a feast dish or take the winter meals.','farm','kitchen',22,'Snow');
    return g.farm.dish ? page('Set the table','Choose a spread and seat a guest. Select that chair to serve the dish.','feast') :
      page('A year on the farm','The household eats first. Your next planting window is weeks 1–3.','farm','winter');
  }
  const ride=(next?:number,step?:string) => {
    const call=horse?.focus ? SCHOOL[horse.focus].cue : 'your best call';
    const cake=G.readyFood(g,'strip')?.kind==='oats';
    const entered=g.competitions.ridden.some(c=>c.mine.length>0);
    return entered?page('Back from the lists','Open Results to see where the lesson helped. A horse raised or trained here keeps a replay of its first cup.','stud','lines',next,step):
      page('Quarter-Day',`${horse?.name ?? 'Your mount'} · ${call}. ${cake?'Pack oatcakes before entry or keep the winter food.':'Try a free joust or open Entry desk. Look for the star.'}`,'stud',horse?.id ?? 'school',next,step);
  };
  if (id==='lists') return turn<=32?ride(33,'Egg harvest'):turn===33?page('An egg pie','Cook a dish for a guest, keep a duckling for next year or make pickles.','farm','kitchen',34,'Snow'):
    g.farm.dish?page('The feast','Serve a named guest. The spread still costs crowns.','feast'):page('The household','Try the winter count, or start another story.','farm','winter');
  if(id==='regret'){
    if(turn<39 && !plan) {
      const guest=G.rivalVisits(g)[0];
      if(guest) return page('Old Regret',`${G.originOf(guest.page.invitation)}. Pick a house partner. The fee goes to her owner.`,'stud','breed|'+guest.page.id);
      return page('An empty stall','The mare has left. Choose a different pairing.','stud','pair');
    }
    if(turn<40 && plan) return page('A second chance','Sow oats for an early lesson, or leave it to the keeper. A foal is on the way.','farm',g.farm.strip?'yard':'strip',40,'First lead');
    if(turn>=49 && turn<52) return page('Carry the colours','Check the new horse’s papers. Pick Cael for a practice joust, then try a real Quarter-Day.','stud',horse?.id??'school',52,'Quarter-Day');
    if(turn===52) return ride();
  }
  if(id==='lines' && turn<40) return page('A cup in the family',
    `Choose Bucket in Lines and watch his first cup. Try to win with ${horse?.name ?? 'the new horse'}. Torra knows both horses.`,'stud','lines',40,'Quarter-Day');
  if(id==='lines' && turn===40) return ride();
  if (id==='lines' || turn>=49) return page('The family tree','Tap a parent, follow the gift and try pairing two relatives. Read the invitations below the tree.','stud','lines');
  if (turn<13 || (turn>=34 && turn<37)) {
    const next=turn<13?13:37;
    return plan?page('On the way',`${plan.foal.name} is due at the end of week 3. Visit the fields in blossom.`,'stud','foal',next,'Blossom'):
      page(turn<13?'A first pair':'Another generation',turn<13?'Compare parents, then book a pair. Pudding and Bramble make a good first family.':`Pair ${horse?.name ?? 'your graduate'} with an unrelated visitor.`,'stud',horse && turn>=34?'breed|'+horse.id:'pair');
  }
  if (turn>=25 && turn<28) return page('Graduation',`${horse?.name ?? 'The youngster'} is ready. Check the rider and teach a lesson or try a free joust.`,'stud',horse?.id ?? 'school',28,'Quarter-Day');
  if (turn>=28 && turn<34) return turn===28?ride(34,'Breed again'):page('A week at home','Try a lesson or let the year roll on.','stud','school',34,'Breed again');
  const yearStart=turn<25?12:36;
  if(w<=3) {
    if(!plan && w<=2) return page('The last window','Book a pair if you want a foal this season.','stud','pair');
    return page('Blossom',g.farm.strip?'A yard contract is optional. The foal will be waiting after week 3.':'Sow oats for an early first saddle, or grow food for the household.','farm',g.farm.strip?'yard':'strip',yearStart+4,'First lead');
  }
  if(w<=6) return page('The first lead',f?.foster?`${f.foster.name} knows ${f.name} now. Next, choose one exercise.`:'Name the foal before moving on. Give a knight a week to win its trust.','stud','foal',yearStart+7,'Groundwork');
  if(w<=8) {
    const oats=f?.ground && G.readyFood(g,'strip')?.kind==='oats';
    return page('Groundwork',oats?'Open Kitchen to reserve oats for the foal. Skip ahead to keep the food for winter.':g.farm.foalOats?'Oats set aside. A free first lesson awaits in the snow.':f?.ground?'Groundwork complete. Check your winter stores.':'Pick an exercise. The matching lesson will be stronger for life.',
      oats?'farm':'stud',oats?'kitchen':'foal',yearStart+(g.farm.yard?9:10),g.farm.yard?'Yard harvest':'First saddle');
  }
  if(w===9 && g.farm.yard) return page('Yard harvest',g.farm.hay==='ready' && g.farm.yard.kind==='sheep'?
    'Feed the lamb before using the fleece. This secures next year’s flock as well as this year’s wool.':
    'Choose what to keep. An unused batch will feed the village.','farm','kitchen',yearStart+10,g.farm.foalOats?'First saddle':'Weaning');
  return page('First saddle',g.farm.foalOats?'Give a rider a week to teach the first lesson. Used oats leave fewer meals for winter.':'Check winter food and stable space. The youngster grows up after week 12.','stud','foal',yearStart+13,yearStart===12||id==='regret'?'Graduation':'Family tree');
}
