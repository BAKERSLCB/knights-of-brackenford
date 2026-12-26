import { HOUSES } from '../../../art/knights/palette';
import { bids } from '../../game/buyers';
import { invitation, tradeDesk, traded } from './trade';
import { el } from '../../../ui/dom';
import { ageOf, bondTarget, HABITS, horseLegs, isHorse, knowsRider, thingIn, whyNotUse } from '../../armoury';
import { asSeen, originOf, delivery, entryFromYard, isOut, lessonFee, packsSpares, papers, partnerFor, readyFood, schoolHorse, setHorseFocus, studList, whyNoSchool, type Game } from '../../game';
import { turnOf, whereabouts as riderAt } from '../../house';
import { textOf } from '../../tourney';
import { familyOf, fitFor, guests, leadStory, rideWords, SCHOOL, STUD, TRACKS, visitors, type Page, type Track } from '../../stud';
import { face } from '../faces';
import { toned } from '../parts';
import { plural } from '../words';
import { pedigree } from './nursery';
import { orchardName, pieNotice } from '../../game/pieStall';
import { firstAim } from './plan';
import { date, honours, resultsView } from './results';
import { guestBook } from './planner';
import { birth, card, choose, cut, div, label, paper, portrait, press, riderPicker, soft, tag, text, tile, tiny, title, today, who, type Book } from './parts';

function trackTiles(b: Book, p: Page) {
  return div('list',...TRACKS.map(k=>{
    const marks = p.lessons.filter(l=>l.track===k).length;
    return tile(k===b.here.track,()=>b.show({track:k}),div('stack',
      el('strong',{text: SCHOOL[k].name + (p.gift===k?' ★':'')}),
      el('small',{text:SCHOOL[k].cue})),el('small',{ attrs:{ 'data-bars':'' },
        text: `${marks}/${STUD.perTrack}${p.focus===k?' · on':''}` }));
  }));
}

export function stableView(b: Book): HTMLElement[] {
  const g = b.desk.game(), h = b.here, k = today(b), turn = turnOf(g.house);
  const horses = g.armoury.things.filter(isHorse), t = horses.find(t=>t.id===h.horse) ?? horses[0];
  if (!t) {
    b.foot.append(press('Guest pairing',()=>b.show({tab:'pair'},true),null,true));
    return [paper(label('The stalls'),title('No horse at home'),text('You can still book two visitors or see who is with the horse dealer.'),
      press('Horse dealer',()=>b.desk.go('armoury','dealer')))];
  }
  const bid=bids(g).find(v=>v.id===t.id);
  if(h.dealing && bid) return tradeDesk(b,bid,papers(g,t.id)!);
  const p = papers(g,t.id)!, track = h.track, lesson = SCHOOL[track], learned = p.lessons.some(l=>l.track===track);
  const known = knowsRider(t,k.id), affinity = fitFor(p,track,k.stats,known), cost = lessonFee(g);
  const story = `${birth(p)} · ${ageOf(t.horse,turn)} yrs`;
  const unavailable = isOut(g,t.id)?'At a tournament':whyNotUse(t,turn);
  const stall = card(div('row sb-space',label('Your horse'),tag(horseLegs(t))),
    choose('Horse',t.id,horses.map(t=>({ id:t.id,text:t.horse.name })),horse=>{
      const chosen = papers(g,horse)!;
      b.show({ horse,line:horse,track:chosen.focus ?? chosen.gift,rider:bestRider(g,horse,chosen.focus ?? chosen.gift) });
    }),
    portrait(b,p),soft(story),...(unavailable?[toned('mixed',unavailable)]:[text(HABITS[p.habit])]));
  const skill = card(div('row sb-space',label('School'),tag(`${p.lessons.length}/${STUD.lessons} lessons`)),trackTiles(b,p));
  const holds = p.focus === track, knows = known?'Trusted partner':`${t.horse.together?.[k.id] ?? 0}/${bondTarget(t.horse)} towards trust`;
  const partner = paper(label(holds?'Active call':learned?'Learnt call':'First lesson preview'),
    riderPicker(b,k,`${lesson.trait} ${k.stats[lesson.stat]} · ${knows}`),
    title(lesson.cue),text(lesson.lesson),
    el('strong',{text:rideWords({name:p.name,horse:p.id,track,edge:affinity.edge}).split(' · ').slice(2).join('')}));
  const why = whyNoSchool(g,t.id,k.id,track);
  const school = () => b.act(schoolHorse(b.desk.game(),t.id,k.id,track),`${k.name} is schooling ${p.name}. Back next week.`);
  const switchCall = () => b.act(setHorseFocus(b.desk.game(),t.id,track),`${p.name} will answer ${lesson.cue}.`);
  const outing = entryFromYard(g,t.id,k.id), canTry = !unavailable && horseLegs(t)!=='tired' && riderAt(g.house,k.id).at==='home';
  if (canTry) b.foot.append(press('Try a joust',()=>b.trial(t.id,k.id,track),null,false,'Free practice'));
  if (learned && !holds) b.foot.append(press('Use this call',switchCall,unavailable,true,'Free switch'));
  else if (outing) b.foot.append(press('Entry desk',()=>b.desk.go('entry',[outing.offer.id,k.id,t.id].join('|')),null,true,textOf(outing.offer).title));
  else if (!why) b.foot.append(press(learned?'Master lesson':'Teach ' + lesson.name,school,null,true,`${cost} crowns · 1 week`));
  else b.foot.append(press('Calendar',()=>b.desk.go('calendar')));
  const rows: HTMLElement[] = [...(bid?[invitation(b,bid)]:[]),div('grid',stall,skill,partner)];
  const tack=delivery(g)?.trade==='tack';
  rows.push(div('banner',div('desc',text(tack?'Fitted tack is here. School together with reins, save it for a search or use it in a tent.':
    'A set of schooling reins can earn this pair one extra step of trust.')),
    press(tack?'Use tack':'Work orders',()=>b.desk.go('workshop',['tack',k.id,t.id].join('|')))));
  const meal=readyFood(g,'strip'), packed=g.farm.cakes;
  if (outing && packsSpares(outing.offer) && (meal?.kind==='oats' || meal?.mill)) {
    rows.push(div('banner',div('desc',text(`One tent stop for ${k.name} and ${p.name} · recover a spur during another job.`)),
      press('Pack oatcakes',()=>b.desk.go('farm',['kitchen',k.id,t.id].join('|')))));
  } else if (packed?.horse===t.id) {
    rows.push(div('banner',text(`Oatcakes packed for ${p.name} with ${g.house.knights.find(r=>r.id===packed.rider)?.name ?? 'a rider who has left'}.`)));
  }
  const price = `${cost} crowns. ${k.name} and ${p.name} ${outing?'will miss '+textOf(outing.offer).title:'are busy this week'}. One step towards trust.`;
  const further = (outing || learned && !holds) && !why ? [press(learned?'Master lesson':'Teach '+lesson.name,school,null,false,`${cost} crowns · 1 week`)] : [];
  rows.push(div('banner',div('desc',why?toned('mixed',why):text(price)),...further,press('Bloodline',()=>b.show({tab:'lines',line:p.id},true))));
  if (outing && learned && !holds) rows.push(div('banner',div('desc',text(`${textOf(outing.offer).title} · ${k.name} on ${p.name}${p.focus?' · '+SCHOOL[p.focus].cue:' · unschooled'}`)),
    press('Entry desk',()=>b.desk.go('entry',[outing.offer.id,k.id,t.id].join('|')))));
  const info = card(label('How the pair works'),
    text('Free practice lets you try the highlighted lesson. Look for ★ on its call. No entry, prize, fatigue or injury.'),
    text('The percentage changes the advantage when one call beats another. Equal calls get nothing.'),
    soft(`Foundation ${affinity.foundation} + aptitude ${affinity.aptitude} + family gift ${affinity.gift} + groundwork ${affinity.ground} + ${lesson.trait} ${affinity.skill} + trust ${affinity.bond} + mastery ${affinity.mastery}.`),
    soft(`Three lessons in a lifetime. Up to two in one skill. The first can be taught in the village. Build stables for more.`),
    ...(p.lessons.length?[cut(),...p.lessons.map(l=>soft(`${date(l.turn)} · ${SCHOOL[l.track].class} with ${l.name}`))]:[]));
  const ratings = g.house.knights.map(r=>({r,fit:fitFor(p,track,r.stats,knowsRider(t,r.id))})).sort((a,b)=>b.fit.edge-a.fit.edge);
  const options = card(label(`Riders for ${lesson.cue}`),div('list',...ratings.map(({r,fit})=>tile(r.id===k.id,()=>b.show({rider:r.id},true),
    face(asSeen(g,r),g.house.colours,38),div('stack',el('strong',{text:who(g,r)}),el('small',{text:`${lesson.trait} ${r.stats[lesson.stat]}${fit.bond?' · trusted':''}`})),
    el('small',{attrs:{'data-bars':''},text:track==='nerve'?`±${fit.edge/2}%`:`${fit.edge}%`})))));
  rows.push(div('grid sb-half',options,info));
  return rows;
}

export function bestRider(g: Game,id: string,track: Track): string {
  const p = papers(g,id), t = thingIn(g.armoury,id);
  if (!p || !isHorse(t)) return g.house.knights[0]!.id;
  const taught = p.lessons.slice(-1)[0]?.rider ?? p.foster?.id ?? p.aim?.rider;
  if (taught && g.house.knights.some(k=>k.id===taught) && riderAt(g.house,taught).at==='home') return taught;
  const value = (k: Game['house']['knights'][number])=>fitFor(p,track,k.stats,knowsRider(t,k.id)).edge;
  return [...g.house.knights].sort((a,b)=>value(b)-value(a))[0]!.id;
}

function filedHorses(g: Game): Page[] {
  const ids = new Set([...g.armoury.things.filter(isHorse).map(t=>t.id),...g.stud.pages.map(p=>p.id),...(g.armoury.field ?? []).map(f=>f.id)]);
  return Array.from(ids,id=>papers(g,id)!);
}
function whereabouts(g: Game,id: string) {
  if (thingIn(g.armoury,id)) return 'In your stable';
  const sale=papers(g,id)?.sale;
  if (sale) return 'Sold to '+HOUSES[sale.house].name;
  if (papers(g,id)?.invitation) return 'Rival bloodline';
  if ([...visitors,...guests].some(v=>v.id===id)) return 'Visiting stock';
  const left = g.armoury.field?.find(t=>t.id===id);
  return !left?'Left the house':left.died?'Remembered':'At grass';
}

export function linesView(b: Book): HTMLElement[] {
  const g = b.desk.game(), pages = filedHorses(g), p = pages.find(p=>p.id===b.here.line) ?? pages[0];
  const jump = (line: string)=>b.show({line},true);
  if (!p) return [paper(label('Our bloodlines'),title('No pages yet'),text('Your first horse will open the book.'))];
  if(b.here.results) return resultsView(b,pages,p);
  const family=familyOf(g.stud.pages,p.id);
  const branch = (o: Page,role: string) => tile(false,()=>jump(o.id),b.stall(o),
    div('stack',el('strong',{text:o.name}),el('small',{text:role+(o.cups?' · '+plural(o.cups,'win'):'')}),el('small',{text:tiny(o)})));
  const parents = p.parents?.map(id=>papers(g,id)).filter((o):o is Page=>!!o) ?? [], children = pages.filter(o=>o.parents?.includes(p.id));
  const origin = card(label('Parents'),...(parents.length?parents.map((o,i)=>branch(o,i===0?'Dam':'Sire')):
    [title('Founder'),text('This is where the written record begins.')]),cut(),soft('Tap a relative to follow that branch. The paper remains when the horse leaves.'));
  const subject = paper(label(`${whereabouts(g,p.id)} · Gen ${family?.generation ?? 1}`),choose('Bloodline',p.id,pages.map(o=>({ id:o.id,text:o.name })),jump),
    portrait(b,p),soft(`${birth(p)}${p.born ? ' · born ' + date(p.born) : ''}`),pedigree(g,p),soft(HABITS[p.habit]));
  if (p.invitation) subject.append(text(originOf(p.invitation)),soft(`Met in ${date(p.invitation.turn)}. This horse belongs to the other house.`));
  const descendants = card(label('Offspring'),...(children.length ? children.map(c=>branch(c,`Born ${date(c.born!)}`)):[title('No grown foals'),soft('Children appear here when they take a stall.')]));
  const tree=g.farm.orchard;
  if(tree?.horse===p.id) {
    const word=pieNotice(g);
    descendants.append(cut(),label(orchardName(tree)),text(`Planted in season ${tree.planted}.${word?' '+word:''}`),
      press('Visit orchard',()=>b.desk.go('farm','strip')));
  }
  const prize=honours(pages,p);
  if(prize) descendants.append(cut(),prize);
  subject.classList.add('sb-branch'); descendants.classList.add('sb-branch');
  const wins = card(label('In the lists'),title(`${plural(p.starts,'start')} · ${plural(p.cups,'win')}`),
    p.best ? text(`${p.cups?'First win':'Debut'} · ${p.best.title} with ${p.best.rider} · ${date(p.best.turn)}`) : soft('No tournament recorded.'),
    soft(`${plural(family?.descendants.length ?? 0,'descendant')}. ${plural(family?.wins ?? 0,'win')} in ${plural(family?.starts ?? 0,'start')} including this horse.`),
    ...(family?.giftLine.length?[cut(),label(`How ${SCHOOL[p.gift].name} passed down`),text([...family.giftLine].reverse().concat(p).map(k=>k.name).join(' → '))]:[]));
  const intention=firstAim(p);
  const school = card(label('Life in the yard'),...(intention?[text(intention)]:[]),text(leadStory(p) ?? 'No handler on record.'),
    ...(p.pad?[text(`${p.pad.name} fitted a wool pad from ${p.pad.maker} · ${date(p.pad.turn)}`)]:[]),
    ...(p.ground?[text(`Groundwork · ${SCHOOL[p.ground].ground}`)]:[]),
    ...(p.focus?[text(`Active · ${SCHOOL[p.focus].cue}`),...p.lessons.map(l=>soft(`${date(l.turn)} · ${l.name} taught ${SCHOOL[l.track].class}`))]:[soft('No lessons yet.')]));
  b.foot.append(press('Results',()=>b.show({results:true},true),null,p.starts>0));
  if(thingIn(g.armoury,p.id)) school.append(press('School '+p.name,()=>b.show({tab:'school',horse:p.id,track:p.focus ?? p.gift,rider:bestRider(g,p.id,p.focus ?? p.gift)},true)));
  if (studList(g,p.sex).some(c=>c.page.id===p.id)) b.foot.append(press('Plan a pairing',()=>b.show({tab:'pair',...(partnerFor(g,p.id) ?? (p.sex==='mare'?{dam:p.id}:{sire:p.id}))},true),null,true));
  if (family?.ancestors.length && family.ancestors.length>2) {
    origin.append(label('Earlier generations'),...family.ancestors.slice(2).map(q=>branch(q,`Gen ${familyOf(g.stud.pages,q.id)?.generation ?? 1}`)));
  }
  const bid=bids(g).find(v=>v.id===p.id);
  return [...(p.sale?[traded(g,p,p.sale)]:bid?[invitation(b,bid)]:[]),div('grid sb-tree',origin,subject,descendants),div('grid sb-half',wins,school),guestBook(b)];
}
