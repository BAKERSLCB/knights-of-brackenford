/// <reference types="vite/client" />
import { bannerArt, buildingArt, keepsakeArt, livery, showgroundArt, stallArt } from '../../../art/knights';
import { marketArt } from '../../../art/knights/village/produce';
import { el } from '../../../ui/dom';
import { gameFrom, isOpen, saveOf, type Game, type Desk } from '../../../knights/game';
import { turnOf } from '../../../knights/house';
import { toCanvas } from '../../../knights/joust/canvas';
import { GAME_CSS } from '../../../knights/ui/gameStyle';
import { openGame } from '../../../knights/ui/shell';
import { ensureHouseStyles } from '../../../knights/ui/style';
import { STORIES, goTo, guide, newStart, travelTarget, type Story } from './scenarios';
import { shelf,temporary } from './store';
import './sleeve.css';

declare const __LAST_MONDAY__: Game;
const main=document.getElementById('morning')!, host=document.getElementById('house')!;
const colours=livery('lastlight-teal');
const box=(style:string,...nodes:(string|Node)[])=>el('div',{class:style},...nodes);
const span=(text:string,style='')=>el('span',{text,class:style});
const para=(text:string,style='')=>el('p',{text,class:style});
const action=(text:string,click:()=>void,style='alternate')=>el('button',{text,onClick:click,class:style,attrs:{type:'button'}});
const error=el('p',{class:'error',attrs:{role:'alert'}});
const research='Most stories use a fixed draw, extra crowns and long contracts. One place left starts from a normal season. The gold arrow plays through the weeks between decisions. A new house uses the usual rules.';
let pending=false;

function pop(title:string,details:Node[],actions:HTMLElement[]) {
  const dialog=el('dialog',{},el('h2',{text:title}),...details,box('actions',...actions));
  dialog.addEventListener('close',()=>dialog.remove());
  main.append(dialog); dialog.showModal();
  return dialog;
}
function confirm(title:string,words:string,label:string,next:()=>void) {
  const d=pop(title,[para(words)],[action('Back',()=>d.close()),action(label,()=>{d.close();next();},'gold')]);
}

function run(id:Story,desk:Desk<Game>,suggestion?:string) {
  const panel=box('bar'), screens=guide(id,desk.game());
  main.replaceChildren(panel,box('flip','Turn your phone sideways for the village and the lists.'));
  document.documentElement.style.overflow='hidden';
  let timer=0;
  const render=()=>{
    if(!panel.isConnected) return;
    const g=desk.game(), stop=guide(id,g);
    const practice=!!host.querySelector('.sb-practice');
    const film=!!host.querySelector('.sb-cinema');
    const visit=(screen=stop.screen,about?:string)=>{
      if (desk.game().competitions.running && screen!=='contest') return;
      if (screen==='village') desk.home();
      else desk.go(screen,about);
    };
    const showTarget=()=>visit(stop.screen,stop.about);
    const advance=()=>{
      if (!panel.isConnected || host.querySelector('.sb-practice')) return;
      const live=desk.game(), target=travelTarget(id,g,live);
      if (!target || target<=turnOf(live.house)) {render();return;}
      if (!desk.saveNow()) return;
      const future=goTo(live,target);
      if(future===live) return;
      desk.home();
      desk.set(future);
      if(!desk.saveNow()) return;
      const there=guide(id,future);
      visit(there.screen,there.about);
      render();
    };
    const guideBox=()=>{
      const go=(screen:string,about?:string)=>{d.close();visit(screen,about);};
      const stuff=[para(film?'A recording from the stud book. Use Replay or the back arrow. The lesson comparison changes a single pass on screen. The result stays as it was.':practice?'Finish or close the practice joust before moving on. Nothing here changes the house.':stop.text)];
      if (id!=='career') stuff.push(para('Only this preview has the gold travel button. It runs the intervening weeks, including wages, harvests and any missed events. You can always use the normal village controls.','note'));
      const d=pop(stop.title,stuff,[action('Back',()=>d.close()),
        ...(!practice && !g.competitions.running?[action('Village',()=>go('village')),
          ...(turnOf(g.house)>=4?[action('Stud book',()=>go('stud')),action('Work orders',()=>go('workshop'))]:[]),
          ...(isOpen(g,'court')?[action('Kitchen',()=>go('farm','kitchen')),action('Winter',()=>go('farm','winter'))]:[])]:[]),
        ...(!practice?[action('Show me',()=>go(stop.screen,stop.about),'gold')]:[])]);
    };
    const guideButton=action('',guideBox,'context');
    guideButton.append(el('strong',{text:film?'Replay':practice?'Friendly':stop.title}),span(film?'A replay from your stud book.':stop.text));
    guideButton.setAttribute('title',stop.text);
    const more=action('Guide',guideBox,'to');
    const village=action('Village',()=>visit('village'),'to');
    const home=action('Stories',()=>desk.leave(),'to');
    const skip=()=>{
      if(!stop.warning) {advance();return;}
      const actions=[action('Back',()=>d.close())];
      if(stop.warning.includes('miss sowing')) actions.push(action('Visit the farm',()=>{d.close();visit('farm','strip');}));
      if(stop.warning.includes('skip the tournament')) actions.push(action('Find the event',()=>{d.close();showTarget();}));
      actions.push(action('Travel on',()=>{d.close();advance();},'gold'));
      const d=pop('Travel on?',[para(stop.warning)],actions);
    };
    const travel=stop.next && !practice && !g.competitions.running ? action(`${stop.step ?? 'Next'}  →`,skip,'next') : null;
    if (travel) {
      const weeks=stop.next!-turnOf(g.house);
      travel.title=`Advance ${weeks} ${weeks===1?'week':'weeks'}. Wages and ordinary events still apply.`;
      // An entry and a result share a doorway. A stray second tap must never skip a second stop.
      const until=performance.now()+350;
      travel.addEventListener('click',e=>{if(performance.now()<until)e.stopImmediatePropagation();},{capture:true});
    }
    const shortcut=stop.title==='Quarter-Day' && g.farm.strip?.kind==='oats' && !g.farm.strip.used ? action('Kitchen',()=>visit('farm','kitchen'),'to'):
      action(stop.screen==='farm'?'Farm':stop.screen==='stud'?'Stud book':stop.screen==='workshop'?'Orders':'Find it',showTarget,'to');
    panel.replaceChildren(home,guideButton,more,
      ...(!g.competitions.running && !practice?[village,shortcut]:[]),
      ...(travel?[travel]:[]));
  };
  const change=desk.set;
  desk.set=next=>{change(next); if(timer) cancelAnimationFrame(timer);timer=requestAnimationFrame(render);};
  const landing=desk.game();
  // A shared forecast may preselect the first visit. An existing booking or later week always wins.
  const showPair=suggestion && id==='tour' && turnOf(landing.house)===10 &&
    !landing.stud.plan && !landing.brings.foal && !landing.competitions.running;
  if (screens.screen!=='village') desk.go(screens.screen,showPair?'pair?'+suggestion:screens.about);
  const observer=new MutationObserver(()=>{
    if (!panel.isConnected) {observer.disconnect();return;}
    const trial=!!host.querySelector('.sb-practice');
    if (trial!==panel.classList.contains('practice')) {panel.classList.toggle('practice',trial);render();}
  });
  observer.observe(host,{childList:true,subtree:true});
  render();
}

async function start(id:Story,name?:string,suggestion?:string) {
  if(pending) return;
  pending=true; error.textContent='';
  try {
    const saves=shelf(id), slot=saves.list()[0]!;
    if(slot.status!=='empty' && slot.status!=='ready') throw Error(slot.message);
    const fresh=slot.status==='empty'?newStart(id,name ?? 'House of the Oak',id==='career'?1+Math.floor(Math.random()*1000000):undefined,id==='race'?structuredClone(__LAST_MONDAY__):undefined):undefined;
    if (fresh) {
      const result=await saves.start(1,saveOf(fresh));
      if(!result.ok) throw Error(result.message);
      run(id,openGame(host,result.house,fresh,menu),suggestion);
    } else {
      const result=await saves.open(1);
      if(!result.ok) throw Error(result.message);
      const g=gameFrom(result.sections);
      if (!g) {result.house.close();throw Error('The save would not open.');}
      run(id,openGame(host,result.house,g,menu),suggestion);
    }
  } catch(e) {
    error.textContent=e instanceof Error?e.message:'The game could not start.';
    if (!error.isConnected) main.append(error);
    error.scrollIntoView({block:'nearest'});
  } finally {pending=false;}
}
function freshHouse() {
  const input=el('input',{attrs:{type:'text',maxlength:'24','aria-label':'House name',placeholder:'House of the Oak'}});
  const launch=()=>{const name=input.value.replace(/\s+/g,' ').trim()||'House of the Oak';d.close();void start('career',name);};
  const d=pop('Name your house',[para('A new career in the teal colours. The farm and stud book open as your household grows.'),input],
    [action('Back',()=>d.close()),action('Begin',launch,'gold')]);
  input.addEventListener('keydown',e=>{if(e.key==='Enter') launch();});input.focus();
}
const picture=(id:Story,i=0)=>{
  if(id==='orchard')return marketArt('apples');
  if(id==='lamb'||id==='snow') return marketArt(id==='lamb'?'sheep':'cattle');
  if(id==='tour') return stallArt(colours,{coat:'dun',step:1},i,'goose');
  if(id==='regret') return stallArt(livery('shadow'),{coat:'chestnut',step:0},i,'star');
  if(id==='stride') return stallArt(colours,{coat:'roan',step:0},i,'star');
  if(id==='lines') return stallArt(colours,{coat:'black',step:2},i,'star');
  if(id==='table') return showgroundArt(colours,{heads:275,extra:'pies'});
  if(id==='bid') return stallArt(livery('lastlight-ruby'),{coat:'dun',step:0},i,'goose');
  if(id==='race') return keepsakeArt({id:'goose',honk:true});
  if(id==='lists') return showgroundArt(colours,{heads:380,extra:'minstrels'});
  if(id==='tack'||id==='iron'||id==='ash') return buildingArt(id==='tack'?'stables':id==='iron'?'smithy':'fletcher',colours).buf;
  if(id==='ford') return keepsakeArt({id:'goose',honk:i===3});
  return buildingArt(id==='career'?'keep':'mill',colours,id==='career'?'blossom':'harvest').buf;
};
function menu(){
  document.documentElement.style.overflow='';
  const emblem=toCanvas(bannerArt('lastlight-teal',{pattern:'quarters',badge:'goose'}));
  const mast=el('header',{class:'mast'},emblem,el('h1',{text:'Knights of Brackenford'}),span('The stud book','stitch'));
  const moving:{el:HTMLCanvasElement;frames:HTMLCanvasElement[]}[]=[];
  const cards=STORIES.map(s=>{
    const listing=shelf(s.id).list()[0]!, saved=listing.status==='ready', hero=s.id==='tour';
    const copy=saved ? `Resume · S${listing.summary.season} W${listing.summary.week} · ${listing.summary.crowns} crowns` : '';
    const button=action('',()=>s.id==='career' && !saved?freshHouse():void start(s.id),'start');
    const art=toCanvas(picture(s.id));
    if(s.id==='tour'||s.id==='lines'||s.id==='regret'||s.id==='stride') moving.push({el:art,frames:Array.from({length:8},(_,j)=>toCanvas(picture(s.id,j)))});
    art.setAttribute('aria-hidden','true');
    const words=el('span',{class:'words'},el('b',{text:s.title}),span(s.tip),...(!hero && copy?[span(copy,'resume')]:[]));
    if(hero) button.append(span('Guided season · start here','sig'),art,words,span(copy||'Enter the stud book  →','gold'));
    else button.append(el('span',{class:'mini'},art),words,span('›','arrow'));
    const item=box('choice'+(hero?' hero':''),button);
    if(listing.status!=='empty'){
      const reset=action('↺',()=>confirm(`Restart ${s.title}?`,'This replaces only the local progress for this story. All other houses stay as they are.','Restart',async()=>{
        const cleared=await shelf(s.id).delete(1);
        if (!cleared.ok) {error.textContent=cleared.message;return;}
        menu(); if (s.id==='career') freshHouse(); else await start(s.id);
      }),'reset');
      reset.title='Restart this story';reset.setAttribute('aria-label','Restart '+s.title);item.append(reset);
    }
    return item;
  });
  const footer=box('fine',para(research),el('p',{},el('strong',{text:temporary?'Session only. ':'Offline · autosaves here. '}),
    temporary?'This browser has disabled storage. Keep the file open to continue.':'Each story has a separate save. Use ↺ to start that story over.'));
  const shops=box('shops',...cards.slice(6,9));
  const after=box('work-sign',span('Beyond the lists','stitch'),span('The choices that last into spring'));
  const sign=box('work-sign',span('Village commissions','stitch'),span('One order · three uses'));
  main.replaceChildren(box('deck',box('spread',mast,box('opening',cards[0]!,box('col',...cards.slice(1,6))),sign,shops,after,box('shops endings',...cards.slice(9,12)),box('shops endings',...cards.slice(12)),footer,error)));
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let f=0;
    const clock=window.setInterval(()=>{
      if(!mast.isConnected) {window.clearInterval(clock);return;}
      if(document.hidden)return;
      for(const [i,s] of moving.entries()){
        const context=s.el.getContext('2d')!;
        context.clearRect(0,0,s.el.width,s.el.height);context.drawImage(s.frames[(f+i*4)%8]!,0,0);
      }
      f++;
    },190);
  }
}
ensureHouseStyles();
document.head.append(el('style',{text:GAME_CSS}));
menu();

// A local play guide can open a specific story. Only accept a known id. Opening a link never resets a save.
const [slug,suggestion]=location.hash.split('?');
const jump=STORIES.find(s=>'#'+s.id===slug);
if(jump) {
  try {history.replaceState(null,'',location.href.split('#')[0]!);} catch { /* Some local files have no writable history. */ }
  if(jump.id==='career' && shelf(jump.id).list()[0]?.status==='empty') freshHouse();
  else void start(jump.id,undefined,suggestion);
}
