// src/knights/beasts/screen/screen.ts — the beast fight as a screen: watch it, then read what your choices did.
//
// It is given a finished fight and decides nothing. There is nothing to press but the speed, so a reload part way through opens the
// same fight from the start. It wears the pairs screen's stylesheet.
import { HOUSES, type Figure, type HouseId } from '../../../art/knights';
import { BEAST_SIZE, BEAST_STILL, beastArt } from '../../../art/knights/beasts';
import { withReaction } from '../../../art/knights/reaction';
import { el } from '../../../ui/dom';
import { css } from '../../joust/backdrop';
import { toCanvas } from '../../joust/canvas';
import { likeness, tap } from '../../joust/hud';
import { JOUST_CSS } from '../../joust/style';
import { kitted } from '../../pairs/screen/figures';
import { PAIRS_CSS } from '../../pairs/screen/style';
import type { KnightsAudio } from '../../sound';
import type { CompetitionId } from '../../tourney';
import type { Beast, BeastFight } from '../types';
import { beastAtWork, beastName, endText, HELP_INFO, STANCE_INFO } from '../words';
import { ANIMAL, filmBeast, type BeastFilm } from './film';
import { BeastScene } from './scene';
import { BEASTS_CSS } from './style';

export const BEAST_SPEEDS = [1, 2, 6] as const;
export type BeastSpeed = (typeof BEAST_SPEEDS)[number];
export type BeastPhase = 'fight' | 'after';

export interface BeastScreenOptions {
  /** One that is over. They wear their `house`. */
  fight: BeastFight;
  /** What they look like. What they carry and wear is put on them here. */
  figure: Figure;
  /** Whose pen it is, for the flags. */
  host?: HouseId;
  /** Small print, such as the competition's name. */
  occasion?: string;
  /** Where it is. The ordinary field unless told otherwise. */
  field?: CompetitionId;
  /** What can be done once it is over. The last one is the main button. */
  endings: readonly { label: string; act(fight: BeastFight): void }[];
  speed?: BeastSpeed;
  onSpeed?(speed: BeastSpeed): void;
  audio?: KnightsAudio;
  /** Extra buttons either end of the top strip. */
  tools?: { start?: readonly Node[]; end?: readonly Node[] };
}
type Bout = Pick<BeastScreenOptions, 'fight' | 'figure' | 'host' | 'occasion' | 'field'>;
export interface BeastScreen {
  root: HTMLElement;
  phase(): BeastPhase;
  /** Bring on another fight. */
  load(o: Bout): void;
  /** Hold everything, while something is open over the pen. */
  pause(on: boolean): void;
  close(): void;
}

/** Checked before anything is on the page, so a mistake leaves nothing behind. */
function shown({ fight, figure }: Bout): Figure {
  if (!fight.verdict) throw new Error('This fight isn’t over: fight it first');
  if (!figure) throw new Error(`Nobody knows what ${fight.who.name} looks like`);
  if (!(fight.who.house in HOUSES)) throw new Error(`No such colours: ${fight.who.house}`);
  return kitted(figure, fight.who);
}
/** Its head, for the strip along the top. */
export function beastLikeness({ kind, mood, gerald }: Pick<Beast, 'kind' | 'mood' | 'gerald'>): HTMLElement {
  const all = toCanvas(beastArt(ANIMAL[kind], { ...BEAST_STILL, jaw: 0.5 }, gerald ? 'gerald' : mood)), c = el('canvas', { attrs: { role: 'presentation' } }), [x, y, size] = { boar: [8, -58, 52], wolves: [-2, -62, 46], bear: [12, -76, 52] }[kind] as [number, number, number];
  c.width = c.height = size;
  c.getContext('2d')?.drawImage(all, -(BEAST_SIZE.x + x), -(BEAST_SIZE.y + y));
  return c;
}

export function openBeast(host: HTMLElement, o: BeastScreenOptions): BeastScreen {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = o.fight, dressed = shown(o), film: BeastFilm, occasion = o.occasion ?? '', speed: BeastSpeed = o.speed ?? 1, phase: BeastPhase = 'fight';
  let paused = false, covered = false, wantsSize = true, closed = false, raf = 0, last = performance.now(), said = '';

  // ── Along the top ────────────────────────────────────────────────────────
  const badge = el('b', { class: 'pf-badge' }), sub = el('span', { class: 'pf-sub' });
  const ours = { faces: el('span', { class: 'pf-faces' }), doing: el('span', { class: 'pf-doing' }) }, theirs = { faces: el('span', { class: 'pf-faces' }), doing: el('span', { class: 'pf-doing' }) };
  const speedButton = tap('1×', () => { speed = BEAST_SPEEDS[(BEAST_SPEEDS.indexOf(speed) + 1) % BEAST_SPEEDS.length]!; o.onSpeed?.(speed); sync(); });
  const pauseButton = tap('Pause', () => { if (phase === 'fight') { paused = !paused; sync(); } }, { class: 'pf-pause' });
  const top = el('header', { class: 'pf-top' }, ...(o.tools?.start ?? []), el('div', { class: 'pf-team pf-left' }, ours.faces, ours.doing), el('div', { class: 'pf-mid' }, badge, sub), el('div', { class: 'pf-team pf-right' }, theirs.faces, theirs.doing), speedButton, pauseButton, ...(o.tools?.end ?? []));
  const caller = el('p', { class: 'pf-caller', attrs: { 'aria-live': 'polite' } });

  // ── The dock, once it's over ─────────────────────────────────────────────
  const verdict = el('b', { class: 'pf-verdict' }), told = el('ul', { class: 'pf-told', attrs: { 'aria-label': 'What your choices did', tabindex: '0' } });
  const endings = o.endings.map(({ label, act }, i) => tap(label, () => { if (phase === 'after') act(now); }, i === o.endings.length - 1 ? { class: 'pf-go' } : {}));
  const dock = el('div', { class: 'pf-dock' }, el('div', { class: 'pf-said' }, verdict, told), el('div', { class: 'pf-buttons' }, tap('Replay', () => { begin(); }), ...endings));

  const canvas = el('canvas', { attrs: { role: 'img' } }), stage = el('div', { class: 'pf-stage' }, canvas), scene = new BeastScene(canvas, still, o.audio);
  const root = el('main', { class: 'jl pf bf' }, stage, top, caller, dock), style = el('style', { text: JOUST_CSS + PAIRS_CSS + BEASTS_CSS });
  let plates: { bar: HTMLElement; health: number; wind: number }[] = [];

  function dress(done: boolean): void {
    const { who, beast, plan, pack } = now, c = HOUSES[who.house as HouseId], bar = (face: Node, cloth: string, ...rest: Node[]): HTMLElement => { const b = el('span', { class: 'pf-man', attrs: { role: 'img' } }, face, el('i', { class: 'pf-health' }), ...rest); b.style.setProperty('--cloth', cloth); return b; };
    const mine = bar(likeness(done ? withReaction(dressed, now.verdict!.won ? 'victory' : 'defeat') : dressed, who.house as HouseId), css(c.cloth), el('i', { class: 'pf-wind' })), them = pack.map(() => bar(beastLikeness(beast), '#4a3a30'));
    ours.faces.replaceChildren(mine); theirs.faces.replaceChildren(...them); plates = [mine, ...them].map((b) => ({ bar: b, health: -1, wind: -1 }));
    ours.doing.replaceChildren(el('b', { text: who.name }), `${STANCE_INFO[plan.stance].name}, ${HELP_INFO[plan.help].name.toLowerCase()}`);
    theirs.doing.replaceChildren(el('b', { text: beastName(beast) }), `Fierce ${Math.round(beast.fierce)}`);
  }
  function load(b: Bout): void { dressed = shown(b); now = b.fight; film = filmBeast(now, dressed); scene.load(film, dressed, b.host ?? 'dragon', b.field ?? 'melee'); begin(); }
  function begin(): void { phase = 'fight'; paused = false; said = ''; scene.start(); dress(false); caller.textContent = ''; o.audio?.ready(); sync(); }
  function finish(): void { phase = 'after'; dress(true); sync(); }

  function sync(): void {
    const { won, by } = now.verdict!, over = phase === 'after';
    dock.hidden = covered || !over; caller.hidden = covered || over || !said;
    badge.textContent = over && now.beast.gerald ? (won ? 'Bout won' : by === 'time' ? 'Draw' : 'Bout lost') : over ? (won ? 'You win!' : by === 'time' ? 'Nobody wins' : 'You lose') : 'Fight!'; badge.classList.toggle('is-hot', over); sub.textContent = occasion;
    speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`);
    pauseButton.textContent = paused ? 'Play' : 'Pause'; pauseButton.disabled = over; pauseButton.classList.toggle('pf-go', paused && !over);
    if (over) {
      verdict.textContent = endText(now);
      const work = beastAtWork(now);
      told.replaceChildren(...(work.length ? work.map((w) => el('li', { class: w.good ? 'is-good' : 'is-bad' }, el('span', { text: w.good ? '▲' : '▼', attrs: { 'aria-label': w.good ? 'Good for you:' : 'Bad for you:' } }), w.long, ...(w.times > 1 ? [el('b', { text: ` ×${w.times}` })] : []))) : [el('li', { text: 'Nothing you chose made the difference. It was luck.' })]));
    }
    follow(); wantsSize = true;
  }
  /** Keep the strip level with the film. */
  function follow(): void {
    const t = scene.time, k = scene.knight();
    plates.forEach((p, i) => {
      const b = i ? scene.beast(i - 1) : null, health = b ? b.health : k.health, full = b ? now.pack[i - 1]!.full : now.full, wind = b ? 100 : Math.round(k.wind), gone = b ? b.down || !b.there : k.down;
      if (p.health === health && p.wind === wind && p.bar.classList.contains('is-down') === gone) return;
      p.health = health; p.wind = wind;
      p.bar.style.setProperty('--health', String(health / full)); p.bar.style.setProperty('--wind', String(wind / 100));
      p.bar.classList.toggle('is-low', !b && k.state.hurt === 2); p.bar.classList.toggle('is-down', gone); p.bar.classList.toggle('is-puffed', !b && k.state.tired);
      const share = health / full, state = gone ? (b && !b.down ? 'gone' : 'down') : share <= 0.25 ? 'nearly done' : share <= 0.55 ? 'hurt' : 'fine';
      p.bar.setAttribute('aria-label', `${b ? `${beastName(now.beast)}${plates.length > 2 ? `, number ${i}` : ''}` : now.who.name}: ${state}${!b && !gone && k.state.tired ? ', out of breath' : ''}`);
    });
    if (phase === 'after') return;
    const line = [...film.lines].reverse().find((l) => l.at <= t && t < l.at + 2100), text = line?.text ?? '';
    if (text !== said) { said = text; caller.textContent = text; caller.className = `pf-caller is-${line?.tone ?? 'plain'}`; caller.hidden = covered || !text; canvas.setAttribute('aria-label', `The pen. ${text}`); }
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
  load(o);
  raf = requestAnimationFrame(loop);
  return {
    root, phase: () => phase,
    load(to) { shown(to); occasion = to.occasion ?? occasion; load(to); },
    pause(on) { covered = on; sync(); },
    close() {
      if (closed) return;
      closed = true; cancelAnimationFrame(raf); o.audio?.leave(); window.removeEventListener('resize', onResize); root.remove(); style.remove();
    },
  };
}
