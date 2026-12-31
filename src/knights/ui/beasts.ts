// src/knights/ui/beasts.ts — the beast pen, on a page: what is behind the gate, telling yours how to go about it, and how all eight got on.
// The fight itself is src/knights/beasts/screen/.
import type { HouseId } from '../../art/knights';
import { BEAST_SIZE, BEAST_STILL, beastArt } from '../../art/knights/beasts';
import { el } from '../../ui/dom';
import { footWords } from '../armoury';
import { BEAST_INFO, BELL, rememberedBy, beastArmour, beastHelp, beastName, beastStance, beastWeapon, HELP_INFO, HELPS, huntOf, MOOD_INFO, STANCE_INFO, STANCES, type Beast, type BeastFight, type BeastPlan, type GeraldCard, type HuntPlace } from '../beasts';
import { riderIn, type Game } from '../game';
import { toCanvas } from '../joust/canvas';
import { OLD_FOOT } from '../pairs';
import { beastAt, currentPen, isPassing, type Competition, type Offer } from '../tourney';
import { onFootStill } from './foot';
import { houseNamed } from './houseNames';
import { mark } from './marks';
import { toned } from './parts';
import { ordinal } from '../../utils/ordinal';

export const PEN_CSS = `
.kh .kh-pen { display: grid; grid-template-columns: minmax(150px, 1.1fr) minmax(0, 2.4fr) minmax(130px, .9fr); gap: 12px; align-items: start; margin-bottom: 10px; }
.kh .kh-pen-side { display: grid; gap: 3px; line-height: 1.3; }
.kh .kh-pen-stand { width: 100%; height: 96px; position: relative; overflow: hidden; border-radius: 8px; background: linear-gradient(#8fb6d8 0 58%, #7a5a38 58% 61%, #5d4329 61% 72%, #c39a62 72%); } .kh .kh-pen-stand canvas { position: absolute; left: 50%; bottom: -14px; translate: -50% 0; max-width: none; image-rendering: pixelated; } .kh .kh-pen-stand.is-yours canvas { width: 214px; height: 158px; bottom: -14px; transform: scaleX(-1); }
.kh .kh-pen-told { display: grid; gap: 6px; min-width: 0; } .kh .kh-pen-told .kn-picker { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); } .kh .kh-pen-told .kn-btn { padding-inline: 6px; }
.kh .kh-behind { display: grid; grid-template-columns: 116px minmax(0, 1fr); gap: 10px; align-items: start; margin-block: 6px; } .kh .kh-behind canvas { scale: .8; transform-origin: bottom; bottom: 4px; } .kh .kh-expected .kh-behind { grid-template-columns: minmax(0, 1fr); gap: 6px; }
.kh .kh-pen-all { display: grid; gap: 4px; list-style: none; padding: 0; margin: 8px 0; } .kh .kh-pen-all li { display: grid; grid-template-columns: 2.6em minmax(0, 1fr) auto; gap: 8px; align-items: baseline; } .kh .kh-pen-all li.is-mine { font-weight: 700; } .kh .kh-pen-all small { display: block; font-weight: 400; }
.kh .kh-behind.is-gerald { align-items: center; margin: 0 0 10px; }
.kh .kh-behind.is-gerald .kh-pen-stand { height: 82px; }
.kh .kh-behind.is-gerald canvas { bottom: -4px; }
.kh .kh-behind.is-gerald .kh-pen-side { gap: 2px; }
.kh .kh-behind.is-gerald b { color: var(--kn-gold); }
.kh .kh-behind.is-gerald small { overflow-wrap: anywhere; }
.kh .kh-at-kit { display: grid; gap: 4px; overflow-wrap: anywhere; }
.kh .kh-at-kit b { color: var(--kn-gold); }
.kh .kh-pen.is-gerald .kh-pen-side { overflow-wrap: anywhere; }
@container kn-page (max-width: 700px) { .kh .kh-pen { grid-template-columns: minmax(110px, 1fr) minmax(0, 3fr) minmax(96px, .8fr); gap: 8px; } }
@container kn-page (max-width: 530px) { .kh .kh-pen.is-gerald { grid-template-columns: 1fr 1fr; } .kh .kh-pen.is-gerald .kh-pen-told { grid-column: 1 / -1; order: -1; } }
@container kn-page (max-width: 480px) { .kh .kh-pen { grid-template-columns: 1fr 1fr; } .kh .kh-pen-told { grid-column: 1 / -1; order: 2; } }
`;

/** One of them, waiting. Three wolves are drawn as the one at the front. */
function beastStill({ kind, mood, gerald }: Beast): HTMLElement {
  const c = toCanvas(beastArt(kind === 'wolves' ? 'wolf' : kind, { ...BEAST_STILL, jaw: 0.4 }, gerald ? 'gerald' : mood)), by = kind === 'bear' ? 1.25 : 1.5;
  c.setAttribute('style', `width: ${BEAST_SIZE.w * by}px; height: ${BEAST_SIZE.h * by}px`);
  return el('div', { class: 'kh-pen-stand is-beast', attrs: { 'aria-hidden': 'true' } }, c);
}
const said = (beast: Beast): HTMLElement[] => {
  if (beast.gerald) {
    const { wins, draws } = beast.gerald;
    return [el('b', { text: BELL.name }), el('small', { text: rememberedBy(beast.gerald) }),
      el('small', { class: 'kn-soft', text: wins + draws ? `${BELL.score(wins, draws)} · ${BELL.fans(wins)}` : BELL.first }),
      ...(beast.gerald.learned ? [el('small', { text: BELL.weak(beast.gerald.learned.trick) })] : [])];
  }
  const { about, weak } = BEAST_INFO[beast.kind], mood = MOOD_INFO[beast.mood];
  return [el('b', { text: beastName(beast) }), el('small', { text: about }), el('small', {}, toned('good', weak)), el('small', {}, el('b', { text: `${mood.name}. ` }), mood.about)];
};
/** What is behind the gate, for the pages before anybody has gone in. */
export const behindTheGate = (offer: Offer): HTMLElement => { const beast = beastAt(offer); return el('div', { class: `kh-behind${beast.gerald ? ' is-gerald' : ''}` }, el('style', { text: PEN_CSS }), beastStill(beast), el('div', { class: 'kh-pen-side' }, ...said(beast))); };

/** Keep the clue beside the weapon choices, even with large type. */
export function geraldAtKit(gerald: GeraldCard): HTMLElement {
  return el('section', { class: 'kh-at-kit' }, el('style', { text: PEN_CSS }),
    el('b', { text: 'Behind the gate' }), el('small', { text: rememberedBy(gerald) }),
    ...(gerald.learned ? [el('small', { text: BELL.weak(gerald.learned.trick) })] : []));
}

/** A row of choices, and a line underneath with what the one that's picked does to this beast. */
function choose<T extends string>(name: string, all: readonly T[], label: (id: T) => string, does: (id: T) => string, now: T, onPick: (id: T) => void): HTMLElement[] {
  const about = el('p', { class: 'kn-soft', attrs: { role: 'status' } });
  const buttons = all.map((id) => ({ id, node: el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button', 'aria-pressed': 'false', 'data-told': id }, onClick: () => { show(id); onPick(id); } }, el('span', { class: 'kn-label' }, mark('chosen'), label(id))) }));
  const show = (id: T): void => { for (const b of buttons) b.node.setAttribute('aria-pressed', String(b.id === id)); about.textContent = does(id); };
  show(now);
  return [el('div', { class: 'kn-picker', attrs: { role: 'group', 'aria-label': name } }, ...buttons.map((b) => b.node)), about];
}

/** The beast on the left, yours on the right, and between them what to tell yours. Nothing can be told once the gate is open. */
export function atTheGate(game: Game, c: Competition, now: BeastPlan, onTold: (told: BeastPlan) => void): HTMLElement {
  const { beast, me } = currentPen(c)!, { name, house, foot = OLD_FOOT } = c.entrants.find((e) => e.id === me)!;
  let told = now;
  const tell = (more: Partial<BeastPlan>): void => { told = { ...told, ...more }; onTold(told); };
  return el('div', { class: `kh-pen${beast.gerald ? ' is-gerald' : ''}` }, el('div', { class: 'kh-pen-side' }, beastStill(beast), ...said(beast), ...(beast.gerald ? [el('small', { text: BELL.rules })] : [])),
    el('div', { class: 'kh-pen-told' }, el('h2', { text: `What do you tell ${name}?` }),
      ...choose('How to fight', STANCES, (s) => STANCE_INFO[s].name, (s) => beastStance(beast, s), told.stance, (stance) => tell({ stance })),
      el('h3', { text: 'And one thing to take in' }), ...choose('One thing to take in', HELPS, (h) => HELP_INFO[h].name, (h) => beastHelp(beast, h), told.help, (help) => tell({ help })),
      el('p', { class: 'kn-soft', text: beast.gerald ? BELL.order : 'All eight go in one at a time. Beating it with the most strength left wins, and after those come whoever hurt it most.' })),
    el('div', { class: 'kh-pen-side' }, el('div', { class: 'kh-pen-stand is-yours', attrs: { 'aria-hidden': 'true' } }, onFootStill(riderIn(game, c, me!), foot, house)), el('b', { text: name }), el('span', { text: `${footWords(foot)}.` }),
      el('small', { text: beastWeapon(beast, foot.weapon.kind) }), el('small', { text: beastArmour(beast, foot.armour.kind) })));
}

/** One of them alone in there, ready to watch. Null before the gate has opened. */
export function fightOf(c: Competition, id: string): BeastFight | null {
  const day = currentPen(c), who = day?.hunters.find((h) => h.id === id), plan = day?.places?.find((p) => p.id === id)?.plan;
  return day && who && plan ? huntOf(day.seed, day.beast, { who, plan }) : null;
}
const share = (n: number): string => `${Math.max(1, Math.round(n * 100))}%`;
function resultOf(p: HuntPlace, named: boolean): HTMLElement {
  if (named) {
    const result = p.won ? toned('good', BELL.result.bowed) : p.mauled ? toned('bad', 'Mauled') : el('span', { text: BELL.result.time });
    return el('span', {}, result, el('small', { text: p.won ? `${share(p.left)} left` : `Gerald had ${share(1 - p.done)} left` }));
  }
  const took = p.done >= 0.005 ? `${share(p.done)} of it done` : 'never touched it';
  return p.won ? toned('good', `Beat it, ${share(p.left)} left`) : toned('bad', `${p.mauled ? 'Mauled' : 'Ran out of time'}, ${took}`);
}
/** How everybody got on, best first, and what each of them did about it. */
export function penBoard(c: Competition): HTMLElement {
  const day = currentPen(c)!, who = new Map(c.entrants.map((e) => [e.id, e]));
  return el('div', {}, el('h2', { class: 'kh-gap', text: day.beast.gerald ? 'All eight bouts' : beastName(day.beast) }), el('ol', { class: 'kh-pen-all' }, ...(day.places ?? []).map((p) => {
    const e = who.get(p.id)!, mine = c.mine.includes(p.id), house: HouseId = e.house;
    const local = day.beast.gerald && isPassing(e);
    return el('li', { class: mine ? 'is-mine' : '' }, el('span', { text: ordinal(p.place) }),
      el('span', {}, `${e.name}, ${mine ? 'yours' : local ? 'local' : houseNamed(house)}`, el('small', { text: `${footWords(e.foot ?? OLD_FOOT)}. ${STANCE_INFO[p.plan.stance].name}, with ${{ net: 'a net', torch: 'a torch', meat: 'raw meat' }[p.plan.help]}.` })),
      resultOf(p, !!day.beast.gerald));
  })));
}
/** What yours did, as it is told at the prize-giving. */
export function foughtBeast(c: Competition, id: string): string | null {
  const p = currentPen(c)?.places?.find((o) => o.id === id);
  if (!p) return null;
  if (c.offer.beast?.gerald) return p.won ? `Beat Gerald. ${ordinal(p.place)} in the event.` : `${p.mauled ? 'Gerald won the bout' : 'A draw with Gerald'}. ${ordinal(p.place)} in the event.`;
  const { the } = BEAST_INFO[currentPen(c)!.beast.kind];
  return p.won ? `Beat ${the}, with ${share(p.left)} of their strength left.` : p.mauled ? `Had to be pulled out from under ${the}.` : `Was still going when the handlers roped ${the}.`;
}
