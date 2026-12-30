// src/knights/ui/crew.ts — entering the chariots: who has the reins, who stands behind, and what they take. The race is decided here, since
// nobody can do anything once it starts, so it says what each choice is for and who is in the way.
import { gearArt, dressed as livery } from '../../art/knights';
import { el } from '../../ui/dom';
import { nameOf, OLD_SHIELD, textOf as thingText, thingIn, type Crew, type Thing } from '../armoury';
import { BAR_NAMES, barsOf, BARS, buildLine, GROUND_TEXT, WEAPON_TEXT, type Orders, type WeaponKind } from '../chariots';
import {
  asSeen, bestCrew, chances, crewChoices, crewWarnings, enterCompetition, feeFor, goodFor, heatFor, leavesOut, legsAfter, legsIn, racesAs, seatsFor, toMine, unfit, usualCrew, whyNoChariot, whyNot, whyNotEnter, wouldBreak, wreckNote, type Desk, type Game, type OpenScreen, type Racing,
} from '../game';
import { feelingBetween, type Feeling } from '../bonds';
import { BRINGS_WORDS } from '../families';
import { knightIn, type HouseKnight } from '../house';
import { toCanvas } from '../joust/canvas';
import { dayNote, groundOf, textOf, type Offer } from '../tourney';
import { cartsBetween, crewFaces, lordOf, ordersPicker, rigOf, stillOf } from './chariots';
import { CREW_CSS } from './crewStyle';
import { crowns, face } from './faces';
import { mark } from './marks';
import { isCalm } from './motion';
import { button, iconButton, screen, toned } from './parts';
import { READY_CSS } from './readyStyle';
import { legsText, LEGS_WORDS, percent, plural } from './words';

type Seat = 'driver' | 'behind';
type Slot = 'cart' | 'far' | 'near' | 'part' | 'held';
const SEATS: Readonly<Record<Seat, { name: string; ask: string; about: string }>> = {
  driver: { name: 'Driver', ask: 'Who has the reins?', about: 'Speed and piety keep a cart off the wall.' }, behind: { name: 'Behind', ask: 'Who stands behind?', about: 'Strength and melee, and enough defense to stay in the cart.' },
};
const SLOTS: Readonly<Record<Slot, { name: string; ask: string }>> = {
  cart: { name: 'Cart', ask: 'Which cart?' }, far: { name: 'Horse', ask: 'Which horse?' }, near: { name: 'Horse', ask: 'And the other horse?' }, part: { name: 'Bolted on', ask: 'What’s bolted on?' }, held: { name: 'In their hands', ask: 'What are they holding?' },
};

/** What it means for the two on board. */
const TOGETHER: Readonly<Record<Feeling, string>> = { friends: 'Friends. They steer better for it.', rivals: 'Rivals. They hit harder, mostly other people.', notSpeaking: 'Not Speaking. That makes “left” hard to say.' };

export function openCrew(desk: Desk<Game>, offer: Offer): OpenScreen {
  const game = desk.game(), { house } = game, { title, pitch } = textOf(offer), ground = groundOf(offer), root = el('div', { class: 'kh-fill' }), able = goodFor(game, offer, 2);
  const first = usualCrew(game), back = { name: 'Back', go: () => desk.go('stage') };
  if (!first) {
    const why = whyNoChariot(game) ?? 'You need a cart, and nobody lends one';
    root.append(screen({ title, back, status: [crowns(house.crowns)], body: [el('style', { text: CREW_CSS }), el('div', { class: 'kn-card kn-paper kh-crew-none' }, el('p', { text: pitch }), toned('bad', why), el('p', { text: 'The Armoury sells carts, things to bolt on them, and something for whoever stands behind. You can stay out of this one and still ride in the rest.' }))],
      left: [], right: [button('The Armoury', () => desk.go('armoury', 'shop'), { kind: 'main' }).node] }));
    return { node: root, close: () => {} };
  }
  let crew: Crew = first, orders: Orders = 'inside', heat: ReturnType<typeof heatFor> = null, seats: Partial<Record<Seat, string>> = {}, choosing: Seat | Slot | null = null, closed = false, run = 0;
  const best = bestCrew(game, offer, able); if (best) seats = { driver: best[0], behind: best[1] };
  const ids = (): string[] => [seats.driver, seats.behind].filter((id): id is string => !!id), racing = (): Racing => ({ crew, orders });

  const raised = game.banner.raised, cloth = livery(house.colours, raised?.pattern), art = (slot: string, kind: string, step: 0 | 1 | 2): HTMLElement => el('span', { class: 'kh-thing', attrs: { 'aria-hidden': 'true' } }, toCanvas(gearArt(slot, kind, step, cloth, raised?.badge ?? 'cross')));
  const picture = (t: Thing | undefined): HTMLElement => (t ? art(t.slot, t.horse?.coat ?? t.kind, t.step) : el('span', { class: 'kh-thing', attrs: { 'aria-hidden': 'true' } }));

  const main = el('div', { class: 'kh-crew-page' }), them = el('section', { class: 'kh-expected' }), risk = el('p', { attrs: { role: 'status' } }), warned = el('div', { class: 'kh-weary', attrs: { role: 'status' } }), odds = el('p', { class: 'kh-total', attrs: { role: 'status' } });
  const enter = button('To the start', () => {
    const done = enterCompetition(desk.game(), offer.id, ids(), undefined, racing());
    if (!done.ok) { desk.say(done.message); return; }
    desk.set(toMine(done.game)); const saved = desk.saveNow();
    if (saved && (isCalm() || offer.stage)) desk.go('contest'); else if (saved) desk.home();
  }, { kind: 'main' });

  /** What goes in one place on the chariot now. */
  const inSlot = (at: Slot): string | null | undefined => (at === 'cart' ? crew.cart : at === 'far' ? crew.horses[0] : at === 'near' ? crew.horses[1] : at === 'part' ? crew.part : crew.held);
  function put(at: Slot, id: string | null): void {
    const { part: _p, held: _h, ...bare } = crew, [far, near] = crew.horses;
    // Taking the other horse's horse swaps them round.
    crew = at === 'cart' ? { ...crew, cart: id! } : at === 'far' ? { ...crew, horses: [id, id && id === near ? far : near] } : at === 'near' ? { ...crew, horses: [id && id === far ? near : far, id] }
      : at === 'part' ? { ...bare, ...(crew.held ? { held: crew.held } : {}), ...(id ? { part: id } : {}) } : { ...bare, ...(crew.part ? { part: crew.part } : {}), ...(id ? { held: id } : {}) };
  }
  const named = (at: Slot): string => { const id = inSlot(at), t = thingIn(game.armoury, id ?? undefined); return t ? nameOf(t) : at === 'far' || at === 'near' ? 'The village’s' : at === 'part' ? 'Nothing' : id === OLD_SHIELD ? 'The old big shield' : 'Nothing'; };

  function chariot(): HTMLElement[] {
    const pair = ids().map((id) => asRider(knightIn(house, id)!));
    const still = heat && pair.length === 2 ? stillOf(rigOf(game, house.colours, [pair[0]!, pair[1]!], heat.you.build), ground) : el('div');
    const seat = (at: Seat): HTMLElement => { const k = knightIn(house, seats[at] ?? ''), n = k && racesAs(game, offer, k); return el('button', { class: 'kn-btn kn-plain kh-worn', attrs: { type: 'button', 'data-place': at }, onClick: () => choose(at) }, ...(k ? [face(asSeen(game, k), house.colours, 44)] : []),
      el('span', { class: 'kh-pick-words' }, el('small', { text: SEATS[at].name }), el('b', { text: k?.name ?? 'Nobody free' }), ...(n ? [el('small', { text: at === 'driver' ? `Drives ${n.drives}` : `Fights from a cart ${n.stands}` })] : []))); };
    const a = knightIn(house, seats.driver ?? ''), b = knightIn(house, seats.behind ?? ''), bond = a && b ? feelingBetween(a, b) : null;
    const slot = (at: Slot): HTMLElement => { const t = thingIn(game.armoury, inSlot(at) ?? undefined); return el('button', { class: 'kn-btn kn-plain kh-worn', attrs: { type: 'button', 'data-place': at }, onClick: () => choose(at) }, inSlot(at) === OLD_SHIELD ? art('shield', 'tower', 0) : picture(t), el('span', { class: 'kh-pick-words' }, el('small', { text: SLOTS[at].name }), el('b', { text: named(at) }))); };
    return [el('div', { class: 'kh-crew-top' }, still, el('div', { class: 'kh-crew-seats' }, el('div', { class: 'kh-crew-two' }, seat('driver'), seat('behind')), ...(bond ? [toned(bond === 'friends' ? 'good' : bond === 'rivals' ? 'mixed' : 'bad', TOGETHER[bond])] : []), ordersPicker(orders, (o) => { orders = o; race(); settle(); }))),
      el('div', { class: 'kh-crew-slots', attrs: { role: 'group', 'aria-label': 'What they take' } }, ...(['cart', 'far', 'near', 'part', 'held'] as const).map(slot)), bars()];
  }
  const barBox = el('div', { class: 'kh-crew-bars' });
  /** The six bars. They only put two chariots in the right order. */
  function bars(): HTMLElement {
    const now = heat && barsOf(heat.you, ground);
    barBox.replaceChildren(...(now ? BARS.map((b) => { const fill = el('i'); fill.style.width = `${now[b]}%`; return el('div', {}, el('small', {}, el('span', { text: BAR_NAMES[b] }), el('b', { text: String(now[b]) })), el('span', { class: 'kh-crew-bar' }, fill)); }) : []));
    return barBox;
  }

  /** Everybody, or everything, that could go there. */
  function options(at: Seat | Slot): HTMLElement[] {
    const seat = at === 'driver' || at === 'behind', shut = (): void => { choosing = null; show(`[data-place="${at}"]`); }, done = (): void => { race(); shut(); settle(); };
    const card = (on: boolean, why: string | null, pic: HTMLElement, name: string, about: (string | HTMLElement)[], pick: () => void): HTMLElement => el('button', { class: 'kn-btn kn-plain kh-choice', attrs: { type: 'button', 'aria-pressed': String(on), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!why) { pick(); done(); } } },
      pic, el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(why ? 'locked' : 'chosen'), name), ...(why ? [el('small', { text: why })] : []), ...about.map((x) => (typeof x === 'string' ? el('small', { text: x }) : x))));
    const head = (ask: string, about?: string): HTMLElement[] => [el('div', { class: 'kh-options-head' }, iconButton('‹', 'Back to the chariot', shut), el('h2', { text: ask })), ...(about ? [el('p', { class: 'kn-soft', text: about })] : [])];
    if (seat) {
      const other: Seat = at === 'driver' ? 'behind' : 'driver', rated = house.knights.map((k) => ({ k, why: whyNot(game, offer, k.id), n: racesAs(game, offer, k) })).sort((a, b) => Number(!!a.why) - Number(!!b.why) || (at === 'driver' ? b.n.drives - a.n.drives : b.n.stands - a.n.stands));
      return [...head(SEATS[at].ask, SEATS[at].about), el('div', { class: 'kh-choices' }, ...rated.map(({ k, why, n }) => { const legs = legsIn(game, k.id), heavy = legs === 'tired' || legs === 'spent'; return card(seats[at] === k.id, why, face(asSeen(game, k), house.colours, 44), k.name,
        [at === 'driver' ? `Drives ${n.drives}` : `Fights from a cart ${n.stands}`, heavy ? toned('bad', LEGS_WORDS[legs]) : LEGS_WORDS[legs], ...(seats[other] === k.id ? [`${SEATS[other].name} now. They would swap.`] : [])], () => { if (seats[other] === k.id) seats = { ...seats, [other]: seats[at] }; seats = { ...seats, [at]: k.id }; }); }))];
    }
    const place = at === 'far' || at === 'near' ? 'horses' : at, all = crewChoices(game, place);
    const things = all.map(({ thing: t, why }) => card(inSlot(at) === t.id, why, picture(t), nameOf(t), [t.slot === 'weapon' ? WEAPON_TEXT[t.kind as WeaponKind].about : t.slot === 'shield' ? WEAPON_TEXT.shield.about : thingText(t).about], () => put(at, t.id)));
    const none = at === 'cart' ? [] : at === 'held' ? [card(crew.held === OLD_SHIELD, null, art('shield', 'tower', 0), 'The old big shield', [WEAPON_TEXT.shield.about, 'There’s always one.'], () => put(at, OLD_SHIELD))]
      : [card(!inSlot(at), null, picture(undefined), at === 'part' ? 'Nothing' : 'The village’s', [at === 'part' ? 'One less thing to fall off.' : 'Steady. It has done this before, and would sooner not say when.'], () => put(at, null))];
    return [...head(SLOTS[at].ask), el('div', { class: 'kh-choices' }, ...things, ...none), ...(at === 'part' || at === 'held' ? [button('Buy something', () => desk.go('armoury', 'shop')).node] : [])];
  }
  const choose = (at: Seat | Slot): void => { choosing = at; show('.kh-options-head .kn-btn'); };
  function show(focus?: string): void { main.replaceChildren(...(choosing ? options(choosing) : chariot())); if (focus) main.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }); }

  /** The heat they would be in, as they stand now. */
  function race(): void { heat = heatFor(game, offer, ids(), racing()); }
  /** Everything that depends on who and what is going. */
  function settle(): void {
    const at = desk.game(), going = ids(), who = going.map((id) => knightIn(house, id)!), fee = feeFor(at, offer);
    enter.block(going.length < 2 ? 'It takes two' : whyNotEnter(at, offer, going)); bars(); risk.replaceChildren(...[wreckNote(at, crew)].filter((t) => t !== null).map((t) => el('small', { text: t })));
    them.replaceChildren(el('h2', { text: heat ? `${heat.label}: you and these three` : 'Who else is going?' }), el('ul', {}, ...(heat?.rivals ?? []).map(({ house: h, crew: c, usual }) => el('li', {}, crewFaces(c, h, 40), el('div', {}, el('b', { text: lordOf(at, h) }), el('small', { text: `${c[0].name} drives, with ${c[1].name} behind` }),
      ...(cartsBetween(at, c).map((text) => toned('mixed', text))), el('span', { text: usual ? `Usually brings: ${buildLine(usual)}` : 'Nobody knows what they’ll bring. Neither do they.' }), )))), el('p', { class: 'kn-soft', text: 'The first two of each heat race in the final.' }));
    const heavy = (['spent', 'tired'] as const).flatMap((legs) => { const names = who.filter((k) => legsIn(at, k.id) === legs).map((k) => k.name); return names.length ? [toned('bad', legsText(names, legs))] : []; });
    const next = (['spent', 'tired'] as const).flatMap((legs) => { const names = who.filter((k) => legsAfter(at, k.id, 'chariots') === legs && legsIn(at, k.id) !== legs).map((k) => k.name); return names.length ? [el('p', { class: 'kn-soft', text: `This will leave ${names.join(' and ')} ${LEGS_WORDS[legs].toLowerCase()}.` })] : []; });
    warned.replaceChildren(...heavy, ...(going.length === 2 ? crewWarnings(at, crew, { driver: going[0]!, behind: going[1]! }).map((n) => toned('bad', n.text)) : []), ...unfit(at, going).map((k) => toned('bad', BRINGS_WORDS.quinceWarns(k.name))),
      ...who.flatMap((k) => { const rule = wouldBreak(at, k.id, { competition: offer.competition }); return rule ? [toned('bad', `Breaks your word to ${k.name}: ${rule}`)] : []; }), ...leavesOut(at, offer, going).map((k) => toned('bad', `Leaves out ${k.name}, and breaks your word: you said they would ride in this.`)), ...next);
    const cost = (words: string): void => odds.replaceChildren(...(fee ? [`${plural(seatsFor(at, offer)[1], 'knight')} for `, crowns(fee * 2), '. '] : []), words);
    cost('Working out the odds.'); const mine = ++run;
    setTimeout(() => { if (closed || mine !== run) return; const o = going.length === 2 ? chances(desk.game(), offer, going, 80, undefined, racing()) : null; cost(o ? `${percent(o.win)} chance of winning, about ${plural(Math.round(o.points), 'point')}.` : ''); }, 60);
  }
  const asRider = (k: HouseKnight) => ({ ...k, ...asSeen(game, k), id: k.id, name: k.name, title: k.title, house: house.colours });

  const { name, about } = GROUND_TEXT[ground], note = dayNote(offer);
  root.append(screen({ title, back, status: [crowns(house.crowns)],
    body: [el('style', { text: READY_CSS + CREW_CSS }), el('div', { class: 'kh-getting-ready' }, main, el('div', {}, el('p', {}, toned('mixed', `${name} ground`), ' ', el('small', { text: about })), ...(note ? [el('p', {}, el('small', { text: note }))] : []), risk, them))],
    left: [el('div', {}, warned, odds)], right: [enter.node] }));
  race(); show(); settle(); desk.tell('chariots');
  return { node: root, close: () => { closed = true; } };
}
