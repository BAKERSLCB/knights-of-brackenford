// src/labs/knights/study/viewer.ts — a page for looking hard at one bit of animation: play it, slow it down, step it and send it on.
//
// A study brings its beats and a way to paint any moment of itself. Everything else is here, so the next one only has to be drawn.
// It saves nothing. The address holds the moment and the speed, so that a frame can be sent to someone.
import { BRAND } from '../../../brand';
import { isCalm } from '../../../knights/ui/motion';
import { applyFit, fitPixels } from '../canvas';
import { button, choice, h, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_CSS } from '../style';
import { beatOn, finished, frameOf, hashOf, lastFrame, replayed, skipped, sought, stateFrom, STEP_RATE, stepped, STUDY_SPEEDS, ticked, toggled, type Cut, type StudySpeed, type StudyState } from './clock';
import { STUDY_CSS } from './style';

export interface Study extends Cut {
  title: string;
  /** Its address, such as `#chariotstudylab`. */
  hash: string;
  /** What happens in it, for anybody who can't see it. */
  about: string;
  /** Art pixels that have to be on screen. */
  room: { w: number; h: number };
  /** Anything to fetch before the first picture. */
  load(): Promise<void>;
  /** Paint the moment `t`, in seconds, over all of a canvas this big. The same moment is always the same picture. */
  paint(g: CanvasRenderingContext2D, w: number, h: number, t: number, calm: boolean): void;
}
export interface StudyViewer { root: HTMLElement; state(): StudyState; send(next: StudyState): void; ready: Promise<void>; stop(): void }

const ICONS = {
  play: 'M5 3l12 7-12 7z', pause: 'M4 3h4v14H4zM12 3h4v14h-4z', replay: 'M10 3a7 7 0 1 1-6.7 5h2.4A4.7 4.7 0 1 0 10 5.3V8L5.5 4.2 10 .5z',
  back: 'M13 3v14L5 10z', on: 'M7 3v14l8-7z', last: 'M3 3h3v14H3zM17 3v14L8 10z', next: 'M14 3h3v14h-3zM3 3v14l9-7z',
} as const;
type Icon = keyof typeof ICONS;
function icon(name: Icon): SVGElement {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', ICONS[name]); svg.append(path); return svg;
}
/** Painting ahead takes this long out of each frame, so that the page still answers. */
const WARM_MS = 24;

export function openStudy(host: HTMLElement, study: Study): StudyViewer {
  document.title = `${study.title} · ${BRAND.name}`;
  // Somebody who has asked for less motion gets the first picture, and starts it if they want to.
  let s = stateFrom(study, location.hash, isCalm()), stopped = false, fit = true, dirty = true, loaded = false, warmed = 0, last = performance.now(), raf = 0, sharing: ReturnType<typeof setTimeout> | undefined;
  const canvas = h('canvas', { attrs: { role: 'img', 'aria-label': study.about } }), wait = h('div', { class: 'ks-wait', text: 'Saddling up…', attrs: { role: 'status' } }), stage = h('div', { class: 'ks-stage' }, canvas, wait);
  const tap = (name: Icon, label: string, act: () => void, cls = ''): HTMLButtonElement => button(icon(name), act, { ...(cls ? { class: cls } : {}), attrs: { 'aria-label': label, title: label } });
  const play = tap('play', 'Play', () => send(toggled(study, s)), 'ks-play');
  const speeds = choice<StudySpeed>('Speed', STUDY_SPEEDS, (v) => ({ face: v === 1 ? '1×' : v === 0.5 ? '½×' : '¼×', label: v === 1 ? 'Full speed' : v === 0.5 ? 'Half speed' : 'Quarter speed' }), (speed) => send({ ...s, speed }), 'ks-speeds');
  const name = h('b'), count = h('span'), slider = h('input', { attrs: { type: 'range', min: '0', max: String(lastFrame(study)), step: '1', value: '0', 'aria-label': 'Frame' } });
  const ticks = h('div', { class: 'ks-ticks', attrs: { 'aria-hidden': 'true' } }, ...study.beats.slice(1).map((b) => { const i = h('i'); i.style.setProperty('left', `${(b.at / study.length) * 100}%`); return i; }));
  slider.addEventListener('input', () => send(sought(study, s, Number(slider.value) / STEP_RATE)));
  const exit = h('a', { class: 'kl-back', text: 'Exit', attrs: { href: location.pathname, 'aria-label': `Back to ${BRAND.name}` } });
  exit.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', location.pathname + location.search); location.reload(); });
  const bar = h('div', { class: 'ks-bar', attrs: { role: 'group', 'aria-label': 'Playback' } }, exit,
    tap('replay', 'Replay from the start', () => send(replayed(s))), tap('last', 'Previous moment', () => send(skipped(study, s, -1))), tap('back', 'Back one frame', () => send(stepped(study, s, -1))), play,
    tap('on', 'On one frame', () => send(stepped(study, s, 1))), tap('next', 'Next moment', () => send(skipped(study, s, 1))),
    h('div', { class: 'ks-scrub' }, h('div', { class: 'ks-label' }, name, count), slider, ticks), speeds.node);
  const root = h('main', { class: 'kl ks' }, stage, bar), style = h('style', { text: KNIGHTS_LAB_CSS + STUDY_CSS });
  document.head.append(style); host.append(root);

  function send(next: StudyState): void { s = next; dirty = true; sync(); share(); }
  /** Safari only allows so many changes of address, so wait for the stepping to stop. */
  function share(): void { clearTimeout(sharing); sharing = setTimeout(() => { if (!stopped) history.replaceState(null, '', location.pathname + location.search + hashOf(study.hash, s)); }, 250); }
  let face = '';
  function sync(): void {
    const frame = frameOf(study, s.t), beat = study.beats[beatOn(study, s.t)]!.name, over = finished(study, s), does = s.playing ? 'Pause' : over ? 'Replay' : 'Play';
    if (face !== does) { face = does; play.replaceChildren(icon(s.playing ? 'pause' : over ? 'replay' : 'play')); play.setAttribute('aria-label', does); play.setAttribute('title', does); }
    if (name.textContent !== beat) name.textContent = beat;
    count.textContent = `${s.t.toFixed(2)} s`;
    slider.value = String(frame); slider.style.setProperty('--done', `${(frame / lastFrame(study)) * 100}%`); slider.setAttribute('aria-valuetext', `${beat}, frame ${frame} of ${lastFrame(study)}`);
    speeds.show(s.speed);
  }

  let done: () => void = () => {}; const ready = new Promise<void>((r) => { done = r; });
  function warm(): void {
    // Go through it once out of sight, so that nothing is painted for the first time while somebody is watching.
    const until = performance.now() + WARM_MS, spare = warm.on ??= Object.assign(document.createElement('canvas'), { width: study.room.w, height: study.room.h }).getContext('2d')!;
    while (warmed <= lastFrame(study) && performance.now() < until) study.paint(spare, study.room.w, study.room.h, warmed++ / STEP_RATE, true);
    if (warmed > lastFrame(study)) { wait.hidden = true; last = performance.now(); done(); }
  }
  warm.on = null as CanvasRenderingContext2D | null;
  function loop(now: number): void {
    if (stopped) return; raf = requestAnimationFrame(loop);
    const seconds = Math.max(0, now - last) / 1000; last = now; if (!loaded) return;
    if (fit) { fit = false; dirty = true; applyFit(canvas, fitPixels(stage.clientWidth, stage.clientHeight, Math.max(1, window.devicePixelRatio || 1), study.room)); }
    if (warmed > lastFrame(study) && s.playing) { const was = s; s = ticked(study, s, seconds); dirty = true; sync(); if (was.playing && !s.playing) share(); }
    if (dirty) { dirty = false; study.paint(canvas.getContext('2d')!, canvas.width, canvas.height, s.t, isCalm()); }
    if (warmed <= lastFrame(study)) warm();
  }
  const onResize = (): void => { fit = true; };
  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const on = (e.target as HTMLElement | null)?.tagName;
    if (e.key === ' ' && on !== 'BUTTON' && on !== 'A') send(toggled(study, s)); else if (e.key === 'ArrowLeft') send(stepped(study, s, -1)); else if (e.key === 'ArrowRight') send(stepped(study, s, 1));
    else if (e.key === '[') send(skipped(study, s, -1)); else if (e.key === ']') send(skipped(study, s, 1)); else if (e.key.toLowerCase() === 'r') send(replayed(s)); else return;
    e.preventDefault();
  };
  window.addEventListener('resize', onResize); window.addEventListener('keydown', onKey); const unhop = reloadOnHop(study.hash);
  sync(); void study.load().then(() => { loaded = true; dirty = true; }); raf = requestAnimationFrame(loop);
  return { root, state: () => s, send, ready, stop: () => { stopped = true; clearTimeout(sharing); cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); unhop(); root.remove(); style.remove(); } };
}
