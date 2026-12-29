// src/knights/ui/screens/seat.ts — how safely your own house is standing, or the borrowed barn while somebody else has your keep, with the
// way to win it back. The rules are src/knights/game/seat.ts.
import { el } from '../../../ui/dom';
import { ordinal } from '../../../utils/ordinal';
import { FAMILIES, FAMILY_WORDS } from '../../families';
import { canEnter, givenBack, safeUntil, seasonTable, seatOffer, slipsNow, slipsText, softerBy, whyNotRide, type Desk, type Game, type OpenScreen } from '../../game';
import { bedsIn } from '../../house';
import { SEAT, SEAT_WORDS as W, SLIP_IDS, type SlipId } from '../../seat';
import { crowns, dressed, face } from '../faces';
import { houseNamed } from '../houseNames';
import { mark } from '../marks';
import { button, screen, toned } from '../parts';
import { familyLook } from '../villagers';

export const SEAT_CSS = `
.kh .kh-seat { display: grid; gap: 14px; }
.kh .kh-seat > section { display: grid; gap: 10px; }
.kh .kh-slips { display: grid; gap: 6px; }
.kh .kh-slips > li { display: grid; grid-template-columns: 24px minmax(0, 1fr); align-items: center; gap: 8px; }
.kh .kh-came { display: flex; flex-wrap: wrap; gap: 10px 18px; }
.kh .kh-came > li { display: flex; align-items: center; gap: 8px; }
`;

/** What can go wrong this season, and whether it has. */
function slips(game: Game): HTMLElement {
  const has = slipsNow(game), place = seasonTable(game).findIndex((r) => r.house === game.house.colours) + 1;
  const says = (id: SlipId): string => { const c = W.check[id]; return id === 'owed' ? W.check.owed(game.seat.owing, SEAT.owing) : id === 'last' ? W.check.last(ordinal(place)) : (c as string); };
  return el('section', { class: 'kn-card' }, el('h2', { text: W.now }), el('p', { text: `${W.rule(SEAT.bad)} ${W.so(has.length)}` }),
    el('ul', { class: 'kh-slips' }, ...SLIP_IDS.map((id) => el('li', { attrs: { 'data-slip': id } }, has.includes(id) ? mark('bad') : el('span'), has.includes(id) ? el('strong', { text: says(id) }) : el('span', { text: says(id) })))));
}

function atHome(game: Game): HTMLElement[] {
  const { step, why, back } = game.seat, { name, about } = W.step[step], until = safeUntil(game), text = `${name}. ${about}`;
  return [
    el('section', { class: 'kn-card' }, ...(back ? [el('p', { text: W.back[back.how] })] : []), el('p', {}, step === 'steady' ? toned('good', text) : toned(step === 'shaky' ? 'bad' : 'mixed', text)), ...(why.length ? [el('p', { text: W.why(slipsText(why)) })] : []),
      ...(game.house.season < until ? [el('p', { class: 'kn-soft', text: back ? W.back.rest(until) : W.safe(until) })] : [])),
    slips(game),
  ];
}

function inTheBarn(game: Game): HTMLElement[] {
  const { house, seat: { away } } = game, { came, house: theirs } = away!, softer = softerBy(game), no = seatOffer(game) ? null : whyNotRide(game);
  return [
    dressed(el('section', { class: 'kn-card kh-flag' }, el('p', { text: W.away.says(houseNamed(theirs)) }), el('p', { text: W.away.stopped }), el('p', { class: 'kn-soft', text: W.away.beds(bedsIn(house)) })), theirs),
    el('section', { class: 'kn-card' }, el('h2', { text: W.away.win }), el('p', { text: W.away.pitch }), ...(softer ? [toned('good', W.away.softer(softer))] : []), ...(no ? [el('p', { text: `${no}.` })] : []), el('p', { class: 'kn-soft', text: W.away.gives(givenBack(game)) })),
    el('section', { class: 'kn-card' }, el('h2', { text: W.away.came }), el('ul', { class: 'kh-came' }, ...house.knights.map((k) => el('li', {}, face(k, house.colours, 48), el('span', { text: k.title }))),
      ...(came ? [el('li', {}, face(familyLook(came.id), house.colours, 48), el('span', { text: FAMILY_WORDS.up(FAMILIES[came.id].name) }))] : []))),
  ];
}

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  function draw(): void {
    const game = desk.game(), { away } = game.seat, offer = seatOffer(game), ride = button(W.away.choose, () => { if (offer) desk.go('entry', offer.id); }, { kind: 'main' }), scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    if (away) ride.block(offer ? (canEnter(game, offer) ? null : W.away.no.fit) : whyNotRide(game));
    node.replaceChildren(screen({
      title: away ? W.title.away : W.title.home, status: [crowns(game.house.crowns)], body: [el('style', { text: SEAT_CSS }), el('div', { class: 'kh-seat' }, ...(away ? inTheBarn(game) : atHome(game)))],
      left: away ? [] : [button('Your land', () => desk.go('land')).node], right: away ? [ride.node] : [],
    }));
    node.querySelector('.kn-body')!.scrollTop = scroll;
  }
  draw();
  return { node, changed: draw };
}
