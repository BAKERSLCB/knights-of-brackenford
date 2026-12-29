// src/knights/ui/onward.ts — going straight on: the question once a stage is over, who does, and the week in tents. The stage page
// (screens/stage.ts) shows these, and the rules are in src/knights/game/onward.ts.
import { el } from '../../ui/dom';
import { asSeen, drillThem, drilling, goingOn, goOn, howFar, inTents, legsBy, legsIn, onwardFor, partyNow, placeName, tentsBy, whyNotDrill, type Desk, type Game } from '../game';
import { knightIn, whereabouts, type HouseKnight } from '../house';
import { CONCERNS, homeText, ROAD_WORDS as ROAD, statWord } from '../road';
import { CARGO, ONWARD_WORDS as SAY, STAGES } from '../stages';
import { TOURNEY_TUNING, textOf, type Stop } from '../tourney';
import { crowns, face } from './faces';
import { mark } from './marks';
import { button, screen, toned } from './parts';
import { seasonHouses } from './tourTable';
import { LEGS_WORDS, list, percent } from './words';

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const status = (game: Game): Node[] => [crowns(game.house.crowns), el('span', { text: `Week ${game.house.week}` })];
const heavy = (legs: string, text: string): string | HTMLElement => (legs === 'tired' || legs === 'spent' ? toned('bad', text) : text);
const cargoText = (cargo: readonly (keyof typeof CARGO)[]): string => list(cargo.map((c) => lower(CARGO[c].name)));

function card(game: Game, k: HouseKnight, state: { on: boolean; why: string | null; lines: readonly (string | HTMLElement)[]; does: string }, tap: () => void): HTMLElement {
  return el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(state.on), ...(state.why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!state.why) tap(); } },
    face(asSeen(game, k), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(state.why ? 'locked' : 'chosen'), k.name), ...state.lines.map((l) => el('small', {}, l)), el('small', { class: 'kh-odds', text: state.why ?? state.does })));
}

/** What the page says once everything has been held: the question, or who has been told to go on. */
export function askOnward(game: Game, stop: Stop): HTMLElement {
  const on = goingOn(game), place = placeName(game, stop);
  return el('section', { class: 'kn-card kh-notice kh-home-was' }, el('h2', { text: SAY.ask }), el('p', { text: on.length ? SAY.going(list(on.map((id) => knightIn(game.house, id)!.name)), place) : SAY.askPitch(place) }));
}

/** Who goes straight on, with everything it will mean. `done` is told once it is settled. */
export function whoGoesOn(desk: Desk<Game>, show: (page: HTMLElement) => void, done: (next: Game | null) => void): void {
  const game = desk.game(), party = partyNow(game), was = goingOn(game);
  let on: readonly string[] = was.length ? was : party.map((k) => k.id);
  function draw(first = false): void {
    const o = onwardFor(game, on)!, { stop, cargo, home } = o, place = placeName(game, stop), { card: C, sums } = SAY, { rest } = TOURNEY_TUNING.legs, hurt = party.some((k) => (game.house.hurt[k.id] ?? 0) > 0 && on.includes(k.id));
    const row = (what: string, ...says: (string | HTMLElement)[]): HTMLElement => el('div', { class: 'kh-onward-row' }, el('b', { text: what }), el('div', {}, ...says.map((s) => el('p', {}, s))));
    const watch = home?.watch, sheet = el('div', { class: 'kn-card kn-paper kh-onward' },
      row(C.rest, sums.rest(rest, rest - STAGES.tents.less)), row(C.road, sums.road(ROAD.far[howFar(game, stop)].replace(/ away$/, ''))), row(C.meets, sums.meets),
      row(C.wagon, cargo.length ? sums.wagon(cargoText(cargo)) : sums.empty, ...(o.cannot.length ? [toned('bad', sums.cannot(list(o.cannot)))] : [])),
      row(C.supper, on.length ? sums.supper(o.supper) : sums.supperEach(STAGES.tents.supper)), ...(hurt ? [row(C.hurt, o.healer ? sums.healer : toned('bad', sums.slower))] : []),
      row(C.land, ...(o.empty ? [toned('bad', sums.nobody)] : []), ...(watch ? [`${watch.concern.title}. ${watch.who ? ROAD.home.minds(watch.who.name, percent(watch.chance)) : ROAD.home.empty(percent(watch.chance))}`, toned('good', `${ROAD.home.if} ${homeText(watch.concern.good)}`), toned('bad', `${ROAD.home.else} ${homeText(watch.concern.bad)}`), sums.twice] : [])),
      row(C.waits, sums.waits));
    const cards = party.map((k) => { const legs = legsBy(game, k.id, stop), goes = on.includes(k.id), [a, b] = [LEGS_WORDS[legs.home], LEGS_WORDS[legs.tents]].map(lower) as [string, string];
      return card(game, k, { on: goes, why: null, does: goes ? SAY.on : SAY.off, lines: [heavy(legs.tents, legs.home === legs.tents ? SAY.same(a) : SAY.legs(a, b))] }, () => { on = goes ? on.filter((id) => id !== k.id) : [...on, k.id]; draw(); }); });
    const go = button(SAY.go, () => { const next = goOn(desk.game(), on); if (next.ok) done(next.game); else desk.say(next.message); }, { kind: 'main' }), scroll = first ? 0 : document.querySelector('.kn-body')?.scrollTop ?? 0;
    go.block(on.length ? null : SAY.no.nobody);
    show(screen({ title: SAY.who(place), back: { name: 'Back', go: () => done(null) }, status: status(game),
      body: [el('div', { class: 'kh-split' }, el('div', { class: 'kh-knight' }, el('p', { text: SAY.tap }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.who(place) } }, ...cards)), sheet)],
      left: [button(SAY.all, () => { const next = goOn(desk.game(), []); if (next.ok) done(next.game); }).node], right: [go.node] }));
    const body = document.querySelector('.kn-body'); if (body) body.scrollTop = scroll;
  }
  draw(true);
}

/** The week in tents: where they are, and what everybody does with it. */
export function weekInTents(desk: Desk<Game>, save: (next: Game) => void): HTMLElement {
  const game = desk.game(), stop = tentsBy(game)!, trip = game.stages.trip!, concern = trip.home?.concern, fit = new Set(inTents(game).map((k) => k.id));
  const cards = partyNow(game).map((k) => { const on = drilling(game).includes(k.id), up = fit.has(k.id), why = up ? whyNotDrill(game, k.id) : SAY.bed, legs = legsIn(game, k.id);
    return card(game, k, { on, why, does: on ? SAY.drill : SAY.resting, lines: [`${k.order}.`, heavy(legs, LEGS_WORDS[legs])] }, () => save(drillThem(desk.game(), k.id, !on))); });
  const mind = concern ? game.house.knights.filter((k) => whereabouts(game.house, k.id).at === 'home').sort((a, b) => b.stats[CONCERNS[concern].takes] - a.stats[CONCERNS[concern].takes])[0] : undefined;
  return screen({
    title: SAY.title, status: status(game),
    body: [el('div', { class: 'kh-split' },
      el('div', { class: 'kh-knight' }, el('div', { class: 'kn-card kn-paper' }, el('p', { text: SAY.by(placeName(game, stop)) }), el('p', { class: 'kn-soft', text: `${SAY.card.wagon}: ${trip.cargo.length ? cargoText(trip.cargo) : SAY.sums.empty}. ${SAY.card.supper}: ${SAY.sums.supper(STAGES.tents.supper * partyNow(game).length)}` }),
        ...(concern ? [el('p', { class: 'kn-soft', text: `${ROAD.home.title}: ${lower(CONCERNS[concern].title)}. ${ROAD.home.takes(statWord(CONCERNS[concern].takes))} ${mind ? `${mind.name} is minding it.` : 'Nobody is at home.'}` })] : [])),
        el('h2', { text: `Next week: ${list(stop.events.filter((o) => !o.stage!.secret).map((o) => textOf(o).title))}` }), seasonHouses(game)),
      el('div', { class: 'kh-knight' }, el('h2', { text: SAY.whatNow }), el('p', { class: 'kn-soft', text: SAY.whatPitch }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.whatNow } }, ...cards)))],
    left: [button('The calendar', () => desk.go('calendar')).node], right: [button('Home', () => desk.home(), { kind: 'main' }).node],
  });
}
