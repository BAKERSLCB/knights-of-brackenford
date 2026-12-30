import { Brush } from '../src/art/knights/brush';
import { portraitHead } from '../src/art/knights/portraitHead';
import { KNIGHTS, KNIGHT_IDS, type Figure } from '../src/art/knights/roster';
import { livery, type HouseId } from '../src/art/knights/palette';
import { drawFace } from '../src/art/knights/people/head';
import { bareheaded } from '../src/art/knights/helmet';
import { castFromHash, meleeHash } from './cast';
import { toCanvas } from '../src/knights/joust/canvas';
import { paint } from './draw';
import { enable, sound } from './sound';
import { END, STEP, BLOCK, PARRY, DUCK, BASH, HELM } from './timing';

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!;
const clock = document.querySelector<HTMLInputElement>('#clock')!;
const ctx = document.querySelector<HTMLCanvasElement>('#duel')!.getContext('2d')!;
const stamp = document.querySelector('#stamp')!;
const bar = document.querySelector<HTMLElement>('#bar')!;
const reduce = matchMedia('(prefers-reduced-motion:reduce)');
const elapsed = (ms: number) => (ms / 1000).toFixed(3);
const percent = (ms: number) => ms * 100 / END + '%';

function portrait({ look }: Figure, house: HouseId) {
  const head = new Brush(48, 48, 24, 25);
  const mood = { blink: false, shout: false, sway: 0 };
  if (look.face) drawFace(head, look.face, look.metal, livery(house), mood);
  else portraitHead(head, look.head, mood);
  const image = new Image();
  image.src = toCanvas(head.out).toDataURL();
  image.alt = '';
  return image;
}

const roster = document.querySelector('#roster')!;
const links = KNIGHT_IDS.map(id => {
  const knight = KNIGHTS[id];
  const link = document.createElement('a');
  link.href = '#' + id;
  link.title = knight.title + ' · ' + knight.order;
  link.append(portrait(knight, knight.house), knight.name);
  roster.append(link);
  return link;
});

function fighter(side: string, figure: Figure, house: HouseId, name: string, order: string) {
  const label = document.querySelector<HTMLElement>('#' + side)!;
  label.title = name + ' · ' + order;
  const colours = livery(house);
  const colour = house === 'dragon' ? colours.trim[3] : colours.cloth[3];
  label.style.setProperty('--house', '#' + colour.toString(16).padStart(6, '0'));
  label.replaceChildren(portrait(figure, house), name);
}

clock.max = String(END);
clock.step = String(STEP);
document.querySelector('#duration')!.textContent = elapsed(END);
const beats = [[BLOCK, 'Block'], [PARRY, 'Parry'], [DUCK, 'Duck'], [BASH, 'Bash'], [HELM, 'Helm']] as const;
const cues = beats.map(([ms, name]) => {
  const mark = document.createElement('i');
  mark.style.left = percent(ms);
  bar.append(mark);
  const cue = document.createElement('button');
  cue.dataset.seek = String(ms);
  const when = document.createElement('time');
  when.textContent = elapsed(ms) + 's';
  cue.append(name, when);
  document.querySelector('#cues')!.append(cue);
  cue.onclick = () => seek(ms);
  return cue;
});

let frame = -1, t = 0, last = 0, pending = 0, speed = 1;
let playing = false, loop = true, audible = false;

let cast = castFromHash(location.hash);
let loose = false;

function showCast() {
  const { id, name, order, figure, house, rival, seed } = cast;
  loose = bareheaded(figure) !== figure;
  fighter('hero', figure, house, name, order);
  fighter('rival', rival, rival.house, rival.name, rival.order);
  document.title = name + ' vs ' + rival.name + ' · Knights of Brackenford';
  ctx.canvas.setAttribute('aria-label', rival.name + ' blocks with a shield. ' + name +
    ' parries the reply. ' + rival.name + ' ducks and counters with a shield bash and a rising cut.');
  cues[4].firstChild!.textContent = loose ? 'Helm' : 'Cut';
  links.forEach(link => link.setAttribute('aria-current', String(link.hash === '#' + id)));
  document.querySelector('#roll')!.textContent = seed === undefined ? 'Random recruit' : 'Reroll recruit';
  document.querySelector('#seed')!.textContent = seed === undefined ? '' : 'Seed ' + seed;
  document.querySelector<HTMLAnchorElement>('#melee')!.href = '../' + meleeHash(cast);
}

button('recruit').onclick = () => {
  const roll = Math.floor(Math.random() * 0x100000000);
  const seed = roll === cast.seed ? (roll + 1) >>> 0 : roll;
  location.hash = 'recruit?seed=' + seed;
};
window.addEventListener('hashchange', () => {
  cast = castFromHash(location.hash);
  showCast();
  // Paused comparisons hold the exact same pose. Playing starts a fresh take.
  if (playing) t = 0;
  frame = -1;
  run(playing);
});

function render() {
  const ms = Math.floor(t / STEP) * STEP;
  if (ms === frame) return;
  frame = ms;
  paint(ctx, frame, reduce.matches, cast);
  clock.value = String(frame);
  bar.style.setProperty('--pct', percent(frame));
  stamp.textContent = elapsed(frame);
  const current = beats.findIndex(([time]) => frame >= time - 150 && frame < time + 325);
  clock.setAttribute('aria-valuetext', (cues[current]?.firstChild?.textContent ?? 'Duel') + ', ' + elapsed(frame) + ' seconds');
  cues.forEach((cue, i) => cue.setAttribute('aria-current', String(i === current)));
}

function tick(now: number) {
  // Avoid jumping straight over the decisive frames on a slow first render.
  const from = t;
  t += Math.max(0, Math.min(80, now - last)) * speed;
  last = now;
  if (audible) sound(from, Math.min(t, END), loose);
  if (t >= END) {
    if (!loop) return seek(END);
    t -= END;
  }
  render();
  pending = requestAnimationFrame(tick);
}

function run(on: boolean) {
  cancelAnimationFrame(pending);
  playing = on;
  if (playing && t >= END) t = 0;
  last = performance.now();
  button('play').textContent = playing ? 'Pause' : 'Play';
  button('scene').setAttribute('aria-label', playing ? 'Pause duel' : 'Play duel');
  render();
  if (playing) pending = requestAnimationFrame(tick);
}

function seek(ms: number) {
  t = Math.min(END, Math.max(0, ms));
  run(false);
}

button('play').onclick = button('scene').onclick = () => run(!playing);
button('restart').onclick = () => { t = 0; run(true); };
button('prev').onclick = () => seek(frame - STEP);
button('next').onclick = () => seek(frame + STEP);
clock.onpointerdown = () => run(false);
clock.oninput = () => seek(clock.valueAsNumber);
const speeds = document.querySelectorAll<HTMLButtonElement>('[data-speed]');
speeds.forEach(b => b.onclick = () => {
  speed = Number(b.dataset.speed);
  speeds.forEach(k => k.setAttribute('aria-pressed', String(k === b)));
});
button('loop').onclick = () => {
  loop = !loop;
  button('loop').setAttribute('aria-pressed', String(loop));
};
const tone = button('tone');
if (!window.AudioContext) tone.disabled = true;
tone.onclick = async () => {
  audible = !audible;
  try {
    await enable(audible);
  } catch {
    audible = false;
    tone.disabled = true;
    tone.title = 'Sound unavailable';
  }
  tone.setAttribute('aria-pressed', String(audible));
};
document.addEventListener('keydown', e => {
  if (e.target === clock || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    run(!playing);
  }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    seek(frame + (e.code === 'ArrowLeft' ? -STEP : STEP));
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) run(false); });
reduce.addEventListener('change', () => { frame = -1; run(false); });
showCast();
run(!reduce.matches);
