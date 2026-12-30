// src/knights/ui/foot.ts — one against one on foot, on a page: the two of them face to face with what each has brought, and telling yours how
// to go about it. The fight itself is src/knights/pairs/screen/.
import type { Figure, HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { footWords } from '../armoury';
import { footHabit, pairHabit, riderIn, type Game } from '../game';
import { comesIn, DOWN_AFTER, DOWN_INFO, HABIT_SAYS, IF_DOWN, NEARLY_INFO, OLD_FOOT, PAIR_FEELING, PAIRS_DAY, PRACTISED, pairsComeIn, STANCE_INFO, STANCES, WAY_INFO, WAY_SAYS, WAYS_TO_FIGHT, type FootEntrant, type FootKit, type IfDown, type Stance, type WayToFight } from '../pairs';
import { stoodStill } from '../pairs/screen';
import { toCanvas } from '../joust/canvas';
import { currentFoot, currentPairs, type Bout, type Competition } from '../tourney';
import { houseNamed } from './houseNames';
import { mark } from './marks';
import { toned } from './parts';

/** What yours is told before a fight. */
export interface ToldOnFoot { stance: Stance; yields: boolean }
/** What a pair are. */
export interface ToldPair { way: WayToFight; down: IfDown }

export const FOOT_CSS = `
.kh .kh-duel { display: grid; grid-template-columns: minmax(130px, 1fr) minmax(0, 2.4fr) minmax(130px, 1fr); gap: 12px; align-items: start; margin-bottom: 10px; }
.kh .kh-duel-man { display: grid; gap: 2px; justify-items: center; text-align: center; line-height: 1.25; }
.kh .kh-duel-stand { width: 100%; height: 118px; position: relative; overflow: hidden; border-radius: 8px; background: linear-gradient(#8fb6d8 0 66%, #7aa84c 66% 76%, #c39a62 76%); } .kh .kh-duel-stand canvas { position: absolute; left: 50%; bottom: -14px; translate: -50% 0; width: 252px; height: 186px; max-width: none; image-rendering: pixelated; } .kh .kh-duel-stand.is-them canvas { transform: scaleX(-1); }
.kh .kh-duel-bar { width: 100%; height: 7px; border-radius: 4px; background: var(--kn-line); overflow: hidden; } .kh-duel-bar i { display: block; height: 100%; background: var(--kn-gold); }
.kh .kh-duel-told { display: grid; gap: 6px; min-width: 0; } .kh .kh-duel-told .kn-picker { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } .kh .kh-duel-told .kn-btn { padding-inline: 6px; }
.kh .kh-duel-side { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; } .kh .kh-duel.is-pairs { grid-template-columns: minmax(200px, 1.5fr) minmax(0, 2fr) minmax(200px, 1.5fr); } .kh .is-pairs .kh-duel-stand { height: 104px; } .kh .is-pairs .kh-duel-man { font-size: .92em; } .kh .is-pairs .kh-duel-told button { font-size: .88em; padding-inline: 6px; }
@container kn-page (max-width: 700px) { .kh .kh-duel { grid-template-columns: minmax(96px, 1fr) minmax(0, 3.2fr) minmax(96px, 1fr); gap: 8px; } .kh .kh-duel.is-pairs { grid-template-columns: 1fr 1fr; } .kh .is-pairs .kh-duel-told { grid-column: 1 / -1; order: 2; } }
@media (orientation: landscape) { @container kn-page (max-width: 700px) { .kh .is-pairs .kh-duel-told { order: -1; } } }
@container kn-page (max-width: 480px) { .kh .kh-duel { grid-template-columns: 1fr 1fr; } .kh .kh-duel-told { grid-column: 1 / -1; order: 2; } }
`;

/** On foot in what they fight in, waiting for it to start. */
export const onFootStill = (who: Figure, foot: FootKit, house: HouseId, worse = 0): HTMLCanvasElement => toCanvas(stoodStill(who, foot, house, worse));

/** A row of choices, and a line underneath with what the one that's picked does. */
function choose<T extends string>(name: string, all: readonly T[], info: Readonly<Record<T, { name: string; about: string }>>, now: T, onPick: (id: T) => void): HTMLElement[] {
  const about = el('p', { class: 'kn-soft', attrs: { role: 'status' } });
  const buttons = all.map((id) => ({ id, node: el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button', 'aria-pressed': 'false', 'data-told': id }, onClick: () => { show(id); onPick(id); } }, el('span', { class: 'kn-label' }, mark('chosen'), info[id].name)) }));
  const show = (id: T): void => { for (const b of buttons) b.node.setAttribute('aria-pressed', String(b.id === id)); about.textContent = info[id].about; };
  show(now);
  return [el('div', { class: 'kn-picker', attrs: { role: 'group', 'aria-label': name } }, ...buttons.map((b) => b.node)), about];
}

/** One of them on foot, with what they have brought and how much of them is left. */
function stand(game: Game, c: Competition, { id, name, house, foot = OLD_FOOT }: FootEntrant, mine: boolean, { full, health }: { full: number; health: number }): HTMLElement {
  return el('div', { class: 'kh-duel-man' },
    el('div', { class: `kh-duel-stand${mine ? '' : ' is-them'}`, attrs: { 'aria-hidden': 'true' } }, onFootStill(riderIn(game, c, id), foot, house, 1 - health / full)),
    el('b', { text: name }), el('small', { text: mine ? 'Yours' : houseNamed(house) }), el('span', { text: `${footWords(foot)}.` }),
    el('div', { class: 'kh-duel-bar', attrs: { 'aria-hidden': 'true' } }, el('i', { attrs: { style: `width: ${Math.round((health / full) * 100)}%` } })),
    health < full ? toned('bad', `Still sore: ${health} left of ${full}`) : el('span', { class: 'kn-spoken', text: 'Not a mark on them.' }));
}

/** Yours on the left, theirs on the right, and between them what to tell yours. Nothing can be told once it has started. */
export function faceToFace(game: Game, c: Competition, now: ToldOnFoot, onTold: (told: ToldOnFoot) => void): HTMLElement {
  const day = currentFoot(c)!, left = comesIn(day), habit = footHabit(game, day.right.id);
  let told = now;
  const tell = (more: Partial<ToldOnFoot>): void => { told = { ...told, ...more }; onTold(told); };
  const man = (side: 'left' | 'right'): HTMLElement => stand(game, c, day[side], side === 'left', left[side]);
  return el('div', { class: 'kh-duel' }, man('left'),
    el('div', { class: 'kh-duel-told' }, el('h2', { text: `What do you tell ${day.left.name}?` }),
      el('p', { text: habit ? HABIT_SAYS[habit.stance](habit.lord) : `Nobody can say how ${day.right.name} fights. That includes ${day.right.name}.` }),
      ...choose('How to fight', STANCES, STANCE_INFO, told.stance, (stance) => tell({ stance })),
      el('h3', { text: 'And if it goes badly?' }), ...choose('If it goes badly', ['on', 'yield'] as const, NEARLY_INFO, told.yields ? 'yield' : 'on', (d) => tell({ yields: d === 'yield' }))),
    man('right'));
}

/** The same for two against two. What happens when one of them goes down is settled here, and not while it is happening. */
export function pairToPair(game: Game, c: Competition, now: ToldPair, onTold: (told: ToldPair) => void): HTMLElement {
  const day = currentPairs(c)!, left = pairsComeIn(day), theirs = day.right.team, habit = theirs.map((e) => pairHabit(game, e.id)).find((h) => h), { feeling } = day.left;
  let told = now;
  const tell = (more: Partial<ToldPair>): void => { told = { ...told, ...more }; onTold(told); };
  const side = (team: readonly FootEntrant[], mine: boolean): HTMLElement => el('div', { class: 'kh-duel-side' }, ...team.map((e) => stand(game, c, e, mine, left[e.id]!)));
  const after = Object.fromEntries(IF_DOWN.map((d) => [d, { name: DOWN_INFO[d].name, about: `${DOWN_INFO[d].about} ${DOWN_AFTER[d]}` }])) as Record<IfDown, { name: string; about: string }>;
  return el('div', { class: 'kh-duel is-pairs' }, side(day.left.team, true),
    el('div', { class: 'kh-duel-told' }, el('h2', { text: 'What do you tell them?' }),
      el('p', { text: habit ? WAY_SAYS[habit.way](habit.lord) : `Nobody can say what ${theirs.map((e) => e.name).join(' and ')} will do. They haven’t discussed it.` }),
      ...choose('How to fight', WAYS_TO_FIGHT, WAY_INFO, told.way, (way) => tell({ way })),
      el('h3', { text: 'And when one goes down?' }), ...choose('When one goes down', IF_DOWN, after, told.down, (down) => tell({ down })),
      el('small', { text: `They do as they’re told about six times in ten. ${PRACTISED(day.drilled ?? PAIRS_DAY.drilled)}` }), ...(feeling ? [toned(feeling === 'notSpeaking' ? 'bad' : 'good', PAIR_FEELING[feeling])] : [])),
    side(theirs, false));
}

/** What one of a pair did all day, as it is told at the prize-giving. */
export function foughtAsPair(c: Competition, id: string): string {
  const all = (c.ties ?? []).flatMap((t) => (t.did?.[id] ? [{ t, d: t.did[id] }] : [])), house = c.entrants.find((e) => e.id === id)!.house, last = all[all.length - 1], named = (who: string): string => c.entrants.find((e) => e.id === who)!.name;
  if (!last) return '';
  const won = all.filter(({ t }) => t.winner === house).length, floored = all.reduce((n, { d }) => n + d.floored, 0), aid = all.flatMap(({ t }) => (t.aid ? [t.aid] : []));
  const helped = [...new Set(aid.map((x) => (x.on === id ? (x.how === 'fetched' ? `${named(x.by)} went back for them` : `${named(x.by)} left them there, as told`) : x.how === 'fetched' ? `Went back for ${named(x.on)}` : `Left ${named(x.on)} on the floor, as told`)))];
  return [`Won ${won} of ${all.length === 1 ? '1 fight' : `${all.length} fights`}`, ...(floored ? [`Put ${floored} on the grass`] : []), ...helped, ...(last.t.winner === house ? [] : [last.t.by === 'yield' ? 'Threw it in, in the last one' : last.d.up ? 'Lost the last one on points' : 'Ended the last one on the floor'])].map((x) => `${x}.`).join(' ');
}

/** Beside somebody's name on the board, how their fight ended. */
export const endedAs = (b: Bout, id: string): string => (b.winner === id ? (b.by === 'judges' ? 'On points' : 'Standing') : b.by === 'floored' ? 'Floored' : b.by === 'yield' ? 'Yielded' : 'Outpointed');

/** What one of yours did, as it is told at the prize-giving. */
export function foughtOnFoot(c: Competition, id: string): string {
  const all = c.bouts.filter((b) => b.left === id || b.right === id), won = all.filter((b) => b.winner === id), last = all[all.length - 1], floored = won.filter((b) => b.by === 'floored').length;
  const lost = last && last.winner !== id ? { floored: 'Went down swinging in the last one', yield: 'Yielded in the last one, and walked home', judges: 'Lost the last one on points' }[last.by as 'floored' | 'yield' | 'judges'] : null;
  return `Won ${won.length} of ${all.length === 1 ? '1 fight' : `${all.length} fights`}.${floored ? ` Left ${floored} on the grass.` : ''}${lost ? ` ${lost}.` : ''}`;
}
