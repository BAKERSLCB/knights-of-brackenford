// A moving woodcut in the week's paper. It gets the finished game, never a desk.
import { DELIVERY as T, pigeonPost } from '../../art/knights/pigeon';
import { el } from '../../ui/dom';
import { ROTATE_ON_CLASS } from '../../ui/orientation';
import { counted } from '../../utils/count';
import { ordinal } from '../../utils/ordinal';
import { CRIER, PIGEON as W, tableNews, type Placing } from '../crier';
import { atLongTable, atSmith, eightHouses, latest, undone, type Game } from '../game';
import { turnOf } from '../house';
import { calledFor, houseName, lordOf, neighbourAt } from '../neighbours';
import { dressed } from './faces';
import { lordLook, tableFace } from './lordFaces';
import { isCalm } from './motion';
import { RESULTS_CSS } from './resultsStyle';
import { houseAudio, settings } from './settings';

/** A late paper, the Grand, bad news or somebody still below gets no pigeon.
 * If a decision will expire, let the lead story and the usual actions come first. */
export function resultsFor(game: Game) {
  const paper = latest(game), { house, stages } = game, gone = house.lastWeek;
  if (!paper || !gone || paper.season !== gone.season || paper.week !== gone.week
    || gone.season !== house.season || gone.week !== house.week - 1 || gone.season !== stages.season
    || (gone.season === 1 && gone.week < CRIER.sport.from) || paper.lead.kind === 'quiet' || paper.lead.kind === 'lostBelow'
    || gone.lines.some((l) => ['lostBelow', 'leftBelow', 'fetched', 'horse', 'fell', 'hand'].includes(l.what))
    || game.souls.lost.some((l) => l.turn === turnOf(house) - 1)
    || game.delve.below || game.delve.trip || atSmith(game) || game.competitions.running || atLongTable(game)) return null;
  const news = tableNews(eightHouses(game), stages.results, gone.week);
  if (!news) return null;
  const lord = neighbourAt(game.neighbours, news.them.now.house);
  if (!lord) return null;
  return { ...news, who: lord.who, ...W.reply(lord.who, news), urgent: undone(game).length > 0 };
}

/** A still paper has both places. The spoken version has both from the moment the page opens. */
function line(game: Game, { now, was }: Placing) {
  const mine = now.house === game.house.colours, name = houseName(game, now.house);
  const crest = tableFace(game, now.house);
  const up = was && was.place > now.place, moved = was && was.place !== now.place;
  const rank = el('span', { class: 'kr-rank' }), points = el('strong', { class: 'kr-points' });
  const words = [mine ? W.yours : '', name, W.place(was?.place, now.place), counted(now.points, 'point')].filter(Boolean);
  const node = dressed(el('li', { class: mine ? 'kr-you' : '' }, el('span', { class: 'kn-spoken', text: words.join(', ') }),
    crest, el('b', { text: name, attrs: { 'aria-hidden': 'true' } }), rank, points), now.house);
  rank.setAttribute('aria-hidden', 'true'); points.setAttribute('aria-hidden', 'true');
  function show(after: boolean): void {
    if (after && moved) rank.replaceChildren(el('small', { text: ordinal(was.place) }),
      el('i', { class: up ? 'kh-moved' : 'kh-moved is-down' }), ordinal(now.place));
    else rank.textContent = after ? W.place(was?.place, now.place) : was ? ordinal(was.place) : '–';
    points.textContent = after ? String(now.points) : was ? String(was.points) : '–';
  }
  return { node, show };
}

export function pigeonColumn(game: Game, fresh: boolean) {
  const news = resultsFor(game);
  if (!news) return null;
  const { us, them, crossed, missed, events, who, quote, urgent } = news;
  const first = fresh && !urgent, playing = first && !isCalm() && !document.hidden;
  const ahead = them.now.place < us.now.place, rows = (ahead ? [them, us] : [us, them]).map((r) => line(game, r));
  const heading = el('h3'), wait = el('span', { text: W.waiting, attrs: { 'aria-hidden': 'true' } });
  const comment = el('span', {}, el('b', { text: calledFor(lordOf(who)) }), ` “${quote}”`);
  const aside = !missed ? '' : missed === events ? W.satOut : W.missed(missed, events);
  const canvas = el('canvas', { attrs: { 'aria-hidden': 'true' } });
  const skip = el('button', { class: 'kr-skip', attrs: { type: 'button' } }, el('span', { text: W.skip }));
  const node = el('section', { class: 'kn kr-post', attrs: { 'aria-label': us.was ? W.season : W.new } },
    el('style', { text: RESULTS_CSS }), el('div', { class: 'kr-window' }, canvas, ...(playing ? [skip] : [])),
    el('div', { class: 'kr-table' }, el('header', {}, heading, el('small', { text: aside }), el('small', { text: W.points })),
      el('ol', {}, ...rows.map((r) => r.node))), el('p', { class: 'kr-quote' }, wait, comment));

  const drawing = pigeonPost(lordLook(who), them.now.house, news.pleased), start = drawing(playing ? 0 : T.end);
  canvas.width = start.w; canvas.height = start.h;
  const context = canvas.getContext('2d')!, picture = context.createImageData(start.w, start.h);
  let request = 0, last = 0, time = 0, painted = -1, shown: boolean | null = null;

  function show(ms: number): void {
    const after = ms >= T.read;
    if (after !== shown) {
      shown = after;
      heading.textContent = !us.was ? W.new : after ? W.season : W.before;
      heading.setAttribute('aria-hidden', String(!after));
      wait.hidden = after; comment.classList.toggle('kn-spoken', !after);
      for (const row of rows) row.show(after);
    }
    if (crossed) {
      const t = Math.min(1, Math.max(0, (ms - T.read) / T.cross)), shift = (1 - t * t * (3 - 2 * t)) * 100;
      // The house passing in front makes room for the other crest, even halfway through.
      const pass = 4 * t * (1 - t);
      rows[0]!.node.style.transform = shift ? `translateY(${shift}%) scaleX(calc(1 - var(--kr-pass) * ${pass}))` : '';
      rows[1]!.node.style.transform = shift ? `translateY(-${shift}%)` : '';
    }
    const frame = Math.floor(ms / 50);
    if (frame === painted && ms < T.end) return;
    picture.data.set((painted < 0 ? start : drawing(ms)).data);
    context.putImageData(picture, 0, 0);
    painted = frame;
  }
  function close(): void {
    cancelAnimationFrame(request);
    node.removeEventListener('click', finish);
    document.removeEventListener('visibilitychange', finish);
    window.removeEventListener('pagehide', finish);
  }
  function finish(): void {
    close();
    if (document.activeElement === skip) node.closest<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
    skip.remove(); show(T.end);
  }
  function tick(now: number): void {
    if (!node.isConnected) { close(); return; }
    if (isCalm() || document.hidden || node.closest('[inert]') || document.documentElement.classList.contains(ROTATE_ON_CLASS)) { finish(); return; }
    const before = time;
    time += last ? Math.max(0, Math.min(125, now - last)) : 0;
    last = now;
    if (before < T.read && time >= T.read && !settings().muted) houseAudio().playSfx('stamp', { gain: .38 });
    if (time >= T.end) { finish(); return; }
    show(time); request = requestAnimationFrame(tick);
  }
  show(playing ? 0 : T.end);
  if (playing) {
    node.addEventListener('click', finish);
    document.addEventListener('visibilitychange', finish);
    window.addEventListener('pagehide', finish);
    request = requestAnimationFrame(tick);
  }
  return { node, first, close };
}
