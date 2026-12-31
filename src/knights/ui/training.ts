// A page inside Your knights. Preview as many choices as you like. Only the button in the
// corner gives an instruction, and watching it means going back to the real village.
import { STAT_NAMES } from '../../art/knights/roster';
import { el, hintScroll } from '../../ui/dom';
import { asSeen, grudgesNow, type Desk, type Game, type OpenScreen } from '../game';
import { canPrioritise, downTheHole, setPriority, TRAINING_STATS, waitingToTrain, whyNotPriority, type HouseKnight } from '../house';
import { nameOf, YARD_FOR, type TrainingStat } from '../village';
import { face, statIcon } from './faces';
import { yardGain } from './lessons';
import { mark } from './marks';
import { button, screen, toned } from './parts';

const ABOUT: Record<TrainingStat, string> = {
  defense: 'Keep your seat. Trade Speed lessons for Defense.',
  strength: 'Hit harder with a lance. The straw man will oblige.',
  melee: 'Find a gap in a guard with a sword or a lance.',
  archery: 'Loose a straighter arrow. No help in a joust.',
};

export function trainingButton(game: Game, k: HouseKnight, show: () => void): HTMLElement[] {
  if (!canPrioritise(game.house, k) && (!k.priority || downTheHole(game.house, k.id))) return [];
  const stat = k.priority, why = stat && whyNotPriority(game, k, stat);
  const note = stat ? `${STAT_NAMES[stat]} · ${nameOf(YARD_FOR[stat])}` : 'Automatic';
  return [el('div', { class: 'kh-row kh-training' }, button('Training', show, { note }).node,
    ...(why ? [toned('mixed', why)] : []), ...yardGain(game.house, k))];
}

export function training(desk: Desk<Game>, k: HouseKnight, back: () => void): OpenScreen {
  const game = desk.game(), { house } = game, active = k.priority;
  const next = grudgesNow(game).find((g) => g.yours.id === k.id);
  const rivalry = next ? next.grudge.mine && next.grudge.why === 'grass' ? `${next.rival.name} unhorsed ${k.name}. Time for another go?`
    : next.grudge.mine ? `${k.name} wants another go at ${next.rival.name}.` : `${next.rival.name} is looking for ${k.name}.` : null;
  const options = el('div', { class: 'kh-roster kh-yards', attrs: { role: 'group', 'aria-label': 'Training priority' } });
  const preview = el('section', { class: 'kn-card kn-paper kh-notice kh-lesson-preview', attrs: { 'aria-live': 'polite' } });
  const action = el('div');
  function choose(stat: TrainingStat | null, watch: boolean): void {
    const was = desk.game(), set = setPriority(was, k.id, stat);
    if (set !== was) {
      desk.keep(set);
      if (!desk.saveNow()) { desk.keep(was); return; }
    }
    if (watch) desk.home(k.id);
    else { back(); desk.say(stat ? `${k.name} will practise ${STAT_NAMES[stat]}.` : `${k.name} is back on automatic.`); }
  }
  const rows = TRAINING_STATS.map((stat) => {
    const row = el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button' }, onClick: () => pick(stat) },
      el('span', { class: 'kn-label' }, mark('chosen'), statIcon(stat)), el('span', { text: STAT_NAMES[stat] }));
    options.append(row);
    return { stat, row };
  });
  function pick(stat?: TrainingStat): void {
    for (const item of rows) item.row.setAttribute('aria-pressed', String(item.stat === stat));
    const name = stat && STAT_NAMES[stat], why = stat && whyNotPriority(game, k, stat);
    const same = stat === active, waiting = waitingToTrain(game, k, stat);
    preview.replaceChildren(
      ...(stat ? [el('h2', { text: nameOf(YARD_FOR[stat]) }),
        el('b', { text: `${name} ${k.stats[stat]} · limit ${k.ceilings[stat]}` }),
        ...(why ? [toned('mixed', why)] : [el('p', { text: stat === 'defense' && k.stats.speed >= k.ceilings.speed
          ? 'Keep your seat. Speed is at its limit, so work on Defense.' : ABOUT[stat] })]),
        ...(same && k.lesson?.stat === stat ? yardGain(house, k) : [])]
        : [el('h2', { text: 'Automatic training' }), ...(rivalry ? [el('b', { text: rivalry })] : []),
          el('p', { text: `${k.name} picks a yard. Tap a stat to choose the first visit.` })]),
      ...(!why ? [el('p', { class: 'kn-soft', text: waiting || (stat ? 'First lesson each week, if there’s room.' : 'Same lessons. Change any time.') })] : []));
    preview.scrollTop = 0;
    if (!stat) { action.replaceChildren(el('span', { text: 'Choose a stat to preview' })); return; }
    const watch = !waiting;
    const set = button(same ? `Watch ${k.name}` : watch ? 'Set & watch' : 'Set priority',
      () => choose(stat, watch), { kind: 'main' });
    if (why || (same && waiting)) set.block(why ? 'Unavailable' : 'Already set');
    action.replaceChildren(set.node);
  }
  pick(active);
  const node = screen({ title: `${k.name}’s training`, whose: face(asSeen(game, k), house.colours, 44), back: { name: 'Back to your knights', go: back },
    body: [el('div', { class: 'kh-split is-apart kh-practice' }, options, preview)],
    left: [active ? button('Clear priority', () => choose(null, false), { note: 'Back to automatic' }).node : el('span', { class: 'kn-soft', text: 'Automatic' })], right: [action] });
  const unwatchRows = hintScroll(options), unwatchCard = hintScroll(preview);
  return { node, close() { unwatchRows(); unwatchCard(); } };
}
