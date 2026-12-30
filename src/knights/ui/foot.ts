// src/knights/ui/foot.ts — one against one on foot, on a page: the two of them face to face with what each has brought, and telling yours how
// to go about it. The fight itself is src/knights/pairs/screen/.
import type { Figure, HouseId } from '../../art/knights';
import { el } from '../../ui/dom';
import { footWords } from '../armoury';
import { footHabit, riderIn, type Game } from '../game';
import { comesIn, HABIT_SAYS, NEARLY_INFO, OLD_FOOT, STANCE_INFO, STANCES, type FootEntrant, type FootKit, type Stance } from '../pairs';
import { stoodStill } from '../pairs/screen';
import { toCanvas } from '../joust/canvas';
import { currentFoot, type Bout, type Competition } from '../tourney';
import { houseNamed } from './houseNames';
import { mark } from './marks';
import { toned } from './parts';

/** What yours is told before a fight. */
export interface ToldOnFoot { stance: Stance; yields: boolean }

export const FOOT_CSS = `
.kh .kh-duel { display: grid; grid-template-columns: minmax(130px, 1fr) minmax(0, 2.4fr) minmax(130px, 1fr); gap: 12px; align-items: start; margin-bottom: 10px; }
.kh .kh-duel-man { display: grid; gap: 2px; justify-items: center; text-align: center; line-height: 1.25; }
.kh .kh-duel-stand { width: 100%; height: 118px; position: relative; overflow: hidden; border-radius: 8px; background: linear-gradient(#8fb6d8 0 66%, #7aa84c 66% 76%, #c39a62 76%); } .kh .kh-duel-stand canvas { position: absolute; left: 50%; bottom: -14px; translate: -50% 0; width: 252px; height: 186px; max-width: none; image-rendering: pixelated; } .kh .kh-duel-stand.is-them canvas { transform: scaleX(-1); }
.kh .kh-duel-bar { width: 100%; height: 7px; border-radius: 4px; background: var(--kn-line); overflow: hidden; } .kh-duel-bar i { display: block; height: 100%; background: var(--kn-gold); }
.kh .kh-duel-told { display: grid; gap: 6px; min-width: 0; } .kh .kh-duel-told .kn-picker { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } .kh .kh-duel-told .kn-btn { padding-inline: 6px; }
@container kn-page (max-width: 700px) { .kh .kh-duel { grid-template-columns: minmax(96px, 1fr) minmax(0, 3.2fr) minmax(96px, 1fr); gap: 8px; } }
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

/** Yours on the left, theirs on the right, and between them what to tell yours. Nothing can be told once it has started. */
export function faceToFace(game: Game, c: Competition, now: ToldOnFoot, onTold: (told: ToldOnFoot) => void): HTMLElement {
  const day = currentFoot(c)!, left = comesIn(day), habit = footHabit(game, day.right.id);
  let told = now;
  const tell = (more: Partial<ToldOnFoot>): void => { told = { ...told, ...more }; onTold(told); };
  const man = (side: 'left' | 'right'): HTMLElement => {
    const { id, name, house, foot = OLD_FOOT }: FootEntrant = day[side], { full, health } = left[side], sore = health < full;
    return el('div', { class: 'kh-duel-man' },
      el('div', { class: `kh-duel-stand${side === 'right' ? ' is-them' : ''}`, attrs: { 'aria-hidden': 'true' } }, onFootStill(riderIn(game, c, id), foot, house, 1 - health / full)),
      el('b', { text: name }), el('small', { text: side === 'left' ? 'Yours' : houseNamed(house) }), el('span', { text: `${footWords(foot)}.` }),
      el('div', { class: 'kh-duel-bar', attrs: { 'aria-hidden': 'true' } }, el('i', { attrs: { style: `width: ${Math.round((health / full) * 100)}%` } })),
      sore ? toned('bad', `Still sore: ${health} left of ${full}`) : el('span', { class: 'kn-spoken', text: 'Not a mark on them.' }));
  };
  return el('div', { class: 'kh-duel' }, man('left'),
    el('div', { class: 'kh-duel-told' }, el('h2', { text: `What do you tell ${day.left.name}?` }),
      el('p', { text: habit ? HABIT_SAYS[habit.stance](habit.lord) : `Nobody can say how ${day.right.name} fights. That includes ${day.right.name}.` }),
      ...choose('How to fight', STANCES, STANCE_INFO, told.stance, (stance) => tell({ stance })),
      el('h3', { text: 'And if it goes badly?' }), ...choose('If it goes badly', ['on', 'yield'] as const, NEARLY_INFO, told.yields ? 'yield' : 'on', (d) => tell({ yields: d === 'yield' }))),
    man('right'));
}

/** Beside somebody's name on the board, how their fight ended. */
export const endedAs = (b: Bout, id: string): string => (b.winner === id ? (b.by === 'judges' ? 'On points' : 'Standing') : b.by === 'floored' ? 'Floored' : b.by === 'yield' ? 'Yielded' : 'Outpointed');

/** What one of yours did, as it is told at the prize-giving. */
export function foughtOnFoot(c: Competition, id: string): string {
  const all = c.bouts.filter((b) => b.left === id || b.right === id), won = all.filter((b) => b.winner === id), last = all[all.length - 1], floored = won.filter((b) => b.by === 'floored').length;
  const lost = last && last.winner !== id ? { floored: 'Went down swinging in the last one', yield: 'Yielded in the last one, and walked home', judges: 'Lost the last one on points' }[last.by as 'floored' | 'yield' | 'judges'] : null;
  return `Won ${won.length} of ${all.length === 1 ? '1 fight' : `${all.length} fights`}.${floored ? ` Left ${floored} on the grass.` : ''}${lost ? ` ${lost}.` : ''}`;
}
