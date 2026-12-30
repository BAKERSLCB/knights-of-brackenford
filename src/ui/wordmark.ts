// src/ui/wordmark.ts — the game's name as a wordmark: text, not a logo, with its last word in
// the accent. The colour and the type are the caller's stylesheet's (.nrl-wordmark-accent).

import type { Brand } from '../brand';

/**
 * The brand's title text split for the wordmark: everything but its last word, and the
 * last word (drawn in the accent). "THE LONG ROAD" → ["THE LONG ", "ROAD"]. Pure.
 */
export function wordmarkParts(titleText: string): [string, string] {
  const at = titleText.trimEnd().lastIndexOf(' ');
  return at < 0 ? ['', titleText] : [titleText.slice(0, at + 1), titleText.slice(at + 1)];
}

/** A span for `text`, made with createElement / textContent / appendChild only (tests/ui/stubDom.ts). */
function part(tag: 'span' | 'b', cls: string, text: string): HTMLElement {
  const n = document.createElement(tag);
  n.setAttribute('class', cls);
  n.textContent = text;
  return n;
}

/**
 * Fill `into` with the wordmark: the title text, its last word in the accent. Text, not a
 * logo; the whole reads as one name to a screen reader.
 */
export function fillWordmark(into: HTMLElement, brand: Pick<Brand, 'titleText'>): HTMLElement {
  const [lead, last] = wordmarkParts(brand.titleText);
  if (lead) into.appendChild(part('span', 'nrl-wordmark-lead', lead));
  into.appendChild(part('span', 'nrl-wordmark-accent', last));
  return into;
}
