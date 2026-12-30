// src/knights/ui/screens/claims.ts — claims on land: theirs on yours, with what you can do about it, and yours on theirs, once a season.
// The rules are src/knights/game/claims.ts. Either joust goes through the ordinary entry page and comes back here. `about` is a rival
// house's id, to open with it picked.
import type { HouseId } from '../../../art/knights';
import { isHouseId } from '../../../art/knights/palette';
import { el } from '../../../ui/dom';
import { CLAIM_WORDS as W, CLAIMS } from '../../claims';
import { FAMILY_WORDS } from '../../families';
import { againstYou, canEnter, claimable, claimOn, defence, giveUp, howItEnded, payOff, theirClaim, waryNow, type Chance, type Desk, type Game, type OpenScreen } from '../../game';
import { turnOf } from '../../house';
import { crowns, dressed } from '../faces';
import { mark } from '../marks';
import { button, screen, toned } from '../parts';
import { houseNamed } from '../houseNames';

export const CLAIMS_CSS = `
.kh .kh-claims { display: grid; gap: 14px; }
.kh .kh-claims > section { display: grid; gap: 10px; }
.kh .kh-claims .kh-picks { grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); }
`;

export function open(desk: Desk<Game>, about = ''): OpenScreen {
  const status = el('span'), page = el('div', { class: 'kh-claims' }), node = el('div', { class: 'kh-fill' });
  let chosen: HouseId | null = isHouseId(about) ? about : null;
  const act = (done: ReturnType<typeof payOff>): void => { if (done.ok) { desk.set(done.game); desk.saveNow(); } else desk.say(done.message); };

  /** What they have claimed, or how it ended. */
  function theirs(game: Game): HTMLElement[] {
    const { theirs: last } = game.claims, a = againstYou(game), over = last && howItEnded(game, last);
    if (!a) return over ? [el('section', { class: 'kn-card' }, el('h2', { text: W.against }), toned(last.ended === 'kept' || last.ended === 'lapsed' ? 'good' : last.ended === 'paid' ? 'mixed' : 'bad', over))] : [];
    const weeks = a.rides - turnOf(game.house), name = houseNamed(a.house), plot = FAMILY_WORDS.on(a.plot);
    const pay = button(W.court.pay, () => act(payOff(desk.game())), { note: `${CLAIMS.payOff} crowns. ${W.court.payMore}.` }), give = button(W.court.give, () => act(giveUp(desk.game())), { note: `${W.court.giveMore(plot)}.`, kind: 'careful' });
    if (game.house.crowns < CLAIMS.payOff) pay.block(`${CLAIMS.payOff} crowns, and you have ${game.house.crowns}`);
    return [dressed(el('section', { class: 'kn-card kh-flag' }, el('h2', { text: W.against }), el('p', { text: theirClaim(game, a) }), toned('bad', weeks > 0 ? W.waits(weeks) : W.last(plot, name)), el('div', { class: 'kh-row' }, pay.node, give.node)), a.house)];
  }

  function row(c: Chance): HTMLElement {
    const on = chosen === c.house && !c.shut, gets = c.plot && !c.shut ? [W.gets(FAMILY_WORDS.on(c.plot)), ...(c.brings ? [W.brings(c.brings)] : [])].join(' ') : '';
    return dressed(el('button', { class: 'kn-btn kn-plain kh-pick kh-flag', attrs: { type: 'button', 'aria-pressed': String(on), ...(c.shut ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!c.shut) { chosen = c.house; draw(); node.querySelector<HTMLElement>('.kh-pick[aria-pressed="true"]')?.focus({ preventScroll: true }); } } },
      el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(c.shut ? 'locked' : 'chosen'), c.name), el('small', { text: `${W.holds(c.plots)}. ${c.says}${c.shut ? '.' : ''}` }), ...(gets ? [el('small', { class: 'kh-odds', text: gets })] : []))), c.house);
  }

  function yours(game: Game): HTMLElement {
    const { mine } = game.claims, { season } = game.house, done = mine?.season === season ? mine : null, said = done && (done.won ? W.mine.won(houseNamed(done.house), FAMILY_WORDS.on(done.plot)) : W.mine.lost(houseNamed(done.house)));
    const all = [...claimable(game)].sort((a, b) => Number(a.shut) - Number(b.shut)), open_ = game.house.week === CLAIMS.week && !done;
    return el('section', { class: 'kn-card' }, el('h2', { text: W.yours }), el('p', { text: W.yoursPitch(CLAIMS.cost) }), el('p', { class: 'kn-soft', text: W.after }), ...(done && said ? [toned(done.won ? 'good' : 'bad', said)] : []),
      ...(open_ ? [el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': W.yours } }, ...all.map(row))] : done ? [] : [el('p', { text: `${W.no.week}.` })]));
  }

  function draw(): void {
    const game = desk.game(), wary = waryNow(game), scroll = node.querySelector('.kn-body')?.scrollTop ?? 0, due = defence(game), offer = due ?? (chosen ? claimOn(game, chosen) : null), can = game.house.week === CLAIMS.week && game.claims.mine?.season !== game.house.season;
    status.replaceChildren(crowns(game.house.crowns));
    const go = button(due ? W.send : W.choose, () => { if (offer) desk.go('entry', offer.id); }, { kind: 'main' });
    if (!offer) go.block(W.pick); else if (!canEnter(game, offer)) go.block(!due && game.house.crowns < CLAIMS.cost ? `${CLAIMS.cost} crowns, and you have ${game.house.crowns}` : 'Nobody is fit to ride');
    page.replaceChildren(...theirs(game), yours(game), el('section', { class: 'kn-card' }, el('h2', { text: W.wary }), wary ? toned('bad', W.waryOf(wary.plots, wary.harder, wary.until)) : el('p', { text: W.calm })));
    node.replaceChildren(screen({ title: W.title, status: [status], body: [el('style', { text: CLAIMS_CSS }), page], left: [button('Your land', () => desk.go('land')).node], right: due || can ? [go.node] : [] }));
    node.querySelector('.kn-body')!.scrollTop = scroll;
  }
  draw();
  return { node, changed: draw };
}
