// #storylab — Torra's second season, one choice at a time. Each opens the real house screen.
import { assetUrl } from '../../../art/knights';
import { tryOnArt } from '../../../art/knights/delve';
import { el } from '../../../ui/dom';
import { knightIn } from '../../../knights/house';
import { toCanvas } from '../../../knights/joust/canvas';
import { HOUSE_HASH, prepareHouse } from '../../../knights/ui/boot';
import { oneTapAtATime } from '../../../knights/ui/oneTap';
import { button } from '../../../knights/ui/parts';
import { openGame } from '../../../knights/ui/shell';
import { STORY_LAB_HASH } from '../route';
import { chapter } from './chapter';
import { journey, type Chapters } from './journey';
import { STORY_CSS } from './style';

interface Entry { start: keyof Chapters; screen: string; about?: string; name: string; icon: string; line: string }
const entries: Entry[] = [
  { start: 'spring', screen: 'boast', name: 'The boast', icon: 'gear-horn', line: 'Make a promise' },
  { start: 'wall', screen: 'delve', name: 'Barrow Hill', icon: 'gear-key', line: 'Risk a hand' },
  { start: 'home', screen: 'delve', name: 'The smith', icon: 'gear-gauntlet', line: 'Try the ladle' },
  { start: 'lists', screen: 'contest', name: 'The joust', icon: 'gear-lance', line: 'Brace three times' },
  { start: 'press', screen: 'crier', name: 'The Crier', icon: 'menu-post', line: 'Read the reply' },
  { start: 'bill', screen: 'longTable', name: 'The Long Table', icon: 'gear-chalice', line: 'Give an award' },
  { start: 'farewell', screen: 'hall', about: 'farewell/torra', name: 'One last ride', icon: 'gear-horseshoe', line: 'Pick a rival' },
  { start: 'hall', screen: 'hall', about: 'torra', name: 'Hall of Legends', icon: 'gear-shield', line: 'Hang a portrait' },
];

export function bootStoryLab(): void {
  const host = prepareHouse(STORY_LAB_HASH);
  document.head.append(el('style', { text: STORY_CSS }));
  const title = el('h1', { text: 'Torra’s season' });
  const note = el('p', { class: 'kn-soft', attrs: { role: 'status' }, text: 'Opening the book…' });
  const out = button('My houses', () => { location.replace(HOUSE_HASH); location.reload(); }).node;
  const cover = el('header', {}, title, note, out);
  const choices = el('nav', { attrs: { 'aria-label': 'Chapters' } });
  const root = el('main', { class: 'kn kh ks-book' }, el('div', { class: 'ks-spread' }, cover, choices));
  oneTapAtATime(root);
  host.replaceChildren(root);

  function ready(chapters: Chapters): void {
    const torra = knightIn(chapters.lists.house, 'torra')!;
    const art = toCanvas(tryOnArt(torra, chapters.lists.house.colours, 'ladle'));
    art.setAttribute('aria-hidden', 'true');
    title.before(art);
    note.textContent = 'Practice only. Each chapter starts fresh. Reload to return.';
    for (const entry of entries) {
      const read = (): void => {
        const { book, game } = chapter(chapters[entry.start]);
        root.remove();
        openGame(host, book, game, () => { host.replaceChildren(root); go.focus({ preventScroll: true }); }, entry);
      };
      const go = el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button' }, onClick: read },
        el('img', { attrs: { src: assetUrl('icons', entry.icon), alt: '', draggable: 'false' } }),
        el('span', {}, el('b', { text: entry.name }), el('small', { text: entry.line })));
      choices.append(go);
    }
  }

  const pages = journey();
  const turn = (): void => {
    try {
      const start = performance.now();
      do {
        const page = pages.next();
        if (page.done) { ready(page.value); return; }
        note.textContent = `Opening the book… Week ${page.value} of 30`;
      } while (performance.now() - start < 14);
      requestAnimationFrame(turn);
    } catch (error) {
      console.error(error);
      note.textContent = 'This story couldn’t open. Your houses are safe.';
    }
  };
  requestAnimationFrame(turn);
}
