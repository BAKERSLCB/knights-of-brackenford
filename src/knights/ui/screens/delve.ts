// src/knights/ui/screens/delve.ts — the hole under Barrow Hill, from the house. The trip is src/knights/delve/screen/, and this hands it real
// knights and their real gear, and saves every step before any of it is seen. When nobody can go, it is the hill with its door shut.
import { barrowHillArt } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { FINDS } from '../../armoury';
import { BOOKS, DELVE_TUNING, ENDS, FOE_INFO, FOES, fit, knownFoe, PAGE, story, type Trip } from '../../delve';
import { foeLikeness, openDelve, type DelvePerson, type Kit, type Packing } from '../../delve/screen';
import { asDelver, asSeen, goDown, lastChance, legsIn, loreOf, packFor, piecesFor, seedOf, step, whyNotDown, type Desk, type Game, type OpenScreen, type Pack } from '../../game';
import { atHome, knightIn, type HouseKnight } from '../../house';
import { toCanvas } from '../../joust/canvas';
import { OLD_FOOT, type FootKit } from '../../pairs';
import { face } from '../faces';
import { iconButton, screen, toned } from '../parts';
import { houseAudio } from '../settings';
import { LEGS_WORDS, list, plural } from '../words';

export const HOLE_CSS = `
.kh .kh-hole { display: grid; grid-template-columns: minmax(0, 260px) minmax(0, 1fr); gap: 16px; align-items: start; } .kh .kh-hole > div { display: grid; gap: 8px; justify-items: start; }
.kh .kh-hole canvas.is-hill { width: 100%; image-rendering: pixelated; } .kh .kh-hole-why { font: 400 var(--kn-text-title)/1.1 var(--kn-pixel); text-wrap: balance; }
.kh .kh-hole-notes { list-style: none; margin: 0; padding: 0; width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 6px; }
.kh .kh-hole-notes li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 0 8px; align-items: center; } .kh .kh-hole-notes canvas { grid-row: 1 / span 3; width: 40px; height: 40px; border-radius: 6px; background: #a99a86; image-rendering: pixelated; }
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

export function open(desk: Desk<Game>): OpenScreen {
  const start = desk.game();
  return start.delve.trip || whyNotDown(start) === null ? theTrip(desk, start) : { node: shut(start) };
}

function theTrip(desk: Desk<Game>, start: Game): OpenScreen {
  const { trip } = start.delve, { house } = start, node = el('div', { class: 'kh-hole-trip' });
  const person = (k: HouseKnight, stats = asDelver(start, k, OLD_FOOT).stats): DelvePerson => { const legs = legsIn(start, k.id); return { id: k.id, name: k.name, figure: asSeen(start, k), stats, ...(!trip && (legs === 'tired' || legs === 'spent') ? { note: LEGS_WORDS[legs] } : {}) }; };
  // Whoever is down there already is as they were when they went, even if they have left the house since.
  const folk = trip ? trip.now.party.map(({ who }) => { const k = knightIn(house, who.id); return k ? person(k, who.stats) : { ...person(house.knights[0]!), id: who.id, name: who.name, stats: who.stats }; }) : atHome(house).map((k) => person(k));
  const { party, bag }: Pack = trip ? { party: trip.now.party.map(({ who: { id, weapon, armour } }) => ({ who: id, kit: { weapon, armour } })), bag: trip.now.bag } : packFor(start);
  /** Not saved, not done: otherwise closing the game would be a second go. */
  const save = (to: Game): boolean => { const old = desk.game(); desk.keep(to); if (desk.saveNow()) return true; desk.keep(old); return false; };
  const under = lastChance(start) ? PAGE.lastChance : folk.length === DELVE_TUNING.party ? PAGE.empty : PAGE.once;
  const page = openDelve(node, {
    folk, house: house.colours, lore: loreOf(start.delve), audio: houseAudio(), under, nextSeed: (seed) => seed,
    pack: { seed: trip?.now.seed ?? seedOf(start), party: party.map((p) => toKit(p.who, p.kit)), bag },
    tools: [iconButton('‹', 'Back to the village', () => desk.home())],
    next: (p, slot, what) => nextPiece(desk.game(), p, slot, what),
    game: {
      resume: trip,
      begin(p) {
        desk.tell(null);
        const down = goDown(desk.game(), { party: p.party.map((k) => ({ who: k.who, kit: madeOf(k) })), bag: p.bag });
        if (!down.ok) { desk.say(down.message); return null; }
        return save(down.game) ? down.game.delve.trip!.now : null;
      },
      commit: (now) => save(step(desk.game(), now)),
      ending: (t) => ending(desk.game(), t),
      leave: () => desk.home(),
    },
  });
  return { node, close: () => page.close() };
}

/** How it went, in faces: everything they met with what it was sitting on, and the three of them. */
export function ending(game: Game, t: Trip): Node[] {
  const last = game.delve.last!, { out } = last, foes = t.log.map((l) => el('li', { class: l.end === 'beaten' ? '' : 'is-lost' }, foeLikeness(l.door.foe), el('b', { text: l.crowns ? String(l.crowns) : '–' })));
  const us = t.party.map(({ who }) => { const k = knightIn(game.house, who.id), weeks = last.hurt[who.id]; return el('li', {}, ...(k ? [face(asSeen(game, k), game.house.colours, 48)] : []), el('b', { text: who.name }), ...(weeks ? [toned('bad', plural(weeks, 'week'))] : [])); });
  const got = [...(last.renown ? [PAGE.renown(last.renown)] : []), ...(last.find ? [`The ${FINDS[last.find].name}`] : [])];
  return [
    el('h2', {}, out === 'home' ? PAGE.won(last.crowns) : ENDS.carried, ...(last.record ? [el('small', { text: PAGE.deepest })] : [])), el('p', { text: story(t) }),
    el('ul', { class: 'dv-met', attrs: { 'aria-label': 'What they met' } }, ...foes),
    el('div', { class: 'dv-came' }, el('ul', { class: 'dv-us', attrs: { 'aria-label': 'Who went' } }, ...us), el('ul', { class: 'dv-got' }, ...got.map((text) => el('li', { text })))),
  ];
}

/** The hill with its door shut: why, how deep anybody has got, and what they found out. */
function shut(game: Game): HTMLElement {
  const { deepest } = game.delve, lore = loreOf(game.delve), hill = toCanvas(barrowHillArt(deepest?.floor ?? 0));
  hill.classList.add('is-hill'); hill.setAttribute('aria-hidden', 'true');
  return screen({ title: PAGE.title, body: [el('style', { text: HOLE_CSS }), el('div', { class: 'kh-hole' },
    el('div', {}, hill, el('p', { class: 'kn-soft', text: deepest ? PAGE.record(deepest.floor, list(deepest.names), deepest.season) : PAGE.nobody })),
    el('div', {}, el('p', { class: 'kh-hole-why', text: whyNotDown(game) ?? BOOKS.open }), el('h2', { text: PAGE.notes }),
      el('ul', { class: 'kh-hole-notes' }, ...FOES.filter((f) => knownFoe(lore, f)).map((f) => el('li', {}, foeLikeness(f), el('strong', { text: FOE_INFO[f].name }), ...(['good', 'bad'] as const).map((how) => toned(how, fit(lore, f, how))))))))] });
}
