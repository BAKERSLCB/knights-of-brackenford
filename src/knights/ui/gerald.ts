// The Bell Ringers' book. Read the names they wrote that day, even for a knight who has since changed sides.
import { bellPennant, sleepingGerald } from '../../art/knights/beasts';
import { el } from '../../ui/dom';
import { ordinal } from '../../utils/ordinal';
import { afterGerald, BELL, bellRecord, boutWords, keepsGerald, nextGerald, rememberedBy, retirement, STANCE_INFO, type GeraldDay } from '../beasts';
import { bringGeraldHome, type Desk, type Game, type OpenScreen } from '../game';
import { toCanvas } from '../joust/canvas';
import { button, screen } from './parts';

export const BELL_CSS = `
.kh .bell-news { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; align-items: center; margin-bottom: 8px; }
.kh .bell-news canvas { display: block; margin: auto; height: 50px; width: auto; image-rendering: pixelated; }
.kh .bell-news div { display: grid; gap: 4px; overflow-wrap: anywhere; }
.kh .bell-news button { justify-self: start; }
.kh .bell-list { display: grid; gap: 8px; list-style: none; margin: 6px 0; padding: 0; }
.kh .bell-list li { display: grid; grid-template-columns: 3em minmax(0, 1fr) auto; gap: 4px; align-items: baseline; }
.kh .bell-list li small { grid-column: 2 / -1; }
.kh .bell-list li.is-ours { font-weight: bold; color: var(--kn-gold); }
`;

/** Also runs after a house stayed at home. A missing day never borrows the latest one. */
export function bellNews(desk: Desk<Game>, { season, week }: { season: number; week: number }, paper = false): HTMLElement[] {
  const book = desk.game().competitions.gerald, day = book?.days.find((d) => d.season === season && d.week === week);
  if (!book || !day) return [];
  const days = book.days.filter((d) => d.season <= season);
  const { wins, draws, losses } = bellRecord(days), next = nextGerald({ days });
  const art = toCanvas(losses ? sleepingGerald() : bellPennant());
  art.setAttribute('aria-hidden', 'true');
  const card = el('article', { class: 'kn-card kn-paper bell-news' }, art,
    el('div', {}, el('h2', { text: BELL.heading(day) }), el('p', { text: afterGerald(day) }),
      el('small', { text: `${BELL.score(wins, draws, losses)} · ${BELL.fans(wins)}` }),
      ...(losses ? [el('p', { text: retirement(day, book.home) })] : []),
      ...(next?.learned ? [el('p', { text: rememberedBy(next, true) })] : []),
      ...(paper ? [button('Gerald’s book', () => desk.go('hall', 'gerald')).node] : [])));
  return [el('style', { text: BELL_CSS }), card];
}

/** Save his new address before promising the player he has moved. */
export function bedForGerald(desk: Desk<Game>, done: () => void): HTMLElement[] {
  const book = desk.game().competitions.gerald;
  if (!book || book.home || !book.days.some(keepsGerald)) return [];
  return [button(BELL.bed, () => {
    const before = desk.game();
    desk.keep(bringGeraldHome(before));
    if (!desk.saveNow()) { desk.keep(before); return; }
    done();
  }).node];
}

function field(day: GeraldDay): HTMLElement {
  return el('section', {}, el('h2', { text: `Season ${day.season}, week ${day.week}` }),
    el('p', { text: afterGerald(day) }),
    el('ol', { class: 'bell-list' }, ...day.field.map((b, i) => el('li', { class: b.ours ? 'is-ours' : '' },
      el('b', { text: ordinal(i + 1) }), el('span', { text: `${b.name} · ${b.house}${b.ours ? ' (ours)' : ''}` }),
      el('b', { text: BELL.result[b.result] }), el('small', { text: `${STANCE_INFO[b.stance].name} · ${boutWords(b)}` })))));
}

export function geraldPage(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  function read(): void {
    const game = desk.game(), book = game.competitions.gerald!, last = book.days[book.days.length - 1]!;
    const { wins, draws, losses } = bellRecord(book.days), next = game.competitions.calendar.find((o) => o.season > last.season && o.beast?.gerald);
    const art = toCanvas(losses ? sleepingGerald() : bellPennant());
    art.setAttribute('aria-hidden', 'true');
    const card = nextGerald(book);
    const when = next?.beast?.gerald ? `Week ${next.week}. ${rememberedBy(next.beast.gerald)}`
      : losses ? retirement(last, book.home) : card?.learned ? rememberedBy(card, true) : 'Back next season.';
    node.replaceChildren(screen({
      title: 'Gerald’s book', back: { name: 'Hall of Legends', go: () => desk.go('hall') },
      body: [el('style', { text: BELL_CSS }), el('article', { class: 'kn-card kn-paper bell-news' }, art, el('div', {},
        el('h2', { text: losses ? 'Gerald · retired' : BELL.name }), el('b', { text: `${BELL.score(wins, draws, losses)} · ${BELL.fans(wins)}` }), el('p', { text: when }))),
        ...[...book.days].reverse().map(field)],
      right: bedForGerald(desk, read),
    }));
  }
  read();
  return { node };
}
