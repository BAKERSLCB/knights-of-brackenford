// Hall of Legends. A wall full of portraits is still only a shortcut into the book.
import { niche } from '../../../art/knights/hall';
import { ridePass, withAsk } from '../../../match/joust';
import { el, hintScroll } from '../../../ui/dom';
import { careerPage, careers, farewellRide, guestsFor, setPortrait, takeDown, type CareerPage, type Desk, type Game, type OpenScreen } from '../../game';
import { HAND } from '../../delve';
import { HALL_WORDS, HOOKS, type SeasonRow } from '../../hall';
import { seasonAt, weekAt } from '../../house';
import { openJoust, type JoustScreen } from '../../joust';
import { toCanvas } from '../../joust/canvas';
import { knownAs } from '../../people';
import { likenessOf, STONE_CSS } from '../delveFarewell';
import { face } from '../faces';
import { geraldPage } from '../gerald';
import { HALL_CSS } from '../hallStyle';
import { button, iconButton, screen } from '../parts';
import { houseAudio, wordyTells } from '../settings';
import { plural } from '../words';

const line = (text: string) => el('p', { text });
const words = (page: CareerPage) => page.departed ? HALL_WORDS.away[page.departed.how] : page.figure ? 'With us' : 'Roll of honour';
function served(game: Game, page: CareerPage): string {
  if (!page.departed) return words(page);
  const day = { turn: page.departed.turn, short: game.house.short };
  return `${words(page)} · Season ${seasonAt(day)}, week ${weekAt(day)}`;
}
function sitterFace(p: CareerPage, size: number): HTMLElement {
  if (p.departed?.how === 'lost') return likenessOf(p, p.colours, size);
  if (p.figure) return face(p.figure, p.colours, size);
  // A missing likeness is not a grave.
  return el('span', { class: 'kh-face hl-initial', text: p.name.slice(0, 1), attrs: { 'aria-hidden': 'true', style: `width:${size}px;height:${size}px` } });
}
function picture(colours: Game['house']['colours'], page?: CareerPage): HTMLElement {
  const box = el('span', { class: 'hl-frame', attrs: { 'aria-hidden': 'true' } }, toCanvas(niche(page?.colours ?? colours, !!page, page?.departed?.how === 'lost')));
  if (page) box.append(sitterFace(page, 64));
  return box;
}

function seasonRow(y: SeasonRow, current: boolean): HTMLElement {
  const won = [y.plume && 'Gold Plume', y.grand && 'Grand Tourney', y.champions && 'Champion house'].filter(Boolean);
  const starts = y.starts ? `${y.firsts} won from ${plural(y.starts, 'event')}` : current ? 'No starts yet' : 'No starts';
  return el('li', { class: 'hl-year' }, el('b', { text: `Season ${y.season} · ${starts}` }),
    ...(won.length ? [el('strong', { text: won.join(' · ') })] : []),
    ...(y.ridden ? [line(`Jousts won ${y.won}/${y.ridden} · ${y.unhorsings} unhorsed · ${plural(y.falls, 'fall')}`)] : []),
    ...(y.tale && !y.grand ? [el('small', { text: y.tale })] : []));
}

function readPage(game: Game, page: CareerPage, all: readonly CareerPage[], ride: () => void): HTMLElement {
  const { counted, record, name, years } = page, stat = (n: number | string, title: string) =>
    el('div', { class: 'hl-stat' }, el('b', { text: String(n) }), el('small', { text: title }));
  const top = all.filter((p) => p.id !== page.id && p.record).sort((a, b) => b.record!.unhorsings - a.record!.unhorsings)[0];
  const tied = top && record?.unhorsings && top.record?.unhorsings === record.unhorsings;
  const sheet = el('article', { class: 'hl-sheet', attrs: { tabindex: '0', 'aria-label': page.title } },
    el('div', { class: 'hl-sitter' }, sitterFace(page, 68), el('div', {},
      el('h2', { text: page.title }), ...(page.byname ? [line(page.byname)] : []), el('small', { text: [served(game, page), page.figure?.look.fitted && HAND.choice[page.figure.look.fitted]].filter(Boolean).join(' · ') }))),
    ...(page.awards.length ? [el('p', { class: 'hl-medal', text: `Knight of the Season · ${page.awards.join(', ')}` })] : []),
    ...(game.competitions.gerald?.days ?? []).flatMap((day) => day.field.some((b) => b.ours && b.id === page.id && b.result === 'bowed')
      ? [el('p', { class: 'hl-medal', text: `Beat Gerald · Season ${day.season}` })] : []),
    ...(page.departed?.line ? [el('p', { class: 'hl-memorial', text: page.departed.line })] : []),
    ...(guestsFor(game, page.id).length ? [button('Farewell joust', ride, { class: 'hl-ride' }).node] : []),
    el('div', { class: 'hl-stats' },
      stat(years.length ? `${counted.firsts}/${counted.starts}` : '—', 'Events won'),
      stat(record ? `${record.won}/${record.ridden}` : '—', 'Jousts won'),
      stat(record?.unhorsings ?? '—', 'Rivals unhorsed'), stat(years.length ? counted.falls : '—', 'Falls suffered')),
    ...(page.partial ? [el('small', { text: 'Older books are incomplete. Joust totals survived where shown. Events and falls cover the seasons on file.' })] : []),
    ...(tied && !page.departed ? [line(`One more rival unhorsed and ${name} passes ${top.name}.`)] : []),
    el('ul', {}, ...[...years].reverse().map((y) => seasonRow(y, !page.departed && y.season === game.house.season))));
  return sheet;
}

export function open(desk: Desk<Game>, about = ''): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  if (about === 'gerald' && desk.game().competitions.gerald) return geraldPage(desk);
  const fromSupper = about.startsWith('farewell/');
  let shown = (fromSupper ? about.slice(9) : about) || desk.game().house.knights[0]!.id;
  let riding: JoustScreen | undefined, clean: (() => void)[] = [];
  function clear(): void { riding?.close(); riding = undefined; clean.forEach((off) => off()); clean = []; }
  const here = () => careerPage(desk.game(), shown) ?? careers(desk.game())[0]!;
  const done = () => fromSupper ? desk.go('longTable') : book();
  function page(title: string, content: HTMLElement, left: HTMLElement[], right: HTMLElement[], back: () => void, count?: string): void {
    clear();
    node.replaceChildren(screen({ title, back: { name: 'Back', go: back }, ...(count && { status: [el('span', { text: count })] }),
      body: [el('style', { text: STONE_CSS + HALL_CSS }), content], left, right }));
    node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
  }
  function keep(next: Game): void {
    const was = desk.game();
    if (next === was) { book(); return; }
    desk.keep(next);
    if (!desk.saveNow()) { desk.keep(was); book(); return; }
    wall();
  }
  function book(): void {
    const game = desk.game(), all = careers(game), pick = here(), up = game.hall.wall.includes(pick.id);
    shown = pick.id;
    const rows = el('div', { class: 'hl-list', attrs: { role: 'group', 'aria-label': 'Book of service' } },
      ...all.map((p) => el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button', 'aria-pressed': String(p.id === shown), 'data-person': p.id },
        onClick: () => { shown = p.id; book(); } }, sitterFace(p, 44), el('span', { class: 'hl-name' },
          el('b', { text: p.name }), el('small', { text: game.hall.wall.includes(p.id) ? 'On the wall' : words(p) })))));
    const sheet = readPage(game, pick, all, invite);
    const action = up ? button('Take down', () => keep(takeDown(game, shown))) :
      button('Hang portrait', () => game.hall.wall.length >= HOOKS ? wall(true) : keep(setPortrait(game, shown)), { kind: 'main' });
    page('Hall of Legends', el('div', { class: 'hl-book' }, rows, sheet),
      [button(`Wall ${game.hall.wall.length}/${HOOKS}`, () => wall()).node, ...(game.competitions.gerald ? [button('Gerald', () => desk.go('hall', 'gerald')).node] : [])], [action.node], () => desk.go('knights', shown));
    clean = [hintScroll(rows), hintScroll(sheet)];
    const selected = rows.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    queueMicrotask(() => { if (selected.isConnected) selected.scrollIntoView({ block: 'center' }); });
  }
  function wall(replace = false): void {
    const game = desk.game(), hung = game.hall.wall;
    const title = replace ? 'Who comes down?' : 'Hall of Legends';
    const tip = replace ? `Make room for ${here().name}. Every record stays in the book.`
      : hung.length ? 'Choose a portrait to read their story.' : 'Six hooks. Choose a knight from the book.';
    const frames = Array.from({ length: HOOKS }, (_, i) => {
      const id = hung[i], p = id ? careerPage(game, id) ?? undefined : undefined;
      const label = p ? `${replace ? 'Replace' : 'Read about'} ${knownAs(p)}` : `Choose a portrait, hook ${i + 1}`;
      return el('button', { class: 'kn-btn kn-plain hl-hook', attrs: { type: 'button', 'aria-label': label },
        onClick: () => {
          if (replace && id) keep(setPortrait(game, shown, id));
          else { if (p) shown = p.id; book(); }
        } }, picture(game.house.colours, p), el('b', { text: p?.name ?? `Hook ${i + 1}` }));
    });
    page(title, el('div', { class: 'hl-gallery' }, line(tip), el('div', { class: 'hl-wall' }, ...frames)),
      [], [button(replace ? 'Cancel' : 'Book of service', book, { kind: 'main' }).node], book, `${hung.length}/${HOOKS}`);
  }
  function invite(): void {
    const p = here(), guests = guestsFor(desk.game(), p.id);
    if (!guests.length) { done(); return; }
    const choices = guests.map(({ who, figure, as }) => el('button', {
      class: 'kn-btn kn-plain', attrs: { type: 'button' }, onClick: () => joust(who.id),
    }, face(figure, who.house, 48), el('span', { class: 'hl-name' }, el('b', { text: who.name }),
      el('small', { text: as === 'pupil' ? `Taught by ${p.name}` : 'Met in the lists' }))));
    page('Farewell joust', el('div', { class: 'hl-ride-intro' },
      el('div', { class: 'hl-sitter' }, sitterFace(p, 66), el('div', {}, el('h2', { text: knownAs(p) }),
        line('Just for the crowd. No points, prizes, injuries or records.'))),
      el('h3', { text: 'Who takes the other end?' }), el('div', { class: 'hl-choices' }, ...choices)),
      [button('Skip', done).node], [], done);
  }
  function joust(other: string): void {
    if (riding) return;
    const show = farewellRide(desk.game(), shown, other);
    if (!show) { done(); return; }
    clear();
    // Full-screen jousts are a direct child of the page so the village rail clears the track.
    node.replaceChildren();
    riding = openJoust(node, {
      ...show, occasion: 'Farewell joust', audio: houseAudio(), words: wordyTells(),
      tools: { start: [iconButton('‹', 'Skip', done)] },
      onCall: (call, before, move) => ridePass(before, { left: withAsk(call, move) }),
      endings: [{ label: fromSupper ? 'To supper' : 'To the Hall', act: done }],
    });
  }
  if (fromSupper) invite(); else book();
  return { node, close: clear, ...(fromSupper ? { back: done } : {}) };
}
