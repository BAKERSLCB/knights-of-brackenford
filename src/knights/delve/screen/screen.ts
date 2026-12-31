// src/knights/delve/screen/screen.ts — a trip under Barrow Hill as a screen: pack, pick a door, say who goes first, answer one question,
// and then deeper or home.
//
// The rules (delve.ts) decide everything. This keeps nothing: what has been recognised so far is handed in, and handed back as it grows.
import { FOE_SIZE, FOE_STILL, foeArt, goatherdArt, wallArt, worthItArt } from '../../../art/knights/delve';
import { HOUSES, type Figure, type HouseId } from '../../../art/knights';
import { combatArt, COMBAT_SIZE } from '../../../art/knights/combatArt';
import { el } from '../../../ui/dom';
import { css } from '../../joust/backdrop';
import { toCanvas } from '../../joust/canvas';
import { likeness, tap } from '../../joust/hud';
import { JOUST_CSS } from '../../joust/style';
import { STEP_NAMES } from '../../armoury/content';
import { ARMOUR_INFO, guarding, hitting, PAIR_ARMOURS, PAIR_WEAPONS, type FootKit, type PairArmour, type PairFighter, type PairWeapon } from '../../pairs';
import { kitted } from '../../pairs/screen/figures';
import { poseFor } from '../../pairs/screen/poses';
import { PAIRS_CSS } from '../../pairs/screen/style';
import type { KnightsAudio } from '../../sound';
import { answer, answers, canGoDeeper, deeper, delver, doorsOf, fallen, goHome, gotThem, homeWith, lastFloor, leave, leftIn, openDoor, patchUp, rings, standing, startTrip } from '../delve';
import { heard } from '../hole';
import { DELVE_HOUSE_TUNING } from '../house';
import { counter, could as couldBe, fit as fitWords, knownFoe, knows, listen, meet, sightings, suitsKnown, surely, type Lore, type Tip } from '../lore';
import { DELVE_TUNING } from '../tuning';
import { FOES, THINGS, type Answer, type Door, type Foe, type Thing, type Trip, type Wall, type Which } from '../types';
import { ARM_NAME, COAT_NAME, DOOR_WORDS as W, ENDS, FETCH, floorLine, FOE_INFO, HAND, LEAVE, LOOT_INFO, PRICES, story, tellOf, THING_INFO } from '../words';
import { FOE_ART, filmFloor, type DelveFilm } from './film';
import { DelveScene, lanternArt, thingArt } from './scene';
import { DELVE_CSS } from './style';

export const DELVE_SPEEDS = [1, 2, 4] as const;
export type DelveSpeed = (typeof DELVE_SPEEDS)[number];
export type DelveStage = 'pack' | 'doors' | 'fight' | 'ask' | 'stairs' | 'end';
export interface DelvePerson { id: string; name: string; figure: Figure; stats: PairFighter['stats']; /** A word on their face, such as Tired. */ note?: string }
export interface Kit { who: string; weapon: PairWeapon; armour: PairArmour; /** The very things, when they are a house's own: how well made, and which. */ made?: Partial<FootKit> }
export interface Packing { seed: number; party: readonly Kit[]; bag: readonly Thing[] }
export interface DelveScreenOptions {
  folk: readonly DelvePerson[];
  pack: Packing;
  house: HouseId;
  lore: Lore;
  /** Another hole, for another go. */
  nextSeed(seed: number): number;
  onPack?(p: Packing): void;
  audio?: KnightsAudio;
  /** Extra buttons at the front of the packing page. */
  tools?: readonly Node[];
  /** What a tap on somebody's weapon or armour gives them. Without it, the next kind there is. */
  next?(p: Packing, slot: number, what: 'weapon' | 'armour'): Kit;
  /** A small line on the button that starts it. */
  under?: string;
  /** Going back for somebody: who they are, where, and what put them there. One to three can go, and there is nothing else to come down for. */
  fetch?: { who: DelvePerson; floor: number; foe: Foe };
  /** What somebody would take who wasn't going until now. */
  joins?(p: Packing, who: string): Kit;
  /** A real house's trip, which can only be made once. Nothing is shown before it is saved. */
  game?: DelveGame;
}
export interface DelveGame {
  /** A trip already under way. `before` is it as this floor's doors were reached. */
  resume: { before: Trip; now: Trip } | null;
  /** Start one, and save it. Null if it couldn't be. */
  begin(p: Packing): Trip | null;
  /** Save this. False if it couldn't be, and then nothing has happened. */
  commit(now: Trip): boolean;
  /** An optional third button on the stairs. Only the house can decide or save what happens here. */
  wall?(): Wall | null;
  reach?(offer: Wall): Trip | null;
  pass?(offer: Wall): Trip | null;
  /** What the card at the end says. */
  ending(t: Trip): Node[];
  /** An optional look at the board after a house trip. */
  board?(): HTMLButtonElement | null;
  leave(): void;
  /** Whoever the house could leave from here, the week they could be fetched in, and whether that is the last one before the Grand Tourney. */
  mayLeave(t: Trip): { id: string; week: number; last: boolean } | null;
  /** The week whoever is down there can be fetched in. */
  fetchIn(): number | null;
  /** Going again after one that didn't work, or null if nobody can. */
  again(): (() => void) | null;
}
export interface DelveScreen { root: HTMLElement; stage(): DelveStage; trip(): Trip | null; packing(): Packing; scene: DelveScene; /** Pack again, for another hole. */ load(p: Packing): void; close(): void }

/** Where the head of each of them is, and how much of it to show. */
const HEAD: Readonly<Record<Foe, readonly [x: number, y: number, size: number]>> = { boar: [12, -54, 42], wolves: [-4, -64, 48], bear: [6, -78, 54], skeletons: [-20, -82, 42], troll: [-34, -110, 66], dragon: [-4, -100, 58], basilisk: [2, -112, 58], ghost: [-26, -96, 54], goose: [-14, -38, 40] };
export function foeLikeness(foe: Foe): HTMLCanvasElement {
  const all = toCanvas(foeArt(FOE_ART[foe], { ...FOE_STILL, up: foe === 'goose' ? 0.5 : 0 })), c = el('canvas', { attrs: { role: 'img', 'aria-label': FOE_INFO[foe].name } }), [x, y, size] = HEAD[foe];
  c.width = c.height = size; c.getContext('2d')?.drawImage(all, -(FOE_SIZE.x + x), -(FOE_SIZE.y + y));
  return c;
}
/** Somebody who is still down there, with the lantern they were left. */
export const inTheDark = (face: Node): HTMLElement => el('span', { class: 'dv-dark' }, face, lanternArt());
function goatherd(): HTMLCanvasElement { const c = toCanvas(goatherdArt()); c.setAttribute('role', 'presentation'); return c; }
/** The same node, with something more done to it. */
const also = <T>(x: T, f: (x: T) => void): T => { f(x); return x; };
const next = <T>(all: readonly T[], x: T): T => all[(all.indexOf(x) + 1) % all.length]!;
const mark = (n: -1 | 0 | 1): Node[] => (n ? [el('i', { class: n > 0 ? 'up' : 'dn', text: n > 0 ? '▲' : '▼', attrs: { 'aria-label': n > 0 ? 'right for it' : 'wrong for it' } })] : []);

const better = (step: 0 | 1 | 2 = 0): string => (step ? `${STEP_NAMES[step]} ` : '');
/** A thing by name, and how well made it is if it is any better than plain. */
/** How long the card about leaving somebody does nothing for: longer than the second half of a double tap. */
export const HUSH = 500;
const piece = (name: string, step: 0 | 1 | 2 = 0): HTMLElement => el('span', {}, name, ...(step ? [el('small', { class: 'dv-made', text: STEP_NAMES[step] })] : []));

export function openDelve(host: HTMLElement, o: DelveScreenOptions): DelveScreen {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, { lore } = o;
  let bandaged: string | null = null;
  const person = (id: string): DelvePerson => { const p = o.folk.find((f) => f.id === id) ?? (o.fetch?.who.id === id ? o.fetch.who : null); if (!p) throw new Error(`Nobody knows ${id}`); return bandaged === id ? { ...p, figure: { ...p.figure, look: { ...p.figure.look, bandaged: true } } } : p; };
  let tip: Tip | null = o.fetch ? null : listen(lore, o.pack.seed);
  let pack = checked(o.pack), stage: DelveStage = 'pack', trip: Trip | null = null, before: Trip | null = null, film: DelveFilm | null = null, chosen: Which | null = null, slot = 0, speed: DelveSpeed = 1;
  let said = '', wantsSize = true, closed = false, raf = 0, last = performance.now(), figures = new Map<string, Figure>(), learnt = false;
  function checked(p: Packing): Packing { p.party.forEach((k) => person(k.who)); if (o.fetch || o.game?.resume ? !p.party.length || p.party.length > DELVE_TUNING.party : p.party.length !== DELVE_TUNING.party) throw new Error(`It takes ${DELVE_TUNING.party}`); return p; }

  const canvas = el('canvas', { attrs: { role: 'img', 'aria-label': 'Under Barrow Hill' } }), view = el('div', { class: 'pf-stage' }, canvas), scene = new DelveScene(canvas, still, o.audio);
  const faces = el('span', { class: 'pf-faces' }), where = el('b', { class: 'dv-floor' }), pile = el('span', { class: 'dv-pile', attrs: { 'aria-live': 'polite' } });
  const speedButton = tap('1×', () => { speed = next(DELVE_SPEEDS, speed); label(); });
  const label = (): void => { speedButton.textContent = `${speed}×`; speedButton.setAttribute('aria-label', `Speed ${speed} times. Tap to change.`); };
  const book = el('span', { class: 'dv-book' }), top = el('header', { class: 'pf-top pf-left' }, faces, where, book, pile, speedButton), caller = el('p', { class: 'pf-caller', attrs: { 'aria-live': 'polite' } });
  const notesButton = (): HTMLElement[] => (lore.facts.size ? [tap('Notes', () => { showNotes(true); }, { class: 'dv-notes-button' })] : []), notes = el('section', { class: 'dv-end dv-notes', attrs: { role: 'dialog', 'aria-label': 'What you know', tabindex: '-1' } }); notes.hidden = true;
  const packing = el('section', { class: 'dv-pack', attrs: { 'aria-label': 'Who goes down, and with what' } }), hall = el('section', { class: 'dv-hall', attrs: { 'aria-label': 'Two doors' } }), dock = el('section', { class: 'pf-dock dv-dock' }), leaving = el('section', { class: 'dv-leaving' }), card = el('section', { class: 'dv-end', attrs: { role: 'dialog', 'aria-label': 'How it went', tabindex: '-1' } });
  leaving.hidden = true; let quiet: { from: number; buttons: readonly HTMLButtonElement[] } | null = null;
  const wall = el('div', { class: 'dv-wall' });
  let dark: { from: number; offer: Wall; shown: boolean } | null = null;
  const root = el('main', { class: 'jl pf dv' }, view, hall, top, caller, dock, wall, packing, card, notes, leaving), style = el('style', { text: JOUST_CSS + PAIRS_CSS + DELVE_CSS });
  let plates: { id: string; bar: HTMLElement; now: string }[] = [];

  /** Whether this may happen: always in the lab, and in a house once it is saved. */
  const kept = (now: Trip): boolean => !o.game || o.game.commit(now);
  const nameOf = (id: string): string => person(id).name;
  const fighter = ({ who, weapon, armour, made }: Kit): PairFighter => { const { id, name, stats } = person(who); return { id, name, stats, house: o.house, weapon: made?.weapon ?? { kind: weapon }, armour: made?.armour ?? { kind: armour } }; };
  /** What they've got, and whether it is any good against something you have met. */
  const kitLine = ({ weapon, armour }: Pick<PairFighter, 'weapon' | 'armour'>, foe: Foe | null): Node[] => { const s = foe ? suitsKnown(lore, foe, { weapon, armour }) : { weapon: 0 as const, armour: 0 as const }; return [el('em', {}, ARM_NAME[weapon.kind], ...mark(s.weapon)), el('em', { class: 'dv-dot', text: ' · ' }), el('em', {}, COAT_NAME[armour.kind], ...mark(s.armour))]; };
  /** What a clue could be, once you have found out. If it could be something they haven't met as well, it says so. */
  const could = (tell: string): readonly Foe[] => couldBe(lore, tell);
  /** What is known to be right for it, or wrong, or “?” where nobody has said. */
  const fit = (foe: Foe, how: 'good' | 'bad'): Node[] => [...mark(how === 'good' ? 1 : -1), document.createTextNode(` ${fitWords(lore, foe, how)}`)];
  /** Each line in quotes belongs to a particular encounter. Shared clues can appear under both faces. */
  function showNotes(open: boolean): void {
    notes.hidden = !open;
    packing.inert = hall.inert = top.inert = open;
    if (!open) return;
    const rows = FOES.filter((f) => knownFoe(lore, f)).map((f) => el('li', {},
      foeLikeness(f), el('strong', { text: FOE_INFO[f].name }),
      el('span', {}, ...fit(f, 'good'), el('br'), ...fit(f, 'bad')),
      ...sightings(lore, f).map((text) => el('q', { text: text.replace(/[“”]/g, '') }))));
    notes.replaceChildren(el('ul', { class: 'dv-tale', attrs: { tabindex: '0' } }, ...rows),
      el('div', { class: 'pf-buttons' }, tap('Close', () => showNotes(false), { class: 'pf-go' })));
    notes.focus({ preventScroll: true });
  }

  /** Somebody comes along, or stays at home after all. On the way back for somebody anybody can, down to one. */
  function pick(id: string): void {
    const { party } = pack, at = party.findIndex((k) => k.who === id), to = (p: readonly Kit[], n: number): void => { pack = { ...pack, party: p }; slot = n; o.onPack?.(pack); drawPack(); };
    if (at >= 0) { if (o.fetch && party.length > 1) to(party.filter((_, i) => i !== at), Math.min(slot, party.length - 2)); else { slot = at; drawPack(); } return; }
    if (o.fetch && party.length < DELVE_TUNING.party) to([...party, o.joins?.(pack, id) ?? { who: id, weapon: 'sword', armour: 'mail' }], party.length);
    else to(party.map((k, i) => (i === slot ? { ...k, who: id } : k)), (slot + 1) % party.length);
  }

  // ── Packing ──────────────────────────────────────────────────────────────
  function drawPack(): void {
    const set = (p: Partial<Packing>): void => { pack = { ...pack, ...p }; o.onPack?.(pack); drawPack(); }, swap = (i: number, k: Partial<Kit>): void => set({ party: pack.party.map((x, j) => (i === j ? { ...x, ...k } : x)) }), had = (document.activeElement as HTMLElement | null)?.getAttribute?.('data-at');
    // What was heard, as far as anybody knows what it is, and what each thing they could take does to it.
    const back = o.fetch, loud = back ? [] : heard(pack.seed), foes = back ? [back.foe] : loud.flatMap((t) => surely(lore, t) ?? []), against = (is: (foe: Foe) => -1 | 0 | 1): HTMLElement[] => foes.flatMap((foe) => { const n = is(foe); return n ? [el('span', { class: 'dv-vs' }, foeLikeness(foe), ...mark(n))] : []; }), kitOf = (k: Kit): Pick<PairFighter, 'weapon' | 'armour'> => ({ weapon: { kind: k.weapon }, armour: { kind: k.armour } });
    const slots = pack.party.map((k, i) => {
      const turn: Readonly<Record<'weapon' | 'armour', Partial<Kit>>> = { weapon: o.next?.(pack, i, 'weapon') ?? { weapon: next(PAIR_WEAPONS, k.weapon) }, armour: o.next?.(pack, i, 'armour') ?? { armour: next(PAIR_ARMOURS, k.armour) } };
      const { name, stats, figure, note } = person(k.who), dressed = kitted(figure, fighter(k)), all = toCanvas(combatArt(dressed, o.house, poseFor(dressed, { is: 'guard', beat: 0, tired: false, hurt: 0 }))), art = el('canvas', { attrs: { role: 'presentation' } });
      art.width = 78; art.height = 90; art.getContext('2d')?.drawImage(all, -(COMBAT_SIZE.x - 34), -(COMBAT_SIZE.y - 87));
      return also(el('div', { class: 'dv-slot' },
        tap(art, () => { slot = i; drawPack(); }, { class: 'dv-who', attrs: { 'aria-pressed': String(slot === i), 'aria-label': `${name}. Tap, then tap a face to swap them.`, 'data-at': `slot${i}` } }),
        tap(piece(ARM_NAME[k.weapon], k.made?.weapon?.step), () => swap(i, turn.weapon), { attrs: { 'aria-label': `${name}: ${better(k.made?.weapon?.step)}${ARM_NAME[k.weapon]}. Tap to change.`, 'data-at': `arm${i}` } }), tap(piece(COAT_NAME[k.armour], k.made?.armour?.step), () => swap(i, turn.armour), { attrs: { 'aria-label': `${name}: ${better(k.made?.armour?.step)}${ARMOUR_INFO[k.armour].name}. Tap to change.`, 'data-at': `coat${i}` } })),
        (n) => { n.children[0]!.append(el('b', { text: name }), el('small', {}, `Hits ${Math.round(hitting({ stats }))}`, el('br'), `Guards ${Math.round(guarding({ stats }))}`, ...(note ? [el('br'), note] : []))); (['weapon', 'armour'] as const).forEach((what, j) => { const b = n.children[j + 1] as HTMLButtonElement, only = turn[what][what] === k[what] && turn[what].made?.[what]?.id === k.made?.[what]?.id; b.append(...against((f) => suitsKnown(lore, f, kitOf(k))[what]), ...(only ? [] : [el('i', { text: '›' })])); b.disabled = only; if (only) b.setAttribute('aria-label', b.getAttribute('aria-label')!.replace(' Tap to change.', '')); }); });
    });
    const folk = o.folk.map((p) => { const at = pack.party.findIndex((k) => k.who === p.id); return also(tap(likeness(p.figure, o.house), () => pick(p.id), { attrs: { 'aria-label': p.note ? `${p.name}, ${p.note.toLowerCase()}` : p.name, 'aria-pressed': String(at >= 0), 'data-at': p.id } }), (b) => { if (p.note) b.append(el('small', { text: p.note })); }); });
    const shed = THINGS.map((t) => tap(el('span', {}, thingArt(t), ...against((f) => (knows(lore, f, 'thing') && DELVE_TUNING.foes[f].stops[t] ? 1 : 0))), () => { const has = pack.bag.includes(t); told = t; set({ bag: has ? pack.bag.filter((b) => b !== t) : [...pack.bag, t].slice(-DELVE_TUNING.bag) }); }, { attrs: { 'aria-label': `${THING_INFO[t].name}. ${THING_INFO[t].about}`, 'aria-pressed': String(pack.bag.includes(t)), 'data-at': t } }));
    packing.replaceChildren(
      el('div', { class: 'dv-heard' }, ...(o.tools ?? []), ...(back ? [el('span', { class: 'dv-clue dv-shout' }, inTheDark(likeness(back.who.figure, o.house)), el('span', {}, `“${FETCH.still(back.foe)}”`, el('small', {}, ...fit(back.foe, 'good'))), foeLikeness(back.foe))] : [el('b', { text: 'Barrow Hill' })]), ...loud.map((t) => { const foe = surely(lore, t); return el('span', { class: 'dv-clue' }, ...(foe ? [foeLikeness(foe)] : []), el('span', {}, tellOf(t).text, el('small', {}, ...(foe ? fit(foe, 'good') : [document.createTextNode('Could be anything')])))); }), ...notesButton()),
      el('div', { class: 'dv-slots' }, ...slots, ...Array.from({ length: DELVE_TUNING.party - slots.length }, () => el('p', { class: 'dv-empty', text: FETCH.nobody }))),
      el('div', { class: 'dv-side' }, el('div', { class: 'dv-folk', attrs: { role: 'group', 'aria-label': 'Who' } }, ...folk), el('div', { class: 'dv-shed', attrs: { role: 'group', 'aria-label': `From the shed. ${DELVE_TUNING.bag} at most` } }, ...shed), told ? el('p', { class: 'dv-note' }, el('b', { text: `${THING_INFO[told].name}. ` }), THING_INFO[told].about) : tip ? el('p', { class: 'dv-note dv-goat' }, goatherd(), el('span', {}, el('b', { text: 'The goatherd' }), `“${tip.text}”`)) : el('p', { class: 'dv-note', text: back ? FETCH.way(back.floor) : '' }), tap(also(el('span', {}, back ? FETCH.go(back.who.name) : 'Down we go'), (s) => { if (o.under) s.append(el('small', { text: o.under })); }), begin, { class: 'pf-go dv-big' })));
    if (had) (packing.querySelector?.(`[data-at="${had}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  let told: Thing | null = null;

  // ── Going down ───────────────────────────────────────────────────────────
  function begin(): void {
    if (stage !== 'pack') return;
    const t = o.game ? o.game.begin(pack) : startTrip({ seed: pack.seed, party: pack.party.map(fighter), bag: pack.bag });
    if (!t) return;
    o.audio?.ready(); trip = before = t; suitUp(); lore.trips++; atDoors();
  }
  function suitUp(): void {
    const t = trip!, all = [...(before?.party ?? []), ...t.party].map((d) => d.who); if (t.left) all.push(t.left.who); if (t.fetch) all.push(t.fetch.who);
    figures = new Map(all.map((who) => [who.id, kitted(person(who.id).figure, who)]));
    scene.dress(figures, o.house); dress();
  }
  /** Where it was left. A floor is shown again from its doors, out of the blows already struck: they are never struck again. */
  function resume({ before: from, now }: { before: Trip; now: Trip }): void {
    trip = now; before = from; suitUp();
    // What they carried to this floor's doors. The floor itself pays when it is shown.
    scene.setPile(from.log.reduce((n, l) => n + l.crowns, 0), from.log.filter((l) => l.crowns && l.door.loot === 'chest').length);
    if (now.at === 'doors') { atDoors(); return; }
    film = filmFloor(from, now, (x) => figures.get(x)!);
    go('fight'); scene.room(film, from.floor > DELVE_TUNING.black);
    if (now.at === 'stairs') { scene.skip(); if (now.left?.floor === now.floor) scene.rest(now.left.who.id); stairs(); }
  }
  function atDoors(): void {
    const t = trip!; chosen = null; learnt = false; before = t; film = null; go('doors');
    scene.passage(t.party.map((d) => ({ id: d.who.id, health: d.health, wind: d.wind })), doorsOf(t), t.floor, t.floor > DELVE_TUNING.black); scene.raise(0);
    drawHall();
  }
  /** The bell is on our side. Its warning never depends on who is behind the door. */
  function warning(t: Trip, door: Door): { text: string; spoken: string; loud: boolean } {
    const { bell } = door;
    if (!bell) return { text: W.quiet, spoken: W.quiet, loud: false };
    const loud = standing(t).every((p) => rings(t, door, p));
    if (bell === 'lift') return { text: W.heavy, spoken: W.lift, loud };
    return { text: W.tool(bell, loud), spoken: loud ? W.noTool(bell) : W.muffled(bell), loud };
  }
  function drawHall(): void {
    // At the end of a rescue, the knight can hear you and shouts the answer through both doors.
    const t = trip!, doors = doorsOf(t), told = t.fetch && t.floor === lastFloor(t) ? t.fetch.who.name : null;
    const selected = chosen === null ? null : doors[chosen], foe = !selected ? null : told ? selected.foe : surely(lore, selected.tell);
    const ways = doors.map((d, i) => {
      const { tell, crowns, loot } = d, clue = told ? FETCH.here(d.foe) : tellOf(tell).text;
      const possible = told ? [] : could(tell), maybe = possible.length && possible.length < tellOf(tell).of.length;
      const help = told ? null : counter(lore, tell, t), hint = help ? (help.ready ? help.name : W.missing(help.name)) : '';
      const board = el('span', { class: 'dv-board' }, told ? el('span', { class: 'dv-named' }, foeLikeness(d.foe), `“${clue}”`) : clue);
      if (possible.length) {
        board.append(el('span', { class: 'dv-could' },
          ...possible.map((f) => el('span', {}, foeLikeness(f), FOE_INFO[f].name)),
          ...(maybe ? [el('span', { text: 'or not' })] : []),
          ...(help ? [el('span', { class: help.ready ? 'up' : 'dn', text: `${help.ready ? '✓' : '×'} ${hint}` })] : [])));
      }
      const check = warning(t, d), reward = loot === 'supper' && !t.fetch ? W.supper : loot === 'chest' ? W.guarded : LOOT_INFO[loot].name;
      const label = [`${i ? 'Right' : 'Left'} door`, clue, ...possible.map((f) => FOE_INFO[f].name), maybe ? 'or not' : '', hint,
        !t.fetch ? check.spoken : '', crowns ? `${crowns} crowns` : '', loot !== 'coins' ? reward : ''].filter(Boolean).join('. ');
      const node = tap(board, () => {
        if (hall.hidden || trip !== t) return;
        chosen = i as Which; scene.choose(chosen); o.audio?.playSfx('hoof', { gain: 0.4, pitch: 0.7 }); drawHall();
      }, { class: 'dv-door', attrs: { 'aria-pressed': String(chosen === i), 'aria-label': label } });
      if (crowns || loot === 'supper') node.append(el('span', { class: 'dv-prize' },
        ...(crowns ? [el('b', { text: String(crowns) })] : []), reward));
      if (!t.fetch) node.append(el('span', { class: `dv-bell${check.loud ? ' is-loud' : ''}`, text: check.text }));
      return node;
    });
    const first = t.party.map((d) => {
      const down = d.health <= 0, alarm = !down && selected?.bell === 'lift' && rings(t, selected, d);
      const kit = down ? [document.createTextNode('Carried')] : kitLine(d.who, foe);
      const b = tap(el('span', {}, ...(alarm ? [el('strong', { text: W.rings })] : []), el('b', { text: d.who.name }), el('em', {}, ...kit)), () => {
        if (chosen !== null && !hall.hidden && trip === t) send(d.who.id);
      }, { class: `dv-first${alarm ? ' is-loud' : ''}`, attrs: {
        'aria-label': `${d.who.name} goes first`, 'aria-description': down ? 'Carried' : `${d.health} health. ${alarm ? W.alarm : ''}`,
      } });
      b.disabled = down || !selected;
      return b;
    });
    const about = !selected ? (told ? FETCH.behind(told) : t.floor > DELVE_TUNING.black ? ENDS.black : '')
      : !told && !could(selected.tell).length ? 'Nobody knows what that is.' : '';
    const sign = el('p', { class: 'dv-ask', attrs: { 'aria-live': 'polite' } }, selected ? 'Who goes first?' : 'Which door?',
      ...(about ? [el('small', { text: about })] : []));
    hall.classList.toggle('is-who', !!selected);
    hall.replaceChildren(el('div', { class: 'dv-party' }, sign, ...first), ...ways);
  }
  const topOf = (): number => top.getBoundingClientRect().bottom || 0;
  function send(id: string): void {
    const which = chosen!, at = before!, now = openDoor(at, which, id);
    if (!kept(now)) return;
    hall.hidden = true;
    scene.enter(id, () => {
      trip = now; film = filmFloor(at, trip, (x) => figures.get(x)!); dress(); go('fight'); scene.room(film, at.floor > DELVE_TUNING.black);
    });
  }

  // ── The one question ─────────────────────────────────────────────────────
  function ask(): void {
    const t = trip!, f = t.fight!, { foe } = f.door, met = knownFoe(lore, foe) ? foe : null, me = delver(t, f.front), left = leftIn(t, f), all = f.pack.reduce((n, a) => n + (a.gone ? 0 : a.health), 0); go('ask'); dock.classList.add('is-ask'); dock.classList.toggle('is-full', answers(t).length > 5); dock.classList.toggle('is-packed', !!t.fetch && answers(t).length > 5); o.audio?.playSfx('horn', { gain: 0.35, pitch: 1.4 });
    /** How much one of them has left, long enough to hold against the other. */
    const bar = (face: HTMLElement, name: string, share: number, n: number, theirs: boolean): HTMLElement => also(el('div', { class: `dv-left${theirs ? ' is-it' : ''}`, attrs: { role: 'img', 'aria-label': `${name}: ${n} left` } }, face, el('b', { text: name }), el('i', { class: 'dv-bar' }), el('b', { class: 'dv-n', text: String(n) })), (b) => b.style.setProperty('--left', String(share)));
    const button = (a: Answer): HTMLButtonElement => {
      const d = a.is === 'swap' ? delver(t, a.to) : me, helps = (thing: Thing): -1 | 1 => (DELVE_TUNING.foes[foe].stops[thing] || (thing === 'bread' && foe === 'goose') ? 1 : -1), face = a.is === 'use' ? thingArt(a.thing) : likeness(person(d.who.id).figure, o.house);
      const [name, price] = a.is === 'use' ? [THING_INFO[a.thing].short, PRICES.use.price] : a.is === 'swap' ? [d.who.id === t.fetch?.who.id && film!.men.some((m) => m.id === a.to && m.waits === Infinity) ? FETCH.up(d.who.name) : PRICES.swap.name(d.who.name), d.who.id === t.fetch?.who.id ? FETCH.upPrice : PRICES.swap.price] : a.is === 'finish' ? [PRICES.finish.name, PRICES.finish.price(d.who.name)] : [PRICES.hold.name, PRICES.hold.price];
      const words = [el('b', {}, name, ...(a.is === 'use' && met && knows(lore, foe, 'thing') ? mark(helps(a.thing)) : a.is === 'swap' ? [el('em', { class: 'dv-has', text: ` ${d.health}` })] : [])), ...(a.is === 'swap' ? [el('small', { class: 'dv-kit' }, ...kitLine(d.who, met))] : []), el('small', { text: price })];
      return also(tap(el('span', {}, ...words), () => { if (stage === 'ask' && trip === t) reply(a); }, { attrs: { 'aria-label': `${a.is === 'use' ? THING_INFO[a.thing].use : name}. ${price}.${a.is === 'swap' ? ` ${d.health} left.` : ''}` } }), (b) => { if (a.is === 'swap' || a.is === 'use') b.prepend(face); b.classList.add(`is-${a.is}`); if (a.is === 'swap' && a.to === t.fetch?.who.id) b.classList.add('is-up'); });
    };
    dock.replaceChildren(el('div', { class: 'dv-q' }, bar(likeness(person(me.who.id).figure, o.house), me.who.name, left.mine, me.health, false), bar(foeLikeness(foe), FOE_INFO[foe].name, left.theirs, all, true)), el('div', { class: 'pf-buttons' }, ...answers(t).map(button))); raise();
  }
  function reply(a: Answer): void { const now = answer(trip!, a); if (!kept(now)) return; trip = now; film = filmFloor(before!, trip, (x) => figures.get(x)!); go('fight'); scene.raise(0); scene.more(film); }

  // ── Deeper, or home ──────────────────────────────────────────────────────
  function stairs(): void {
    const t = trip!, l = t.log[t.log.length - 1]!, { foe, tell } = l.door, info = FOE_INFO[foe]; scene.setPile(t.pile, t.log.filter((x) => x.crowns && x.door.loot === 'chest').length);
    meet(lore, foe, tell); learnt = true; go('stairs'); dock.classList.remove('is-ask');
    const offer = o.game?.wall?.();
    if (offer) wall.append(tap(toCanvas(wallArt(offer.what)), () => askWall(offer), { attrs: { 'aria-label': HAND.glint } }));
    const on = canGoDeeper(t), down = fallen(t), { fetch, left } = t, end = lastFloor(t), found = !!fetch && t.floor === end, most = on && !fetch ? Math.max(...doorsOf({ ...t, floor: t.floor + 1 }).map((d) => d.crowns)) : 0, black = on && t.floor === DELVE_TUNING.black, small = (text: string): HTMLElement => el('small', { text });
    const worst = [...standing(t)].filter((d) => d.health < DELVE_TUNING.health).sort((a, b) => a.health - b.health)[0], may = o.game?.mayLeave(t) ?? null, buttons: HTMLElement[] = [], button = (name: string, about: readonly string[], then: () => void, cls: string): HTMLButtonElement => tap(el('span', {}, el('b', { text: name }), ...about.map(small)), () => { if (stage === 'stairs' && trip === t && !dock.hidden) then(); }, { class: cls });
    if (t.bag.includes('bandages') && worst && !found) buttons.push(also(button(THING_INFO.bandages.short, [worst.who.name], () => { const now = patchUp(t, worst.who.id); if (!kept(now)) return; trip = now; o.audio?.playSfx('settle', { gain: 0.6, pitch: 1.3 }); stairs(); }, ''), (b) => b.prepend(thingArt('bandages'))));
    // What carrying somebody costs is said here, every time, before it can cost anything.
    if (on) buttons.push(button(black ? 'The Black Door' : 'Deeper', fetch ? [end - t.floor === 1 ? FETCH.near(fetch.who.name) : FETCH.far(fetch.who.name, end - t.floor)] : [`Up to ${most} more`, ...(black ? [LEAVE.costs] : [])], () => { const now = deeper(t); if (!kept(now)) return; trip = now; atDoors(); }, `dv-deeper${fetch ? ' pf-go' : ''}`));
    const [name, about] = fetch ? [found ? FETCH.home(fetch.who.name) : FETCH.without(fetch.who.name), on || found ? [] : [FETCH.hands]] : down.length ? [LEAVE.home(down.length > 1 ? LEAVE.two : down[0]!.who.name), [LEAVE.crowns(homeWith(t))]] : [t.pile ? `Home, with ${t.pile} crowns` : 'Home, with nothing', on ? [] : ['That’s the bottom']];
    buttons.push(button(name, about, walkOut, fetch && !found ? '' : 'pf-go'));
    if (may) buttons.push(button(LEAVE.leave(person(may.id).name), [LEAVE.crowns(t.pile)], () => askToLeave(may), 'dv-dim'));
    // Nothing is said about whatever it was while they are looking at who they have left.
    const week = left?.floor === t.floor ? o.game?.fetchIn() ?? null : null, said = left && week !== null ? [inTheDark(likeness(person(left.who.id).figure, o.house)), el('div', {}, el('b', { text: LEAVE.fetch(week) }))] : found ? [likeness(person(fetch.who.id).figure, o.house), el('div', {}, el('b', { text: FETCH.kept }), el('p', { text: fetch.who.name }))]
      : [foeLikeness(foe), el('div', {}, el('b', { text: `“${tellOf(tell).text.replace(/[“”]/g, '')}”` }), el('p', { text: `${info.name}${tellOf(tell).of.length > 1 ? ', this time' : ''}. ${info.weapon} ${info.armour}` }))];
    dock.replaceChildren(el('div', { class: 'dv-meant' }, ...said), el('div', { class: 'pf-buttons' }, ...buttons)); raise(); show();
  }
  /** Up, with everybody who is still with them. */
  function walkOut(): void { const now = goHome(trip!); if (!kept(now)) return; hush(); trip = now; dock.hidden = true; scene.raise(0); scene.leave(finish); }

  /** The price stays on the button. It is to the right, away from the glint on the left. */
  function askWall(offer: Wall): void {
    const { who, what } = offer, { name, figure } = person(who), price = DELVE_HOUSE_TUNING.wall;
    const safe = tap(HAND.leave, () => {
      if (!heardOut()) return;
      const now = o.game?.pass?.(offer);
      if (now) trip = now;
      stairs();
    }, { class: 'pf-go' });
    const reach = tap(el('span', {}, el('b', { text: HAND.reach }),
      el('small', { text: HAND.cost(name, price.health, delver(trip!, who).health - price.health) }),
      el('small', { text: HAND.pays(price[what]) })), () => {
      if (!heardOut()) return;
      const now = o.game?.reach?.(offer);
      if (!now) return;
      // No sound, blood or change to the figure until the phone says it has saved the trade.
      trip = now; bandaged = who; quiet = null;
      leaving.replaceChildren(); leaving.classList.add('is-dark');
      o.audio?.ready(); o.audio?.playSfx('crack', { pitch: 1.4 });
      dark = { from: performance.now(), offer, shown: false };
    }, { class: 'dv-dim dv-reach' });
    askFirst(HAND.ask[what], figure, [el('p', { text: HAND.certain(HAND.treasure[what]) })], [safe, reach], true);
  }

  /** One second of quiet. Give them as long as they like to look at what they got. */
  function afterSnap({ who, what }: Wall, sitting: boolean): void {
    const { figure, name } = person(who), picture = toCanvas(worthItArt(figure, o.house, what, sitting));
    picture.setAttribute('aria-label', HAND.treasure[what]); picture.setAttribute('role', 'img');
    const say = HAND.after(name);
    const box = el('div', { class: 'dv-worth', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': say, tabindex: '-1' } },
      picture, el('p', { text: say }), ...(sitting ? [tap(HAND.back, () => { suitUp(); stairs(); })] : []));
    leaving.replaceChildren(box);
    if (sitting) box.focus({ preventScroll: true });
  }

  // ── Leaving somebody ─────────────────────────────────────────────────────
  function hush(): void {
    leaving.hidden = true; quiet = dark = null; root.classList.remove('is-asking'); leaving.classList.remove('is-dark');
    dock.inert = wall.inert = top.inert = false;
  }
  /** It is asked, and the answers don't work at first, so nobody can say it with the second half of a double tap. */
  function askToLeave({ id, week, last: misses }: { id: string; week: number; last: boolean }): void {
    const t = trip!, { name, figure } = person(id), answers = [
      tap(el('span', {}, el('b', { text: LEAVE.carry(name) }), el('small', { text: LEAVE.crowns(homeWith(t)) })), () => { if (heardOut()) walkOut(); }),
      tap(el('span', {}, el('b', { text: LEAVE.leave(name) }), el('small', { text: LEAVE.crowns(t.pile) })), () => { if (heardOut()) leaveThem(id); }, { class: 'dv-dim' })];
    askFirst(LEAVE.ask(name), figure, [el('p', {}, LEAVE.blocked, el('b', { text: LEAVE.week(week) }), LEAVE.after), ...(misses ? [el('p', { text: LEAVE.last })] : [])], answers);
  }
  function askFirst(title: string, figure: Figure, words: Node[], answers: HTMLButtonElement[], trade = false): void {
    for (const b of answers) b.disabled = true;
    dock.inert = wall.inert = top.inert = true;
    quiet = { from: performance.now(), buttons: answers };
    const box = el('div', { class: trade ? 'dv-card dv-trade' : 'dv-card', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' } },
      el('div', { class: 'dv-who-stays' }, likeness(figure, o.house), el('div', {}, el('h2', { text: title }), ...words)), el('div', { class: 'pf-buttons' }, ...answers));
    leaving.replaceChildren(tap('', () => { if (heardOut()) hush(); }, { class: 'dv-shut', attrs: { 'aria-label': 'Back to the stairs' } }), box); leaving.hidden = false; root.classList.add('is-asking'); box.focus({ preventScroll: true });
  }
  const heardOut = (): boolean => quiet !== null && performance.now() - quiet.from >= HUSH;
  /** Saved before any of it is seen. Then they put a torch down, and nobody says anything for a moment. */
  function leaveThem(id: string): void {
    const now = leave(trip!, id);
    if (!kept(now)) return;
    hush(); trip = now; dress(); dock.hidden = true; scene.raise(0); show(); o.audio?.playSfx('settle', { gain: 0.35, pitch: 0.7 }); scene.rest(id, stairs);
  }
  /** Room for the dock, less the bit of floor there is nothing on. */
  function raise(): void { scene.raise((dock.getBoundingClientRect().height || 0) - 26); }

  function finish(): void {
    const t = trip!, home = t.out === 'home'; go('end');
    if (!learnt && t.log.length) { const { foe, tell } = t.log[t.log.length - 1]!.door; meet(lore, foe, tell); }
    if (o.game) {
      const { ending, leave: village, again } = o.game, more = t.fetch && !gotThem(t) ? again() : null;
      const board = !t.fetch && !t.left ? o.game.board?.() : null;
      card.classList.toggle('is-lost', !home); card.classList.add('is-real');
      card.replaceChildren(...ending(t), el('div', { class: 'pf-buttons' }, ...(board ? [board] : []), tap('Home', village, { class: more ? '' : 'pf-go' }), ...(more ? [tap(FETCH.again, more, { class: 'pf-go' })] : [])));
      card.focus({ preventScroll: true }); return;
    }
    const record = home && t.pile > lore.best, was = lore.best; if (record) lore.best = t.pile;
    const lost = t.log.reduce((n, l) => n + l.crowns, 0), lastOne = t.log[t.log.length - 1]!, info = FOE_INFO[lastOne.door.foe];
    card.classList.toggle('is-lost', !home); card.replaceChildren(
      el('h2', {}, home ? (t.pile ? `Home, with ${t.pile} crowns` : 'Home, with nothing') : ENDS.carried, el('small', { text: record && was ? `Best yet. It was ${was}` : lore.best ? `Best ${lore.best}` : '' })),
      el('p', { text: home ? story(t) : `${story(t)}${lost ? ` All ${lost} of them.` : ''} ${info.name}: ${info.weapon}` }),
      el('ul', { class: 'dv-tale', attrs: { tabindex: '0', 'aria-label': 'Floor by floor' } }, ...t.log.map((l) => el('li', {}, foeLikeness(l.door.foe), el('span', { text: floorLine(l, nameOf) }), el('b', { text: l.crowns ? String(l.crowns) : '' })))),
      el('div', { class: 'pf-buttons' }, tap('Same hole', () => load(pack)), tap(el('b', { text: 'Another go' }), () => load({ ...pack, seed: o.nextSeed(pack.seed) }), { class: 'pf-go' })));
    card.focus({ preventScroll: true });
  }
  function load(p: Packing): void { pack = checked(p); tip = o.fetch ? null : listen(lore, pack.seed); told = null; o.onPack?.(pack); trip = before = null; film = null; go('pack'); drawPack(); }

  // ── All of it together ───────────────────────────────────────────────────
  function go(to: DelveStage): void {
    stage = to; said = ''; packing.hidden = to !== 'pack'; hall.hidden = to !== 'doors'; dock.hidden = to !== 'ask' && to !== 'stairs'; card.hidden = to !== 'end'; top.hidden = to === 'pack' || to === 'end'; caller.hidden = true; speedButton.hidden = to !== 'fight' && to !== 'ask';
    showNotes(false); hush(); wall.replaceChildren(); pile.hidden = !!trip?.fetch; book.replaceChildren(...(to === 'doors' ? notesButton() : [])); if (trip) where.textContent = `Floor ${trip.floor}`;
    wantsSize = true; show();
  }
  function dress(): void {
    plates = trip!.party.map(({ who: { id: who } }) => { const bar = el('span', { class: 'pf-man', attrs: { role: 'img' } }, likeness(person(who).figure, o.house), el('i', { class: 'pf-health' }), el('i', { class: 'pf-wind' })); bar.style.setProperty('--cloth', css(HOUSES[o.house].cloth)); return { id: who, bar, now: '' }; });
    faces.replaceChildren(...plates.map((p) => p.bar));
  }
  /** Keep the strip level with the picture. */
  function show(): void {
    if (!trip) return;
    for (const p of plates) {
      const m = stage === 'fight' || stage === 'ask' ? scene.man(p.id) : null, d = delver(trip, p.id), health = m ? m.health : d.health, wind = Math.round(m ? m.wind : d.wind), now = `${health}|${wind}`;
      if (now === p.now) continue;
      p.now = now; p.bar.style.setProperty('--health', String(health / DELVE_TUNING.health)); p.bar.style.setProperty('--wind', String(wind / 100));
      p.bar.classList.toggle('is-low', health <= DELVE_TUNING.health / 4); p.bar.classList.toggle('is-down', health <= 0); p.bar.classList.toggle('is-puffed', wind < DELVE_TUNING.wind.low); p.bar.setAttribute('data-health', String(health)); p.bar.setAttribute('aria-label', `${nameOf(p.id)}: ${health > 0 ? `${health} left` : 'down'}`);
    }
    const n = String(scene.crowns); if (pile.getAttribute('data-n') !== n) { pile.setAttribute('data-n', n); pile.replaceChildren(n, el('small', { text: 'if you get out' })); }
    if (stage !== 'fight' || !film) return;
    const t = scene.time, line = [...film.lines].reverse().find((l) => l.at <= t && t < l.at + 2100), text = line?.text ?? '';
    if (text !== said) { said = text; caller.textContent = text; caller.className = `pf-caller is-${line?.tone ?? 'plain'}`; caller.hidden = !text; canvas.setAttribute('aria-label', `Under Barrow Hill. ${text}`); }
  }
  function resize(): void {
    wantsSize = false; scene.resize(view.clientWidth, view.clientHeight, top.hidden ? 0 : topOf(), view.clientHeight, window.devicePixelRatio || 1);
    if (!dock.hidden) raise();
  }
  function loop(at: number): void {
    if (closed) return;
    raf = requestAnimationFrame(loop);
    const real = Math.min(100, Math.max(0, at - last)); last = at;
    if (wantsSize) resize();
    if (dark) {
      const elapsed = at - dark.from;
      if (elapsed >= (still ? 1000 : 1550)) { afterSnap(dark.offer, true); dark = null; }
      else if (elapsed >= 1000 && !dark.shown) { afterSnap(dark.offer, false); dark.shown = true; }
      return;
    }
    if (quiet && heardOut()) for (const b of quiet.buttons) b.disabled = false;
    if (stage === 'pack') return;
    scene.tick(real, stage === 'fight' ? speed : 1); scene.draw();
    if (stage === 'fight') { show(); if (scene.done) { if (film!.asks !== null) ask(); else if (trip!.at === 'over') finish(); else stairs(); } }
  }

  const onResize = (): void => { wantsSize = true; };
  document.head.append(style); host.append(root); window.addEventListener('resize', onResize);
  label(); if (o.game?.resume) resume(o.game.resume); else { go('pack'); drawPack(); } raf = requestAnimationFrame(loop);
  return {
    root, scene, stage: () => stage, trip: () => trip, packing: () => pack, load,
    close() { if (closed) return; closed = true; cancelAnimationFrame(raf); o.audio?.leave(); window.removeEventListener('resize', onResize); root.remove(); style.remove(); },
  };
}
