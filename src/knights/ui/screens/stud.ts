// One book, four views. Only confirmed actions go into the house save.
import { ridePass, startJoust, withAsk, type JoustMatch } from '../../../match/joust';
import { el } from '../../../ui/dom';
import { bids } from '../../game/buyers';
import { isHorse, thingIn } from '../../armoury';
import { coveringTime, papers, partnerFor, practiceRide, type Desk, type Game, type OpenScreen } from '../../game';
import { beforeBirth, yardPreference } from '../stud/plan';
import { watchFilm } from '../stud/film';
import { openJoust } from '../../joust';
import { SCHOOL, type Track } from '../../stud';
import { crowns } from '../faces';
import { houseAudio } from '../settings';
import { button, iconButton, picker, screen } from '../parts';
import { nurseryView, pairView } from '../stud/nursery';
import { div, images, type Book, type Tab } from '../stud/parts';
import { bestRider, linesView, stableView } from '../stud/stable';
import { STUD_CSS } from '../stud/style';

const TABS = [
  { id:'school',label:'School' }, { id:'pair',label:'Pair' },
  { id:'foal',label:'Foal' }, { id:'lines',label:'Lines' },
] as const;
const views = { school:stableView, pair:pairView, foal:nurseryView, lines:linesView };

export function open(desk: Desk<Game>,about?: string): OpenScreen {
  if (!document.getElementById('kn-stud')) document.head.append(el('style',{ text:STUD_CSS,attrs:{ id:'kn-stud' } }));
  const g = desk.game(), art = images(g), body = div('body'), money = div('row'), foot = div('foot');
  const results=!!about?.startsWith('results|');
  const at=results?about!.slice(8):about?.startsWith('line|')?about.slice(5):undefined;
  const find = isHorse(thingIn(g.armoury,about)) ? about : !about && !g.brings.foal?bids(g)[0]?.id:undefined;
  const newest = [...g.armoury.things.filter(isHorse)].reverse().find(t=>papers(g,t.id)?.born);
  const horse = find ?? newest?.id ?? g.armoury.things.find(isHorse)?.id ?? '';
  const p = papers(g,horse), track = p?.focus ?? p?.gift ?? 'pace';
  const preset=about?.startsWith('breed|')?partnerFor(g,about.slice(6)):beforeBirth(g,about);
  const tab = at?'lines':preset ? 'pair' : TABS.find(t=>t.id===about)?.id ?? (find?'school':g.brings.foal || g.stud.plan?'foal':coveringTime(g)?'pair':'school');
  let playing: {close():void} | undefined;
  const practice = el('div',{ class:'kh-fill sb-practice' });
  const leaveTrial = () => {
    playing?.close(); playing = undefined; practice.replaceChildren(); practice.remove(); node.hidden = false;
  };
  const trial = (horseId: string,riderId: string,focus: Track) => {
    const game = desk.game(), fixture = practiceRide(game,horseId,riderId,focus);
    if (!fixture) { desk.say('Choose a rested horse and a knight at home.'); return; }
    const record = papers(game,horseId)!, cue = SCHOOL[focus].cue;
    node.hidden = true; root.append(practice);
    const recap = (match: JoustMatch) => {
      playing?.close(); playing=undefined;
      const used = match.passes.filter(pass=>pass.calls.left===SCHOOL[focus].call);
      const changed = used.filter(pass=>pass.fired.some(f=>f.side==='left' && f.id===`school-${focus}`));
      const close = button('Back to school',leaveTrial,{kind:'main'});
      practice.replaceChildren(screen({ title:'Practice report',back:{name:'Back to school',go:leaveTrial},
        body:[el('section',{class:'kn-card kn-paper sb-card'},el('h2',{text:`${match.riders.left.name} & ${record.name} · ${match.score.left}–${match.score.right}`}),
          el('p',{text:`${cue} used on ${used.length} of ${match.passes.length} passes.`}),
          el('p',{text:changed.length?`The schooling changed a strike on ${changed.length} ${changed.length===1?'pass':'passes'}.`:
            'The lesson changed no strikes this time. The other rider’s call still matters.'}),
          el('p',{text:SCHOOL[focus].lesson}),el('small',{text:'Practice only. The day, your purse and both riders are as you left them.'}))],
        left:[button('Ride again',()=>{ leaveTrial();trial(horseId,riderId,focus); }).node],right:[close.node] }));
    };
    playing = openJoust(practice,{ joust:startJoust(fixture),figures:fixture.figures,occasion:`Practice · ${record.name}`,
      field:'pigfair',speed:1.5,words:true,audio:houseAudio(),tools:{start:[iconButton('‹','Back to school',leaveTrial)]},
      onCall:(call,before,move)=>ridePass(before,{left:withAsk(call,move)}), endings:[{label:'See report',act:recap}] });
  };
  const b: Book = {
    desk,foot,stall:art.stall,trial,
    watch(page,skill=false){
      if(playing||(skill?!page.proof:!page.film||!page.best))return;
      node.hidden=true;root.append(practice);
      playing=watchFilm(practice,page,skill,leaveTrial);
    },
    here:{ tab,horse,rider:bestRider(g,horse,track),track,line:at ?? horse,results,dam:'',sire:'',sure:false,...preset,...(tab==='foal'?yardPreference(g):{}) },
    show(change,top=false) {
      b.here = { ...b.here, sure:false,dealing:false, ...(change.tab?{compare:false,results:false}:{}), ...change };
      draw();
      const area = body.closest('.kn-body');
      if (top && area) area.scrollTop=0;
    },
    act(done,said,move={}) {
      if (!done.ok) { desk.say(done.message); return; }
      b.here = { ...b.here,sure:false,...move };
      desk.set(done.game);
      desk.say(said);
    },
  };
  const nav = picker<Tab>('Stud book pages',TABS,key=>b.show({tab:key,...(key==='foal'?yardPreference(desk.game()):{})},true));
  nav.node.classList.add('sb-tabs');
  const node = screen({ title:'Stud book',back:{ name:'Back to the armoury',go:()=>desk.go('armoury',b.here.horse) },
    status:[money],body:[body],left:[nav.node],right:[foot] });
  node.classList.add('sb-book');
  const root=el('div',{class:'kh-fill'},node);
  function draw() {
    const { house:h } = desk.game();
    money.replaceChildren(el('span',{text:`S${h.season} · W${h.week}`}),crowns(h.crowns));
    art.clear(); nav.show(b.here.tab); foot.replaceChildren();
    body.replaceChildren(...views[b.here.tab](b));
  }
  draw();
  return { node:root,changed:draw,close:()=>{ playing?.close(); art.stop(); } };
}
