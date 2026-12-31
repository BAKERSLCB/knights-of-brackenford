// src/knights/ui/screens/longTable.ts — a night between the Grand and the Crier. A film can be shown
// as often as you please. Only a tap on Give the award ever changes the roll of honour.
import { bareheaded } from '../../../art/knights/helmet';
import { keepOnTour, tourParchment } from '../../../art/knights/longTable';
import { CALL_INFO } from '../../../match/joust';
import { el, hintScroll } from '../../../ui/dom';
import { ROTATE_ON_CLASS } from '../../../ui/orientation';
import { atLongTable, guestsFor, leaveTable, nextToast, tableScenes, tourOf, voteFor, type Desk, type FallOfYear, type Game, type OpenScreen, type TableNight, type TableScene } from '../../game';
import { toCanvas } from '../../joust/canvas';
import { JoustScene } from '../../joust/scene';
import { houseName, shortHouse } from '../../neighbours';
import { knownAs } from '../../people';
import { BOAST_WORDS as B, TABLE_TIME as T, TABLE_WORDS as W } from '../../stages';
import { hatSupper } from '../boastPicture';
import { face } from '../faces';
import { isCalm } from '../motion';
import { button, thumbs } from '../parts';
import { houseAudio } from '../settings';
import { atSupper } from '../tableRoom';
import { TABLE_CSS } from '../tableStyle';

interface Toast {
  length: number;
  show(ms: number, dt: number): void;
  close?(): void;
}
const still: Toast = { length: Infinity, show() {} };
const call = (name: string, line: string): HTMLElement => el('div', { class: 'lt-caption', attrs: { 'aria-live': 'polite' } }, el('h2', { text: name }), el('p', { text: line }));

/** Dress the actual last pass, including kit which may no longer exist. Never ask the competition to ride it again. */
function film(root: HTMLElement, { match, figures, field, under, title, week }: FallOfYear): Toast {
  const canvas = el('canvas', { attrs: { 'aria-hidden': 'true' } }), scene = new JoustScene(canvas, isCalm(), 'side'), audio = houseAudio();
  scene.dress(match, figures, field, under); scene.play(match);
  const film = scene.film!, down = film.pass.fallen!, { left, right } = match.riders, moves = film.pass.calls;
  film.helmet = bareheaded(figures[down]) === figures[down] ? 'fixed' : 'duck';
  const calls = [W.call(left.name, CALL_INFO[moves.left].name), W.call(right.name, CALL_INFO[moves.right].name)];
  const caption = call(W.when(title, week), calls.join('    /    '));
  root.append(el('div', { class: 'lt-stage' }, canvas), caption);
  let landed = false;
  audio.play(film, match.seed + match.passes.length);
  return {
    length: film.length + T.afterFall,
    show(ms, dt) {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      scene.resize(w, h, 0, h * 0.87, window.devicePixelRatio);
      scene.tick(dt, dt); scene.draw(); audio.tick(scene.time);
      if (!landed && ms > film.contact + 800) {
        landed = true;
        caption.querySelector('h2')!.textContent = W.down(match.riders[down].name);
      }
    },
    close: () => audio.leave(),
  };
}

/** The new calendar has already been drawn. The road doubles back in the middle so the Grand is at the far end. */
function map(root: HTMLElement, game: Game): Toast {
  const stops = tourOf(game), calm = isCalm();
  const pins = stops.map(({ host, week }, i) => {
    const name = host ? shortHouse(houseName(game, host)) : W.grand;
    const node = el('li', {}, toCanvas(keepOnTour(host)), el('div', {}, el('small', { text: W.week(week) }), el('b', { text: name })));
    const row = Math.floor(i / 3);
    node.style.gridArea = `${row + 1} / ${row % 2 ? 3 - i % 3 : 1 + i % 3}`;
    return node;
  });
  const road = el('div', { class: 'lt-road' }, el('ol', { class: 'lt-map' }, toCanvas(tourParchment()), ...pins));
  root.append(road);
  let visible = -1;
  return {
    length: Infinity,
    show(ms) {
      const n = Math.min(pins.length - 1, calm ? pins.length - 1 : Math.floor(ms / T.map * pins.length));
      if (n === visible) return;
      visible = n;
      pins.forEach((p, i) => { p.classList.toggle('lt-trod', i <= n); p.classList.toggle('lt-here', i === n); });
      if (!calm) houseAudio().playSfx('thud', { gain: 0.22, pitch: 1 + n * 0.07 });
    },
    close: hintScroll(road),
  };
}

function room(root: HTMLElement, game: Game, night: TableNight, scene: TableScene): Toast {
  const canvas = el('canvas', { class: 'lt-barn', attrs: { 'aria-hidden': 'true' } }), caption = call('', '');
  const calm = isCalm(), audio = houseAudio();
  const draw = scene.kind === 'boast' ? hatSupper(canvas, night, scene.answer, game.house.colours, calm) : atSupper(canvas, night, scene, game.house.colours, calm);
  root.append(el('div', { class: 'lt-stage' }, canvas), caption);
  function say(name: string, line: string): void {
    caption.querySelector('h2')!.textContent = name;
    caption.querySelector('p')!.textContent = line;
  }
  let length = 0, last = -1;
  switch (scene.kind) {
    case 'houses': length = T.call * night.houses.length; break;
    case 'boast': length = T.hat; say(B.hat(scene.answer), B.proof(scene.answer)); break;
    case 'cup': length = T.cup; say(W.cup, W.pass(night.houses[0]!.name)); audio.playSfx('cheer', { gain: 0.5 }); break;
    case 'plume': {
      const { name, points, house } = scene.winner;
      say(W.points(name, points), W.feather(night.houses.find((h) => h.house === house)!.name));
      audio.playSfx('horn', { gain: 0.5 }); length = T.plume; break;
    }
    case 'honour':
      say(knownAs(scene.winner.knight), W.applause);
      audio.playSfx('cheer', { gain: 0.55 }); length = T.honour; break;
    case 'farewell':
      say(W.farewell(knownAs(scene.knight)), W.retired(scene.knight.record.ridden));
      audio.playSfx('horn', { gain: 0.38, pitch: 0.82 }); length = T.farewell; break;
  }
  return {
    length,
    show(ms) {
      if (scene.kind === 'houses') {
        const i = Math.max(0, night.houses.length - 1 - Math.floor(ms / T.call)), row = night.houses[i]!;
        if (i !== last) {
          say(W.placing(i + 1, row.name, row.points), W.read[i]!);
          audio.playSfx(i === 0 ? 'horn' : 'drum', { gain: 0.45, pitch: 1 - i * 0.03 });
          last = i;
        }
      } else if (scene.kind === 'boast' && ms >= T.bite && last < 0) {
        last = 0; audio.playSfx('thud', { gain: 0.4, pitch: 1.35 }); audio.playSfx('cheer', { gain: 0.55, delay: 0.2 });
      } else if (scene.kind === 'cup' && ms >= T.drop && last < 0) {
        last = 0; say(W.cup, W.drop); audio.playSfx('clankLow', { gain: 0.8 }); audio.playSfx('ooh', { gain: 0.5, delay: 0.1 });
      } else if (scene.kind === 'honour' && scene.disappointed && (calm || ms >= T.slight) && last < 0) {
        last = 0; say(knownAs(scene.winner.knight), W.slight(scene.disappointed.name));
      }
      draw(ms);
    },
  };
}

export function open(desk: Desk<Game>): OpenScreen {
  const root = el('section', { class: 'lt', attrs: { tabindex: '-1' } });
  const node = el('div', { class: 'kh-fill' }, el('style', { text: TABLE_CSS }), root);
  let toast = still, elapsed = 0, frame = 0, last = 0, paused = false, leaving = false;
  function move(game: Game, voting = false): void {
    if (leaving) return;
    const was = desk.game();
    desk.keep(game);
    // A failed save mustn't trap anyone at supper. But don't announce a winner until the vote is safe.
    if (!desk.saveNow() && voting) { desk.keep(was); return; }
    present();
  }
  const next = (): void => move(nextToast(desk.game()));
  const skip = (): void => move(leaveTable(desk.game()));
  function ballot(night: TableNight, game: Game, out: HTMLButtonElement): Toast {
    let selected = '';
    const give = button(W.give, () => move(voteFor(desk.game(), selected), true), { kind: 'main' });
    give.block(W.choose);
    const votes = night.nominees.map(({ knight, reason }) => {
      const pick = el('button', { class: 'kn-btn kn-plain lt-pick', attrs: { type: 'button', 'aria-pressed': 'false' }, onClick: () => {
        selected = knight.id;
        for (const v of votes) v.setAttribute('aria-pressed', String(v === pick));
        give.block(null);
      } }, face(knight, game.house.colours, 52), el('span', {}, el('b', { text: knownAs(knight) }), el('small', { text: reason })));
      return pick;
    });
    const list = el('div', { class: 'lt-list' }, ...votes);
    root.append(list, thumbs([out, button(W.passOver, next).node], [give.node]));
    return { ...still, close: hintScroll(list) };
  }
  /** Optional actions stay beside Next. Returning to this screen picks up at the same toast. */
  function toastActions(scene: TableScene): HTMLElement[] {
    if (scene.kind === 'farewell' && guestsFor(desk.game(), scene.knight.id).length) {
      return [button('Ride once more', () => {
        paused = true;
        desk.go('hall', `farewell/${scene.knight.id}`);
      }).node];
    }
    return scene.kind === 'fall' ? [button(W.replay, present).node] : [];
  }
  function present(): void {
    toast.close?.(); toast = still;
    const game = desk.game(), night = atLongTable(game), scenes = tableScenes(game), scene = night && scenes[night.at];
    if (!night || !scene) { leaving = true; desk.go('crier'); return; }
    const route = scene.kind === 'map', fall = scene.kind === 'fall', vote = scene.kind === 'vote';
    elapsed = last = 0; paused = false;
    const title = route ? W.map(game.house.season) : fall ? W.fall : vote || scene.kind === 'honour' ? W.award : scene.kind === 'plume' ? W.plume : scene.kind === 'boast' ? B.title : W.title;
    const toasts = el('div', { class: 'lt-toasts', attrs: { 'aria-hidden': 'true' } }, ...scenes.map((_, i) => el('i', { class: i < night.at ? 'lt-done' : i === night.at ? 'lt-current' : '' })));
    root.dataset.toast = scene.kind;
    root.replaceChildren(el('header', { class: 'lt-head' }, el('span', { text: route ? W.title : W.year(night.season) }), el('h1', { text: title }), toasts));
    const out = button(W.skip, skip).node;
    if (vote) toast = ballot(night, game, out);
    else if (route) {
      toast = map(root, game);
      root.append(thumbs([], [button(W.paper, skip, { kind: 'main' }).node]));
    } else {
      toast = fall ? film(root, scene.fall) : room(root, game, night, scene);
      const pause = button(W.pause, () => {
        paused = !paused;
        pause.querySelector('.kn-label')!.textContent = paused ? W.play : W.pause;
      }).node;
      root.append(thumbs([out, pause], [...toastActions(scene), button(W.next, next, { kind: 'main' }).node]));
    }
    toast.show(0, 0);
    root.focus({ preventScroll: true });
  }
  function play(now: number): void {
    if (leaving) return;
    frame = requestAnimationFrame(play);
    const dt = last && !paused && !document.hidden && !document.documentElement.classList.contains(ROTATE_ON_CLASS) ? Math.max(0, Math.min(150, now - last)) : 0;
    last = now;
    if (!dt) return;
    elapsed += dt;
    if (elapsed >= toast.length) next(); else toast.show(elapsed, dt);
  }
  present();
  frame = requestAnimationFrame(play);
  return { node, back: skip, close() { leaving = true; cancelAnimationFrame(frame); toast.close?.(); } };
}
