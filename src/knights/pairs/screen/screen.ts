// src/knights/pairs/screen/screen.ts — the pairs fight as a screen: watch it, then read what your choices did.
//
// It is given a finished fight and decides nothing. There is nothing to press but the speed, so a reload
// part way through opens the same fight from the start.
import { HOUSES, type Figure, type HouseId } from '../../../art/knights';
import { withReaction } from '../../../art/knights/reaction';
import { el } from '../../../ui/dom';
import { css } from '../../joust/backdrop';
import { likeness, tap } from '../../joust/hud';
import { JOUST_CSS } from '../../joust/style';
import type { CompetitionId } from '../../tourney';
import type { KnightsAudio } from '../../sound';
import type { PairsFight, Side } from '../types';
import { choicesAtWork, DOWN_INFO, NEARLY_INFO, STANCE_INFO, verdictText, WAY_INFO } from '../words';
import { filmPairs, type Film } from './film';
import { kitted } from './figures';
import { housesOf, PairsScene } from './scene';
import { PAIRS_CSS } from './style';

export const SPEEDS = [1, 2, 6] as const;
export type Speed = (typeof SPEEDS)[number];
export type Phase = 'fight' | 'after';

export interface PairsScreenOptions {
  /** One that is over. Yours are on the left. Everyone wears their `house`. */
  fight: PairsFight;
  /** What each of them looks like, by id. What they carry and wear is put on them here. */
  figures: Readonly<Record<string, Figure>>;
  /** Small print, such as the competition's name and the round. */
  occasion?: string;
  /** Where it is fought. The ordinary field unless told otherwise. */
  field?: CompetitionId;
  /** Play it straight, for a final or a feud. */
  straight?: boolean;
  /** What can be done once it is over. The last one is the main button. */
  endings: readonly { label: string; act(fight: PairsFight): void }[];
  speed?: Speed;
  onSpeed?(speed: Speed): void;
  audio?: KnightsAudio;
  /** Extra buttons either end of the top strip. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}
export interface PairsScreen {
  root: HTMLElement;
  phase(): Phase;
  /** Bring on another fight. */
  load(o: Pick<PairsScreenOptions, 'fight' | 'figures' | 'occasion' | 'field' | 'straight'>): void;
  /** Hold everything, while something is open over the field. */
  pause(on: boolean): void;
  close(): void;
}

const SIDES: readonly Side[] = ['left', 'right'];

/** Checked before anything is on the page, so a mistake leaves nothing behind. */
function shown(f: PairsFight, figures: Readonly<Record<string, Figure>>): Record<string, Figure> {
  if (!f.verdict) throw new Error('This fight isn’t over: fight it first');
  return Object.fromEntries(f.men.map(({ who }) => {
    const figure = figures[who.id];
    if (!figure) throw new Error(`Nobody knows what ${who.name} looks like`);
    if (!(who.house in HOUSES)) throw new Error(`No such colours: ${who.house}`);
    return [who.id, kitted(figure, who)];
  }));
}

export function openPairs(host: HTMLElement, o: PairsScreenOptions): PairsScreen {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = o.fight, dressed = shown(o.fight, o.figures), film: Film, occasion = o.occasion ?? '', speed: Speed = o.speed ?? 1, phase: Phase = 'fight';
  let paused = false, covered = false, wantsSize = true, closed = false, raf = 0, last = performance.now(), said = '', order = -1;

  // ── Along the top ────────────────────────────────────────────────────────
  const badge = el('b', { class: 'pf-badge' }), sub = el('span', { class: 'pf-sub' });
  const sides = Object.fromEntries(SIDES.map((s) => [s, { faces: el('span', { class: 'pf-faces' }), doing: el('span', { class: 'pf-doing' }) }])) as Record<Side, { faces: HTMLElement; doing: HTMLElement }>;
  const team = (s: Side): HTMLElement => el('div', { class: `pf-team pf-${s}` }, sides[s].faces, sides[s].doing);
  const speedButton = tap('1×', () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!; o.onSpeed?.(speed); sync(); });
  const pauseButton = tap('Pause', () => { if (phase === 'fight') { paused = !paused; sync(); } }, { class: 'pf-pause' });
  const top = el('header', { class: 'pf-top' }, ...(o.tools?.start ?? []), team('left'), el('div', { class: 'pf-mid' }, badge, sub), team('right'), speedButton, pauseButton, ...(o.tools?.end ?? []));
  const caller = el('p', { class: 'pf-caller', attrs: { 'aria-live': 'polite' } });

  // ── The dock, once it's over ─────────────────────────────────────────────
  const verdict = el('b', { class: 'pf-verdict' }), told = el('ul', { class: 'pf-told', attrs: { 'aria-label': 'What your choices did', tabindex: '0' } });
  const endings = o.endings.map(({ label, act }, i) => tap(label, () => { if (phase === 'after') act(now); }, i === o.endings.length - 1 ? { class: 'pf-go' } : {}));
  const dock = el('div', { class: 'pf-dock' }, el('div', { class: 'pf-said' }, verdict, told), el('div', { class: 'pf-buttons' }, tap('Replay', () => { begin(); }), ...endings));

  const canvas = el('canvas', { attrs: { role: 'img' } }), stage = el('div', { class: 'pf-stage' }, canvas), scene = new PairsScene(canvas, still, o.audio);
  const root = el('main', { class: 'jl pf' }, stage, top, caller, dock), style = el('style', { text: JOUST_CSS + PAIRS_CSS });
  let plates: { bar: HTMLElement; health: number; wind: number }[] = [];

  function dress(done: boolean): void {
    const houses = housesOf(now);
    plates = [];
    for (const s of SIDES) sides[s].faces.replaceChildren();
    now.men.forEach((m) => {
      const c = HOUSES[houses[m.side] as HouseId], won = m.side === now.verdict!.winner, figure = dressed[m.who.id]!;
      const bar = el('span', { class: 'pf-man', attrs: { role: 'img' } }, likeness(done ? withReaction(figure, won ? 'victory' : 'defeat') : figure, houses[m.side]), el('i', { class: 'pf-health' }), el('i', { class: 'pf-wind' }));
      bar.style.setProperty('--cloth', css(c.cloth));
      sides[m.side].faces.append(bar); plates.push({ bar, health: -1, wind: -1 });
    });
  }
  function load(f: PairsFight, figures: Readonly<Record<string, Figure>>, field: CompetitionId = 'melee', straight = false): void {
    dressed = shown(f, figures); now = f; film = filmPairs(f, dressed, { straight }); scene.load(film, dressed, field); begin();
  }
  function begin(): void { phase = 'fight'; paused = false; said = ''; order = -1; scene.start(); dress(false); caller.textContent = ''; o.audio?.ready(); sync(); }
  function finish(): void { phase = 'after'; dress(true); sync(); }

  function sync(): void {
    const { winner } = now.verdict!, over = phase === 'after';
    dock.hidden = covered || !over; caller.hidden = covered || over || !said;
    badge.textContent = over ? (winner === 'left' ? 'You win!' : 'You lose') : 'Fight!'; badge.classList.toggle('is-hot', over);
    sub.textContent = occasion;
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    pauseButton.textContent = paused ? 'Play' : 'Pause'; pauseButton.disabled = over; pauseButton.classList.toggle('pf-go', paused && !over);
    if (over) {
      verdict.textContent = verdictText(now);
      const work = choicesAtWork(now, 'left');
      told.replaceChildren(...(work.length ? work.map((w) => el('li', { class: w.good ? 'is-good' : 'is-bad' }, el('span', { text: w.good ? '▲' : '▼', attrs: { 'aria-label': w.good ? 'Good for you:' : 'Bad for you:' } }), w.long, ...(w.times > 1 ? [el('b', { text: ` ×${w.times}` })] : []))) : [el('li', { text: 'Nothing you chose made the difference. They just swung.' })]));
    }
    follow(); wantsSize = true;
  }
  /** Keep the strip level with the film. */
  function follow(): void {
    const t = scene.time;
    plates.forEach((p, i) => {
      const k = scene.at(i), m = k.man;
      if (p.health === k.health && p.wind === Math.round(k.wind)) return;
      p.health = k.health; p.wind = Math.round(k.wind);
      p.bar.style.setProperty('--health', String(k.health / m.full)); p.bar.style.setProperty('--wind', String(k.wind / 100));
      p.bar.classList.toggle('is-low', k.state.hurt === 2); p.bar.classList.toggle('is-down', k.health <= 0); p.bar.classList.toggle('is-puffed', k.state.tired);
      p.bar.setAttribute('aria-label', `${m.who.name}: ${k.health <= 0 ? 'on the floor' : k.state.hurt === 2 ? 'nearly done' : k.state.hurt ? 'hurt' : 'fine'}${k.health > 0 && k.state.tired ? ', out of breath' : ''}`);
    });
    if (phase === 'after') { for (const s of SIDES) sides[s].doing.textContent = ''; return; }
    const at = film.doing.reduce((n, d, i) => (d.at <= t ? i : n), -1);
    if (at !== order) {
      order = at; const d = film.doing[at], one = now.men.length <= 2;
      for (const s of SIDES) {
        const what = d?.did[s], { stance } = now.orders[s], text = one && stance ? (what === 'yield' ? NEARLY_INFO.yield : STANCE_INFO[stance]).name : !d || !what || one ? '' : (WAY_INFO as Record<string, { name: string }>)[what]?.name ?? (what === 'leave' ? 'On their own' : what === 'fetch' ? DOWN_INFO.fetch.name : DOWN_INFO.yield.name);
        sides[s].doing.textContent = text && !d!.told[s] && s === 'left' ? `${text}, not as told` : text; sides[s].doing.classList.toggle('is-off', !!d && !d.told[s] && s === 'left');
      }
    }
    const line = [...film.lines].reverse().find((l) => l.at <= t && t < l.at + 2100), text = line?.text ?? '';
    if (text !== said) { said = text; caller.textContent = text; caller.className = `pf-caller is-${line?.tone ?? 'plain'}`; caller.hidden = covered || !text; canvas.setAttribute('aria-label', `The field. ${text}`); }
  }

  function resize(): void {
    wantsSize = false;
    const bottom = dock.hidden ? stage.clientHeight : dock.getBoundingClientRect().top;
    scene.resize(stage.clientWidth, stage.clientHeight, top.getBoundingClientRect().bottom, bottom, window.devicePixelRatio || 1);
  }
  function loop(at: number): void {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Coming back to a sleeping tab picks up where it left off.
    const real = Math.min(100, Math.max(0, at - last)), held = covered || (paused && phase === 'fight'); last = at;
    if (wantsSize) resize();
    if (!held) scene.tick(real, phase === 'fight' ? speed : 1);
    if (phase === 'fight' && !held) { follow(); if (scene.done) finish(); }
    scene.draw();
  }

  const onResize = (): void => { wantsSize = true; };
  document.head.append(style); host.append(root);
  window.addEventListener('resize', onResize);
  load(o.fight, o.figures, o.field, o.straight);
  raf = requestAnimationFrame(loop);
  return {
    root, phase: () => phase,
    load(to) { shown(to.fight, to.figures); occasion = to.occasion ?? occasion; load(to.fight, to.figures, to.field, to.straight); },
    pause(on) { covered = on; sync(); },
    close() {
      if (closed) return;
      closed = true; cancelAnimationFrame(raf); o.audio?.leave(); window.removeEventListener('resize', onResize); root.remove(); style.remove();
    },
  };
}
