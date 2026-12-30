// src/knights/ui/screens/uprising.ts — your own people, at your own gate. Before the day it says when they are coming and what would stop
// them; on the day, what each answer does; and afterwards, how it went. The rules are src/knights/game/uprising.ts.
import { GATE_ALT, gateFilm, LOOP, type GateMood } from '../../../art/knights/trouble';
import { el } from '../../../ui/dom';
import { asSeen, atStake, atTheGate, couldTalk, faceThem, soreNow, talkChance, unrestNow, uprisingStory, type Desk, type Game, type OpenScreen } from '../../game';
import { atHome, knightIn } from '../../house';
import { statWord } from '../../road';
import { UNREST as T, UNREST_WORDS as W, type ChoiceId } from '../../trouble';
import { crowns, face } from '../faces';
import { mark } from '../marks';
import { button, screen, toned } from '../parts';
import { showFilm, type Shown } from '../showPostcard';
import { grown, TROUBLE_CSS, unrestCard } from '../trouble';
import { percent } from '../words';

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let shown: Shown | null = null, drawn = '', picture: HTMLElement | null = null, chosen: ChoiceId | null = null, who: string | undefined;

  function film(game: Game, mood: GateMood): HTMLElement {
    if (mood === drawn && picture) return picture;
    shown?.stop(); drawn = mood;
    const out = game.trouble.uprising?.done?.who, home = atHome(game.house).sort((a, b) => Number(b.id === out) - Number(a.id === out)), sore = soreNow(game), rest = game.families.here.map((s) => s.id).filter((id) => id !== 'hobb' && !sore.includes(id));
    shown = showFilm(gateFilm(mood, { who: home.slice(0, 3).map((k) => asSeen(game, k)), people: grown(game, [...sore, ...rest]), house: game.house.colours }), GATE_ALT[mood], LOOP, true);
    return picture = shown.canvas;
  }

  function choosing(game: Game): void {
    const { purse, sacks } = atStake(game), home = couldTalk(game), pick = (id: ChoiceId): void => { chosen = id; if (id !== 'talk') who = undefined; else if (home.length === 1) who = home[0]; show(); };
    const way = (id: ChoiceId, why: string | null, good: string, bad?: string): HTMLElement => el('button', { class: 'kn-btn kn-plain kh-road-way', attrs: { type: 'button', 'aria-pressed': String(chosen === id), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!why) pick(id); } },
      el('span', { class: 'kn-label' }, mark(why ? 'locked' : 'chosen'), W[id].label), ...(why ? [el('small', { text: `${why}.` })] : []), ...(good ? [el('small', { text: good })] : []), ...(bad ? [el('small', {}, toned('bad', bad))] : []));
    const goes = el('div', { class: 'kh-road-pick' }, el('h2', { text: W.who }), el('p', { class: 'kn-soft', text: W.whoFor }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': W.who } }, ...home.map((id) => {
      const k = knightIn(game.house, id)!;
      return el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(who === id) }, onClick: () => { who = id; show(); } }, face(asSeen(game, k), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark('chosen'), k.name), el('small', { text: `${statWord('piety')} ${k.stats.piety}` }), el('small', { class: 'kh-odds', text: W.chance(percent(talkChance(game, id))) })));
    })));
    const go = button(chosen ? W[chosen].label : W.doIt, () => { const done = faceThem(desk.game(), chosen!, who); if (!done.ok) { desk.say(done.message); return; } desk.set(done.game); desk.saveNow(); chosen = null; show(); }, { kind: 'main' });
    go.block(!chosen ? W.no.picks : chosen === 'talk' && !who ? W.no.who : null);
    put(game, [film(game, 'now'), el('p', { text: W.pitch(soreNow(game).length) })], [el('h2', { text: W.choose }), way('giveIn', null, W.giveIn.does(purse, -T.giveIn.renown)), way('talk', home.length ? null : W.nobodyHome, `If they listen: ${W.talk.good(T.talk.good.renown)}`, `If not: ${W.talk.bad(sacks, -T.talk.bad.renown)}`), ...(chosen === 'talk' ? [goes] : []), way('shut', null, '', W.shut.does(T.shut.strike, -T.shut.renown))], [go.node]);
  }

  function put(game: Game, left: Node[], right: Node[], main: Node[]): void {
    const scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    node.replaceChildren(screen({ title: W.gate, status: [crowns(game.house.crowns)], body: [el('style', { text: TROUBLE_CSS }), el('div', { class: 'kh-road' }, el('div', { class: 'kh-road-view' }, ...left), el('div', { class: 'kh-road-ways' }, ...right))], right: main }));
    node.querySelector('.kn-body')!.scrollTop = scroll;
  }
  function show(): void {
    const game = desk.game(), up = game.trouble.uprising, home = button('Home', () => desk.home(), { kind: 'main' }).node, { marches } = unrestNow(game);
    if (atTheGate(game)) { choosing(game); return; }
    if (up?.done) {
      const { how, good, crowns: paid, renown, sacks } = up.done, did = [...(paid ? [`\u2212${-paid} crowns.`] : []), `${renown > 0 ? '+' : '\u2212'}${Math.abs(renown)} renown.`, ...(sacks ? [`\u2212${-sacks} sacks of grain.`] : [])].join(' ');
      put(game, [film(game, good ? 'good' : how === 'shut' ? 'shut' : 'bad')], [el('div', { class: 'kn-card kn-paper kh-road-end' }, el('p', { text: uprisingStory(game, up)! }), el('b', { text: did })), ...unrestCard(desk)], [home]);
      return;
    }
    put(game, [], [...(marches === null ? [el('p', { text: W.no.none })] : []), ...unrestCard(desk)], [button('Your land', () => desk.go('land'), { kind: 'main' }).node]);
  }
  show();
  desk.tell('uprising');
  return { node, changed: () => { if (!atTheGate(desk.game())) show(); }, close: () => shown?.stop() };
}
