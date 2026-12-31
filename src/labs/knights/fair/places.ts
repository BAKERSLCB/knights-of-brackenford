// Open the household or a reference event separately so the current verdicts stay on the page.
import { coachArt } from '../../../art/knights/road/carriage';
import { paddock } from '../../../art/knights/yard';
import { expedition } from '../../../art/knights/yard/trail';
import { visitor } from '../../../art/knights/yard/visitors';
import { el } from '../../../ui/dom';
import { JOUST_LAB_HASH, POPINJAY_LAB_HASH, WAGON_LAB_HASH, YARD_LAB_HASH } from '../route';
import { frames } from './players';
import { button } from './round';
import { FAIR } from './words';

const yard = (view: string) => `${YARD_LAB_HASH}?view=${view}&seed=12`;
const stops = [
  ['Week six', 'Pack the wagon', WAGON_LAB_HASH + '?week=6',
    () => coachArt('household', 'lastlight-teal', ['joust', 'bows', 'healer', 'smith', 'horse', 'goods'], 'cross')],
  ['The wheelwright', 'Try five wagon sizes', WAGON_LAB_HASH,
    () => coachArt('royal', 'lastlight-ruby', ['joust', 'bows', 'healer', 'smith', 'horse', 'goods', 'chariot', 'armour', 'feast'], 'cross')],
  ['Stables', 'Raise a foal', yard('stable'), () => paddock({ species: 'horse', coat: 'grey', young: true })(0)],
  ['Menagerie', 'Hounds & falcons', yard('pens'),
    () => paddock({ species: 'hound', coat: 'chestnut' }, { species: 'falcon', coat: 'black' })(0)],
  ['On the trail', 'Bring a stray home', yard('trail'),
    () => expedition(true, { rider: 'torra', coat: 'grey', friend: { species: 'hound', coat: 'dun' } }, 'route')(0)],
  ['Travelling merchants', 'Trade at the gate', yard('market'), () => visitor('beast')(0)],
] as const;

const tab = (href: string) => ({ href, target: '_blank', rel: 'noopener' });
export function destinations(close: () => void): HTMLElement {
  const links = el('nav', { class: 'fg-menu', attrs: { 'aria-label': FAIR.more } });
  for (const [name, hint, href, art] of stops) {
    const card = el('a', { class: 'fg-card', attrs: tab(href) });
    const picture = frames.get('fair-' + href, art);
    picture.setAttribute('aria-hidden', 'true');
    card.append(picture, el('span', { class: 'fg-caption' }, el('b', { text: name }), el('small', { text: hint })));
    links.append(card);
  }
  const compare = el('nav', { class: 'fg-compare', attrs: { 'aria-label': 'Compare with the current events' } },
    el('a', { text: 'The joust', attrs: tab(JOUST_LAB_HASH) }),
    el('a', { text: 'The Popinjay', attrs: tab(POPINJAY_LAB_HASH) }));
  return el('section', { class: 'fg-page fg-places' },
    el('header', {}, button('‹ ' + FAIR.back, close), el('h1', { text: FAIR.moreTitle }), el('span', { text: FAIR.moreHelp }), compare),
    el('div', { class: 'fg-field' }, links));
}
