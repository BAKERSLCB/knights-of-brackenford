// src/knights/ui/screens/delve.ts — the hole under Barrow Hill, from the house. The trip is src/knights/delve/screen/, and this hands it real
// knights and their real gear, and saves every step before any of it is seen. When nobody can go, it is the hill with its door shut.
import { barrowHillArt } from '../../../art/knights';
import { tryOnArt } from '../../../art/knights/delve';
import { FITTINGS, type Fitting } from '../../../art/knights/roster';
import { el } from '../../../ui/dom';
import { FINDS } from '../../armoury';
import { BOOKS, DELVE_HOUSE_TUNING, DELVE_TUNING, ENDS, FETCH, FOE_INFO, FOES, fit, HAND, knownFoe, LEAVE, PAGE, SHOVEL, sightings, story, type Trip } from '../../delve';
import { DARK_CSS, foeLikeness, inTheDark, openDelve, type DelvePerson, type DelveScreen, type Kit, type Packing } from '../../delve/screen';
import { asDelver, asSeen, atSmith, fitHand, fetchNow, fetchWeek, goDown, goFetch, holdsShovel, lastChance, legsIn, loreOf, mayLeave, nobodyStands, packFor, passWall, piecesFor, reachIn, seedOf, wallIn, step, whyNotDown, whyNotFetch, type Below, type Desk, type Game, type OpenScreen, type Pack } from '../../game';
import { atHome, dayOf, knightIn, turnOf, weekAt, type HouseKnight } from '../../house';
import { toCanvas } from '../../joust/canvas';
import { tap } from '../../joust/hud';
import { MOVES } from '../../loyalty';
import { learns } from '../../people';
import { OLD_FOOT, type FootKit, type PairFighter } from '../../pairs';
import { NOT_FORGOTTEN, notForgotten } from '../delveFarewell';
import { chalked, depthTable, shovel } from '../depthTable';
import { face } from '../faces';
import { button, iconButton, screen, toned } from '../parts';
import { houseAudio } from '../settings';
import { LEGS_WORDS, list, plural } from '../words';

export const HOLE_CSS = `${DARK_CSS}
.kh .kh-hole-them { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 12px; align-items: center; } .kh .kh-hole-them > .dv-dark { grid-row: 1 / span 2; } .kh .kh-hole-them > .kh-hole-why { align-self: end; } .kh .kh-hole-them > .kn-soft { align-self: start; }
.kh .kh-hole { display: grid; grid-template-columns: minmax(0, 260px) minmax(0, 1fr); gap: 16px; align-items: start; } .kh .kh-hole > div { display: grid; gap: 8px; justify-items: start; }
.kh .kh-hole canvas.is-hill { width: 100%; image-rendering: pixelated; } .kh .kh-hole-why { font: 400 var(--kn-text-title)/1.1 var(--kn-pixel); text-wrap: balance; }
.kh .kh-hole-notes { list-style: none; margin: 0; padding: 0; width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 6px; }
.kh .kh-hole-notes li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 0 8px; align-items: center; } .kh .kh-hole-notes canvas { grid-row: 1 / span 3; width: 40px; height: 40px; border-radius: 6px; background: #a99a86; image-rendering: pixelated; }
.kh .kh-hole-notes q { grid-column: 2; font-size: var(--kn-text-small); color: var(--kn-soft); }
.kh .kh-smith { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.kh .kh-fit { padding: 5px 8px; justify-content: start; text-wrap: balance; }
.kh .kh-fit b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kh .kh-fit canvas { height: clamp(58px, 22vh, 132px); image-rendering: pixelated; }
.kh .kh-fit small { color: inherit; }
.kh .kh-fit small:last-child { font-weight: 500; }
.kh .kh-fitting { display: grid; gap: 2px; }
.kh .kh-fit-confirm { flex: none; }
@media (max-height: 350px) {
  .kh .kh-fit { display: grid; grid-template-columns: 56px minmax(0, 1fr); align-content: start; gap: 4px; padding: 4px; }
  .kh .kh-fit canvas { width: 56px; height: auto; }
  .kh .kh-fit small { grid-column: 1 / -1; line-height: 1.13; }
  .kh .kh-fitting strong { display: none; }
}
@container kn-page (max-width: 560px) { .kh .kh-hole { grid-template-columns: minmax(0, 170px) minmax(0, 1fr); gap: 12px; } }
`;

const toKit = (who: string, made: FootKit): Kit => ({ who, weapon: made.weapon.kind, armour: made.armour.kind, made });
const madeOf = ({ made, weapon, armour }: Kit): FootKit => ({ weapon: made?.weapon ?? { ...OLD_FOOT.weapon, kind: weapon }, armour: made?.armour ?? { ...OLD_FOOT.armour, kind: armour } });

/** The next thing the rack has for them that nobody else going has got, and round again. */
export function nextPiece(game: Game, { party }: Packing, slot: number, what: 'weapon' | 'armour'): Kit {
  const k = party[slot]!, made = madeOf(k), taken = party.flatMap((o, i) => { const { id } = madeOf(o)[what]; return i !== slot && id ? [id] : []; });
  const turnTo = <P extends { id?: string; kind: string }>(all: readonly P[], now: P): P => all[(all.findIndex((p) => p.id === now.id && p.kind === now.kind) + 1) % all.length]!;
  return toKit(k.who, what === 'weapon' ? { ...made, weapon: turnTo(piecesFor(game, 'weapon', taken), made.weapon) } : { ...made, armour: turnTo(piecesFor(game, 'armour', taken), made.armour) });
}

/** What somebody who has just been asked along would take: the best that nobody else going has got. */
export function kitFor(game: Game, { party }: Packing, who: string): Kit {
  const taken = (what: 'weapon' | 'armour'): string[] => party.flatMap((o) => { const { id } = madeOf(o)[what]; return id ? [id] : []; });
  return toKit(who, { weapon: piecesFor(game, 'weapon', taken('weapon'))[0]!, armour: piecesFor(game, 'armour', taken('armour'))[0]! });
}
/** Why nobody can go down today, or null: for whoever is still down there, if there is somebody, and otherwise for the crowns. */
const whyNot = (game: Game): string | null => (game.delve.below ? whyNotFetch(game) : whyNotDown(game));

/** `about` is NOT_FORGOTTEN when it was the stone that was tapped, and then the page is only that, with a way on from it. */
export function open(desk: Desk<Game>, about?: string): OpenScreen {
  const start = desk.game(), needs = atSmith(start);
  if (needs) return { node: smith(desk, needs) };
  return start.delve.trip || (about !== NOT_FORGOTTEN && whyNot(start) === null) ? theTrip(desk) : { node: shut(desk, about) };
}

/** Not saved, not done: a failed write must never cost a hand or commit the choice of fitting. */
function saveWith(desk: Desk<Game>, to: Game): boolean {
  const old = desk.game();
  if (to === old) return false;
  desk.keep(to);
  if (desk.saveNow()) return true;
  desk.keep(old);
  return false;
}

function smith(desk: Desk<Game>, k: HouseKnight): HTMLElement {
  const start = desk.game(), who = asSeen(start, k), commit = el('div', { class: 'kh-fit-confirm' });
  function pick(fitted: Fitting): void {
    choices.forEach((node, i) => node.setAttribute('aria-pressed', String(fitted === FITTINGS[i])));
    commit.replaceChildren(button(HAND.fit[fitted], () => {
      const game = desk.game();
      if (atSmith(game)?.id !== k.id || !saveWith(desk, fitHand(game, fitted))) return;
      desk.home();
      desk.say(HAND.fitted(k.name));
      desk.tell('hand');
    }, { kind: 'careful', note: HAND.keep }).node);
  }
  const choices = FITTINGS.map((fitted) => {
    const picture = toCanvas(tryOnArt(who, start.house.colours, fitted));
    picture.setAttribute('aria-hidden', 'true');
    return el('button', { class: 'kn-btn kh-fit', attrs: { type: 'button', 'aria-pressed': 'false' }, onClick: () => pick(fitted) },
      picture, el('b', { text: HAND.choice[fitted] }), el('small', { text: HAND.good[fitted] }), el('small', { text: HAND.bad[fitted] }));
  });
  const waiting = button(HAND.choose, () => {});
  waiting.block(HAND.keep); commit.append(waiting.node);
  const changes = HAND.changes(MOVES.fitted!.points, learns(k.age) ? DELVE_HOUSE_TUNING.wall.xp : 0);
  return screen({ title: HAND.smith, status: [k.name],
    body: [el('style', { text: HOLE_CSS }), el('div', { class: 'kh-smith' }, ...choices)],
    left: [el('div', { class: 'kh-fitting' }, el('strong', { text: HAND.training }), el('small', { text: changes }), el('small', { text: HAND.soon }))],
    right: [commit] });
}

function theTrip(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let board: HTMLElement | null = null, opener: HTMLButtonElement | null = null;
  let page = aTrip(desk, node, again, showBoard);
  /** Keep the actual packing page underneath. Reading the table must not unpack the bag. */
  function back(): void {
    if (!board) return desk.home();
    board.remove(); board = null; page.root.inert = false; opener?.focus({ preventScroll: true });
  }
  function showBoard(from: HTMLButtonElement): void {
    if (board || (page.stage() !== 'pack' && page.stage() !== 'end')) return;
    desk.tell(null); page.root.inert = true; opener = from;
    const name = page.stage() === 'pack' ? SHOVEL.return : SHOVEL.ending;
    board = screen({ title: SHOVEL.table, back: { name, go: back }, body: [depthTable(desk.game())] });
    node.append(board); board.querySelector?.('button')?.focus({ preventScroll: true });
  }
  /** One that didn't work, and straight back down. */
  function again(): void { page.close(); page = aTrip(desk, node, again, showBoard); }
  return { node, back, close: () => page.close() };
}
function aTrip(desk: Desk<Game>, node: HTMLElement, again: () => void, showBoard: (from: HTMLButtonElement) => void): DelveScreen {
  const start = desk.game(), { trip, below } = start.delve, { house } = start;
  const person = (k: HouseKnight, stats = asDelver(start, k, OLD_FOOT).stats): DelvePerson => { const legs = legsIn(start, k.id); return { id: k.id, name: k.name, figure: asSeen(start, k), stats, ...(!trip && (legs === 'tired' || legs === 'spent') ? { note: LEGS_WORDS[legs] } : {}) }; };
  // Whoever is down there already is as they were when they went, even if they have left the house since.
  const asWas = (who: PairFighter): DelvePerson => { const k = knightIn(house, who.id); return k ? person(k, who.stats) : { ...person(house.knights[0]!), id: who.id, name: who.name, stats: who.stats }; };
  const folk = trip ? [...trip.now.party.map((d) => d.who), ...(trip.now.left ? [trip.now.left.who] : [])].map(asWas) : atHome(house).map((k) => person(k)), them = trip ? trip.now.fetch : below;
  const { party, bag }: Pack = trip ? { party: trip.now.party.filter((d) => d.who.id !== trip.now.fetch?.who.id).map(({ who: { id, weapon, armour } }) => ({ who: id, kit: { weapon, armour } })), bag: trip.now.bag } : packFor(start);
  const save = (to: Game): boolean => saveWith(desk, to);
  const badge = iconButton(shovel(), SHOVEL.table, () => showBoard(badge));
  const board = () => {
    if (atSmith(desk.game()) || desk.game().delve.below) return null;
    const link = tap(SHOVEL.title, () => showBoard(link));
    return link;
  };
  const under = them ? FETCH.when : lastChance(start) ? PAGE.lastChance : folk.length === DELVE_TUNING.party ? PAGE.empty : PAGE.once;
  return openDelve(node, {
    folk, house: house.colours, lore: loreOf(start.delve), audio: houseAudio(), under, nextSeed: (seed) => seed, ...(them ? { fetch: { who: asWas(them.who), floor: them.floor, foe: them.foe } } : {}),
    pack: { seed: trip?.now.seed ?? seedOf(start), party: party.map((p) => toKit(p.who, p.kit)), bag },
    tools: [iconButton('‹', 'Back to the village', () => desk.home()), ...(them ? [] : [badge])],
    next: (p, slot, what) => nextPiece(desk.game(), p, slot, what), joins: (p, who) => kitFor(desk.game(), p, who),
    game: {
      resume: trip,
      begin(p) {
        desk.tell(null);
        const down = (them ? goFetch : goDown)(desk.game(), { party: p.party.map((k) => ({ who: k.who, kit: madeOf(k) })), bag: p.bag });
        if (!down.ok) { desk.say(down.message); return null; }
        return save(down.game) ? down.game.delve.trip!.now : null;
      },
      // The rules hand back the same game when they won't have it.
      commit: (now) => { const was = desk.game(), to = step(was, now); return to !== was && save(to); },
      ending: (t) => { desk.tell(null); return ending(desk.game(), t); },
      board,
      leave: () => atSmith(desk.game()) ? desk.go('delve') : desk.home(),
      wall: () => wallIn(desk.game()),
      reach: (offer) => { const to = reachIn(desk.game(), offer); return save(to) ? to.delve.trip!.now : null; },
      pass: (offer) => { const to = passWall(desk.game(), offer); return save(to) ? to.delve.trip!.now : null; },
      mayLeave: (t) => { const g = desk.game(), may = mayLeave(g, t); return may && { id: may.id, week: weekAt({ ...dayOf(g.house), turn: may.until }), last: may.last }; },
      fetchIn: () => { const g = desk.game(), { below: b } = g.delve; return b ? fetchWeek(g, b) : null; },
      again: () => (whyNotFetch(desk.game()) === null ? again : null),
    },
  });
}

/** How it went, in faces: everything they met with what it was sitting on, the three of them, and whoever isn't with them. */
export function ending(game: Game, t: Trip): Node[] {
  const last = game.delve.last!, { below } = game.delve, { out } = last, got = !!last.fetch?.got, them = t.fetch?.who.id, turn = turnOf(game.house);
  const foes = t.log.map((l) => el('li', { class: l.end === 'beaten' ? '' : 'is-lost' }, foeLikeness(l.door.foe), ...(t.fetch ? [] : [el('b', { text: l.crowns ? String(l.crowns) : '–' })])));
  // Whoever they went for is in the middle, and only there if they are out.
  const went = t.party.filter((d) => d.who.id !== them), us = got ? [...went.slice(0, Math.ceil(went.length / 2)), ...t.party.filter((d) => d.who.id === them), ...went.slice(Math.ceil(went.length / 2))] : went;
  const weeksOf = (id: string): number => (id === them ? Math.max(0, (game.house.hurt[id] ?? 0) - turn - 1) : last.hurt[id] ?? 0);
  const faces = us.map(({ who }) => { const k = knightIn(game.house, who.id), weeks = weeksOf(who.id); return el('li', { class: who.id === them ? 'is-got' : '' }, ...(k ? [face(asSeen(game, k), game.house.colours, 48)] : []), el('b', { text: who.name }), ...(weeks ? [toned('bad', plural(weeks, 'week'))] : [])); });
  const things = [...(last.renown ? [PAGE.renown(last.renown)] : []), ...(last.find ? [`The ${FINDS[last.find].name}`] : [])], lost = below && knightIn(game.house, below.who.id);
  if (last.treasure) things.push(HAND.treasure[last.treasure], HAND.pays(DELVE_HOUSE_TUNING.wall[last.treasure]));
  const title = t.fetch ? (got ? FETCH.home(t.fetch.who.name) : out === 'home' ? FETCH.without(t.fetch.who.name) : ENDS.carried) : out === 'home' ? PAGE.won(last.crowns) : ENDS.carried;
  const note = [last.record && PAGE.deepest, !t.fetch && !below && chalked(game)].filter(Boolean).join(' · ');
  return [
    el('h2', {}, title, ...(note ? [el('small', { text: note })] : [])), el('p', { text: story(t) }),
    el('ul', { class: 'dv-met', attrs: { 'aria-label': 'What they met' } }, ...foes),
    el('div', { class: 'dv-came' }, el('ul', { class: 'dv-us', attrs: { 'aria-label': 'Who went' } }, ...faces), ...(things.length ? [el('ul', { class: 'dv-got' }, ...things.map((text) => el('li', { text })))] : []),
      ...(lost ? [el('div', { class: 'dv-still' }, inTheDark(face(asSeen(game, lost), game.house.colours, 72)), el('span', { text: t.fetch ? tryAgain(game) : LEAVE.fetch(fetchWeek(game, below)) }))] : [])),
  ];
}
/** After going back for somebody and not getting them: whether anybody still can. */
const tryAgain = (game: Game): string => (nobodyStands(game) ? FETCH.stands : whyNotFetch(game) ?? FETCH.when);

/** The hill with its door shut: why, who is still down there if anybody is, how deep anybody has got, what they found out, and who isn't forgotten. */
function shut(desk: Desk<Game>, about?: string): HTMLElement {
  const game = desk.game(), { deepest, below } = game.delve, lore = loreOf(game.delve), hill = toCanvas(barrowHillArt(deepest?.floor ?? 0, undefined, below ? 'burning' : undefined, game.delve.hand?.taken.includes('cat'), !below && holdsShovel(game))), why = whyNot(game), graves = notForgotten(game);
  hill.classList.add('is-hill'); hill.setAttribute('aria-hidden', 'true');
  const on = why === null ? [button(below ? FETCH.go(below.who.name) : PAGE.down, () => desk.go('delve'), { kind: 'main' }).node] : [];
  const table = below || about === NOT_FORGOTTEN ? [] : [button(SHOVEL.title, () => desk.go('rivals', 'depths')).node];
  const node = screen({ title: PAGE.title, left: table, right: on, body: [el('style', { text: HOLE_CSS }), el('div', { class: 'kh-hole' },
    el('div', {}, hill, el('p', { class: 'kn-soft', text: deepest ? PAGE.record(deepest.floor, list(deepest.names), deepest.season) : PAGE.nobody })),
    el('div', {}, below ? stillThere(game, below, why) : el('p', { class: 'kh-hole-why', text: why ?? BOOKS.open }), el('h2', { text: PAGE.notes }),
      el('ul', { class: 'kh-hole-notes' }, ...FOES.filter((f) => knownFoe(lore, f)).map((f) => el('li', {}, foeLikeness(f), el('strong', { text: FOE_INFO[f].name }), ...(['good', 'bad'] as const).map((how) => toned(how, fit(lore, f, how))),
        ...sightings(lore, f).map((text) => el('q', { text: text.replace(/[“”]/g, '') }))))))), ...(graves ? [graves] : [])] });
  if (graves && about === NOT_FORGOTTEN) requestAnimationFrame(() => graves.scrollIntoView({ block: 'start' }));
  return node;
}
/** Them, in the dark, and when the way is open. */
function stillThere(game: Game, below: Below, why: string | null): HTMLElement {
  const k = knightIn(game.house, below.who.id);
  return el('div', { class: 'kh-hole-them' }, ...(k ? [inTheDark(face(asSeen(game, k), game.house.colours, 96))] : []),
    el('p', { class: 'kh-hole-why', text: fetchNow(game) && nobodyStands(game) ? FETCH.stands : why ?? BOOKS.still(below.who.name) }), el('p', { class: 'kn-soft', text: `${below.who.name}. ${LEAVE.where(below.floor, below.foe)}.` }));
}
