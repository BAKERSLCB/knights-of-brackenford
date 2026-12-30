// src/ui/dom.ts — small helpers for building the page. No styles of its own: those are
// src/knights/ui/style.ts.

/** Options accepted by {@link el}. */
export interface ElOpts {
  class?: string;
  text?: string;
  html?: string;
  attrs?: Record<string, string>;
  onClick?: () => void;
}

/**
 * Generic element factory. Sets class/text/html/attrs, wires an optional click
 * handler, and appends any children (Nodes or strings). Strings become text
 * nodes. `text` and `html` are mutually exclusive; `html` wins if both given.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts: ElOpts = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (opts.class) node.className = opts.class;
  if (opts.html !== undefined) {
    node.innerHTML = opts.html;
  } else if (opts.text !== undefined) {
    node.textContent = opts.text;
  }
  if (opts.attrs) {
    for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, v);
  }
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

/** The class a scrolling list wears while it has more below (#610): its foot fades out. */
export const SCROLL_MORE_CLASS = 'nrl-scroll-more';

/** Whether `box` has more below what it shows; a pixel's slack for heights that are not whole. */
export function moreBelow(box: Pick<HTMLElement, 'scrollTop' | 'clientHeight' | 'scrollHeight'>): boolean {
  return box.scrollTop + box.clientHeight < box.scrollHeight - 1;
}

/** Put the cue on `box`, or take it off. toggle, not add: it writes the class only on a change, so hintScroll's own observer is not woken by it. */
function syncMore(box: HTMLElement): void {
  box.classList.toggle(SCROLL_MORE_CLASS, moreBelow(box));
}

let moreWatch: ResizeObserver | null = null;
/**
 * Scroll cue (#610), opt-in: put it on a list that scrolls. A phone draws no scrollbar until
 * a finger moves, so a list that ends on a whole row looks complete. It fades at its foot
 * while there is more below, and not at the end or when it all fits. Looked at again on a
 * scroll, when the box changes size (the phone turned; one observer for every list) and when
 * its rows or its own class and style change. A list that is replaced, not refilled, is given
 * it again as it is built. Returns the way to take it off.
 */
export function hintScroll(box: HTMLElement): () => void {
  const check = (): void => syncMore(box);
  box.addEventListener('scroll', check, { passive: true });
  if (typeof ResizeObserver !== 'undefined') {
    moreWatch ??= new ResizeObserver((entries) => { for (const e of entries) syncMore(e.target as HTMLElement); });
    moreWatch.observe(box);
  }
  const redrawn = typeof MutationObserver === 'undefined' ? null : new MutationObserver(check);
  redrawn?.observe(box, { childList: true, attributes: true, attributeFilter: ['class', 'style'] });
  check();
  return () => {
    box.removeEventListener('scroll', check);
    moreWatch?.unobserve(box);
    redrawn?.disconnect();
    box.classList.remove(SCROLL_MORE_CLASS);
  };
}

let pressListening = false;
/**
 * iOS Safari applies :active on a touch only once something listens for touchstart (#604).
 * One passive listener on the document.
 */
export function listenForPress(): void {
  if (pressListening || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
  pressListening = true;
  document.addEventListener('touchstart', () => {}, { passive: true });
}
