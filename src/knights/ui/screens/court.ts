// src/knights/ui/screens/court.ts — the morning court: whoever has come to see you, one at a time. It opens from the paper
// with this morning's people, and from the village's notice with everybody still waiting.
import type { HouseId } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { answerAtCourt, asSeen, atCourt, cantSay, personAt, villagerAt, lastExile, priceOf, sceneAt, seenToday, waitingAtCourt, type Desk, type Game, type OpenScreen, type Visit } from '../../game';
import { COURT_WORDS } from '../../court';
import { FORMER_WORDS } from '../../rivals';
import { houseNamed } from '../houseNames';
import { FAMILIES } from '../../families';
import { turnOf } from '../../house';
import { COURT_CSS } from '../courtStyle';
import { face } from '../faces';
import { button, screen } from '../parts';
import { lordLook } from '../lordFaces';
import { familyLook, VILLAGER_LOOKS } from '../villagers';

const FACE = 128;
/** Somebody's portrait, name and what they do. */
function who(game: Game, v: Visit): HTMLElement {
  const p = personAt(game, v), colours: HouseId = game.house.colours;
  const [figure, name, role] = 'knight' in p ? [asSeen(game, p.knight), p.knight.name, p.knight.order] as const : 'rider' in p ? [asSeen(game, p.rider), p.rider.name, FORMER_WORDS.back.role(p.rider.order, houseNamed(p.rider.house))] as const : 'child' in p ? [p.child, p.child.name, `Aged ${p.child.age}, from the village`] as const : 'family' in p ? [familyLook(p.family), FAMILIES[p.family].head, FAMILIES[p.family].role] as const : [p.villager === 'exile' ? lordLook(lastExile(game)!.who) : VILLAGER_LOOKS[p.villager], villagerAt(game, p.villager).name, villagerAt(game, p.villager).role] as const;
  return el('div', { class: 'kn-ct-who' }, face(figure, 'rider' in p ? p.rider.house : colours, FACE), el('h2', { text: name }), el('small', { text: role }));
}

export function open(desk: Desk<Game>): OpenScreen {
  const morning = atCourt(desk.game()), queue: Visit[] = morning.length ? morning : seenToday(desk.game()), holder = el('div', { class: 'kh-fill' });
  /** As it was when they came in: an answer can send them away, and their face stays until you have read how it went. */
  let at = 0, seen = desk.game();

  const show = (v: Visit | null, talk: HTMLElement[], left: HTMLElement[], right: HTMLElement[]): void => {
    const page = el('div', { class: 'kn-ct-talk', attrs: { tabindex: '-1' } }, ...talk);
    holder.replaceChildren(screen({
      title: 'Morning court', status: queue.length > 1 && v ? [el('span', { text: `${at + 1} of ${queue.length}` })] : [],
      body: [el('style', { text: COURT_CSS }), v ? el('div', { class: 'kn-ct' }, who(seen, v), page) : page], left, right,
    }));
    page.focus({ preventScroll: true });
  };
  const next = (): void => { at++; ask(); };
  const last = (): boolean => at >= queue.length - 1;
  const onward = (more: boolean): HTMLElement => (more ? button('Hear them out', ask, { kind: 'main' }) : last() ? button('Back to work', () => desk.home(), { kind: 'main' }) : button('Next', next, { kind: 'main' })).node;

  function ask(): void {
    const game = desk.game(), v = queue[at];
    if (!v) { if (at) desk.home(); else show(null, [el('p', { text: 'Nobody is waiting to see you. Enjoy it. It won\u2019t last.' })], [], [button('Back to work', () => desk.home(), { kind: 'main' }).node]); return; }
    // Answering somebody else first can't send anybody home, but it can be out of date if the house has changed.
    if (!waits(game, v)) { next(); return; }
    const { says, answers, never } = sceneAt(game, v);
    seen = game;
    show(v, [
      el('article', { class: 'kn-card kn-paper' }, el('p', { text: `\u201c${says}\u201d` })),
      el('div', { class: `kn-ct-answers${answers.length > 3 ? ' is-many' : ''}`, attrs: { role: 'group', 'aria-label': 'Your answer' } }, ...answers.map((a, i) => {
        const { does, remembers } = priceOf(game, a), b = button(a.say, () => answer(v, i), { note: [...does, ...(remembers ? [remembers] : [])].join('. ') || 'Costs nothing' });
        b.block(cantSay(game, a, v.who));
        return b.node;
      })),
    ], [button('Not now', () => { if (last()) desk.home(); else next(); }, { note: v.until > turnOf(game.house) ? COURT_WORDS.waits.next : COURT_WORDS.waits.now }).node], [el('p', { class: 'kn-soft kn-ct-never', text: `Never answer, and ${lower(never.warning)}` })]);
  }
  function answer(v: Visit, choice: number): void {
    const before = desk.game(), a = sceneAt(before, v).answers[choice]!, done = answerAtCourt(before, v, choice);
    if (!done.ok) { desk.say(done.message); ask(); return; }
    desk.set(done.game);
    // Nobody hears how it went until it can't be taken back.
    if (!desk.saveNow()) { desk.set(before); ask(); return; }
    // What might have happened is no use once it has.
    const { does, remembers } = a.back || a.deal?.what === 'tempt' ? { does: [], remembers: null } : priceOf(before, a);
    show(v, [
      el('article', { class: 'kn-card kn-paper kn-ct-after' }, el('p', { class: 'kn-soft', text: `You said: \u201c${a.say}\u201d` }), el('p', { text: done.then })),
      ...(does.length || remembers ? [el('p', { class: 'kn-soft', text: `${[...does, ...(remembers ? [remembers] : [])].join('. ')}.` })] : []),
    ], [], [onward(!!a.back && waits(done.game, v))]);
  }
  ask();
  return { node: holder };
}
/** Whether they are still there. */
const waits = (game: Game, v: Visit): boolean => waitingAtCourt(game).some((o) => o.matter === v.matter && o.who === v.who && o.since === v.since);
/** To carry on a sentence, unless it starts with somebody's name. */
const lower = (text: string): string => text.replace(/^(The|Everybody) /, (w) => w.toLowerCase());
