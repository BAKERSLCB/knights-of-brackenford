// #storylab — Torra’s second season and Pip’s rematch. Each choice opens a real house screen.
import { assetUrl } from '../../../art/knights';
import { tryOnArt } from '../../../art/knights/delve';
import { momentArt } from '../../../art/knights/moments';
import { el } from '../../../ui/dom';
import { nextJoust, riderIn, type Game } from '../../../knights/game';
import { knightIn } from '../../../knights/house';
import { toCanvas } from '../../../knights/joust/canvas';
import { HOUSE_HASH, prepareHouse } from '../../../knights/ui/boot';
import { oneTapAtATime } from '../../../knights/ui/oneTap';
import { button } from '../../../knights/ui/parts';
import { openGame } from '../../../knights/ui/shell';
import { STORY_LAB_HASH } from '../route';
import { chapter } from './chapter';
import { journey, type Chapters } from './journey';
import { pipStory } from './pip';
import { geraldStory } from './gerald';
import { STORY_CSS } from './style';

interface Entry { screen: string; about?: string; name: string; icon: string; line: string }
const entries: (Entry & { start: keyof Chapters })[] = [
  { start: 'spring', screen: 'boast', name: 'The boast', icon: 'gear-horn', line: 'Make a promise' },
  { start: 'wall', screen: 'delve', name: 'Barrow Hill', icon: 'gear-key', line: 'Risk a hand' },
  { start: 'home', screen: 'delve', name: 'The smith', icon: 'gear-gauntlet', line: 'Try the ladle' },
  { start: 'lists', screen: 'contest', name: 'The joust', icon: 'gear-lance', line: 'Set shield × 3' },
  { start: 'press', screen: 'crier', name: 'The Crier', icon: 'menu-post', line: 'Read the reply' },
  { start: 'bill', screen: 'longTable', name: 'The Long Table', icon: 'gear-chalice', line: 'Give an award' },
  { start: 'farewell', screen: 'hall', about: 'farewell/torra', name: 'One last ride', icon: 'gear-horseshoe', line: 'Pick a rival' },
  { start: 'hall', screen: 'hall', about: 'torra', name: 'Hall of Legends', icon: 'gear-shield', line: 'Hang a portrait' },
];

export function bootStoryLab(): void {
  const pipHash = STORY_LAB_HASH + '?story=pip', pip = location.hash.split('&')[0] === pipHash;
  const host = prepareHouse(pip ? pipHash : STORY_LAB_HASH);
  document.head.append(el('style', { text: STORY_CSS }));
  const title = el('h1', { text: pip ? 'Pip’s rematch' : 'Torra’s season' });
  const note = el('p', { class: 'kn-soft', attrs: { role: 'status' }, text: 'Opening the book…' });
  const out = button('My houses', () => { location.replace(HOUSE_HASH); location.reload(); }).node;
  const other = button(pip ? 'Torra’s book' : 'Pip’s book', () => {
    location.replace(pip ? STORY_LAB_HASH : pipHash);
    location.reload();
  }).node;
  const cover = el('header', {}, title, note, other, out);
  const choices = el('nav', { attrs: { 'aria-label': 'Chapters' } });
  const root = el('main', { class: pip ? 'kn kh ks-book is-pip' : 'kn kh ks-book' }, el('div', { class: 'ks-spread' }, cover, choices));
  oneTapAtATime(root);
  host.replaceChildren(root);

  function page(start: Game, entry: Entry): void {
    const read = (): void => {
      const { book, game } = chapter(start);
      root.remove();
      openGame(host, book, game, () => { host.replaceChildren(root); go.focus({ preventScroll: true }); }, entry);
    };
    const go = el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button' }, onClick: read },
      el('img', { attrs: { src: assetUrl('icons', entry.icon), alt: '', draggable: 'false' } }),
      el('span', {}, el('b', { text: entry.name }), el('small', { text: entry.line })));
    choices.append(go);
  }

  function picture(art: HTMLCanvasElement): void {
    art.setAttribute('aria-hidden', 'true');
    title.before(art);
  }

  function* torraPages() {
    const story = yield* journey();
    picture(toCanvas(tryOnArt(knightIn(story.lists.house, 'torra')!, story.lists.house.colours, 'ladle')));
    note.textContent = 'Practice only. Each chapter starts fresh. Reload to return.';
    for (const entry of entries) page(story[entry.start], entry);
  }

  function* pipPages() {
    const { lists, home, automatic, defense, paper, hill } = yield* pipStory();
    const day = lists.competitions.running!, pair = nextJoust(day)!;
    picture(toCanvas(momentArt({ what: 'fall', into: 'grass', faller: riderIn(lists, day, pair.left), rider: riderIn(lists, day, pair.right) })));
    note.textContent = 'Practice only. Aim high every pass. Reload to return.';
    page(lists, { screen: 'contest', name: 'The fall', icon: 'gear-helm', line: 'Week 4 · Rohese' });
    page(home, { screen: 'knights', about: 'pip', name: 'Train Pip', icon: 'stat-defense', line: 'Week 5 · Training' });
    page(automatic, { screen: 'contest', name: 'Automatic', icon: 'gear-lance', line: 'Week 6 · Try first' });
    page(defense, { screen: 'contest', name: 'Defense', icon: 'gear-shield', line: 'Same draw · Retry' });
    page(paper, { screen: 'crier', about: 'fresh', name: 'The Crier', icon: 'menu-post', line: 'After Defense' });
    page(hill, { screen: 'delve', name: 'Barrow Hill', icon: 'gear-key', line: 'Next spring' });

    // The bear takes two more seasons. Let the player start a ride while the last pages are drawn.
    const bear = yield* geraldStory();
    page(bear.first, { screen: 'stage', name: 'Meet Gerald', icon: 'gear-horn', line: 'Honeyhill · Year 2' });
    page(bear.return, { screen: 'stage', name: 'He remembers', icon: 'gear-chalice', line: 'Honeyhill · Year 3' });
  }

  const pages = pip ? pipPages() : torraPages();
  const turn = (): void => {
    try {
      const start = performance.now();
      do {
        const next = pages.next();
        if (next.done) return;
        if (!choices.childElementCount) note.textContent = `Opening the book… Week ${next.value} of ${pip ? 17 : 30}`;
      } while (performance.now() - start < 14);
      requestAnimationFrame(turn);
    } catch (error) {
      console.error(error);
      note.textContent = 'This story couldn’t open. Your houses are safe.';
    }
  };
  requestAnimationFrame(turn);
}
