// src/knights/ui/onward.ts — going straight on: the question once a stage is over, who does, and the week in tents. The stage page
// (screens/stage.ts) shows these, and the rules are in src/knights/game/onward.ts.
import { el } from '../../ui/dom';
import type { StatId } from '../../art/knights/roster';
import { asSeen, jobsNow, doingNow, doWith, farOffers, farOuting, toScout, couldCome, legsThere, sendFor, whyNotDo, goingOn, goOn, howFar, inTents, legsBy, legsIn, onwardFor, partyNow, placeName, tentsBy, type Desk, type Doing, type Game } from '../game';
import { knightIn, whereabouts, type HouseKnight } from '../house';
import { CONCERNS, homeText, ROAD_WORDS as ROAD, statWord } from '../road';
import { fitOf, questDef, reasonFor, rewardFor, type QuestId } from '../quests';
import { CARGO, ONWARD_WORDS as SAY, STAGES } from '../stages';
import { TOURNEY_TUNING, textOf, type Stop } from '../tourney';
import { crowns, face } from './faces';
import { houseNamed } from './houseNames';
import { mark } from './marks';
import { button, screen, toned } from './parts';
import { rewardWords } from './screens/quests';
import { LEGS_WORDS, list, percent } from './words';

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const status = (game: Game): Node[] => [crowns(game.house.crowns), el('span', { text: `Week ${game.house.week}` })];
const heavy = (legs: string, text: string): string | HTMLElement => (legs === 'tired' || legs === 'spent' ? toned('bad', text) : text);
const cargoText = (cargo: readonly (keyof typeof CARGO)[]): string => list(cargo.map((c) => lower(CARGO[c].name)));

const fitText = (id: QuestId, k: HouseKnight): string | HTMLElement => { const fit = fitOf(id, k), { stat, value } = reasonFor(id, k), text = SAY.doing.fit[fit](`${statWord(stat)} ${value}.`); return fit === 'poor' ? toned('bad', text) : text; };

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
    const o = onwardFor(game, on)!, { stop, cargo, home } = o, place = placeName(game, stop), { card: C, sums } = SAY, { rest, older } = TOURNEY_TUNING.legs, hurt = party.some((k) => (game.house.hurt[k.id] ?? 0) > 0 && on.includes(k.id));
    const row = (what: string, ...says: (string | HTMLElement)[]): HTMLElement => el('div', { class: 'kh-onward-row' }, el('b', { text: what }), el('div', {}, ...says.map((s) => el('p', {}, s))));
    const watch = home?.watch, sheet = el('div', { class: 'kn-card kn-paper kh-onward' },
      row(C.rest, sums.rest(rest, rest - STAGES.tents.less, o.soup, older)), row(C.road, sums.road(ROAD.far[howFar(game, stop)].replace(/ away$/, ''))), row(C.meets, sums.meets),
      row(C.wagon, cargo.length ? sums.wagon(cargoText(cargo)) : sums.empty, ...(o.cannot.length ? [toned('bad', sums.cannot(list(o.cannot)))] : [])),
      row(C.supper, on.length ? sums.supper(o.supper, o.jobs) : sums.supperEach(STAGES.tents.supper, STAGES.tents.jobs)), ...(hurt ? [row(C.hurt, o.healer ? sums.healer : toned('bad', sums.slower))] : []),
      row(C.land, ...(o.raid ? [toned('bad', sums.raid)] : []), ...(o.empty ? [toned('bad', sums.nobody)] : []), ...(watch ? [`${watch.concern.title}. ${watch.who ? ROAD.home.minds(watch.who.name, percent(watch.chance)) : ROAD.home.empty(percent(watch.chance))}`, toned('good', `${ROAD.home.if} ${homeText(watch.concern.good)}`), toned('bad', `${ROAD.home.else} ${homeText(watch.concern.bad)}`), sums.twice] : [])),
      row(C.waits, sums.waits));
    const cards = party.map((k) => { const legs = legsBy(game, k.id, stop, on), goes = on.includes(k.id), [a, b] = [LEGS_WORDS[legs.home], LEGS_WORDS[legs.tents]].map(lower) as [string, string];
      return card(game, k, { on: goes, why: null, does: goes ? SAY.on : SAY.off, lines: [heavy(goes ? legs.tents : legs.home, legs.home === legs.tents ? SAY.same(a) : SAY.legs(a, b))] }, () => { on = goes ? on.filter((id) => id !== k.id) : [...on, k.id]; draw(); }); });
    const go = button(SAY.go, () => { const next = goOn(desk.game(), on); if (next.ok) done(next.game); else desk.say(next.message); }, { kind: 'main' }), scroll = first ? 0 : document.querySelector('.kn-body')?.scrollTop ?? 0;
    go.block(on.length ? null : SAY.no.nobody);
    show(screen({ title: SAY.who(place), back: { name: 'Back', go: () => done(null) }, status: status(game),
      body: [el('div', { class: 'kh-split' }, el('div', { class: 'kh-knight' }, el('p', { text: SAY.tap }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.who(place) } }, ...cards)), sheet)],
      left: [button(SAY.all, () => { const next = goOn(desk.game(), []); if (next.ok) done(next.game); }).node], right: [go.node] }));
    const body = document.querySelector('.kn-body'); if (body) body.scrollTop = scroll;
  }
  draw(true);
}

/** Whoever is sent for from home, on the morning of the stage. */
export function whoComesToo(desk: Desk<Game>, stop: Stop, show: (page: HTMLElement) => void, done: (next: Game | null) => void): void {
  const game = desk.game(), { more: M } = SAY, place = placeName(game, stop);
  let on: readonly string[] = [];
  function draw(): void {
    const go = button(M.go, () => { const next = sendFor(desk.game(), on, place); if (next.ok) done(next.game); else desk.say(next.message); }, { kind: 'main' });
    go.block(on.length ? null : M.nobody);
    const cards = couldCome(game).map((k) => { const legs = legsThere(game, stop, k.id), comes = on.includes(k.id); return card(game, k, { on: comes, why: null, does: comes ? M.comes : M.stays, lines: [`${k.order}.`, heavy(legs, M.there(LEGS_WORDS[legs]))] }, () => { on = comes ? on.filter((id) => id !== k.id) : [...on, k.id]; draw(); }); });
    show(screen({ title: M.title, back: { name: 'Back', go: () => done(null) }, status: status(game), body: [el('div', { class: 'kh-knight' }, el('p', { text: M.pitch(ROAD.legs[howFar(game, stop)]) }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': M.title } }, ...cards))], right: [go.node] }));
  }
  draw();
}

/** What the next tap on a knight means. It stays put while they are being told. */
let telling: Doing = { what: 'drill' };
const same = (a: Doing, b: Doing): boolean => a.what === b.what && (a.what !== 'quest' || a.id === (b as { id: string }).id) && (a.what !== 'scout' || a.event === (b as { event: string }).event);

/** The week in tents: where they are, and what everybody does with it. Tap what, and then who. */
export function weekInTents(desk: Desk<Game>, save: (next: Game) => void, again: () => void): HTMLElement {
  const game = desk.game(), stop = tentsBy(game)!, trip = game.stages.trip!, concern = trip.home?.concern, fit = new Set(inTents(game).map((k) => k.id)), party = partyNow(game), { doing: D } = SAY, host = stop.host ? houseNamed(stop.host) : '';
  const offers = farOffers(game), sights = toScout(game), all: Doing[] = [{ what: 'drill' }, ...offers.map((o) => ({ what: 'quest' as const, id: o.id })), ...sights.map((w) => ({ what: 'scout' as const, event: w.event.id }))];
  telling = all.find((d) => same(d, telling)) ?? all[0]!;
  const busy = (d: Doing): HouseKnight[] => party.filter((k) => same(doingNow(game, k.id), d)), names = (on: readonly HouseKnight[]): string => list(on.map((k) => k.name));
  const words = (d: Doing): { title: string; says: readonly (string | HTMLElement)[] } => {
    const on = busy(d);
    if (d.what === 'quest') {
      const { questId } = offers.find((o) => o.id === d.id)!, def = questDef(questId), seen = farOuting(game, d.id, on.map((k) => k.id)), [, most] = def.party;
      return { title: def.title, says: [def.pitch, `${most === 1 ? D.one : D.upTo(most)} ${D.takes(list(Object.keys(def.stats).map((s) => statWord(s as StatId))))}`, ...(seen ? [D.chance(names(on), percent(seen.chance))] : []),
        toned('good', D.good(rewardFor(questId).map((r) => rewardWords(r)).join(', '), host)), toned('bad', D.bad(seen?.hurtWeeks ?? def.hurt, host))] };
    }
    if (d.what === 'scout') { const w = sights.find((o) => o.event.id === d.event)!; return { title: D.watch(textOf(w.event).title), says: [w.more ? D.side(host) : D.rider(w.rider.name), D.watchCosts, ...(on.length ? [D.who(names(on))] : [])] }; }
    return { title: SAY.drill, says: [D.drill, ...(on.length ? [D.who(names(on))] : [])] };
  };
  const rows = all.map((d) => { const { title, says } = words(d), on = same(d, telling); return el('button', { class: 'kn-btn kn-plain kh-road-way', attrs: { type: 'button', 'aria-pressed': String(on) }, onClick: () => { telling = d; again(); } },
    el('span', { class: 'kn-label' }, mark('chosen'), title), ...(on ? says : says.slice(0, 1)).map((t) => el('small', {}, t))); });
  const cards = party.map((k) => { const now = doingNow(game, k.id), on = now.what !== 'rest', legs = legsIn(game, k.id), up = fit.has(k.id), why = !up ? SAY.bed : same(now, telling) ? null : whyNotDo(game, k.id, telling);
    return card(game, k, { on, why, does: now.what === 'rest' ? SAY.resting : words(now).title, lines: [...(telling.what === 'quest' && up ? [fitText(offers.find((o) => o.id === (telling as { id: string }).id)!.questId, k)] : [`${k.order}.`]), heavy(legs, LEGS_WORDS[legs])] },
      () => { const done = doWith(desk.game(), k.id, same(now, telling) ? { what: 'rest' } : telling); if (done.ok) save(done.game); else desk.say(done.message); }); });
  const mind = concern ? game.house.knights.filter((k) => whereabouts(game.house, k.id).at === 'home').sort((a, b) => b.stats[CONCERNS[concern].takes] - a.stats[CONCERNS[concern].takes])[0] : undefined;
  return screen({
    title: SAY.title, status: status(game),
    body: [el('div', { class: 'kh-split kh-tents' },
      el('div', { class: 'kh-knight' }, el('h2', { text: SAY.whatNow }), el('p', { class: 'kn-soft', text: D.how }), ...rows),
      el('div', { class: 'kh-knight' }, el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.whatNow } }, ...cards),
        el('div', { class: 'kn-card kn-paper' }, el('p', { text: SAY.by(placeName(game, stop)) }), el('p', { text: SAY.next(list(stop.events.filter((o) => !o.stage!.secret).map((o) => textOf(o).title))) }), el('p', { text: `${trip.cargo.length ? SAY.onWagon(cargoText(trip.cargo)) : SAY.sums.empty} ${SAY.eats(STAGES.tents.supper * party.length, jobsNow(game))}` }),
          ...(concern ? [el('p', { text: `${ROAD.home.title}: ${lower(CONCERNS[concern].title)}. ${mind ? SAY.minds(mind.name) : SAY.nobodyMinds}` })] : [])))) ],
    left: [button('The calendar', () => desk.go('calendar')).node], right: [button('Village', () => desk.home(), { kind: 'main' }).node],
  });
}
