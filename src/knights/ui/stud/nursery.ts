import { HOUSES } from '../../../art/knights/palette';
import { el } from '../../../ui/dom';
import { HABITS } from '../../armoury';
import {
  bookCover, coverQuote, coveringTime, firstSaddle, handleFoal, helps, keeperFee, nameFoal, papers, readyFood, roomForFoal, whyNoSaddle,
  studList, teachGround, whyNoHandler, yardStage, youngster, type Game, type StudCandidate,
} from '../../game';
import { SEASON, wageBill } from '../../house';
import { trait } from '../../people';
import { firstLead, leadStory, SCHOOL, STUD, TRACKS, type Page } from '../../stud';
import { toned } from '../parts';
import { firstAim } from './plan';
import { compareView, guestBook } from './planner';
import { birth, card, choose, cut, div, label, paper, portrait, press, riderPicker, soft, tag, text, tile, title, today, type Book } from './parts';

export function pedigree(g: Game,p: Page): HTMLElement {
  const parent = (id?: string) => id ? papers(g,id)?.name ?? 'Unknown' : 'Unknown';
  if (!p.parents) return soft('Foundation horse · no earlier papers');
  const [a,b] = p.parents;
  return p.giftFrom ? text(`${SCHOOL[p.gift].name} from ${parent(p.giftFrom)}. Habit from ${parent(p.giftFrom===a ? b : a)}.`)
    : text(`${parent(a)} × ${parent(b)}`);
}

function candidate(book: Book, list: StudCandidate[], chosen: StudCandidate, mare: boolean) {
  const { page:p, fee, from, why } = chosen;
  const pick = choose(mare?'Mare':'Stallion',p.id,list.map(c=>({ id:c.page.id, text:c.page.name + (c.page.invitation?' · rival':c.fee?` · ${c.fee} crowns`:c.from==='field'?' · retired':'') })),
    id=>book.show(mare?{dam:id}:{sire:id}));
  const status = from==='rival' ? `Rival · ${fee} crowns` : from==='visitor' ? `Guest · ${fee} crowns` : from==='field' ? 'At grass' : 'House horse';
  return card(div('row sb-space',label(mare?'Mare':'Stallion'),soft(status)),pick,portrait(book,p),
    soft(birth(p)),...(p.invitation?[text(`${p.invitation.rider} beat ${p.invitation.beat} on this horse.`),soft(HOUSES[p.invitation.house].name)]:[]),text(HABITS[p.habit]),...(why?[toned('bad',why)]:[]));
}

export function pairView(b: Book): HTMLElement[] {
  const g = b.desk.game(), { here:h } = b;
  if (h.compare) return compareView(b);
  const mares = studList(g,'mare'), sires = studList(g,'stallion');
  const dam = mares.find(c=>c.page.id===h.dam) ?? mares.find(c=>!c.why) ?? mares[0]!;
  const sire = sires.find(c=>c.page.id===h.sire) ?? sires.find(c=>!c.why) ?? sires[0]!;
  const { why,foal:p,due,fee } = coverQuote(g,dam.page.id,sire.page.id);
  const pregnancy = `Season ${Math.ceil(due/SEASON.weeks)} · end of week ${due % SEASON.weeks}`;
  const terms = [
    dam.from==='home' ? `${dam.page.name} misses events until week 4${g.house.week>=STUD.winter?' next season':''}.` : '',
    sire.from==='home' ? `${sire.page.name} is away this week.` : '',
    dam.page.invitation ? `${HOUSES[dam.page.invitation.house].name} receives ${dam.fee} crowns and gets ${dam.page.name} back in week 4.` : '',
    sire.page.invitation ? `${HOUSES[sire.page.invitation.house].name} receives ${sire.fee} crowns and gets ${sire.page.name} back next week.` : '',
    roomForFoal(g) ? '' : 'All stalls taken. The foal can wait in the yard.',
  ].filter(Boolean).join(' ');
  const keeper = helps(g,'harrow') ? 'Bess tends this foal free' : `Keeper ${keeperFee(g)} crowns`;
  const price = `${keeper}${dam.fee+sire.fee ? ` · visitors ${dam.fee+sire.fee}` : ''}`;
  const suited=p ? g.house.knights.filter(k=>firstLead(p,k).trait).map(k=>k.name) : [];
  const quote = p ? paper(div('row sb-space',label('Your foal'),tag(`${fee} crowns`)),title(p.name),soft(birth(p)),portrait(b,p),pedigree(g,p),soft(pregnancy),...(suited.length?[soft('Extra trust · '+suited.join(', '))]:[]))
    : why?.includes('your own') ? paper(label('Terms of the visit'),title('One of ours'),text(why))
    : paper(label('Family warning'),title('Too close'),text('Choose another parent. Direct ancestors, siblings and cousins are excluded.'),soft('A guest can open up a new line.'));
  const aim=h.aim, planned=g.house.knights.find(k=>k.id===aim?.rider);
  const note=aim && planned ? `${planned.name} · ${SCHOOL[aim.track].cue}` : undefined;
  const keepNote=card(label('Note to the keeper · optional'),
    choose('Planned knight',aim?.rider??'',[{id:'',text:'Decide in spring'},...g.house.knights.map(k=>({id:k.id,text:k.name}))],
      rider=>b.show({aim:rider?{rider,track:aim?.track??p?.gift??h.track}:undefined})),
    ...(aim?[choose('First lesson',aim.track,TRACKS.map(t=>({id:t,text:SCHOOL[t].name+' · '+SCHOOL[t].cue})),
      track=>b.show({aim:{...aim,track:TRACKS.find(t=>t===track)!}}))]:[]),
    soft('A reminder for the first lead and groundwork. You can still choose someone else. No duty or lesson is booked.'));
  const pay = () => b.act(bookCover(b.desk.game(),dam.page.id,sire.page.id,aim),`${p?.name} is in the book.`,{ tab:'foal',aim:undefined,...aim });
  if (!h.sure && !g.stud.plan && !g.brings.foal && coveringTime(g)) b.foot.append(press('Compare',()=>b.show({compare:true},true)));
  if (g.stud.plan || g.brings.foal) b.foot.append(press('To the yard',()=>b.show({tab:'foal'},true),null,true));
  else if (why) b.foot.append(press('Book a foal',()=>{},why.includes('related')?'Too close':why.includes('your own')?'Need a house horse':why));
  else if (h.sure) b.foot.append(press('Back',()=>b.show({})),press('Confirm',pay,null,true,fee?`Pay ${fee} crowns`:'No fee'));
  else b.foot.append(press('Book this pair',()=>b.show({sure:true},true),null,true,fee?`${fee} crowns`:'No fee'));
  const left=g.house.crowns-fee, wages=wageBill(g.house);
  if (h.sure && !why) return [
    paper(label('Review the booking'),title(`${dam.page.name} × ${sire.page.name}`),text(`${price}. ${fee} crowns in all.`),
      toned(wages && left<2*wages?'mixed':'good',`${left} crowns left · ${wages} in weekly wages${wages && left<wages?' · short of one week':wages && left<2*wages?' · less than two weeks in hand':''}`),
      ...(note?[text(`Keeper’s note · ${note}. Both choices can change in spring.`)]:[]),
      text(terms || 'Both parents are visitors or at grass. Your riding horses stay available.'),
      text(`The yard is reserved for ${p?.name} until adulthood. The pairing is final.`)),
    div('grid',candidate(b,mares,dam,true),candidate(b,sires,sire,false),quote),
  ];
  return [
    div('grid',candidate(b,mares,dam,true),candidate(b,sires,sire,false),quote),
    div('banner',el('strong',{text:price}),div('desc',why?toned('mixed',why):text(terms || 'Guests and retirees leave the stable free to ride.'))),
    ...(!why && p ? [keepNote] : []),
    guestBook(b),
    card(label('Reading the book'),text('★ is the family gift. One parent lends the gift, the other the habit. The foal takes a coat and build from one parent.'),
      soft('Ratings run from one to five. Lessons, upgrades and titles stay with the parent. This is the foal you will get. No second draw.'),
      soft('Book in weeks 10–12 or the following weeks 1–2. A living retiree can stand for two more seasons. Stables reduce the keeper’s fee.')),
  ];
}

function timeline(g: Game,p: Page): HTMLElement {
  const now = yardStage(g);
  const steps = [
    { id:'booked',title:'Foaling',note:'W3' },
    { id:'lead',title:p.foster?.name ?? 'First lead',note:'W4–6' },
    { id:'ground',title:p.ground?SCHOOL[p.ground].name:'Groundwork',note:'W7–9' },
    { id:'wean',title:now==='waiting'?'Needs stall':'Weaning',note:'W10–12' },
  ];
  return div('milestones',...steps.map(s=>el('div',{ class:'sb-step',attrs:s.id===now || (s.id==='wean' && now==='waiting')?{ 'aria-current':'step' }:{} },
    el('small',{text:s.note}),el('strong',{text:s.title}))));
}
function christen(b: Book,p: Page) {
  if (p.foaledAs) return soft(`Born ${p.foaledAs}. Named ${p.name} by the house.`);
  const input = el('input',{attrs:{ type:'text','aria-label':'Foal name',maxlength:'18',autocomplete:'off',placeholder:p.name }});
  const save = () => b.act(nameFoal(b.desk.game(),input.value),'The stud book has the new name.');
  input.addEventListener('keydown',e=>{ if(e.key==='Enter') { e.preventDefault(); save(); } });
  return div('list',label('Name once · optional'),div('row',input,press('Name',save)));
}

export function nurseryView(b: Book): HTMLElement[] {
  const g = b.desk.game(), { plan } = g.stud, stage = yardStage(g), p = youngster(g) ?? plan?.foal;
  if (!p) {
    b.foot.append(press('Choose a pair',()=>b.show({tab:'pair'},true),null,true));
    return [paper(label('The foaling yard'),title('Room for one youngster'),text('Choose parents in weeks 10–12 or the first two weeks of the following season. The foal arrives at the end of week 3.')),
      div('grid',card(label('Weeks 4–6'),title('First lead'),text('Give a knight a week to win the foal’s trust. Two steps towards trust, three with a matching trait.')),
        card(label('Weeks 7–9'),title('Groundwork'),text('Choose an exercise. It helps the horse learn one particular call when it is older.')),
        card(label('Weeks 10–12'),title('First saddle'),text('Keep a stall free. Every youngster starts plain, with a full riding life ahead.'))),
      soft('Bess Harrow raises a free foal if she is settled, helping and you leave her the choice. A house booking is yours even if the keeper moves on.')];
  }
  const subject = paper(label(stage==='booked'?'Due after week 3':'In the yard'),title(p.name),soft(birth(p)),portrait(b,p),pedigree(g,p),soft(HABITS[p.habit]));
  const details = card(label('The coming season'),title(roomForFoal(g)?'Stall available':'Stable full'),
    text(roomForFoal(g)?'Keep one free at year’s end.':'No rush. The keeper waits until a stall opens.'),
    soft(p.parents?'House foal. Safe even if Bess moves away.':'Bess’s foal. Keep her settled until the handover.'),
    ...(stage==='booked'?[soft(`${plan!.fee} crowns paid · season ${Math.ceil(plan!.due/SEASON.weeks)} foal`)]:[cut(),christen(b,p)]));
  const note=firstAim(p);
  if(note) details.append(cut(),label('Keeper’s note'),text(note),
    soft(g.house.knights.some(k=>k.id===p.aim?.rider)?'You can still change the rider or exercise.':'That knight has left. Choose a new rider.'));
  if(stage!=='booked') subject.append(press('Visit paddock',()=>{b.desk.home('foal'); b.desk.say(`Tap ${p.name} to return to the yard.`);}));
  let action: HTMLElement;
  if (stage==='booked') {
    action = card(label('While you wait'),title('Born after week 3'),text('Handle the foal in weeks 4–6. Make time for the knight you want to ride it.'),
      soft('Weeks 7–9 are for groundwork. If you miss a step, the youngster still grows up.'));
  } else if (stage==='lead' && !p.foster) {
    const k = today(b), match=firstLead(p,k);
    const affinity=g.house.knights.filter(r=>firstLead(p,r).trait).map(r=>r.name);
    action = card(label('First lead'),title('Who earns its trust?'),riderPicker(b,k,'One week of duty'),
      match.trait?toned('good',`${trait(match.trait).name} · 1 extra step`):soft(affinity.length?`A natural match · ${affinity.join(', ')}`:'No special match needed.'),
      text(`${match.steps} steps towards trust with ${k.name} on graduation.`));
    b.foot.append(press('Lead the foal',()=>b.act(handleFoal(b.desk.game(),k.id),`${k.name} is in the yard.`),whyNoHandler(g,k.id),true,`${k.name} · 1 week`));
  } else if (stage==='ground' && !p.ground) {
    action = card(label('Choose one exercise'),div('list',...TRACKS.map(k=>tile(b.here.track===k,()=>b.show({track:k}),
      div('stack',el('strong',{text:SCHOOL[k].ground}),el('small',{text:`${SCHOOL[k].name} · ${SCHOOL[k].cue}`}))))),
      soft('A head start in this lesson. No knight is needed.'));
    b.foot.append(press('Teach ' + SCHOOL[b.here.track].name,()=>b.act(teachGround(b.desk.game(),b.here.track),'The keeper has the exercise.'),null,true,'Keeps for life'));
  } else if (stage==='wean' && p.ground && g.farm.foalOats===p.id) {
    const k=today(b), lesson=SCHOOL[p.ground];
    action=card(label('First saddle · oats ready'),title(lesson.cue),riderPicker(b,k,'One week of duty'),
      text('Teach the first of three lessons before graduation. No crowns due. One more step towards trust.'));
    b.foot.append(press('First saddle',()=>b.act(firstSaddle(b.desk.game(),k.id),`${k.name} has started ${p.name} under saddle.`),whyNoSaddle(g,k.id),true,`${k.name} · 1 week`));
  } else {
    action = card(label('Yard notes'),title(stage==='waiting'?'Ready to ride':stage==='lead'?'Trust earned':stage==='ground'?'Exercise chosen':'Almost ready'),
      text(leadStory(p) ?? 'The keeper handled the youngster.'),
      ...(p.pad?[text(`Wool pad fitted by ${p.pad.name} · one step towards trust.`)]:[]),
      text(p.ground ? `${SCHOOL[p.ground].ground}. Stronger on ${SCHOOL[p.ground].cue} once schooled.` : stage==='lead'?'Choose an exercise in week 7.':'The keeper chose gentle walks.'),
      soft(stage==='waiting'?'Free a stall, then let the week turn.':'At the end of week 12 the keeper brings the youngster round.'));
  }
  if (stage==='ground' && p.ground && readyFood(g,'strip')?.kind==='oats') {
    action.append(text('Reserve oats by week 8 for a free first lesson under saddle.'));
    b.foot.append(press('To the kitchen',()=>b.desk.go('farm','kitchen'),null,true));
  }
  if (g.farm.foalOats===p.id && stage==='ground') action.append(soft('Oats ready. Come back in week 10 for the first saddle.'));
  if (p.lessons[0]) action.append(soft(`${SCHOOL[p.lessons[0].track].cue} learnt under ${p.lessons[0].name}.`));
  if (!b.foot.childElementCount) b.foot.append(press('Check stalls',()=>b.desk.go('armoury')));
  return [timeline(g,p),div('grid',subject,action,details)];
}
