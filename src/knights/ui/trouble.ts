// src/knights/ui/trouble.ts — raids and unrest wherever they turn up: the count of both sides, how it is going down on your land, and who
// is in the pictures. The pages are screens/raid.ts and screens/uprising.ts, and the rules src/knights/game/raids.ts and uprising.ts.
import type { Figure } from '../../art/knights';
import type { Looks } from '../../art/knights/village/villagers';
import { el } from '../../ui/dom';
import { type FamilyId } from '../families';
import { soulsOf, asSeen, barrelCosts, familyOn, raidStory, sidesFor, standBarrel, strikeLeft, unrestNow, whyNoBarrel, type Desk, type Game, type Sides } from '../game';
import { knightIn } from '../house';
import { LOOT, RAID_WORDS as W, RAIDS, UNREST_WORDS as U, type LootId, type Raid } from '../trouble';
import { button, toned } from './parts';
import { percent } from './words';

export const TROUBLE_CSS = `
.kh .kh-sides { display: grid; gap: 8px; }
.kh .kh-sides ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(188px, 1fr)); gap: 2px 16px; margin: 0; padding: 0; list-style: none; }
.kh .kh-sides li { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 3px 0; border-bottom: 1px solid var(--kn-line); }
.kh .kh-sides li > span { min-width: 0; } .kh .kh-sides li small { display: block; } .kh .kh-sides li b { flex: none; }
.kh .kh-sides li.is-none { opacity: 0.72; }
.kh .kh-scales { display: flex; flex-wrap: wrap; gap: 4px 18px; align-items: baseline; font-weight: 700; }
.kh .kh-unrest { display: grid; gap: 10px; }
.kh .kh-ladder { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin: 0; padding: 0; list-style: none; }
.kh .kh-ladder li { padding: 6px 4px; border: 1px solid var(--kn-line); border-radius: 6px; text-align: center; font-size: var(--kn-text-small); overflow-wrap: anywhere; }
.kh .kh-ladder li[aria-current] { border: 2px solid var(--kn-gold); font-weight: 700; }
`;

/** "Your side: 21 hands. Theirs: 18 hands. A 64% chance of seeing them off." */
export const scales = ({ total, theirs, chance }: Sides): HTMLElement => el('p', { class: 'kh-scales' }, el('span', { text: `${W.ours}: ${W.brings(total)}` }), el('span', { text: `${W.theirs}: ${W.brings(theirs)}` }), toned(chance >= 0.5 ? 'good' : 'bad', W.chance(percent(chance))));
/** Everybody on your side, one by one, so that nobody has to guess who is staying indoors. */
export function sidesList(game: Game, raid: Raid, party: readonly string[] = []): HTMLElement {
  const sides = sidesFor(game, raid, party);
  return el('div', { class: 'kh-sides' }, scales(sides), el('ul', {}, ...sides.ours.map((h) => el('li', h.hands ? {} : { class: 'is-none' }, el('span', {}, h.name, ...(h.note ? [el('small', { class: 'kn-soft', text: h.note })] : [])), el('b', { text: String(h.hands) })))));
}
export const ifWon = (): string => `${W.win} ${W.gains(RAIDS.won.crowns, RAIDS.won.renown)}`;
export const ifLost = (loot: LootId): string => `${W.lose} ${LOOT[loot].lost} ${W.loses(-RAIDS.lost.renown, RAIDS.lost.weeks)}`;
export const ifHid = (): string => W.hides(-RAIDS.hid.crowns, -RAIDS.hid.renown);

/** How it went, for any page that has to say so. */
export const raidTold = (game: Game, raid: Raid): HTMLElement[] => raidStory(game, raid).map((text) => el('p', { text }));

/** Whoever would be in the picture: knights with the front one first, then families, whoever lives there first. */
export function inPicture(game: Game, raid: Raid | null): { who: Figure[]; people: Looks[]; names: string[] } {
  const all = raid ? sidesFor(game, raid).ours : [], was = raid?.done?.who, knights = [...all.filter((h) => h.kind === 'knight').map((h) => h.id)].sort((a, b) => Number(b === was) - Number(a === was)).slice(0, 3).flatMap((id) => knightIn(game.house, id) ?? []);
  const theirs = raid && familyOn(game, raid.plot), came = all.filter((h) => h.kind === 'family' && h.hands).map((h) => h.id as FamilyId), families = [...new Set([...(theirs ? [theirs] : []), ...came])];
  return { who: knights.map((k) => asSeen(game, k)), people: grown(game, families), names: knights.map((k) => k.name) };
}
/** One of each family, and then another of each, until there are enough for a crowd. */
export const grown = (game: Game, families: readonly FamilyId[], most = 7): Looks[] => [0, 1, 2].flatMap((n) => families.flatMap((id) => { const them = soulsOf(game, id).filter((s) => !s.kid)[n]; return them ? [them.soul.look] : []; })).slice(0, most);

/** How close everybody is to marching, what would stop them, and a barrel. Nothing at all while there aren't enough families to mind. */
export function unrestCard(desk: Desk<Game>): HTMLElement[] {
  const game = desk.game(), { step, sore, of, next, marches } = unrestNow(game), strike = strikeLeft(game);
  if (!step && !strike && marches === null && sore < 2) return [];
  const barrel = button(U.barrel(barrelCosts(game)), () => { const done = standBarrel(desk.game()); if (done.ok) { desk.set(done.game); desk.say(U.barrelThen); } else desk.say(done.message); }, { note: U.barrelNote });
  barrel.block(whyNoBarrel(game));
  return [el('section', { class: 'kn-card kh-unrest' }, el('h2', { text: U.title }),
    el('ol', { class: 'kh-ladder' }, ...U.steps.map((name, i) => el('li', { text: name, ...(i === step ? { attrs: { 'aria-current': 'step' } } : {}) }))),
    el('p', { text: U.about[step]! }), ...(marches === null ? [] : [el('p', {}, toned('bad', U.told(marches)))]), ...(strike ? [el('p', {}, toned('bad', U.strike(strike)))] : []),
    el('p', {}, U.count(sore, of), ' ', ...(next === null || marches !== null ? [] : [toned('bad', U.next(next, U.steps[step + 1]!))])), el('p', { class: 'kn-soft', text: U.cure }),
    el('div', { class: 'kh-row' }, barrel.node, ...(marches === 0 ? [button(U.gate, () => desk.go('uprising'), { kind: 'main' }).node] : [])))];
}
