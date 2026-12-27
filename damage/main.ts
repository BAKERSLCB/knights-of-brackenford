import { Brush } from '../src/art/knights/brush';
import { portraitHead } from '../src/art/knights/portraitHead';
import { KNIGHTS, KNIGHT_IDS } from '../src/art/knights/roster';
import { toCanvas } from '../src/knights/joust/canvas';
import { castFromHash } from './cast';
import { paint } from './draw';
import { CUT, END, GRIP, HIT, HELM, STEP } from './film';
import { enable, sound } from './sound';

const button = (id: string) => document.querySelector<HTMLButtonElement>('#'+id)!;
const clock = document.querySelector<HTMLInputElement>('#clock')!;
const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const action = document.querySelector('#action')!, stamp = document.querySelector('#stamp')!;
const quote = document.querySelector<HTMLElement>('#quote')!;
const speeds = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-speed]'));
const cues = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-seek]'));
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
let time = 0, last = 0, playing = false, speed = 1, audible = false, frame = -1;
let cast = castFromHash(location.hash);

const roster = document.querySelector('#roster')!;
const links = KNIGHT_IDS.map(id => {
  const knight = KNIGHTS[id];
  const link = document.createElement('a');
  link.href = '#' + id;
  link.title = knight.title + ' · ' + knight.order;
  const head = new Brush(48, 48, 24, 25);
  portraitHead(head, knight.look.head, { blink: false, shout: false, sway: 0 });
  const portrait = new Image();
  portrait.src = toCanvas(head.out).toDataURL();
  portrait.alt = '';
  link.append(portrait, knight.name);
  roster.append(link);
  return link;
});

function showCast() {
  const { id, name, order, quote: line, seed } = cast;
  const opponent = id === 'torra' ? KNIGHTS.hesper : KNIGHTS.torra;
  const firstFour = ['torra', 'cael', 'pip', 'osric'];
  const team = seed !== undefined ? '&recruit=' + seed : firstFour.includes(id) ? '' : '&team=' + id + ',cael,pip,osric';
  document.querySelector<HTMLAnchorElement>('#more a')!.href = '/#meleelab?seed=854' + team;
  document.title = name + ' fights on · Knights of Brackenford';
  document.querySelector('#name')!.textContent = name;
  document.querySelector('#order')!.textContent = order;
  quote.textContent = line;
  canvas.setAttribute('aria-label', opponent.name + ' takes ' + name + '’s arm. ' + name +
    ' retrieves the weapon with the other hand and knocks ' + opponent.name + '’s helmet clean off.');
  links.forEach(link => link.setAttribute('aria-current', String(link.hash === '#' + id)));
  document.querySelector('#roll')!.textContent = seed === undefined ? 'Random recruit' : 'Reroll recruit';
  document.querySelector('#seed')!.textContent = seed === undefined ? '' : 'Seed ' + seed;
}

button('recruit').onclick = () => {
  let seed: number;
  do { seed = Math.floor(Math.random() * 0x100000000); } while (seed === cast.seed);
  location.hash = 'recruit?seed=' + seed;
};
window.addEventListener('hashchange', () => {
  cast = castFromHash(location.hash);
  showCast();
  // Start a fresh take when playing. Hold a paused pose for side-by-side comparisons.
  if (playing) time = 0;
  frame = -1;
  run(playing);
});

function view() {
  const ms = Math.floor(time / STEP) * STEP;
  if (ms === frame) return;
  frame = ms;
  paint(ctx, ms, reduce.matches, cast);
  const n = ms < CUT ? -1 : ms < 1950 ? 0 : ms < 2775 ? 1 : ms < HELM ? 2 : 3;
  const label = ms < CUT ? 'Face off' : ms < 1450 ? 'The cut' : ms < 1950 ? 'Take stock' :
    ms < GRIP ? 'Pickup' : ms < 2775 ? 'Other hand' : ms < HIT ? 'Wind up' :
    ms < 3510 ? 'Counter' : ms < HELM ? 'Uppercut' : ms < 4380 ? 'Helmet' : 'Still standing';
  action.textContent = label;
  quote.hidden = ms < 4400;
  stamp.textContent = (ms/1000).toFixed(2) + ' / 5.55s';
  clock.value = String(ms);
  clock.setAttribute('aria-valuetext', label + ', ' + (ms/1000).toFixed(3) + ' seconds');
  cues.forEach((b,i)=>b.setAttribute('aria-current', String(i===n)));
}
let pending = 0;
function run(on: boolean) {
  if (pending) cancelAnimationFrame(pending);
  playing = on;
  if (on && time >= END) time = 0;
  last = performance.now();
  button('play').textContent = on ? 'Pause' : 'Play';
  button('scene').setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' animation');
  view();
  pending = on ? requestAnimationFrame(tick) : 0;
}
function tick(now: number) {
  const before = time;
  time += Math.min(90,Math.max(0,now-last)) * speed;
  last = now;
  if (time >= END) time = 0;
  if (audible) sound(before,time);
  view();
  pending = requestAnimationFrame(tick);
}
function seek(t: number) {
  time = Math.min(END, Math.max(0,t));
  run(false);
}
button('play').onclick = button('scene').onclick = () => run(!playing);
button('restart').onclick = () => { time=0;run(true); };
button('prev').onclick = () => seek(frame-STEP);
button('next').onclick = () => seek(frame+STEP);
clock.oninput = () => seek(clock.valueAsNumber);
clock.onpointerdown = () => run(false);
cues.forEach(b => b.onclick = () => seek(Number(b.dataset.seek)));
speeds.forEach(b => b.onclick = () => {
  speed = Number(b.dataset.speed);
  speeds.forEach(k=>k.setAttribute('aria-pressed',String(b===k)));
});
const tone = button('tone');
if (!window.AudioContext) tone.style.display = 'none';
tone.onclick = () => {
  audible = !audible;
  enable(audible);
  tone.querySelector('span')!.textContent = audible ? 'Sound on' : 'Sound off';
  tone.querySelector('#waves')!.setAttribute('d',audible?'M12 5q4 4 0 8m2-10q6 6 0 12':'M12 6l5 6m-5 0 5-6');
  tone.setAttribute('aria-pressed',String(audible));
};
document.addEventListener('keydown',e=>{
  if (e.target===clock || e.altKey || e.ctrlKey || e.metaKey) return;
  if(e.code==='Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); run(!playing); }
  if(e.code==='ArrowLeft'||e.code==='ArrowRight') { e.preventDefault(); seek(frame + (e.code==='ArrowLeft'?-STEP:STEP)); }
});
document.addEventListener('visibilitychange',()=>{ if(document.hidden) run(false); });
reduce.addEventListener('change',()=>{ frame=-1;run(false); });
showCast();
run(!reduce.matches);
