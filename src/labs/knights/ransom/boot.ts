// #ransomlab — one recorded melee, two seats at supper. Nothing is read from a house or written to one.
import { HOUSES, KNIGHTS, PORTRAITS } from '../../../art/knights';
import { musterCall, type Melee, type Side } from '../../../knights/melee';
import { openMelee, type MeleeScreen } from '../../../knights/melee/screen';
import { other } from '../../../match/joust';
import { button, h, picture, reloadOnHop } from '../controls';
import { RANSOM_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { table } from './picture';
import { afterMelee, allowed, choices, dateFor, deadline, decide, type Stay } from './ransom';
import { lineUp, record } from './record';
import { fromHash, hashFor, type Trial } from './state';
import { RANSOM_CSS } from './style';
import { CASES, COLOURS, FOUR, RANSOM as T, SIDES } from './tuning';
import { accounts, beatLine, by, captain, cases, house, missed, nameOf, news, noGuest, offer, result, risk, watch, week, where } from './words';

const p = (text: string, cls = ''): HTMLParagraphElement => h('p', { text, class: cls });
const title = (text: string): HTMLElement => h('h2', { text });
const gold = { class: 'rd-gold' };
const cloth = (side: Side): string => `--cloth:#${HOUSES[COLOURS[side]].cloth.toString(16).padStart(6, '0')}`;

function four(trial: Trial): HTMLElement {
  return h('div', { class: 'rd-sides' }, ...SIDES.map((side) => {
    const names = FOUR[side].map((id) => h('figure', {}, picture(PORTRAITS[id]), h('figcaption', { text: nameOf(id) })));
    return h('section', { class: 'rd-team', attrs: { style: cloth(side) } },
      title(`${house(side)}${side === trial.side ? ' · You' : ''}`), h('div', { class: 'rd-faces' }, ...names), p(captain(side, trial.test)));
  }));
}

/** The ledger quotes the actual beat record, including who fell and who got up again. */
function ledger(m: Melee): HTMLElement {
  const lines = m.beats.map((b) => h('li', {}, h('b', { text: `Beat ${b.number} · ${b.headline}` }), p(beatLine(b))));
  return h('section', { class: 'rd-ledger', attrs: { tabindex: '0' } }, title(result(m)), p(m.verdict!.text), h('ol', {}, ...lines));
}

export interface RansomLab { root: HTMLElement; stop(): void }
export function bootRansomLab(): RansomLab {
  document.title = 'Ransom Day · Lab';
  const style = h('style', { text: KNIGHTS_LAB_CSS + RANSOM_CSS });
  const head = h('header'), stage = h('div', { class: 'rd-stage', attrs: { tabindex: '-1', 'aria-live': 'polite' } });
  const root = h('main', { class: 'kl rd' }, head, stage);
  let trial = fromHash(location.hash), bout: Melee | null = null, stay: Stay | null = null;
  let openBook = false, arena: MeleeScreen | null = null;
  document.head.append(style); document.body.append(root);

  const address = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(trial));
  function reset(next: Trial, melee: Melee | null = null): void {
    trial = next; bout = melee; stay = bout && afterMelee(bout, trial.side, trial.test); openBook = false;
    address(); show();
  }
  function leave(): void { arena?.close(); arena = null; root.hidden = false; }
  function fight(): void {
    root.hidden = true;
    arena = openMelee(document.body, {
      muster: lineUp(trial.seed, trial.side), figures: KNIGHTS, speed: 2, occasion: 'Ransom Day',
      tools: { start: [button('Back', leave)] }, onCall: (call, m) => musterCall(m, call),
      endings: [{ label: 'To the hall', act: (m) => { leave(); reset(trial, m.melee); } }],
    });
  }

  function entry(): HTMLElement {
    const day = dateFor(trial.test), due = by(day, deadline(day, trial.test).until);
    const scenario = h('select', { attrs: { 'aria-label': 'Situation' } },
      ...CASES.map((c) => h('option', { text: cases[c], attrs: { value: c } })));
    scenario.value = trial.test;
    scenario.onchange = () => reset({ ...trial, test: CASES.find((c) => c === scenario.value)! });
    const seed = h('input', { attrs: { type: 'text', inputmode: 'numeric', maxlength: '8', value: String(trial.seed), 'aria-label': 'Seed' } });
    seed.onchange = () => {
      trial = { ...trial, seed: fromHash(`?seed=${seed.value}`).seed };
      seed.value = String(trial.seed); address();
    };
    const fields = h('div', { class: 'rd-fields' }, scenario, h('label', {}, 'Seed ', seed));
    const text = h('article', { class: 'rd-paper' }, title('A chair for their captain'), p(risk),
      p(`${T.supper} crowns a week for supper. Home by ${due}. No lasting harm.`));
    const actions = h('div', { class: 'rd-actions' },
      button('Lead my four', fight), button('Quick melee', () => reset(trial, record(lineUp(trial.seed))), gold));
    return h('section', { class: 'rd-options' }, fields, text, actions);
  }
  function hall(g: Stay): HTMLElement[] {
    const home = g.receipt, keep = g.keeper === g.you, now = g.now;
    const scene = h('section', { class: 'rd-scene' }, table(g), title(`${nameOf(g.captain)}, ${g.age}`),
      p(where(g)), p(watch(g), 'rd-soft'), p(home ? missed(g) : `Home by ${by(now, g.until)} · ${T.supper} per supper`, 'rd-due'));
    const subject = g.thanks ? keep ? `A letter from ${house(g.home)}` : `Your letter to ${house(g.keeper)}` : home ? 'The reckoning' :
      g.reply ? g.reply.kind === 'counter' ? 'A counteroffer' : 'Refused' : keep ? 'Your guest' : 'Bring them home';
    const message = h('article', { class: 'rd-paper' }, title(subject), p(news(g)));
    if (home) message.append(p(accounts(g), 'rd-sum'));
    const purse = h('div', { class: 'rd-money' }, ...[g.you, other(g.you)].map((s) =>
      p(`${s === g.you ? 'You' : house(s)} · ${g.purses[s].crowns} crowns`, s === g.you ? 'rd-due' : '')));
    const actions = h('div', { class: 'rd-actions' });
    for (const action of choices(g)) {
      const btn = button(offer(g, action), () => {
        if (stay !== g) return;
        stay = decide(g, action); show();
      }, { class: action === 'wait' ? 'rd-wait' : action === 'ask' || action === 'pay' || action === 'agree' || action === 'next' ? 'rd-gold' : '',
        attrs: { 'data-choice': action } });
      btn.disabled = !allowed(g, action); actions.append(btn);
    }
    if (home) actions.append(button('Try their side', changeSide));
    return [scene, h('section', { class: 'rd-options' }, purse, message, actions)];
  }
  function changeSide(): void { reset({ ...trial, side: other(trial.side) }, bout); }
  function show(focus = true): void {
    head.replaceChildren(h('div', {}, h('h1', { text: 'Ransom Day' }), p('Lab · no saves or prizes')),
      h('div', { class: 'rd-when' }, h('b', { text: week(stay?.now ?? dateFor(trial.test)) }),
        p(bout ? result(bout) : `You · ${house(trial.side)}`)));
    if (bout) {
      head.append(button(openBook ? 'Back to hall' : 'The bout', () => { openBook = !openBook; show(); }),
        button('Start over', () => reset(trial)));
    } else head.append(button('Switch houses', changeSide));
    if (openBook && bout) stage.replaceChildren(ledger(bout));
    else if (stay) stage.replaceChildren(...hall(stay));
    else if (bout) stage.replaceChildren(four(trial), h('section', { class: 'rd-options' },
      h('article', { class: 'rd-paper' }, title('Everybody goes home'), p(noGuest(bout, trial.test)), p('No lasting harm. No ransom.')),
      button('Try the next seed', () => reset({ ...trial, seed: trial.seed % 99_999_999 + 1 }), gold)));
    else stage.replaceChildren(four(trial), entry());
    stage.scrollTop = 0;
    if (focus) stage.focus({ preventScroll: true });
  }
  const stopHop = reloadOnHop(RANSOM_LAB_HASH);
  function moved(): void { if (location.hash.split('?')[0] === RANSOM_LAB_HASH) { leave(); reset(fromHash(location.hash)); } }
  window.addEventListener('hashchange', moved); show(false);
  return { root, stop() { stopHop(); window.removeEventListener('hashchange', moved); leave(); root.remove(); style.remove(); } };
}
