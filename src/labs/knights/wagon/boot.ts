// #wagonlab — compare the wheelwright's samples, then try a real departure in a disposable house.
import { coachArt, type Coach } from '../../../art/knights/road/carriage';
import { setBackLayer } from '../../../ui/back';
import { el } from '../../../ui/dom';
import { CARGO, spaceFor } from '../../../knights/stages';
import { CARGO_IDS, type CargoId } from '../../../knights/tourney';
import { prepareHouse } from '../../../knights/ui/boot';
import { missedEvents, packingPage, wagonCard, type WagonView } from '../../../knights/ui/departure';
import { crowns } from '../../../knights/ui/faces';
import { mark } from '../../../knights/ui/marks';
import { oneTapAtATime } from '../../../knights/ui/oneTap';
import { button, screen, toned } from '../../../knights/ui/parts';
import { openGame } from '../../../knights/ui/shell';
import { WAGON_CSS } from '../../../knights/ui/wagonStyle';
import { list, plural } from '../../../knights/ui/words';
import { WAGON_LAB_HASH } from '../route';
import { chapter } from '../story/chapter';
import { announced, buy, inventory, loadFor, quote, RACER, ROW, sampleDays, sampleLoad, SAMPLES, start, type Day } from './state';
import { WORKSHOP_CSS } from './style';

const names = (cargo: readonly CargoId[]) => list(cargo.map((id) => CARGO[id].name.toLowerCase()));
function loadHint(load: (style: Coach) => readonly CargoId[], shown: Coach, owned: Coach, missed: boolean): string {
  const cargo = load(shown);
  if (cargo.length === CARGO_IDS.length) return `All ${cargo.length} items fit. ${plural(SAMPLES[shown].capacity - inventory, 'space')} left.`;
  if (shown === 'borrowed') return `On loan. You keep your ${SAMPLES[owned].capacity} spaces.`;
  if (missed) return 'Repack to cover this stop.';
  if (shown === 'household') {
    const next = SAMPLES.tournament.capacity;
    const bigger = load('tournament');
    if (cargo.some((id) => !bigger.includes(id))) return `At ${next}, compare your other load.`;
    const extra = bigger.filter((id) => !cargo.includes(id));
    if (!extra.length) return `The same load fits at ${next}.`;
    return `At ${next}, add ${extra.length > 2 ? plural(extra.length, 'item') : names(extra)}.`;
  }
  const previous = ROW[ROW.indexOf(shown) - 1]!;
  const smaller = load(previous), additions = cargo.filter((id) => !smaller.includes(id));
  if (additions.length && smaller.every((id) => cargo.includes(id))) {
    return `Also fits ${additions.length > 2 ? plural(additions.length, 'item') : names(additions)}.`;
  }
  return `${plural(spaceFor(cargo), 'space')} used. Everything would take ${inventory}.`;
}

const choice = (label: string, on: boolean, tap: () => void): HTMLButtonElement =>
  el('button', { class: 'kn-btn kn-plain kw-option', attrs: { type: 'button', 'aria-pressed': String(on) }, onClick: tap }, mark('chosen'), label);

export function bootWagonLab(): void {
  const direct = new URLSearchParams(location.hash.split('?')[1]).get('week') === '6';
  const host = prepareHouse(WAGON_LAB_HASH), root = el('main', { class: 'kn kh kw-workshop' });
  const { game, stops } = sampleDays();
  let purse = start(game), shown: Coach = purse.own, day: Day = 'bows';
  const loads = new Map<Coach, readonly CargoId[]>();
  const play = button('Play week 6', () => practice()).node;
  oneTapAtATime(root);

  function practice(): void {
    const { book, game: fresh } = chapter(game);
    root.remove();
    openGame(host, book, fresh, () => { host.replaceChildren(root); play.focus({ preventScroll: true }); }, { screen: 'stage' });
  }

  function draw(focus?: string): void {
    const stop = stops[day], sample = SAMPLES[shown];
    const load = (style: Coach) => sampleLoad(stop, style, loads);
    const cargo = load(shown);
    const view: WagonView = {
      title: sample.name, capacity: sample.capacity,
      paint: (load) => coachArt(shown, game.house.colours, load, game.house.knights[0]!.look.emblem),
    };
    const reset = () => { purse = start(game); shown = purse.own; day = 'bows'; loads.clear(); draw('.kw-reset'); };
    const select = (style: Coach) => { shown = style; draw('.kw-samples [aria-pressed="true"]'); };
    const changeStop = (to: Day) => {
      // Arrive with the same load. Only Repack changes it for the new programme.
      if (day === to) return;
      day = to; loads.clear(); loads.set(shown, cargo); draw('.kw-days [aria-pressed="true"]');
    };
    const edit = () => {
      const cancel = () => draw('.kh-repack');
      const page = packingPage(view, stop, cargo, {
        purse: purse.crowns, kits: announced(stop), cancel, accept: (load) => { loads.set(shown, load); cancel(); },
      });
      root.replaceChildren(page); setBackLayer(page, cancel);
      page.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
    };

    const samples = el('nav', { class: 'kw-samples', attrs: { 'aria-label': 'Try a wagon by capacity' } }, ...ROW.map((style) => {
      const { name, capacity, short } = SAMPLES[style];
      const option = choice(String(capacity), style === shown, () => select(style));
      option.setAttribute('aria-label', `${name}, ${capacity} spaces${style === purse.own ? ', yours' : ''}`);
      option.prepend(el('span', { text: short }));
      return option;
    }));
    const days = el('div', { class: 'kw-days', attrs: { role: 'group', 'aria-label': 'Test this load at the next stop' } },
      choice('Week 6', day === 'bows', () => changeStop('bows')),
      choice('Chariots', day === 'race', () => changeStop('race')),
      button('Repack', () => { loads.set(shown, loadFor(stop, shown)); draw('.kw-repack'); }, { class: 'kw-repack' }).node);
    const missed = missedEvents(stop, cargo), ready = stop.events.length - missed.length;
    const summary = el('div', { class: 'kw-result', attrs: { role: 'status' } },
      missed.length ? toned('bad', `You’ll miss ${list(missed)}.`) : toned('good', day === 'race' ? `${ready} ready. Cart on loan.` : 'Both events ready.'));

    const offer = quote(purse, shown), next = ROW[ROW.indexOf(shown) + 1];
    summary.append(el('p', { text: loadHint(load, shown, purse.own, missed.length > 0) }));
    const reserve = choice(purse.reserve ? `${RACER} held for a racing cart` : `Keep ${RACER} for a racing cart`, purse.reserve, () => {
      if (purse.crowns < RACER) return;
      purse = { ...purse, reserve: !purse.reserve }; draw('.kw-reserve');
    });
    reserve.classList.add('kw-reserve');
    const aside = el('div', { class: 'kw-audit' }, days, summary, purse.crowns >= RACER ? reserve : el('small', { text: `A racing cart costs ${RACER} crowns.` }));

    const right: HTMLElement[] = [];
    if (offer) {
      const buyIt = button(`Buy for ${offer.price}`, () => { purse = buy(purse, shown); draw('.kn-main'); },
        { kind: 'main', note: `${offer.left} crowns left` });
      buyIt.block(offer.short ? `${offer.left} left · ${offer.short} short` : null);
      right.push(button('Decline', () => select(purse.own)).node, buyIt.node);
    } else if (shown !== purse.own) {
      right.push(button('My wagon', () => select(purse.own), { kind: 'main' }).node);
    } else if (next) {
      right.push(button(`Try ${SAMPLES[next].capacity} spaces`, () => select(next), { kind: 'main' }).node);
    } else {
      right.push(button('Start again', reset, { kind: 'main' }).node);
    }
    const page = screen({
      title: 'Wagon lab', status: [el('small', { class: 'kw-practice', text: 'Practice only' }), samples, crowns(purse.crowns)],
      body: [el('style', { text: WAGON_CSS + WORKSHOP_CSS }), el('div', { class: 'kw-compare' }, wagonCard(view, cargo, edit), aside)],
      left: [play, ...(shown === 'royal' && shown === purse.own ? [] : [button('Reset', reset, { class: 'kw-reset' }).node])], right,
    });
    root.replaceChildren(page);
    if (focus) page.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }

  host.replaceChildren(root); draw();
  if (direct) practice();
}
