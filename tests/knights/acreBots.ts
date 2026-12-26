// ACRE_SURVEY=48 ACRE_YEARS=6 npx vite-node tests/knights/acreBots.ts
// Same starting house, weekly choices and seeds as the normal career survey. No fixture grants.
import * as G from '../../src/knights/game';
import { bids, acceptBid } from '../../src/knights/game/buyers';
import { turnOf, wageBill } from '../../src/knights/house';
import { coloursOf, familyOf, firstLead } from '../../src/knights/stud';
import { mean, middle, play, PLANS } from './gameBots';

export const styles=['ordinary','winter','stud','earlyStud','rivalStud','meadow','market','orchard'] as const;
type Style=typeof styles[number];

function checkSave(g:G.Game) {
  const s=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS)) {
    const why=check?.(s[id]);
    if (why) throw Error(`${g.house.seed} · ${turnOf(g.house)} · ${id} · ${why}`);
  }
  if(!G.gameFrom(s)) throw Error('Unreadable end-of-year save');
}

export function career(seed:number,years:number,style:Style) {
  let first=0, pairs=0, sown=0, yards=0, events=0, early=0, leads=0, lessons=0, lambs=0, pads=0, paid=0, stuck=0;
  const offered=new Set<string>(), hungry=new Set<number>(), invitations=new Set<string>(), openings=new Set<number>(), taught=new Set<string>();
  let orchards=0, orders=0, pieRevenue=0, riding=0, family=0;
  const settled=new Set<string>();
  function scout(g:G.Game) {
    const stall=g.farm.orchard?.stall;
    if(stall?.receipt && !settled.has(stall.event)){
      settled.add(stall.event);
      pieRevenue+=stall.receipt.total;
      if(stall.receipt.rider)riding++;
      if(stall.receipt.horse)family++;
    }
    for (const v of g.stud.visits??[]) invitations.add(v.house+'#'+v.turn);
    if(G.rivalVisits(g).some(v=>!v.why)) openings.add(g.house.season);
    for (const [id,b] of Object.entries(g.houses.books)) if(b.gear.school?.paid) taught.add(id+'#'+b.gear.school.paid);
  }
  const out=play(seed,years,PLANS.sensible,undefined,undefined,{
    after(){ events++; },
    week(g) {
      const {week:w,knights}=g.house, turn=turnOf(g.house);
      scout(g);
      if(g.estate.short) hungry.add(g.estate.short);
      if(w===12) checkSave(g);
      if(style==='ordinary') return g;
      if(style==='market'||style==='stud'){
        const first=bids(g)[0];
        if(first) {
          offered.add(first.id);
          if(style==='market'){
            const traded=acceptBid(g,first);
            if(!traded.ok)throw Error(traded.message);
            g=traded.game;
          }
        }
      }
      const take=(r:G.YardAction,reserve=4)=>{
        if(!r.ok || (r.game.house.crowns<g.house.crowns &&
            r.game.house.crowns<reserve*wageBill(g.house))) return false;
        paid+=g.house.crowns-r.game.house.crowns;
        g=r.game;
        return true;
      };
      if(G.firstHelping(g)) take(G.sowCrop(g,'turnips'));
      const waitForVisit=style==='rivalStud';
      const meadow=style==='meadow', orchard=style==='orchard';
      const breed=style==='stud' || style==='market' || style==='earlyStud' || waitForVisit || meadow || orchard;
      if (breed && (!waitForVisit||w<=2) && G.coveringTime(g) && !g.stud.plan && !g.brings.foal && G.roomForFoal(g)) {
        const available=(sex:'mare'|'stallion')=>G.studList(g,sex).filter(c=>!c.why);
        const sires=available('stallion');
        const choices=available('mare').flatMap(a=>sires.map(b=>({
          guest:waitForVisit && (a.from==='rival'||b.from==='rival')?1:0,
          dam:a.page.id,sire:b.page.id,born:Math.max(a.page.born??0,b.page.born??0),
          fee:a.fee+b.fee,away:Number(a.from==='home')+Number(b.from==='home'),
        })));
        choices.sort((a,b)=>b.guest-a.guest || b.born-a.born || a.fee-b.fee || a.away-b.away);
        for(const p of choices) if(take(G.bookCover(g,p.dam,p.sire),style==='earlyStud' && !first?2:4)) {first ||=turn; pairs++; break;}
      }
      if(G.inBlossom(g)) {
        if(orchard && !g.farm.strip){
          const firstName=G.nameplates(g).find(p=>p.born);
          const established=g.farm.orchard;
          if((established||firstName) && take(G.sowCrop(g,'apples',established?.horse??firstName?.id))){
            sown++;
            if(!established)orchards++;
          }
        }
        if(!g.farm.strip && take(G.sowCrop(g,breed && g.stud.plan ? meadow?'hay':'oats':'turnips'))) sown++;
        const animal=orchard && g.farm.strip?.kind==='apples' && !g.farm.strip.used?'pigs':meadow && g.stud.plan?'sheep':G.yardCost(g,'ducks')===0?'ducks':G.yardCost(g,'bees')===0?'bees':'cattle';
        if(!g.farm.yard && take(G.tendYard(g,animal))) yards++;
      }
      if(!breed) return g;
      if(w===1 && G.yardStage(g)==='waiting') stuck++;
      const f=G.youngster(g);
      if(f && (w===5 || w===6) && !f.foster) {
        const riders=[...knights].sort((a,b)=>firstLead(f,b).steps-firstLead(f,a).steps);
        if(riders.some(k=>take(G.handleFoal(g,k.id)))) leads++;
      }
      if(f && [7,8].includes(w)) {
        if(!f.ground) take(G.teachGround(g,f.gift));
        if(!g.farm.foalOats) take(G.saveFoalOats(g));
      }
      if(orchard && (w===7 || w===8)) take(G.holdApples(g));
      if(orchard && w===9 && g.farm.fruit) {
        const day=G.pieFairs(g)[0];
        if(day && take(G.bakePies(g,day.id)))orders++;
      }
      if(meadow && w===9 && take(G.hayFor(g,'young'))) {
        lambs++;
        const riders=[...knights].sort((a,b)=>Number(f?.foster?.id===b.id)-Number(f?.foster?.id===a.id));
        if(riders.some(k=>take(G.fitPad(g,k.id)))) pads++;
      }
      if(f && w>=10 && g.farm.foalOats) {
        const riders=[...knights].sort((a,b)=>Number(f.foster?.id===b.id)-Number(f.foster?.id===a.id));
        if(riders.some(k=>take(G.firstSaddle(g,k.id)))) early++;
      }
      // One paid lesson for a youngster that reached adulthood without the oats.
      if (w===2 || w===3) {
        const p=[...g.stud.pages].reverse().find(o=>o.born && !o.lessons.length && g.armoury.things.some(t=>t.id===o.id));
        if(p && knights.some(k=>take(G.schoolHorse(g,p.id,k.id,p.ground??p.gift)))) lessons++;
      }
      return g;
    }
  });
  const g=out.game, pages=g.stud.pages, foals=pages.filter(p=>p.born);
  if(g.estate.short) hungry.add(g.estate.short);
  scout(g);
  checkSave(g);
  const chosen=foals.filter(p=>p.parents);
  const sales=chosen.flatMap(p=>p.sale?[p.sale]:[]);
  const awards=chosen.filter(p=>p.cups).map(p=>coloursOf(pages,p.id)!).filter(a=>a.line.length>1);
  const end=out.seasons[out.seasons.length-1]!;
  const films=chosen.filter(p=>p.film).length, examples=chosen.filter(p=>p.proof).length;
  const remembered=chosen.flatMap(p=>p.runs?.flatMap(r=>r.bouts.flatMap(b=>b.lesson?[b.lesson]:[]))??[]);
  const applied=remembered.reduce((n,l)=>n+l.applied,0);
  const used=remembered.reduce((n,l)=>n+l.used,0), changed=remembered.reduce((n,l)=>n+l.changed.length,0);
  const characters=JSON.stringify(G.saveOf(g)).length;
  if(settled.size!==orders)throw Error(`Unsettled kitchen order for ${seed} · ${settled.size} of ${orders}`);
  return {seed,style,first,orchards,orders,riding,family,pieRevenue,films,examples,used,applied,changed,characters,pairs,sown,yards,paid,early,leads,lessons,lambs,pads,stuck,events,champions:awards.length,shared:awards.filter(a=>a.shared).length,hungry:hungry.size,owing:out.owing,
    offered:offered.size,sales:sales.length,saleRevenue:sales.reduce((n,s)=>n+s.price,0),
    rematches:sales.filter(s=>s.return).length,beaten:sales.filter(s=>s.return?.won).length,
    crowns:end.crowns,bill:end.bill,knights:end.knights,renown:end.renown,earned:end.earned,buildings:end.buildings,
    invited:invitations.size,rivalLessons:taught.size,openSprings:openings.size,visitingParents:pages.filter(p=>p.invitation).length,
    young:foals.length,descendants:chosen.length,trained:chosen.filter(p=>p.lessons.length).length,
    free:foals.length-chosen.length,chosenStarts:chosen.reduce((n,p)=>n+p.starts,0),chosenWins:chosen.reduce((n,p)=>n+p.cups,0),
    starts:foals.reduce((n,p)=>n+p.starts,0),wins:foals.reduce((n,p)=>n+p.cups,0),
    generation:Math.max(1,...foals.map(p=>familyOf(pages,p.id)!.generation))};
}

export function survey(n:number,years:number,start=1) {
  const rows=styles.flatMap(style=>Array.from({length:n},(_,i)=>career(start+i,years,style)));
  return summary(rows,n,years,start);
}

/** Combine disjoint seed ranges without averaging their medians or rounding the means twice. */
export function summary(rows:ReturnType<typeof career>[],n:number,years:number,start=1) {
  const report=styles.map(style=>{
    const games=rows.filter(r=>r.style===style);
    const bookings=games.map(r=>r.first).filter(Boolean);
    const averages=Object.fromEntries(Object.keys(games[0]).filter(k=>k!=='style' && k!=='seed' && k!=='first')
      .map(k=>[k,+mean(games.map(r=>Number(r[k as keyof typeof r]))).toFixed(2)]));
    return {style,means:averages,booked:bookings.length,firstByTurn12:bookings.filter(t=>t<=12).length,
      medianFirst:bookings.length?middle(bookings):null,generations3:games.filter(g=>g.generation>=3).length,
      generations4:games.filter(g=>g.generation>=4).length,started:games.filter(g=>g.starts).length,
      won:games.filter(g=>g.wins).length,chosenDebut:games.filter(g=>g.chosenStarts).length,chosenWin:games.filter(g=>g.chosenWins).length,hadVisitor:games.filter(g=>g.visitingParents).length,rivalLearnt:games.filter(g=>g.rivalLessons).length,
      planted:games.filter(g=>g.orchards).length,bookedStall:games.filter(g=>g.orders).length,
      stalls:games.reduce((n,g)=>n+g.orders,0),rodeForPies:games.reduce((n,g)=>n+g.riding,0),
      earnedFamilyShare:games.reduce((n,g)=>n+g.family,0),grossPies:games.reduce((n,g)=>n+g.pieRevenue,0),
      received:games.filter(g=>g.offered).length,sold:games.filter(g=>g.sales).length,returned:games.filter(g=>g.rematches).length,beatUs:games.filter(g=>g.beaten).length,
      keptFilms:games.filter(g=>g.films).length,withProof:games.filter(g=>g.examples).length,
      applied:games.reduce((n,g)=>n+g.applied,0),rememberedCalls:games.reduce((n,g)=>n+g.used,0),
      changedStrikes:games.reduce((n,g)=>n+g.changed,0),longestSave:Math.max(...games.map(g=>g.characters)),
      wonAgain:games.filter(g=>g.champions).length,sameRider:games.filter(g=>g.shared).length,
      short:games.filter(g=>g.hungry).length,arrears:games.filter(g=>g.owing).length};
  });
  return {n,years,start,report,rows};
}
const n=Number(process.env['ACRE_SURVEY']??0);
if(n>0) console.log(JSON.stringify(survey(n,Number(process.env['ACRE_YEARS']??6),Number(process.env['ACRE_START']??1)),null,2));
