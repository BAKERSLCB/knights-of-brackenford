// src/knights/ui/screens/road.ts — something on the road to a stage: what it is, what you can do about it, exactly what each of those does,
// and then how it went. A joust in the way goes through the ordinary entry page and comes back here.
import { LOOP, roadAlt, roadFilm, type Mood } from '../../../art/knights/road';
import { HOUSES } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { ONWARD_WORDS as ONWARD } from '../../stages';
import { asSeen, aWeekEarly, campOpen, canEnter, legsIn, onTheRoad, partyNow, placeName, rideOn, roadFight, roadOffer, roadStory, roadTo, strangerCase, strangerFigure, takeWay, wayChance, whyNotWay, type Desk, type Game, type OpenScreen, type WayWith } from '../../game';
import { FIGHTS, ROAD_WORDS as SAY, statWord, waysOut, wayText, whatText, type Way } from '../../road';
import { CARGO } from '../../stages';
import type { CargoId } from '../../tourney';
import { crowns, face } from '../faces';
import { mark } from '../marks';
import { button, screen, toned } from '../parts';
import { showFilm, type Shown } from '../showPostcard';
import { cargoIcon } from '../wagon';
import { LEGS_WORDS, list, percent } from '../words';
import { caseButton } from './stranger';

const TIRED: readonly string[] = ['tired', 'spent'];

/** The same, said to somebody going to a field by the next stage and not to the stage itself. */
const early = (game: Game, text: string): string => (aWeekEarly(game) ? Object.entries(ONWARD.early).reduce((t, [was, now]) => t.split(was).join(now), text) : text);

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let shown: Shown | null = null, chosen: Way | null = null, by: WayWith = {};
  const save = (next: Game): void => { desk.set(next); desk.saveNow(); chosen = null; by = {}; show(); };

  function picture(game: Game, mood: Mood): HTMLElement[] {
    shown?.stop(); shown = null;
    const { trip } = game.stages, what = trip?.road?.what, party = partyNow(game), done = trip?.road?.done;
    if (!what || what === 'quiet') return [];
    // Whoever did it stands at the front.
    const who = [...party].sort((a, b) => Number(b.id === done?.who) - Number(a.id === done?.who)).slice(0, 3);
    shown = showFilm(roadFilm(what, { who: who.map((k) => asSeen(game, k)), house: game.house.colours, mood, them: trip.road!.house, ...(what === 'stranger' ? { stranger: strangerFigure(game) } : {}) }), roadAlt(what, list(who.map((k) => k.name))), LOOP, true);
    return [shown.canvas];
  }

  /** Everybody who came, and what their chances would be. */
  function whoDoes(game: Game, way: Way): HTMLElement {
    return el('div', { class: 'kh-road-pick' }, el('h2', { text: SAY.who }), el('p', { class: 'kn-soft', text: SAY.whoFor(statWord(way.takes!)) }),
      el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.who } }, ...[...partyNow(game)].sort((a, b) => b.stats[way.takes!] - a.stats[way.takes!]).map((k) => {
        const legs = LEGS_WORDS[legsIn(game, k.id)];
        return el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(by.who === k.id) }, onClick: () => { by = { who: k.id }; show(); } },
          face(asSeen(game, k), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark('chosen'), k.name), el('small', {}, `${statWord(way.takes!)} ${k.stats[way.takes!]}. `, TIRED.includes(legsIn(game, k.id)) ? toned('bad', legs) : legs), el('small', { class: 'kh-odds', text: SAY.chance(percent(wayChance(game, way, k.id))) })));
      })));
  }
  function whichGoes(cargo: readonly CargoId[]): HTMLElement {
    return el('div', { class: 'kh-road-pick' }, el('h2', { text: SAY.which }), el('p', { class: 'kn-soft', text: SAY.whichFor }),
      el('div', { class: 'kh-packs', attrs: { role: 'group', 'aria-label': SAY.which } }, ...cargo.map((c) => el('button', { class: 'kn-btn kn-plain kh-pack', attrs: { type: 'button', 'aria-pressed': String(by.thing === c) }, onClick: () => { by = { thing: c }; show(); } },
        cargoIcon(c), el('span', {}, el('span', { class: 'kn-label' }, mark('chosen'), CARGO[c].name), el('small', { text: CARGO[c].without }))))));
  }

  function choosing(game: Game, title: string, pitch: string): void {
    const { trip } = game.stages, { what, house } = trip!.road!, them = house ? HOUSES[house].name : undefined;
    const rows = waysOut(what).map((way) => {
      const why = whyNotWay(game, way), told = wayText(way, trip!.cargo, them, way.luck);
      return el('button', { class: 'kn-btn kn-plain kh-road-way', attrs: { type: 'button', 'aria-pressed': String(chosen === way), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (why) return; chosen = way; const [only, ...more] = partyNow(desk.game()); by = way.takes && only && !more.length ? { who: only.id } : {}; show(); node.querySelector('.kh-road-pick')?.scrollIntoView({ block: 'nearest' }); } },
        el('span', { class: 'kn-label' }, mark(why ? 'locked' : 'chosen'), way.label), ...(why ? [el('small', { text: `${why}.` })] : []), ...[told.first, told.good].filter(Boolean).map((text) => el('small', { text: early(game, text) })), ...(told.bad ? [el('small', {}, toned('bad', early(game, told.bad)))] : []));
    }).flatMap((row, i) => (waysOut(what)[i] === chosen ? [row, ...(chosen.takes ? [whoDoes(game, chosen)] : chosen.picks ? [whichGoes(trip!.cargo)] : [])] : [row]));
    const go = button(chosen ? chosen.label : SAY.doIt, () => { const done = takeWay(desk.game(), chosen!.id, by); if (done.ok) save(done.game); else desk.say(done.message); }, { kind: 'main' });
    go.block(!chosen ? SAY.pickOne : chosen.takes && !by.who ? SAY.pickWho : chosen.picks && !by.thing ? SAY.pickThing : null);
    put(game, title, [...picture(game, 'now'), el('p', { text: pitch })], [el('h2', { text: SAY.choose }), ...rows], [], [go.node]);
  }

  function fighting(game: Game, title: string, pitch: string): void {
    const what = roadFight(game)!, f = FIGHTS[what], offer = roadOffer(game)!, { leave } = f, can = canEnter(game, offer), clues = what === 'stranger' ? strangerCase(game).clues.length : 0;
    const ride = button(f.ride, () => desk.go('entry', offer.id), { kind: 'main' });
    if (!can) ride.block(SAY.no.ride);
    put(game, title, [...picture(game, 'now'), el('p', { text: pitch })],
      [el('div', { class: 'kn-card kn-paper kh-notice' }, el('h2', { text: f.ride }), el('p', { text: f.about }), el('p', { text: SAY.joust }), ...(clues ? [el('div', {}, caseButton(desk, 'road'))] : [])),
        el('div', { class: 'kn-card kh-notice' }, el('h2', { text: leave.label }), el('p', { text: `${leave.crowns ? SAY.does.pays(leave.crowns) : SAY.does.nothing} ${early(game, SAY.does.goOn)}` }))],
      [button(leave.label, () => { const done = rideOn(desk.game()); if (done.ok) save(done.game); else desk.say(done.message); }).node], [ride.node]);
  }

  function over(game: Game, title: string, pitch: string, told: string | null, did: string): void {
    const { done } = game.stages.trip!.road!;
    put(game, title, picture(game, done?.way === 'leave' || !done ? 'now' : done.good ? 'good' : 'bad'),
      [el('div', { class: 'kn-card kn-paper kh-road-end' }, el('p', { text: told ?? pitch }), ...(did ? [el('b', { text: early(game, did) })] : []))], [], [button(aWeekEarly(game) ? ONWARD.arrive : SAY.arrive, () => desk.go(campOpen(desk.game()) ? 'camp' : 'stage'), { kind: 'main' }).node]);
  }

  function put(game: Game, title: string, left: Node[], right: Node[], low: Node[], main: Node[]): void {
    const scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    node.replaceChildren(screen({ title, status: [crowns(game.house.crowns), el('span', { text: SAY.onTheWay(placeName(game, roadTo(game)!)) })],
      body: [el('div', { class: 'kh-road' }, el('div', { class: 'kh-road-view' }, ...left), el('div', { class: 'kh-road-ways' }, ...right))], left: low, right: main }));
    node.querySelector('.kn-body')!.scrollTop = scroll;
  }

  function show(): void {
    const game = desk.game(), story = roadStory(game);
    if (!story || !roadTo(game)) { shown?.stop(); node.replaceChildren(screen({ title: SAY.title.quiet, body: [el('p', { text: SAY.no.none })], right: [button('Home', () => desk.home(), { kind: 'main' }).node] })); return; }
    const { title, pitch, told, did } = story, { house } = game.stages.trip!.road!;
    if (!onTheRoad(game)) over(game, title, pitch, told, did ? whatText(did, house ? HOUSES[house].name : undefined) : '');
    else if (roadFight(game)) fighting(game, title, pitch); else choosing(game, title, pitch);
  }
  show();
  desk.tell('road');
  return { node, close: () => shown?.stop() };
}
