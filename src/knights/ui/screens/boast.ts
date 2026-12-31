// src/knights/ui/screens/boast.ts — a morning on the wall. A tap on an option is only trying it out.
import { el } from '../../../ui/dom';
import { ordinal } from '../../../utils/ordinal';
import { bareWat, boastOptions, boastResult, forecastOf, houseThen, mayBoast, rivalsOf, seasonTable, speakUp, sworn, type BoastResult, type Desk, type Game, type OpenScreen, type Pledge } from '../../game';
import { endOf } from '../../house';
import { houseName } from '../../neighbours';
import { BOAST_WORDS as W } from '../../stages';
import { morning } from '../boastPicture';
import { BOAST_CSS } from '../boastStyle';
import { mark } from '../marks';
import { isCalm } from '../motion';
import { button, iconButton, screen } from '../parts';
import { houseAudio } from '../settings';

const style = (): HTMLElement => el('style', { text: BOAST_CSS });
const home = (desk: Desk<Game>): HTMLButtonElement => button(W.done, desk.home, { kind: 'main' }).node;
const calendar = (desk: Desk<Game>): HTMLButtonElement => button(W.calendar, () => desk.go('calendar')).node;

/** After supper, the calendar keeps both the wording in spring and the clerk's final order, including ties. */
function account(desk: Desk<Game>, answer: BoastResult): OpenScreen {
  const game = desk.game(), { season, pledge } = answer, last = game.stages.past.find((r) => r.season === season);
  const rows = last?.table.map(({ house, points }, i) => {
    const mine = house === game.house.colours, named = pledge.kind === 'rival' && house === pledge.house;
    return el('li', { class: mine ? 'kb-you' : named ? 'kb-them' : '' }, el('b', { text: ordinal(i + 1) }),
      el('span', { text: houseThen(game, house, endOf(game.house, season)) }), el('strong', { text: String(points) }));
  });
  const bill = el('div', { class: 'kb-ledger' }, el('h2', { text: W.hat(answer) }),
    el('p', { text: W.proof(answer) }), ...(last?.table.some((r, i) => r.points === answer.points && i + 1 !== answer.place) ? [el('small', { text: W.tie })] : []));
  return { node: screen({ title: W.table(season), body: [style(), el('div', { class: 'kb' }, bill, el('ol', { class: 'kb-results', attrs: { 'aria-label': W.tableHead } }, ...rows ?? []))],
    left: [calendar(desk)], right: [home(desk)] }) };
}

function writing(game: Game, p: Pledge | null): HTMLElement {
  const mine = seasonTable(game).find((r) => r.house === game.house.colours)!;
  const now = p?.kind === 'rival' && houseName(game, p.house);
  const changed = p?.kind === 'rival' && now && now !== p.name ? [el('p', { text: W.changed(p.name, now) })] : [];
  return el('div', { class: 'kb-ledger' }, el('h2', { text: W.theWall }),
    el('p', { text: p ? W.scratched(p) : W.past }), ...changed,
    el('small', { text: game.stages.results.length ? W.now(mine.place, mine.points) : W.before }), el('small', { text: W.how }));
}

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  const game = desk.game(), forecast = forecastOf(game), p = sworn(game), last = boastResult(game, game.house.season - 1);
  if (about === 'last' && last) return account(desk, last);
  if (!forecast) { desk.home(); return { node: el('div') }; }
  const canvas = el('canvas', { attrs: { 'aria-hidden': 'true' } });
  const stop = morning(canvas, p ? p.kind === 'rival' ? p.house : p.place : forecast.place, !!p, bareWat(game), isCalm());
  const asking = mayBoast(game), quote = el('div', { class: 'kb-wall' }, canvas, el('h2', { text: W.read(forecast.line) }),
    el('p', { text: asking || p ? W.stakes : W.silence }));
  const reply = el('div', { class: 'kb-choices', attrs: { role: 'group', 'aria-label': W.choose } });
  const body = [style(), el('div', { class: 'kb' }, quote, asking ? reply : writing(game, p))];
  const status = [el('span', { text: W.men }), el('span', { text: asking ? W.week : W.season(forecast.season) })];
  if (!asking) return { node: screen({ title: W.title, status, body, left: [calendar(desk)], right: [home(desk)] }), close: stop };

  let choices = boastOptions(game), chosen: Pledge | null = null;
  const houses = rivalsOf(game).map((r) => r.house);
  function save(choice: Pledge | 'quiet'): void {
    const was = desk.game(), next = choice === 'quiet' ? speakUp(was, choice) : speakUp(was, choice.kind, choice.kind === 'rival' ? choice.house : undefined);
    if (next === was) return;
    desk.keep(next);
    if (!desk.saveNow()) { desk.keep(was); return; }
    if (choice === 'quiet') desk.home();
    else { houseAudio().playSfx('thud', { gain: 0.44 }); desk.go('boast'); }
  }
  const swear = button(W.oath, () => { if (chosen) save(chosen); }, { kind: 'main' });
  swear.block(W.choose);
  function pick(o: Pledge): void {
    chosen = o;
    cards.forEach(({ node }, i) => node.setAttribute('aria-pressed', String(choices[i] === o)));
    swear.block(null);
  }
  const cards = choices.map((o, i) => {
    const line = el('span', { text: W.vow(o) });
    const node = el('button', { class: 'kn-btn kn-plain kb-option', attrs: { type: 'button', 'aria-pressed': 'false' }, onClick: () => pick(choices[i]!) },
      el('span', { class: 'kb-top' }, el('b', {}, mark('chosen'), W.pick[o.kind]), el('small', { text: W.rewarded(o.renown) })), line);
    if (o.kind !== 'rival') reply.append(node);
    else {
      const next = iconButton('›', W.change, () => {
        const current = choices[i]!;
        if (current.kind !== 'rival') return;
        choices = boastOptions(game, houses[(houses.indexOf(current.house) + 1) % houses.length]);
        line.textContent = W.vow(choices[i]!);
        pick(choices[i]!);
      });
      line.setAttribute('aria-live', 'polite');
      reply.append(el('div', { class: 'kb-other' }, node, next));
    }
    return { node };
  });
  return { node: screen({ title: W.title, status, body, left: [button(W.quiet, () => save('quiet')).node], right: [swear.node] }), close: stop };
}
