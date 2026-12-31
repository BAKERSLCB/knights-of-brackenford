import { settings } from '../../../knights/ui/settings';
import { hintScroll } from '../../../ui/dom';
import { applyTextSize } from '../../../ui/textSize';
import { oneTapAtATime } from '../../../knights/ui/oneTap';
import { h, reloadOnHop } from '../controls';
import { FAIR_LAB_HASH, YARD_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { visitAt } from './market';
import { market } from './marketPages';
import { trail } from './trailPages';
import { home, menagerie, profile } from './book';
import { act, p, type Desk, type Page, type Sheet } from './parts';
import { fromHash, hashFor, VIEWS, type View } from './state';
import { YARD_CSS } from './style';
import { advance, startYard } from './yard';

const pages: Record<View, Page> = { stable: home('horse'), pens: menagerie, trail: trail(), market };
const names: Record<View, string> = { stable: 'Stables', pens: 'Menagerie', trail: 'Trail', market: 'Market' };

/** Eight breathing frames in the yard, or one practice ride. Discard them on leaving. */
function animate(canvas: HTMLCanvasElement, sheet: Sheet): () => void {
  const ctx = canvas.getContext('2d')!, frames = new Map<number, ImageData>();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function paint(frame: number): void {
    let image = frames.get(frame);
    if (!image) {
      const pixels = sheet.art(frame);
      image = ctx.createImageData(pixels.w, pixels.h);
      image.data.set(pixels.data);
      frames.set(frame, image);
    }
    ctx.putImageData(image, 0, 0);
  }
  let timer = 0;
  function play(): void {
    clearInterval(timer);
    if (reduce.matches) { paint(sheet.ride ? 24 : 0); return; }
    let frame = 0;
    paint(0);
    timer = window.setInterval(() => {
      frame += 1;
      paint(sheet.ride ? frame : frame % 8);
      if (sheet.ride && frame === 24) clearInterval(timer);
    }, sheet.ride ? 68 : 175);
  }
  play();
  reduce.addEventListener('change', play);
  return () => { clearInterval(timer); reduce.removeEventListener('change', play); };
}

export function bootYardLab() {
  applyTextSize(settings().textSize);
  document.title = 'The yard · Practice';
  const style = h('style', { text: KNIGHTS_LAB_CSS + YARD_CSS }), root = h('main', { class: 'kl yd' });
  document.head.append(style); document.body.append(root); oneTapAtATime(root);
  const unhop = reloadOnHop(YARD_LAB_HASH);
  const trial = fromHash(location.hash);
  let y = startYard(trial.seed), view = trial.view, closePage: (() => void) | undefined;
  let current = pages[view], lastVisit = -1;

  function open(page: Page): void {
    closePage?.();
    current = page;
    const desk: Desk = {
      y, view, open, visit: (to, start) => { view = to; open(start ?? pages[to]); },
      change: (next, target) => {
        if (desk.y !== y) return;
        y = next;
        open(target ?? pages[view]);
      },
      inspect: (a) => desk.visit(a.species === 'horse' ? 'stable' : 'pens', profile(a.id)),
      next: () => desk.change(advance(y)),
      reset: (seed) => { lastVisit = -1; desk.change(startYard(seed)); },
    };
    const sheet = page(desk), name = h('h1', { text: sheet.title, attrs: { tabindex: '-1' } });
    const nav = h('nav', { attrs: { 'aria-label': 'Visit' } });
    const visit = visitAt(y.week);
    if (view === 'market') lastVisit = visit;
    for (const id of VIEWS) {
      const btn = act(names[id], () => desk.visit(id), false, !!sheet.lock);
      if (id === view) btn.setAttribute('aria-current', 'page');
      if (id === 'market' && lastVisit !== visit) {
        btn.title = 'A new wagon is here';
        btn.classList.add('yd-new');
      }
      nav.append(btn);
    }
    const restart = () => {
      const back = current;
      open(() => ({
        title: 'Start again?', art: sheet.art, caption: 'Practice yard · Seed ' + y.seed,
        note: 'These animals and crowns are just for practice. The house save stays as it was.',
        body: [p('Starting again clears the practice book. The same seed lets you try another choice on the same draw.')],
        actions: [act('Back', () => open(back)), act('New seed', () => desk.reset(y.seed % 99999999 + 1)), act('Restart', () => desk.reset(y.seed), true)],
      }));
    };
    const trials = h('a', { class: 'yd-trials', text: 'Trials', attrs: {
      href: FAIR_LAB_HASH, target: '_blank', rel: 'noopener', 'aria-label': 'Event trials in a new tab',
    } });
    const bar = h('header', {}, trials, h('span', { class: 'yd-head', text: 'Practice yard' }), nav,
      h('span', { class: 'yd-week', text: 'Week ' + y.week }),
      h('span', { class: 'yd-crowns', text: String(y.crowns), attrs: { 'aria-label': y.crowns + ' crowns' } }), act('Reset', restart, false, !!sheet.lock));
    const canvas = h('canvas', { attrs: { width: '256', height: '160', 'aria-hidden': 'true' } });
    const picture = h('figure', {}, h('div', { class: sheet.ride ? 'yd-art yd-ride' : 'yd-art' }, canvas),
      h('figcaption', {}, h('b', { text: sheet.caption }), p(sheet.note)));
    const choice = h('section', { class: 'yd-page' }, name, ...sheet.body);
    const footer = h('footer', {}, h('div', {}, ...(sheet.tools ?? [])), h('div', {}, ...sheet.actions));
    const focused = root.contains(document.activeElement);
    root.replaceChildren(bar, h('div', { class: 'yd-spread' }, picture, choice), footer);
    const stopArt = animate(canvas, sheet), stopHint = hintScroll(choice);
    closePage = () => { stopArt(); stopHint(); };
    if (focused) name.focus({ preventScroll: true });
    history.replaceState(null, '', location.pathname + location.search + hashFor({ view, seed: y.seed }));
  }

  open(current);
  return { root, stop() { closePage?.(); unhop(); root.remove(); style.remove(); } };
}
