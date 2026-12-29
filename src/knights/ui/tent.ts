// src/knights/ui/tent.ts — the tent between rounds: both riders side by side, then the jobs for yours
// in one row, with time for one of them. The rules are in src/knights/tourney/tent.ts. This only shows a `Tent` and says what was tapped.
import { HOUSES, type HouseId } from '../../art/knights/palette';
import { el } from '../../ui/dom';
import { isFind, kitWords, pieceName, textOf } from '../armoury';
import type { Kit } from '../../match/joust';
import { pointless, spyFor, TENT_JOBS, type Tent, type TentJob, type Wear } from '../tourney';
import { button, screen, toned, type Button } from './parts';
import { ensureHouseStyles } from './style';
import { TENT_CSS } from './tentStyle';

export interface TentScreenOpts {
  /** From `tentNow(competition)`. */
  tent: Tent;
  /** What each of them has on now, if there is any gear. */
  kits?: () => Readonly<{ knight?: Kit | undefined; rival?: Kit | undefined }>;
  /** A job was tapped. Put it through `chooseJob()`, save, and return the new `tentNow()`. Null if it couldn't be saved: nothing changes. */
  onJob(job: TentJob): Tent | null;
  /** Time's up. If nothing was chosen, the squire sees to it. */
  onRide(): void;
  /** Out of the tent without riding. What was chosen stays chosen. */
  back?: { name: string; go(): void };
}

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const JOBS: Readonly<Record<TentJob, { label(t: Tent): string; note(t: Tent): string }>> = {
  mend: { label: () => 'Mend the shield', note: () => 'Good as new, if you like nails' },
  rest: { label: () => 'Rest the horse', note: () => 'Fresh again, and one scrape on a spur breaks the lance' },
  calm: { label: (t) => `Calm ${t.knight.name}`, note: (t) => `Being out-called bothers ${t.knight.name} less, once` },
  swap: { label: ({ bag }) => (bag ? `Swap to the ${lower(pieceName(bag.slot, bag.piece))}` : 'Swap the spare'), note: ({ bag }) => (bag ? textOf({ slot: bag.slot, kind: bag.piece.kind, step: bag.piece.step, ...(isFind(bag.piece.find) ? { find: bag.piece.find } : {}) }).about : '') },
  spy: { label: (t) => `Send ${spyFor(t.knight)} to spy`, note: (t) => `Find out ${t.rival.name}'s first move before you make yours` },
};

export const shieldWords = ({ cracks }: Wear): string => (cracks <= 0 ? 'Shield in one piece' : cracks === 1 ? 'Shield is cracked' : cracks === 2 ? 'Shield has two cracks' : 'Shield is mostly cracks');
export const horseWords = ({ spurs }: Wear, tired = false): string => (spurs <= 0 ? (tired ? 'Horse came out tired' : 'Horse is fresh') : spurs < 2 ? 'Horse is puffed' : spurs < 3 ? 'Horse is tired' : 'Horse would like a word');
/** The jobs there is no call for, in a line, so nobody wonders where they went. `why` is what `pointless()` says. */
const SKIPPED: Readonly<Record<TentJob, (t: Tent) => string>> = { mend: ({ noSmith }) => (noSmith ? 'No mending' : 'Nothing to mend'), rest: () => 'No need to rest the horse', calm: () => 'No need for calm', swap: () => 'No spare', spy: () => 'No spying' };
/** What happens next, once a job is chosen. */
export const chosenWords = (job: TentJob, { knight, rival }: Pick<Tent, 'knight' | 'rival'>): string => { const spy = spyFor(knight); return job === 'spy' ? `${spy.charAt(0).toUpperCase()}${spy.slice(1)} will tell you what ${rival.name} is up to as the joust starts` : 'That is all there is time for'; };
/** What the squire will do if you don't choose. */
export const squireWords = (job: TentJob | null): string => (job === 'mend' ? 'The squire will mend the shield' : job === 'rest' ? 'The squire will rest the horse' : 'The squire will have a sit down');

const css = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
const CRACKS = ['M25 3 20 16 27 24 21 36', 'M4 20 14 23 17 31 26 33', 'M40 17 31 21 33 30 24 41'];
/** Their shield, in their colours, with a line on it for each crack up to three. */
function shield(house: HouseId, cracks: number): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), { cloth, trim } = HOUSES[house];
  svg.setAttribute('viewBox', '0 0 44 54'); svg.setAttribute('aria-hidden', 'true');
  const path = (d: string, attrs: Record<string, string>): void => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v); svg.append(p); };
  path('M3 3H41V29Q38 44 22 51 6 44 3 29Z', { fill: css(cloth), stroke: css(trim), 'stroke-width': '4', 'stroke-linejoin': 'round' });
  for (const d of CRACKS.slice(0, Math.ceil(cracks))) { path(d, { fill: 'none', stroke: '#f5ecd7', 'stroke-width': '4' }); path(d, { fill: 'none', stroke: '#141a2c', 'stroke-width': '2' }); }
  return svg;
}

function rider(whose: string, who: Tent['knight'], wear: Wear, kit: Kit | undefined, more: string | null): HTMLElement {
  const line = (bad: boolean, words: string): HTMLElement => el('li', {}, toned(bad ? 'bad' : 'good', words));
  return el('section', { class: 'kn-card kn-tent-rider' }, shield(who.house, wear.cracks), el('div', {},
    el('h2', {}, el('span', { text: who.name }), el('small', { class: 'kn-tent-whose', text: whose })), el('ul', {}, line(wear.cracks > 0, shieldWords(wear)), line(wear.spurs > 0 || kit?.horse?.tired === true, horseWords(wear, kit?.horse?.tired))), ...(kit || more ? [el('small', { text: [...(kit ? [`${kitWords(kit)}.`] : []), ...(more ? [`${more}.`] : [])].join(' ') })] : [])));
}

/** The whole screen. Put it on the page and take it away again when `onRide` is called. */
export function tentScreen({ tent, kits, onJob, onRide, back }: TentScreenOpts): HTMLElement {
  ensureHouseStyles();
  const { knight, rival, wear, rivalWear, rivalJob } = tent;
  const on = kits?.() ?? {}, theirs = rivalJob === 'mend' ? 'Being mended now' : rivalJob === 'rest' ? 'Being rested now' : null;
  const all = TENT_JOBS.filter((id) => id !== 'swap' || tent.bag).map((id) => ({ id, why: pointless(id, wear, tent.bag, tent.noSmith, tent.blind) }));
  const jobs = all.filter((j) => j.why === null).map(({ id }): { id: TentJob; b: Button } => ({ id, b: button(JOBS[id].label(tent), () => { const now = onJob(id); if (now) show(now.chosen); }, { note: JOBS[id].note(tent) }) }));
  const skipped = all.flatMap(({ id, why }) => (why === null ? [] : [`${SKIPPED[id](tent)}: ${lower(why)}.`])).join(' ');
  const ride = el('div'), hint = el('span', { class: 'kn-soft', attrs: { 'aria-live': 'polite' } });
  function show(chosen: TentJob | null): void {
    for (const { id, b } of jobs) b.node.setAttribute('aria-pressed', String(id === chosen));
    hint.textContent = chosen ? chosenWords(chosen, tent) : `Or choose nothing. ${squireWords(tent.squire)}`;
  }
  ride.append(button('Ride out', onRide, { kind: 'main' }).node);
  show(tent.chosen);
  return screen({
    ...(back ? { back } : {}), title: `The tent before the ${tent.label.charAt(0).toLowerCase()}${tent.label.slice(1)}`,
    body: [el('style', { text: TENT_CSS }), el('div', { class: 'kn-tent' },
      el('div', { class: 'kn-tent-kit' }, rider('your rider', knight, wear, on.knight, null), rider('the rival', rival, rivalWear, on.rival, theirs)),
      el('section', { class: 'kn-tent-work' }, el('div', { class: 'kn-tent-say' }, el('h2', { text: `${knight.name} has time for one job` }), hint),
        el('div', { class: 'kn-tent-jobs', attrs: { role: 'group', 'aria-label': `Choose one job for ${knight.name}` } }, ...jobs.map((j) => j.b.node)),
        ...(skipped ? [el('small', { text: skipped })] : [])))],
    right: [ride],
  });
}
