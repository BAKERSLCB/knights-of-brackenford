// Paid orders. The courier, kitchen and armoury use the same village calendar.
import { buildingArt, livery, seasonOf } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { bondTarget, isHorse } from '../../armoury';
import { asSeen, canEnter, packsSpares, wantsGear, commission, delivery, directPractice, fitReins, teachers, onThisWeek, resell, sellOrder, whyNoReins, workDay, workQuote, type Desk, type Game, type OpenScreen, type YardAction } from '../../game';
import { turnOf, wageBill } from '../../house';
import { toCanvas } from '../../joust/canvas';
import { textOf } from '../../tourney';
import { nameOf } from '../../village';
import { TRADES, WORK, WORKSHOP, type Trade } from '../../workshop';
import { crowns, face } from '../faces';
import { picker, screen, toned } from '../parts';
import { card, choose, cut, div, label, paper, press, soft, tag, text, title } from '../stud/parts';
import { STUD_CSS } from '../stud/style';

interface Decision {title:string;words:string;action:(g:Game)=>YardAction}
const views=TRADES.map(id=>({id,label:({tack:'Tack',iron:'Forge',ash:'Fletcher'})[id]}));
const routes={
  tack:['Spend a week with a new mount for one step towards trust.','On a search, trade the cash prize for a pattern if the party succeeds.','Pack a spare saddle. Swap it in the tent to save one spur in the next bout.'],
  iron:['Direct two ordinary lessons to Strength at home.','Use the iron on a siege letter for a middle way between the two routes.','A copper strip covers one crack for a single bout. The crack stays on the bill.'],
  ash:['Pair a teacher with a pupil for a lesson at the butts.','Put an archer on watch for a local search party.','Spend one arrow before a long shot to cut the wind by one level.'],
};

export function open(desk:Desk<Game>,about?:string):OpenScreen {
  if(!document.getElementById('kn-stud')) document.head.append(el('style',{attrs:{id:'kn-stud'},text:STUD_CSS}));
  const first=desk.game(), [trade,who,mount]=about?.split('|')??[];
  const current=delivery(first)??first.works.order;
  let here=TRADES.find(t=>t===trade)??current?.trade??TRADES.find(t=>workQuote(first,t).active)??'tack';
  let rider=who??'', horse=mount??'', pupil='',teacher='', pending:Decision|undefined;
  const status=div('row'), body=div('body'), foot=div('foot');
  const nav=picker('Workshop pages',views,t=>{here=t;pending=undefined;draw(true);});
  nav.node.classList.add('sb-tabs');
  const back=()=>{if(pending){pending=undefined;draw(true);}else desk.home();};
  const node=screen({title:'Work orders',back:{name:'Back',go:back},status:[status],body:[body],left:[nav.node],right:[foot]});
  node.classList.add('sb-book');
  const ask=(title:string,words:string,action:Decision['action'])=>{pending={title,words,action};draw(true);};
  function confirm(d:Decision) {
    const g=desk.game(), preview=d.action(g);
    const pay=preview.ok?g.house.crowns-preview.game.house.crowns:0;
    const finish=()=>{
      if(pending!==d) return;
      const result=d.action(desk.game());
      if(!result.ok) { desk.say(result.message);return; }
      pending=undefined; desk.set(result.game); desk.say(`${d.title} · done`);
    };
    foot.append(press('Back',back),press('Confirm',finish,preview.ok?null:preview.message,true,pay>0?`Pay ${pay} crowns`:pay<0?`Receive ${-pay} crowns`:'Uses this order'));
    return paper(label('One batch · one use'),title(d.title),text(d.words),cut(),preview.ok?
      text(`${preview.game.house.crowns} crowns left in the purse · ${wageBill(g.house)} in wages each week`):toned('bad',preview.message));
  }
  function overview(g:Game,t:Trade) {
    const rec=WORKSHOP[t], q=workQuote(g,t), last=g.works.order, now=turnOf(g.house);
    const plant=toCanvas(buildingArt(rec.from,livery(g.house.colours),seasonOf(g.house.week)).buf);
    plant.style.cssText='height:72px;max-width:44%;object-fit:contain;image-rendering:pixelated';
    const head=paper(label(q.active?q.maker:'Supplier'),title(rec.name),
      div('row',plant,div('stack',text(nameOf(rec.from)),soft(`→ ${nameOf(rec.to)}`))),text(rec.input));
    const drop=last?.trade===t && !last.used;
    const when=q.near?'Neighbours · one week':'By cart · two weeks';
    if(drop) {
      head.append(tag(`${last.fee} crowns paid`),soft(`${last.maker} · ${workDay(last.placed)}`));
    } else {
      head.append(tag(`${q.fee} crowns · ${when}`));
      if(!q.near) head.append(soft('Place the two buildings together for delivery the following week.'));
    }
    const use=card(label('Three finishes · choose one'),...([rec.training,rec.quest,rec.event]).flatMap((what,i)=>[
      el('strong',{text:what}),soft(routes[t][i]!) ]));
    const point=card();
    if(drop) {
      point.append(label('On the road'),title(workDay(last.due)),
        text(`Ready in ${last.due-now===1?'one week':'two weeks'}. The route is agreed, even if a building moves.`),
        soft(`Finish by ${workDay(last.due+1)}. If left over, the village pays ${resell(last)} crowns.`));
    } else {
      point.append(label('One order per quarter'),title(workDay(q.due)),q.why?toned('mixed',q.why):text('Delivery is automatic. Choose how to use it when it arrives.'),
        soft('The mill shares this slot. Ordinary lessons, visits and trade carry on as usual.'));
      if(last?.used) point.append(cut(),label('Last order'),text(last.used));
      else if(last) point.append(press(`Show ${WORKSHOP[last.trade].name.toLowerCase()}`,()=>{here=last.trade;draw(true);}));
      if(!q.why) foot.append(press('Place order',()=>ask(rec.name,
        `${q.maker} will deliver ${rec.input.toLowerCase()} on ${workDay(q.due)}. Choose one finish by ${workDay(q.due+1)} or the village buys it back for ${Math.floor(q.fee*WORK.sell)} crowns. The fee includes materials.`,
        game=>commission(game,t)),null,true,`${q.fee} crowns`));
    }
    if(g.works.pattern && t==='tack') point.append(cut(),label('Field harness'),text(`${g.works.pattern.rider} brought the pattern home. Save ${WORK.patternSaving} crowns on each new order.`));
    return div('grid',head,point,use);
  }
  function tack(g:Game) {
    const mounts=g.armoury.things.filter(isHorse);
    if(!horse || !mounts.some(t=>t.id===horse)) horse=mounts[0]?.id??'';
    if(!rider) rider=g.house.knights.find(k=>!whyNoReins(g,horse,k.id))?.id??'';
    const k=g.house.knights.find(k=>k.id===rider)??g.house.knights[0], h=mounts.find(t=>t.id===horse);
    const a=paper(label('A week together'),title('Schooling reins'));
    if(!k || !h) { a.append(soft('Needs a knight and a horse in your own stable.')); return a; }
    const before=h.horse.together?.[k.id]??0, aim=bondTarget(h.horse), why=whyNoReins(g,h.id,k.id);
    const head=face(asSeen(g,k),g.house.colours,40);
    a.append(choose('Horse',h.id,mounts.map(t=>({id:t.id,text:t.horse.name})),v=>{horse=v;draw();}),
      div('row',head,choose('Knight',k.id,g.house.knights.map(o=>({id:o.id,text:o.name})),v=>{rider=v;draw();})),
      text(`Trust · ${Math.min(before,aim)} of ${aim}${why?'':' → '+(before+1)+' of '+aim}`),
      why?toned('mixed',why):soft('Both miss this week’s events. Once per pair.'));
    if(!why) a.append(press('Fit reins',()=>ask('Schooling reins',`One week with ${k.name} and ${h.horse.name}. Both stay in the yard. Earn one step of trust at week’s end. This uses your lesson and the whole batch.`,g=>fitReins(g,h.id,k.id)),null,true));
    return a;
  }
  function practice(g:Game,t:'ash'|'iron') {
    const ash=t==='ash', stat=ash?'archery':'strength', skill=ash?'Archery':'Strength';
    const lesson=paper(label('At home'),title(WORKSHOP[t].training));
    const target=g.house.knights.find(k=>k.id===pupil) ??
      g.house.knights.find(k=>directPractice(g,k.id,teachers(g,k.id)[0]?.id).ok) ?? g.house.knights[0];
    if(!target) return lesson;
    lesson.append(choose('Pupil',target.id,g.house.knights.map(k=>({id:k.id,text:`${k.name} · ${skill} ${k.stats[stat]}`})),
      id=>{pupil=id;teacher='';draw();}));
    const willing=ash?teachers(g,target.id):[], tutor=willing.find(k=>k.id===teacher)??willing[0];
    if(tutor) lesson.append(label('Teacher · one week'),choose('Teacher',tutor.id,willing.map(k=>({id:k.id,text:`${k.name} · ${k.stats.archery}`})),id=>{teacher=id;draw();}));
    const act=(g:Game)=>directPractice(g,target.id,tutor?.id), trial=act(g);
    const terms=`${target.name} must train at home today. The first ${ash?'lesson goes':'two lessons go'} to ${skill}. ${tutor?tutor.name+' gives up a week to teach. ':''}The materials are spent even if the pupil leaves.`;
    if(!trial.ok) lesson.append(toned('mixed',trial.message));
    else lesson.append(soft(routes[t][0]!),press('Train at home',()=>ask(WORKSHOP[t].training,terms,act),null,true));
    return lesson;
  }
  function ready(g:Game,t:Trade) {
    const batch=delivery(g)!, rec=WORKSHOP[t];
    const askSale=()=>ask('Sell to the village','All the materials go to the village now. There will be no other finish.',sellOrder);
    foot.append(press('Sell batch',askSale,null,false,`${resell(batch)} crowns`));
    const home=t==='tack'?tack(g):practice(g,t);
    const siege=g.quests.out.find(q=>q.offer.questId==='siege' && !q.answer && !q.called);
    const road=card(label('On the road'),title(rec.quest),text(routes[t][1]!),press(t==='iron'&&siege?'Read siege letter':'Quest board',()=>desk.go('quests',t==='iron'&&siege?'out-'+siege.offer.id:undefined)));
    const match=onThisWeek(g).find(o=>canEnter(g,o) && (t==='ash'?o.competition==='popinjay':wantsGear(o) && packsSpares(o)));
    const event=card(label('At the lists'),title(rec.event),text(routes[t][2]!),
      ...(match?[press(t==='ash'?'Enter Popinjay':match.competition==='quarterday'?'Enter Quarter-Day':'Enter '+textOf(match).title,()=>desk.go('entry',match.id),null,true)]:[]),
      press('Calendar',()=>desk.go('calendar')));
    if(t==='tack' && g.works.pattern) road.replaceChildren(label('On the road'),title('Pattern learnt'),text(`${g.works.pattern.rider} brought back the pattern. Future tack already costs ${WORK.patternSaving} crowns less.`));
    else if(t==='tack') road.append(soft(`The pattern saves ${WORK.patternSaving} crowns on each future batch of tack. The party keeps its find.`));
    return [div('banner',el('strong',{text:`${batch.maker} · ${rec.name}`}),soft(`Choose by ${workDay(batch.due+1)} or sell automatically`)),div('grid',home,road,event)];
  }
  function draw(top=false) {
    const g=desk.game();
    status.replaceChildren(label(workDay(turnOf(g.house))),crowns(g.house.crowns));
    foot.replaceChildren();nav.show(here);
    const pages=pending?[confirm(pending)]:delivery(g)?.trade===here?ready(g,here):[overview(g,here)];
    if(!pending && delivery(g)?.trade!==here) foot.prepend(press('Calendar',()=>desk.go('calendar')));
    body.replaceChildren(...pages);
    if(top) body.closest('.kn-body')?.scrollTo(0,0);
  }
  draw();
  return {node,changed:()=>draw()};
}
