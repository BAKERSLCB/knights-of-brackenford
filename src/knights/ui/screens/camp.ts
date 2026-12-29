// src/knights/ui/screens/camp.ts — the evening before a stage: eight camps, what each has brought, one thing to do about it with exactly what
// that does, and then how it went. Going straight to bed is always the gold button, so nobody who only wants to joust is kept up.
import { type HouseId } from '../../../art/knights';
import { CAMP_SCENE_IDS, campAlt, campFilm, LOOP, type CampSceneId } from '../../../art/knights/camp';
import { el } from '../../../ui/dom';
import { CAMP_WORDS as SAY, type ChoiceId, type Picks, type PlanText } from '../../camp';
import { asSeen, campOpen, camps, eveningRows, eveningStory, expectedBy, toWatch, housesFor, inCamp, legsIn, placeName, rivalsOf, spendEvening, stageNow, yourOwn, type Desk, type EveningWith, type Game, type OpenScreen, type Row } from '../../game';
import { knightIn } from '../../house';
import { FEELING_NAMES, feelingOf, lordOf, lordAt } from '../../neighbours';
import { CARGO } from '../../stages';
import { textOf } from '../../tourney';
import { crowns, dressed, face } from '../faces';
import { mark } from '../marks';
import { button, screen, toned } from '../parts';
import { showFilm, type Shown } from '../showPostcard';
import { cargoIcon } from '../wagon';
import { LEGS_WORDS, list } from '../words';
import { houseNamed } from '../houseNames';

const TIRED: readonly string[] = ['tired', 'spent'];
const sceneOf = (id: ChoiceId | undefined): CampSceneId => CAMP_SCENE_IDS.find((s) => s === id) ?? 'now';

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let shown: Shown | null = null, chosen: ChoiceId | null = null, by: EveningWith = {};

  function picture(game: Game): HTMLElement {
    shown?.stop();
    const e = game.stages.trip?.evening, scene = sceneOf(e?.did), first = [e?.who, e?.other], who = [...inCamp(game)].sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id))).slice(0, 4), all = camps(game), hint = e?.hint, foe = hint?.what === 'watched' ? rivalsOf(game).flatMap((h) => h.riders).find((r) => r.id === hint.rider) : undefined;
    shown = showFilm(campFilm(scene, { who: who.map((k) => asSeen(game, k)), house: game.house.colours, others: all.filter((c) => !c.yours).map((c) => c.house), them: e?.house, ...(foe ? { foe: asSeen(game, foe) } : {}) }), campAlt(scene, list(who.map((k) => k.name))), LOOP, true);
    return shown.canvas;
  }
  /** What is on every wagon in the field. */
  const field = (game: Game): HTMLElement[] => [el('h2', { text: SAY.camps }), el('ul', { class: 'kh-camps' }, ...camps(game).map((c) => dressed(el('li', { class: 'kh-flag' },
    el('div', {}, el('strong', { text: houseNamed(c.house) }), ...(c.yours || c.host ? [' ', el('small', { text: [c.yours ? SAY.yours : '', c.host ? SAY.host : ''].filter(Boolean).join(', ') })] : []), ...(c.lord ? [el('small', { class: 'kh-camp-lord', text: c.lord })] : [])),
    el('span', { class: 'kh-camp-load', attrs: { role: 'img', 'aria-label': c.cargo.length ? c.cargo.map((id) => CARGO[id].name).join(', ') : SAY.nothing } }, ...c.cargo.map(cargoIcon))), c.house)))];

  const told = ({ first, maybe }: PlanText): HTMLElement[] => [...(first ? [el('small', { text: first })] : []), ...maybe.map((m) => el('small', {}, m.good ? m.text : toned('bad', m.text)))];
  const pick = (on: boolean, act: () => void, ...inside: (Node | string)[]): HTMLElement => el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(on) }, onClick: act }, ...inside);
  const flagged = (card: HTMLElement, house: HouseId): HTMLElement => { card.classList.add('kh-flag'); return dressed(card, house); };
  function asks(game: Game, row: Row, what: Picks): HTMLElement {
    const box = (title: string, ...cards: HTMLElement[]): HTMLElement => el('div', { class: 'kh-road-pick' }, el('h2', { text: title }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': title } }, ...cards)), set = (next: EveningWith) => (): void => { by = { ...by, ...next }; show(); };
    if (what === 'house') return box(SAY.house, ...housesFor(game, row.id).map((house) => { const n = game.neighbours.neighbours.find((o) => o.house === house); return flagged(pick(by.house === house, set({ house, event: undefined }), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark('chosen'), houseNamed(house)), ...(n ? [el('small', { text: SAY.feels(lordOf(n.who).name, FEELING_NAMES[feelingOf(n)]) })] : []))), house); }));
    if (what === 'event') return box(SAY.event, ...toWatch(game, by.house!).map(({ event, rider, more }) => { const r = rivalsOf(game).flatMap((h) => h.riders).find((o) => o.id === rider.id)!; return pick(by.event === event.id, set({ event: event.id }), face(asSeen(game, r), rider.house, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark('chosen'), rider.name), el('small', { text: `${textOf(event).title}.${more ? ` ${SAY.side(more)}.` : ''}` }))); }));
    if (what === 'own') return box(SAY.own, ...yourOwn(game).map((t) => { const a = knightIn(game.house, t.id)!, b = t.other ? knightIn(game.house, t.other) : undefined; return pick(by.who === t.id && by.other === t.other, set({ who: t.id, other: t.other }), face(asSeen(game, a), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark('chosen'), b ? SAY.pair(a.name, b.name) : a.name), el('small', { text: b ? SAY.notSpeaking : SAY.young(a.age ?? 0) }), ...(!b && row.alone ? told(row.alone) : []))); }));
    return box(row.id === 'dine' && !row.picks.includes('house') ? SAY.who : SAY.sits, ...inCamp(game).map((k) => { const legs = LEGS_WORDS[legsIn(game, k.id)]; return pick(by.who === k.id, set({ who: k.id }), face(asSeen(game, k), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark('chosen'), k.name), el('small', {}, `${k.order}. `, TIRED.includes(legsIn(game, k.id)) ? toned('bad', legs) : legs))); }));
  }
  /** What is still missing, in the order it is asked. */
  const missing = (row: Row): string | null => (row.picks.includes('house') && !by.house ? SAY.pickHouse : row.picks.includes('event') && !by.event ? SAY.pickEvent : row.picks.includes('own') && !by.who ? SAY.pickOwn : row.picks.includes('who') && !by.who ? SAY.pickWho : null);

  function choosing(game: Game): void {
    const lady = expectedBy(game), all = eveningRows(game), early = all.find((r) => r.id === 'early')!, row = all.find((r) => r.id === chosen);
    const rows = all.filter((r) => r !== early).flatMap((r) => [el('button', { class: 'kn-btn kn-plain kh-road-way', attrs: { type: 'button', 'aria-pressed': String(r === row), ...(r.why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (r.why) return; chosen = chosen === r.id ? null : r.id; only(desk.game(), r); show(); node.querySelector('.kh-road-pick')?.scrollIntoView({ block: 'nearest' }); } },
      el('span', { class: 'kn-label' }, mark(r.why ? 'locked' : 'chosen'), r.label), ...(r.why ? [el('small', { text: `${r.why}.` })] : [el('small', { text: r.pitch }), ...told(r.text)])), ...(r === row ? r.picks.filter((p) => p !== 'event' || by.house).map((p) => asks(game, r, p)) : [])]);
    const go = button(row ? row.label : early.label, () => { const done = spendEvening(desk.game(), chosen ?? 'early', by); if (!done.ok) { desk.say(done.message); return; } desk.set(done.game); desk.saveNow(); if (chosen) { chosen = null; show(); node.querySelector('.kn-body')!.scrollTop = 0; } else desk.go('stage'); }, { kind: 'main', ...(row || !lady ? {} : { note: SAY.does.dislikes(houseNamed(lady)) }) });
    if (row) go.block(missing(row));
    put(game, SAY.title, [picture(game), ...(lady ? [el('p', { text: SAY.expected(lordAt(game, lady)!.name) })] : [])], [el('h2', { text: SAY.choose }), ...rows, ...field(game)], [go.node]);
  }
  /** Where there is only one of something to choose, it is chosen. */
  function only(game: Game, r: Row): void {
    const here = inCamp(game), own = yourOwn(game);
    by = r.picks.includes('own') ? (own.length === 1 ? { who: own[0]!.id, other: own[0]!.other } : {}) : r.picks.includes('who') && here.length === 1 ? { who: here[0]!.id } : {};
  }
  function over(game: Game): void {
    const { title, told: says, did, hint } = eveningStory(game)!;
    put(game, `${SAY.went}: ${title.charAt(0).toLowerCase()}${title.slice(1)}`, [picture(game)], [el('div', { class: 'kn-card kn-paper kh-road-end' }, el('p', { text: says }), ...did.map((d) => (d.good ? el('b', { text: d.text }) : toned('bad', d.text))), ...(hint ? [el('p', {}, el('b', { text: hint }))] : [])), ...field(game)], [button(SAY.toStage, () => desk.go('stage'), { kind: 'main' }).node]);
  }
  function put(game: Game, title: string, left: Node[], right: Node[], main: Node[]): void {
    const scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    node.replaceChildren(screen({ title, status: [crowns(game.house.crowns), el('span', { text: placeName(game, stageNow(game)!) })], body: [el('div', { class: 'kh-road' }, el('div', { class: 'kh-road-view' }, ...left), el('div', { class: 'kh-road-ways' }, ...right))], right: main }));
    node.querySelector('.kn-body')!.scrollTop = scroll;
  }
  function show(): void {
    const game = desk.game();
    if (stageNow(game) && campOpen(game)) choosing(game);
    else if (stageNow(game) && game.stages.trip?.evening) over(game);
    else { shown?.stop(); node.replaceChildren(screen({ title: SAY.title, body: [el('p', { text: `${SAY.no.none}.` })], right: [button(SAY.toStage, () => desk.go('stage'), { kind: 'main' }).node] })); }
  }
  show();
  desk.tell('camp');
  return { node, close: () => shown?.stop() };
}
