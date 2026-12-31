import { portrait, type Painting } from '../../../art/knights/yard';
import { toCanvas } from '../canvas';
import { button, h } from '../controls';
import type { View } from './state';
import { FAMILY } from './words';
import { skill } from './yard';
import type { Animal, Yard } from './types';

export interface Desk {
  y: Yard;
  view: View;
  open(page: Page): void;
  inspect(a: Animal): void;
  visit(view: View, start?: Page): void;
  change(next: Yard, page?: Page): void;
  next(): void;
  reset(seed: number): void;
}
export type Page = (desk: Desk) => Sheet;
export interface Sheet {
  title: string;
  art: Painting;
  caption: string;
  note: string;
  body: HTMLElement[];
  tools?: HTMLElement[];
  actions: HTMLElement[];
  /** A single practice run ending at the timing post. */
  ride?: true;
  lock?: true;
}

export const p = (text: string, style = '') => h('p', { class: style, text });
export const row = (...kids: Node[]) => h('div', { class: 'yd-row' }, ...kids);
export const list = (...kids: Node[]) => h('div', { class: 'yd-list' }, ...kids);
export const act = (text: string, tap: () => void, main = false, blocked = false) => {
  const btn = button(text, tap, { class: main ? 'yd-main' : '' });
  btn.disabled = blocked;
  return btn;
};
export const pick = (text: string, info: string, tap: () => void, opts: {
  chosen?: boolean; disabled?: boolean; picture?: HTMLElement; label?: string;
} = {}) => {
  const name = h('span', { class: 'yd-label' }, h('b', { text }), h('small', { text: info }));
  const attrs: Record<string, string> = {};
  if (opts.label) attrs['aria-label'] = opts.label;
  if (opts.chosen !== undefined) attrs['aria-pressed'] = String(opts.chosen);
  const btn = button(name, tap, { class: 'yd-option', attrs });
  if (opts.picture) btn.prepend(opts.picture);
  btn.disabled = !!opts.disabled;
  return btn;
};
export const animalPic = (a: Animal): HTMLCanvasElement => {
  const c = toCanvas(portrait(a));
  c.setAttribute('aria-hidden', 'true');
  return c;
};
export function naming(value: string, max: number): HTMLInputElement {
  return h('input', { class: 'yd-name', attrs: { value, type: 'text', autocomplete: 'off', 'aria-label': 'Name', maxlength: String(max) } });
}

export const giftLine = (a: Animal, trained = false): string => {
  const values = trained ? [skill(a, 0), skill(a, 1)] : a.gifts;
  return FAMILY[a.species].skills.map((name, i) => name + ' ' + values[i]).join(' · ');
};
