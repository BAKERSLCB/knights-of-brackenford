// src/knights/ui/shell.ts — a house while it is being played. The village is always there underneath, every
// other screen comes up over it, and the menu (rail.ts) stays beside them all. This is the Desk that screens talk to (src/knights/game/system.ts).
import { el } from '../../ui/dom';
import { setBackLayer } from '../../ui/back';
import { ROTATE_ON_CLASS } from '../../ui/orientation';
import { showNamesOf } from './houseNames';
import { atLongTable, haveRead, hear, LINES, nextWeek, saveOf, SCREENS, unread, type Desk, type Game, type LineId, type OpenScreen } from '../game';
import { makeRecruit } from '../people';
import { startAutosave, type OpenHouse } from '../save';
import { turnOf } from '../house';
import { paidOut } from './chimes';
import { farewell } from './delveFarewell';
import { face } from './faces';
import { oneTapAtATime } from './oneTap';
import { button } from './parts';
import { openRail } from './rail';
import { reminderCard, reminderFor } from './reminder';
import { openVillage } from './screens/village';
import { houseAudio } from './settings';

/** The steward's face: an old hand from the same dice as everybody else's. */
const GRUDGE = makeRecruit(4021, { order: 'Commander' });
/** A line stays up at least this long, so the tap that brought it doesn't take it away. A tap that comes too soon still sees it off, LATE_MS later. */
const HEARD_MS = 900, LATE_MS = 2500, SAY_MS = 4200;
/** On a page the line makes room for itself, so it goes without being asked, and never while a finger is still down on what would move. */
const PAGE_MS = 6000, LIFT_MS = 600;
/** On a small phone it hangs over the very rider it says to watch, so in a joust it goes sooner. */
const JOUST_MS = 4500;
/** How long the site has to answer before it counts as no signal. */
const ASK_MS = 4000;
const HEARD_BY = ['pointerdown', 'click', 'keydown'] as const;

export function openGame(host: HTMLElement, saved: Pick<OpenHouse, 'save' | 'close'>, first: Game, left: () => void,
  start?: { screen: string; about?: string } | { lastPlayed: number }): void {
  const practice = start && 'screen' in start ? start : null;
  let away: number | undefined, reminder: HTMLElement | null = null;
  let game = first, up: { id: string; view: OpenScreen } | null = null, asked = 0, closed = false, leaving = false, raf = 0, last = performance.now(), saying = 0, heardAt = 0, hushing = 0, onPage = false, outOfDate = false;
  const over = el('div', { class: 'kh-over' }), said = el('div', { class: 'kh-say', attrs: { role: 'status', 'aria-live': 'polite' } });
  const steward = el('div', { class: 'kn kh-steward', attrs: { role: 'status', 'aria-live': 'polite' } });
  const trouble = el('div', { class: 'kn kh-trouble', attrs: { role: 'alert' } });
  trouble.hidden = true;
  const out = button('Close without saving', () => close()).node;
  /** Opening a page or starting a week is staying: the way out without saving goes, until they ask to leave again. */
  const stay = (): void => { leaving = false; out.remove(); };
  showNamesOf(first);
  const warn = (text: string, ...ways: HTMLElement[]): void => {
    if (reminder) hush();
    trouble.replaceChildren(el('span', { text }), ...ways); trouble.hidden = false;
  };
  const autosave = startAutosave(saved, () => saveOf(game), (problem) => {
    console.error('House not saved:', problem.reason, problem.detail ?? '');
    const again = problem.reason === 'changed' || problem.reason === 'closed';
    warn(problem.message, again ? button('Open it again', () => location.reload()).node : button('Try again', () => { desk.saveNow(); }).node,
      // They asked to go and couldn't. Nobody is kept in a house because their phone is full.
      ...(leaving && !again ? [out] : []));
  }, undefined, () => { leaving = false; if (outOfDate) newer(); else trouble.hidden = true; });
  const reload = button('Reload', () => { if (desk.saveNow()) location.reload(); }).node;
  /** It stays up until they reload. Put up again after every save, a screen reader would read it out each time. */
  const newer = (): void => { if (!trouble.contains(reload)) warn('There is a newer edition.', reload); };

  /** A page's file didn't come. Once a new version is out the old files are gone for good, and only a reload finds the new ones. */
  async function missing(error: unknown, turn: number): Promise<void> {
    console.error(error);
    // Ask the site itself: a phone in a tunnel says that it is online, and can wait a long time to find out.
    const there = navigator.onLine && await Promise.race([fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false), new Promise<false>((no) => { setTimeout(no, ASK_MS, false); })]);
    if (turn !== asked || closed) return;
    desk.home();
    if (!there) { desk.say('That page wouldn’t open. Try it again.'); return; }
    outOfDate = true; desk.saveNow();
  }

  /** Shut the house as it was last saved. */
  function close(): void {
    if (closed) return;
    document.removeEventListener('visibilitychange', visibility);
    closed = true; asked++; drop(); autosave.stop(); saved.close(); clearTimeout(saying); clearTimeout(hushing); room?.disconnect();
    cancelAnimationFrame(raf); for (const e of HEARD_BY) removeEventListener(e, heard, true); removeEventListener('resize', seat); root.remove(); left();
  }
  function drop(): void { const was = up; up = null; over.replaceChildren(); was?.view.close?.(); }
  /** What the steward said about one page is no use on the next. */
  const hush = (): void => { clearTimeout(hushing); steward.classList.remove('is-on'); reminder?.remove(); reminder = null; };
  const hushIn = (ms: number): void => { clearTimeout(hushing); if (ms) hushing = window.setTimeout(hush, ms); else hush(); };
  /** On a page the line sits under the title bar and everything below it moves down (gameStyle.ts), so both heights are measured. */
  const seat = (): void => {
    const head = over.querySelector<HTMLElement>('.kn-head');
    onPage = !!head;
    if (head) { root.style.setProperty('--kh-head', `${head.offsetHeight}px`); root.style.setProperty('--kh-said', `${steward.offsetHeight}px`); }
  };
  /** The paper, unless there is somebody nobody went back for. They come first, and the house only turns the page when the player does. */
  function monday(fresh = false): void {
    // A cold resume can spend several seconds loading supper. Hold the new week still until we go home.
    village.cover(true);
    const grave = unread(game);
    if (!grave) {
      // Only the tap that saved the week gets a delivery. Reading the paper later is still.
      if (atLongTable(game)) desk.go('longTable');
      else desk.go('crier', fresh ? 'fresh' : undefined);
      return;
    }
    asked++; drop(); hush(); said.classList.remove('is-on');
    const node = farewell(game, grave, () => { desk.set(haveRead(game, grave.id)); desk.saveNow(); monday(); });
    up = { id: 'farewell', view: { node } }; over.replaceChildren(node); rail.at(null);
    // Back does nothing here. There is one button, and somebody in a hurry would never know what they had shut.
    setBackLayer(node, () => {});
    node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
  }
  const desk: Desk<Game> = {
    ...(practice && { practice: true }),
    game: () => game,
    set(next) {
      if (next === game) return;
      // Not on the turn of a week: the Crier has the wages.
      if (next.house.crowns < game.house.crowns && turnOf(next.house) === turnOf(game.house)) paidOut();
      game = next; showNamesOf(game); autosave.changed(); village.changed(); up?.view.changed?.(); rail.changed();
    },
    keep(next) { game = next; showNamesOf(game); },
    saveNow() { return autosave.now().ok; },
    go(id, about) {
      stay();
      const def = SCREENS.find((s) => s.id === id), turn = ++asked;
      if (!def) throw new Error(`No screen called ${id}`);
      void def.load(game).then((file) => {
        // Another tap got there first, or the house has been closed.
        if (turn !== asked || closed) return;
        drop(); hush();
        const view = file.open(desk, about);
        // It may have sent us straight on somewhere else as it opened.
        if (turn !== asked) { view.close?.(); return; }
        if (def.hello) desk.tell(def.hello);
        // What was said in the village would cover the top of the page.
        said.classList.remove('is-on');
        up = { id, view }; over.replaceChildren(view.node); rail.at(id); village.cover(true);
        setBackLayer(view.node, view.back ?? (() => desk.home()));
        view.node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
      }, (error: unknown) => missing(error, turn)).catch((error: unknown) => { console.error(error); if (!closed) { desk.home(); desk.say('That page wouldn’t open. Try it again.'); } });
    },
    home(watch) { asked++; drop(); hush(); rail.at(null); village.cover(false, watch); village.changed(); },
    // The village is covered at once: the paper takes a moment to load, and a second tap would turn another week.
    nextWeek() { stay(); houseAudio().feel('tick'); desk.set(nextWeek(game)); monday(desk.saveNow()); },
    say(text) { said.textContent = text; said.classList.add('is-on'); clearTimeout(saying); saying = window.setTimeout(() => said.classList.remove('is-on'), SAY_MS); },
    tell(line) {
      if (line === null) { hush(); return; }
      if (!(line in LINES)) throw new Error(`The steward has no line called ${line}`);
      // The week somebody didn't come back up, there is nothing clever to say about anything. It will keep.
      if (game.house.lastWeek?.lines.some((l) => l.what === 'lostBelow')) return;
      const heard = hear(game, line as LineId);
      if (!heard) return;
      if (reminder) hush();
      desk.keep(heard.game); autosave.changed();
      steward.replaceChildren(face(GRUDGE, game.house.colours, 40), el('p', { text: heard.text })); steward.classList.add('is-on'); heardAt = performance.now(); clearTimeout(hushing);
      // Whatever it is about can still be on its way to the screen.
      queueMicrotask(() => { if (closed) return; seat(); if (onPage) hushIn(PAGE_MS); else if (over.querySelector('.jl')) hushIn(JOUST_MS); });
    },
    // Closing before it is saved would lose whatever the last save missed. A save that fails says so itself.
    leave() { if (closed) return; leaving = true; if (desk.saveNow()) close(); },
  };
  // The steward's line goes at the next tap, wherever it lands, and never takes the tap for itself.
  const heard = (e: Event): void => {
    if (reminder) {
      if (e.type !== 'keydown' && !steward.contains(e.target as Node)) hush();
    } else if (steward.classList.contains('is-on')) hushIn(performance.now() - heardAt < HEARD_MS ? LATE_MS : onPage && e.type === 'pointerdown' ? LIFT_MS : 0);
  };
  for (const e of HEARD_BY) addEventListener(e, heard, true);
  addEventListener('resize', seat);

  const village = openVillage(desk), rail = openRail(desk, [village.node, over]), root = el('main', { class: 'kn kh', attrs: { 'aria-label': game.house.name } }, village.node, over, steward, ...rail.nodes, said, trouble);
  oneTapAtATime(root);
  // The message about saving has a strip of its own along the foot, and everything else makes room for it.
  const room = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    root.style.setProperty('--kh-trouble', `${trouble.offsetHeight}px`);
    // The contests lay their pictures out again when the window changes size.
    dispatchEvent(new Event('resize'));
  });
  room?.observe(trouble);
  setBackLayer(root, () => desk.leave());
  host.append(root);
  // A cold return uses the chosen slot's save. A warm one uses only this tab's last
  // trip into the background. Leave any open page or village choice exactly as it was.
  function remind(then?: number): void {
    if (closed || up || !trouble.hidden || !village.idle()) return;
    const note = reminderFor(game, then, Date.now());
    if (!note) return;
    hush();
    reminder = reminderCard(note, face(GRUDGE, game.house.colours, 40), desk.go, hush);
    steward.replaceChildren(reminder); steward.classList.add('is-on');
  }
  function visibility(): void {
    if (document.visibilityState === 'hidden') away ??= Date.now();
    else if (document.visibilityState === 'visible') { remind(away); away = undefined; }
  }
  if (!practice) document.addEventListener('visibilitychange', visibility);
  const loop = (now: number): void => {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    // Nothing moves in the village while another page, or the card for a phone held upright, is over it.
    const passed = Math.min(250, Math.max(0, now - last)); last = now;
    if (!up && !document.documentElement.classList.contains(ROTATE_ON_CLASS)) village.frame(passed);
  };
  raf = requestAnimationFrame(loop);
  // Closed before it was read, so it is still to be read.
  if (practice) { village.cover(true); desk.go(practice.screen, practice.about); }
  else if (unread(game) || atLongTable(game)) monday();
  else { desk.tell('village'); if (start && 'lastPlayed' in start) remind(start.lastPlayed); }
}
