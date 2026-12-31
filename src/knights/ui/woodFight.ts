// The fight is a replay of one row of the week's news. It has no desk, dice or way to pay a prize.
import type { Figure, HouseId } from '../../art/knights';
import { END, SHOT, STRIKE, woodFilm } from '../../art/knights/quests/woods';
import { el } from '../../ui/dom';
import { toCanvas } from '../joust/canvas';
import { huntLines, nameList, questDef, type News } from '../quests';
import type { KnightSound } from '../sound';
import { isCalm } from './motion';
import { button } from './parts';
import { ensureHouseStyles } from './style';
import { houseAudio } from './settings';

const CSS = `
.kn.qf { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr) clamp(166px, 27%, 270px); gap: 10px; padding: max(8px, env(safe-area-inset-top)) var(--kn-side-r) max(8px, env(safe-area-inset-bottom)) var(--kn-side-l); background: #171628; }
.kn.qf .qf-art { min-width: 0; min-height: 0; display: grid; place-items: center; overflow: hidden; }
.kn.qf canvas { display: block; width: 100%; height: 100%; min-height: 0; object-fit: contain; image-rendering: pixelated; }
.kn.qf .qf-side { display: grid; grid-template-rows: minmax(0,1fr) auto; padding: 4px 0; min-height: 0; gap: 6px; }
.kn.qf .qf-text { overflow-y: auto; display: flex; flex-direction: column; justify-content: safe center; gap: 8px; padding: 3px; }
.kn.qf .qf-text h1 { color: var(--kn-gold); }
.kn.qf .qf-text p, .kn.qf .qf-text small { overflow-wrap: anywhere; }
.kn.qf .qf-result { color: var(--kn-gold); }
@media (max-height: 350px), (max-width: 640px) {
  .kn.qf .qf-text { gap: 5px; }
  .kn.qf .qf-text h1 { font-size: var(--kn-text-name); }
  .kn.qf .qf-text p { line-height: 1.25; }
}
.kn.qf .qf-steps, .kn.qf .qf-ways { display: flex; gap: 8px; }
.kn.qf .qf-steps span { height: 4px; flex: 1; background: var(--kn-line); }
.kn.qf .qf-steps .lit { background: var(--kn-gold); }
.kn.qf .kn-btn { flex: 1; min-width: var(--kn-size-tap); padding: 4px; font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
`;

type Return = Extract<News, { kind: 'returned' }>;
const beats = [0, 1160, STRIKE, 3950] as const;
const stills = [600, 1940, 3020, END] as const;
export function woodFight(n: Return, who: readonly Figure[], house: HouseId, summary: string, back: () => void) {
  ensureHouseStyles();
  const bird = n.questId === 'gooseHunt', film = woodFilm(who, house, bird, n.success);
  const names = nameList(n.party.map((k) => k.name)), words = huntLines(bird, n.success, n.party[0]!.name);
  const canvas = toCanvas(film(0)), ctx = canvas.getContext('2d')!, frame = ctx.createImageData(canvas.width, canvas.height);
  const cues: [number, KnightSound][] = [[350, bird ? 'honk' : 'growl'], [SHOT, 'bowstring'], [STRIKE, n.success ? 'crack' : 'roar'],
    [3140, !n.success ? 'thud' : bird ? 'honk' : 'burp'], [4130, n.success ? 'whoop' : 'ooh']];
  let time = 0, painted = -1, request = 0, last = 0, paused = false, calm = isCalm(), index = -1;
  const caption = el('p', { attrs: { 'aria-live': 'polite' } }), end = el('p', { class: 'qf-result', attrs: { 'aria-live': 'polite' } });
  const steps = beats.map(() => el('span'));
  const advance = button('Pause', tap).node, leave = button('Skip', back, { kind: 'main' }).node;
  const label = (b: HTMLButtonElement, word: string) => { b.querySelector('.kn-label')!.textContent = word; };
  const node = el('section', { class: 'kn qf', attrs: { 'aria-label': 'Quest replay' } },
    el('style', { text: CSS }), el('div', { class: 'qf-art' }, canvas),
    el('div', { class: 'qf-side' },
      el('div', { class: 'qf-text' }, el('h1', { text: questDef(n.questId).title }), el('small', { text: names }),
        el('div', { class: 'qf-steps', attrs: { 'aria-hidden': 'true' } }, ...steps), caption, end),
      el('div', { class: 'qf-ways' }, advance, leave)));
  canvas.setAttribute('aria-hidden', 'true');

  function paint(): void {
    const at = beats.reduce<number>((best, from, i) => time >= from ? i : best, 0);
    if (index !== at) {
      index = at;
      caption.textContent = words[at]!;
      steps.forEach((part, i) => part.classList.toggle('lit', i <= at));
      end.hidden = at < 3;
      end.textContent = at < 3 ? '' : summary;
      const panel = end.parentElement!;
      panel.scrollTop = at < 3 ? 0 : panel.scrollHeight;
    }
    const ms = calm ? stills[at]! : Math.floor(time / 50) * 50;
    if (ms !== painted) {
      painted = ms;
      frame.data.set(film(ms).data); ctx.putImageData(frame, 0, 0);
    }
  }

  function controls(): void {
    label(advance, time >= END ? 'Replay' : calm ? 'Next' : paused ? 'Play' : 'Pause');
    label(leave, time >= END ? 'Result' : 'Skip');
  }
  function close(): void { cancelAnimationFrame(request); last = 0; }
  function tick(now: number): void {
    if (!node.isConnected) return;
    if (isCalm()) { calm = true; if (index === 3) time = END; paint(); controls(); return; }
    if (document.hidden || node.closest('[inert]')) last = 0;
    else {
      const before = time;
      time = Math.min(END, time + (last ? Math.min(125, now - last) : 0)); last = now;
      for (const [at, id] of cues) if (before < at && time >= at) houseAudio().playSfx(id, { gain: 0.65 });
      paint();
    }
    if (time < END) request = requestAnimationFrame(tick);
    else controls();
  }
  function tap(): void {
    close();
    if (time >= END) { time = 0; paused = false; calm = isCalm(); }
    else if (calm) time = index >= 2 ? END : beats[index + 1]!;
    else paused = !paused;
    paint(); controls();
    if (!paused && !calm) request = requestAnimationFrame(tick);
  }
  paint(); controls();
  if (!calm) request = requestAnimationFrame(tick);
  return { node, close };
}
