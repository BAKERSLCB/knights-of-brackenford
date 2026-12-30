// src/knights/ui/rail.ts — the menu down the left of the game: six buttons that never move. The village and Settings open at once, and the
// other four open a list of everything in them, locked and empty places too. What is in each is src/knights/game/menu.ts.
import { assetUrl } from '../../art/knights';
import { setBackLayer } from '../../ui/back';
import { el, hintScroll } from '../../ui/dom';
import { groupOf, menuNow, type Desk, type Game, type GroupId, type MenuPlace } from '../game';
import { mark } from './marks';

type RailId = 'village' | GroupId | 'settings';
const ICONS: Readonly<Record<RailId, string>> = { village: 'menu-village', season: 'gear-lance', knights: 'gear-helm', keep: 'gear-key', post: 'menu-post', settings: 'menu-settings' };

export interface Rail {
  /** The buttons, and the list that opens beside them. */
  nodes: readonly HTMLElement[];
  /** The game has changed. */
  changed(): void;
  /** Which screen is up, or null for the village. It closes the list. */
  at(screen: string | null): void;
}

/** `under` is whatever the list opens over, which can't be reached until it closes. */
export function openRail(desk: Desk<Game>, under: readonly HTMLElement[]): Rail {
  let here: string | null = null, open: { id: GroupId; list: HTMLElement; held: HTMLElement[] } | null = null;
  const holder = el('div', { class: 'kh-menu' });
  holder.hidden = true;

  const tab = (id: RailId, label: string, onTap: () => void): { id: RailId; label: string; node: HTMLButtonElement } => ({ id, label, node: el('button', { class: 'kh-tab', attrs: { type: 'button' }, onClick: onTap },
    el('img', { attrs: { src: assetUrl('icons', ICONS[id]), alt: '', draggable: 'false' } }), el('span', { text: label })) });
  const tabs = [
    tab('village', 'Village', () => { close(); desk.home(); }),
    ...menuNow(desk.game()).map((g) => tab(g.id, g.label, () => { if (open?.id === g.id) close(); else show(g.id); })),
    tab('settings', 'Settings', () => desk.go('settings')),
  ];
  const node = el('nav', { class: 'kh-rail', attrs: { 'aria-label': 'Menu' } }, ...tabs.map((t) => t.node));

  function row({ screen, label, shut, waiting, fresh }: MenuPlace): HTMLElement {
    const b = el('button', { class: `kn-btn kn-plain kh-place${waiting || fresh ? ' is-waiting' : ''}`, attrs: { type: 'button', ...(shut ? { 'aria-disabled': 'true' } : screen === here ? { 'aria-current': 'page' } : {}) }, onClick: () => { if (shut) desk.say(shut.why); else desk.go(screen); } },
      el('span', { text: label }), ...(shut ? [el('small', {}, ...(shut.locked ? [mark('locked')] : []), shut.short)] : []));
    if (shut) b.setAttribute('aria-label', shut.why); else if (waiting) b.setAttribute('aria-label', `${label}, something to answer`); else if (fresh) b.setAttribute('aria-label', `${label}, new`);
    return b;
  }
  function show(id: GroupId): void {
    close();
    const rows = el('div', { class: 'kh-places' }), { label } = tabs.find((t) => t.id === id)!, list = el('section', { class: 'kh-menu-list', attrs: { 'aria-label': label, tabindex: '-1' } }, el('h2', { text: label }), rows);
    hintScroll(rows);
    const held = under.filter((u) => !u.hasAttribute('inert'));
    for (const u of held) u.toggleAttribute('inert', true);
    open = { id, list: rows, held };
    holder.replaceChildren(el('div', { class: 'kh-menu-shade', onClick: close }), list); holder.hidden = false;
    // A new one each time, so it is always the newest layer, which is the one Back closes.
    setBackLayer(list, close);
    changed(); list.focus({ preventScroll: true });
  }
  function close(): void {
    if (!open) return;
    for (const u of open.held) u.toggleAttribute('inert', false);
    open = null; holder.hidden = true; holder.replaceChildren(); changed();
  }
  for (const n of [node, holder]) n.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !open) return; e.stopPropagation(); const { id } = open; close(); tabs.find((t) => t.id === id)!.node.focus(); });

  let drawn = '';
  function changed(): void {
    const menu = menuNow(desk.game()), lit: RailId | null = open?.id ?? (here === null ? 'village' : here === 'settings' ? 'settings' : groupOf(here));
    for (const { id, label, node: b } of tabs) {
      const group = menu.find((g) => g.id === id), dot = !!group?.places.some((p) => p.waiting || p.fresh), on = id === lit;
      b.classList.toggle('is-on', on); b.classList.toggle('is-waiting', dot && !on);
      if (group) b.setAttribute('aria-expanded', String(open?.id === id)); else if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      b.setAttribute('aria-label', dot ? `${label}, something new or waiting` : label);
    }
    const places = open && menu.find((g) => g.id === open!.id)!.places, now = JSON.stringify([open?.id, here, places]);
    if (!places || !open) { drawn = ''; return; }
    // Only when it says something else, so nothing moves under a finger.
    if (now !== drawn) { drawn = now; open.list.replaceChildren(...places.map(row)); }
  }
  changed();
  return { nodes: [holder, node], changed, at(screen) { here = screen; if (open) close(); else changed(); } };
}
