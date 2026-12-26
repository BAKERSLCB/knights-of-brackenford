// A recording has no desk and no competition controls. Replaying only resets a local clock.
import { CALL_INFO, other, type Side } from '../../../match/joust';
import { el } from '../../../ui/dom';
import { JoustScene } from '../../joust/scene';
import { filmOf } from '../../joust/script';
import { SCHOOL, type Page } from '../../stud';
import { isCalm } from '../motion';
import { button, screen } from '../parts';
import { houseAudio } from '../settings';
import { date } from './results';

const strike={miss:'Miss',glance:'Glance',shatter:'Broken lance',crack:'Cracked shield',unhorse:'Unhorsed rival'};
export function watchFilm(host:HTMLElement,page:Page,skill:boolean,back:()=>void) {
  const proof=skill?page.proof:undefined;
  const clip=proof??page.film!, best=proof??page.best!;
  const {field,left,right,side,label}=clip;
  const cast={left,right}, foe=other(side),subject=proof?SCHOOL[proof.track].name:'';
  const still=isCalm(), audio=houseAudio();
  let plain=false, pass=clip.pass, film=filmOf(pass,pass.speed,pass.winner,still);
  const canvas=el('canvas',{attrs:{'aria-hidden':'true'}});
  const scene=new JoustScene(canvas,still);
  const job=pass.lessons?.[side]?.changed.includes(pass.number);
  const name=(s:Side)=>s===side?`${cast[s].name} on ${page.name}`:cast[s].name;
  const who=(s:Side)=>el('div',{class:'sb-cast'},el('strong',{text:name(s)}),
    el('small',{text:CALL_INFO[pass.calls[s]].name}));
  const title=label || 'Joust';
  const opening=`${title} · Pass ${pass.number}`;
  const result=()=>{
    const points=`${pass.score[side]}–${pass.score[foe]}`;
    if(proof)return points+(pass.fallen?` · ${cast[pass.fallen].name} fell`:'');
    const outcome=pass.fallen?cast[foe].name+' fell':points;
    return `${cast[side].name} won · ${outcome}${job?' · Lesson changed a strike':''}`;
  };
  const mark=el('strong',{text:opening,class:'sb-score',attrs:{role:'status'}});
  const head=el('div',{class:'sb-strip'},who('left'),mark,who('right'));
  const venue=el('div',{class:'sb-field'},canvas);
  let paused=false,closed=false,request=0,then=0,hit=false;
  const rate=1.75;
  const hold=button('Pause',pause), control=hold.node.querySelector('.kn-label')!;
  const play=button('Replay',roll,{kind:'main'});
  const titleCard=el('span',{class:'sb-place',text:date(best.turn)+' · '+best.title});
  const toggle=button('Without '+subject,()=>{
    if(!proof)return;
    plain=!plain;
    pass=plain?proof.plain:clip.pass;
    film=filmOf(pass,pass.speed,pass.winner,still);
    roll();
  });
  const panel=screen({title:page.name+' · First cup',back:{name:'Back to results',go:back},
    status:proof?[titleCard,toggle.node]:[titleCard],body:[venue],left:[hold.node],right:[play.node]});
  if(proof)panel.classList.add('sb-comparison');
  const headings=head.querySelectorAll('small');
  const displays=(show:boolean)=>{
    if(!proof)return;
    panel.querySelector('h1')!.textContent=page.name+(plain?' · Without ':' · With ')+subject;
    panel.setAttribute('aria-label',panel.querySelector('h1')!.textContent!);
    toggle.node.querySelector('.kn-label')!.textContent=(plain?'With ':'Without ')+subject;
    panel.classList.toggle('sb-if',plain);
    const words=(s:Side)=>show?strike[pass.strikes[s].outcome]:CALL_INFO[pass.calls[s]].name;
    headings[0]!.textContent=words('left');
    headings[1]!.textContent=words('right');
  };
  panel.classList.add('sb-cinema');
  panel.querySelector('.kn-thumbs')!.insertBefore(head,play.node.parentElement!);
  host.replaceChildren(panel);
  scene.setCast({figures:cast,houses:{left:left.house,right:right.house},field});
  function size(){
    if(closed||!venue.clientHeight||!venue.clientWidth)return;
    scene.resize(venue.clientWidth,venue.clientHeight,0,venue.clientHeight,window.devicePixelRatio);
    scene.draw();
  }
  const observer=new ResizeObserver(size);
  observer.observe(venue);
  function pause(){
    if(closed)return;
    if(scene.time>=film.length){back();return;}
    paused=!paused;
    if(paused){
      cancelAnimationFrame(request);
      audio.leave();
      control.textContent='Resume';
    }else{
      audio.play(film,pass.seed+pass.number);
      control.textContent='Pause';
      then=performance.now();
      request=requestAnimationFrame(tick);
    }
  }
  function tick(now:number){
    if(paused||closed)return;
    const delta=Math.max(0,Math.min(100,now-then)); then=now;
    scene.tick(rate*delta,delta);
    scene.draw();
    audio.tick(scene.time,rate);
    if(!hit&&scene.time>=film.contact){
      hit=true;
      displays(true);
      mark.textContent=result();
    }
    if(scene.time<film.length)request=requestAnimationFrame(tick);
    else {control.textContent='Back';audio.leave();}
  }
  function roll(){
    if(closed)return;
    cancelAnimationFrame(request);
    paused=hit=false; control.textContent='Pause';mark.textContent=opening;
    displays(false);
    scene.playFilm(film,pass.seed);
    size();
    audio.play(film,pass.seed+pass.number);
    then=performance.now();
    request=requestAnimationFrame(tick);
  }
  const hide=()=>{if(document.hidden&&!paused&&scene.time<film.length)pause();};
  document.addEventListener('visibilitychange',hide);
  roll();
  return {close(){
    closed=true;
    cancelAnimationFrame(request); observer.disconnect();
    document.removeEventListener('visibilitychange',hide);
    audio.leave();
  }};
}
