// src/knights/ui/screens/raid.ts — raiders: who is coming, who would be there to meet them, what each way of dealing with it does, and
// then how it went and what is left to put right. The rules are src/knights/game/raids.ts.
import { LOOP, RAID_ALT, raidFilm, type RaidMood } from '../../../art/knights/trouble';
import { el } from '../../../ui/dom';
import { FAMILIES, FAMILY_WORDS } from '../../families';
import { familyOn, hireWatch, lootAt, raidPrice, payRaiders, planFor, raidComing, rebuildPlot, ruinOn, toRebuild, watchCosts, whyNotRebuild, type Desk, type Game, type OpenScreen } from '../../game';
import { turnOf } from '../../house';
import type { PlotId } from '../../land';
import { LOOT, RAID_WORDS as W, RAIDS, type Raid, type RaidPlan } from '../../trouble';
import { crowns } from '../faces';
import { mark } from '../marks';
import { button, screen, toned } from '../parts';
import { showFilm, type Shown } from '../showPostcard';
import { ifHid, ifLost, ifWon, inPicture, raidTold, sidesList, TROUBLE_CSS } from '../trouble';

type Pick = RaidPlan | 'pay';

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let shown: Shown | null = null, drawn = '', picture: HTMLElement | null = null, paying = false;

  /** The picture only starts again when it is a different one. */
  function film(game: Game, raid: Raid, mood: RaidMood): HTMLElement {
    const loot = raid.done?.loot ?? lootAt(game, raid.plot, raid.turn), key = `${loot}/${mood}/${raid.turn}`;
    if (key === drawn && picture) return picture;
    shown?.stop(); drawn = key;
    const { who, people } = inPicture(game, raid);
    shown = showFilm(raidFilm(loot, mood, { who, people, house: game.house.colours }), RAID_ALT[mood], LOOP, true);
    return picture = shown.canvas;
  }
  const take = (done: { ok: true; game: Game } | { ok: false; message: string }): void => { if (done.ok) { desk.set(done.game); desk.saveNow(); show(); } else desk.say(done.message); };

  function coming(game: Game, raid: Raid): void {
    const soon = raid.turn > turnOf(game.house), family = familyOn(game, raid.plot), loot = lootAt(game, raid.plot, raid.turn), cost = raidPrice(game), poor = game.house.crowns < cost, chosen: Pick = paying ? 'pay' : raid.plan;
    const way = (id: Pick, label: string, why: string | null, ...lines: Node[]): HTMLElement => el('button', { class: 'kn-btn kn-plain kh-road-way', attrs: { type: 'button', 'aria-pressed': String(chosen === id), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (why) return; paying = id === 'pay'; if (id === 'pay') show(); else take(planFor(desk.game(), id)); } },
      el('span', { class: 'kn-label' }, mark(why ? 'locked' : 'chosen'), label), ...(why ? [el('small', { text: `${why}.` })] : []), ...lines);
    const line = (text: string): HTMLElement => el('small', { text }), bad = (text: string): HTMLElement => el('small', {}, toned('bad', text));
    const watch = button(raid.watch ? W.hired : W.hire(watchCosts(game)), () => take(hireWatch(desk.game())), { note: W.hireNote(RAIDS.watch) });
    watch.block(raid.watch ? W.hired : game.house.crowns < watchCosts(game) ? W.poor(watchCosts(game), game.house.crowns) : null);
    const main = paying ? button(`${W.pay.label}, ${cost} crowns`, () => { paying = false; take(payRaiders(desk.game())); }, { kind: 'main' }) : button('Good', () => desk.home(), { kind: 'main' });
    put(game, W.title, [film(game, raid, raid.plan === 'hide' && !paying ? 'hid' : 'now'),
      el('p', { text: W.pitch(FAMILY_WORDS.on(raid.plot), soon) }), el('p', {}, ...(family ? [`${(FAMILIES[family].one ? W.livesOne : W.lives)(FAMILY_WORDS.up(FAMILIES[family].name))} `] : []), LOOT[loot].after), el('p', { class: 'kn-soft', text: W.strangers })],
    [el('h2', { text: W.choose }), way('stand', W.stand.label, null, line(ifWon()), bad(ifLost(loot))), way('hide', W.hide.label, null, line(ifHid())), way('pay', W.pay.label, poor ? W.poor(cost, game.house.crowns) : null, line(W.pays(cost))),
      ...(raid.plan === 'stand' && !paying ? [el('section', { class: 'kn-card' }, el('h2', { text: W.everybody }), sidesList(game, raid), el('p', { class: 'kn-soft', text: W.live }), el('div', { class: 'kh-row' }, watch.node))] : [])], [main.node]);
  }

  function over(game: Game, raid: Raid): void {
    const done = raid.done!, mood: RaidMood = done.how === 'hide' ? 'hid' : done.how === 'pay' ? 'now' : done.good ? 'good' : 'bad', did = [...(done.crowns ? [`${done.crowns > 0 ? '+' : '\u2212'}${Math.abs(done.crowns)} crowns.`] : []), ...(done.renown ? [`${done.renown > 0 ? '+' : '\u2212'}${Math.abs(done.renown)} renown.`] : [])].join(' ');
    put(game, W.over, [film(game, raid, mood)], [el('div', { class: 'kn-card kn-paper kh-road-end' }, ...raidTold(game, raid), ...(did ? [el('b', { text: did })] : [])), ...ruins(game)], [button('Home', () => desk.home(), { kind: 'main' }).node]);
  }
  /** Whatever still wants putting right. */
  const ruins = (game: Game): HTMLElement[] => toRebuild(game).map((plot: PlotId) => {
    const { loot } = ruinOn(game, plot)!, family = familyOn(game, plot), b = button(W.mend(RAIDS.mends), () => { const done = rebuildPlot(desk.game(), plot); take(done); if (done.ok) desk.say(W.mended(FAMILY_WORDS.on(plot))); }, { note: W.mendNote });
    b.block(whyNotRebuild(game, plot));
    return el('section', { class: 'kn-card kh-road-end' }, el('h2', { text: FAMILY_WORDS.up(FAMILY_WORDS.on(plot)) }), el('p', { text: `${family ? `${(FAMILIES[family].one ? W.livesOne : W.lives)(FAMILY_WORDS.up(FAMILIES[family].name))} ` : ''}${W.ruined(LOOT[loot].map)}` }), ...(loot === 'crop' ? [el('p', { class: 'kn-soft', text: W.noCrop })] : []), el('div', { class: 'kh-row' }, b.node));
  });

  function put(game: Game, title: string, left: Node[], right: Node[], main: Node[]): void {
    const scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    node.replaceChildren(screen({ title, status: [crowns(game.house.crowns)], body: [el('style', { text: TROUBLE_CSS }), el('div', { class: 'kh-road' }, el('div', { class: 'kh-road-view' }, ...left), el('div', { class: 'kh-road-ways' }, ...right))], right: main }));
    node.querySelector('.kn-body')!.scrollTop = scroll;
  }
  function show(): void {
    const game = desk.game(), raid = raidComing(game), { raid: last } = game.trouble;
    if (raid) coming(game, raid);
    else if (last?.done) over(game, last);
    else put(game, W.title, [], [...ruins(game), el('p', { text: W.none })], [button('Home', () => desk.home(), { kind: 'main' }).node]);
  }
  show();
  desk.tell('raid');
  return { node, close: () => shown?.stop() };
}
