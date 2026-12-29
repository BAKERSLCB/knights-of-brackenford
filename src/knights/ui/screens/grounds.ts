// src/knights/ui/screens/grounds.ts — your showground: a picture of the field on the left, and everything that could stand on it on the right.
import { livery } from '../../../art/knights/palette';
import { groundsArt, seasonOf } from '../../../art/knights/village';
import { el } from '../../../ui/dom';
import { buildSite, groundsPrice, halfFor, moveField, openGrazing, siteReady, sitesToBuild, whyNotBuild, whyNotMoveSite, type Desk, type Game, type OpenScreen } from '../../game';
import { GROUNDS_WORDS as W, isBuilt, isPlotSite, SITE_TEXT, type SiteId } from '../../grounds';
import { timeOfYear } from '../../house';
import { PLOT_NAMES, type PlotId } from '../../land';
import { toCanvas } from '../../joust/canvas';
import { crowns } from '../faces';
import { button, picker, screen } from '../parts';

export const GROUNDS_CSS = `
.kn .gr { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 14px; align-items: start; }
.kn .gr-side { position: sticky; top: 0; display: grid; gap: 8px; } .kn .gr-side canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; }
.kn .gr-sites { display: grid; gap: 8px; }
.kn .gr-site { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 10px; padding: 8px 12px; text-align: left; }
.kn .gr-site .kn-label { justify-content: flex-start; font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); } .kn .gr-words { display: grid; gap: 3px; justify-items: start; font-weight: 500; font-size: var(--kn-text-body); line-height: 1.35; }
.kn .gr-site[aria-pressed="true"] small { color: inherit; }
.kn .gr-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
@container kn-page (max-width: 640px) { .kn .gr { grid-template-columns: minmax(0, 1fr); } .kn .gr-side { position: static; } .kn .gr-side canvas { max-width: 320px; margin: 0 auto; } }
`;
const STYLE_ID = 'kn-grounds-styles';

export function open(desk: Desk<Game>): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: GROUNDS_CSS, attrs: { id: STYLE_ID } }));
  const purse = el('span'), view = el('div'), about = el('p', { class: 'kn-soft' }), foot = el('div', { class: 'gr-foot' }), rows = el('div', { class: 'gr-sites', attrs: { role: 'group', 'aria-label': W.title } });
  let shown: SiteId | null = null, plot: PlotId | null = null, drawn = '';

  // Built once, so the list never jumps under a finger.
  const cards = sitesToBuild().map((id) => {
    const { name, rule, about: joke } = SITE_TEXT[id], price = el('span'), extra = el('small');
    const node = el('button', { class: 'kn-btn kn-plain gr-site', attrs: { type: 'button' }, onClick: () => { shown = shown === id ? null : id; plot = null; draw(); } },
      el('span', { class: 'gr-words' }, el('span', { class: 'kn-label', text: name }), el('span', { text: rule }), el('small', { text: joke }), extra), price);
    rows.append(node);
    return { id, node, price, extra };
  });

  const does = (done: { ok: true; game: Game } | { ok: false; message: string }, said: string): void => {
    if (!done.ok) { desk.say(done.message); return; }
    desk.set(done.game); desk.say(said); shown = null; plot = null; draw();
  };
  /** What is up, going up or a heap, in a few words. */
  function standing(game: Game, id: SiteId): string {
    const { grounds } = game;
    if (!isBuilt(grounds, id)) return '';
    if (id === 'castle' && grounds.fallen) return W.fallen;
    if (!siteReady(game, id)) return W.going;
    return isPlotSite(id) ? W.on(PLOT_NAMES[grounds.at[id]!]) : isBuilt(grounds, 'field') ? '' : W.stored;
  }
  function draw(): void {
    const game = desk.game(), { grounds, house } = game, up = cards.map((c) => c.id).filter((id) => isBuilt(grounds, id) && !(id === 'castle' && grounds.fallen) && id !== 'track'), key = JSON.stringify([grounds, house.week]);
    purse.replaceChildren(crowns(house.crowns)); about.textContent = isBuilt(grounds, 'field') ? W.land : `${W.intro} ${W.ahead}`;
    if (key !== drawn) { drawn = key; const c = toCanvas(groundsArt(livery(house.colours), isBuilt(grounds, 'field') ? up.map((site) => ({ site, building: !siteReady(game, site) })) : [], seasonOf(timeOfYear(house)))); c.setAttribute('aria-hidden', 'true'); view.replaceChildren(c); }
    for (const { id, node, price, extra } of cards) {
      const mine = isBuilt(grounds, id) && !(id === 'castle' && grounds.fallen), half = halfFor(game, id);
      node.setAttribute('aria-pressed', String(shown === id));
      price.replaceChildren(mine ? W.up : crowns(groundsPrice(game, id)));
      extra.textContent = standing(game, id) || (half && !mine ? (half.has ? W.half : W.halfWith)(half.name) : ''); extra.hidden = !extra.textContent;
    }
    foot.replaceChildren();
    if (shown === null) { foot.append(el('small', { text: W.takes })); return; }
    const id = shown, open = openGrazing(game), mine = isBuilt(grounds, id) && !(id === 'castle' && grounds.fallen);
    if (isPlotSite(id) && open.length && (mine || !whyNotBuild(game, id))) {
      if (!plot || !open.includes(plot)) plot = open[0]!;
      if (open.length > 1) { const pick = picker(SITE_TEXT[id].name, open.map((p) => ({ id: p, label: PLOT_NAMES[p] })), (p) => { plot = p; draw(); }); pick.show(plot); foot.append(pick.node); }
      if (mine) { const to = plot, move = button(W.move(PLOT_NAMES[to]), () => does(moveField(desk.game(), id, to), W.moved(SITE_TEXT[id].name.toLowerCase(), PLOT_NAMES[to]))); move.block(whyNotMoveSite(game, id, to)); foot.append(move.node); return; }
    }
    if (mine) { foot.append(el('small', { text: isPlotSite(id) ? W.on(PLOT_NAMES[grounds.at[id]!]) : standing(game, id) || W.no.built })); return; }
    const at = isPlotSite(id) ? plot ?? undefined : undefined, why = whyNotBuild(game, id, at);
    const add = button(id === 'castle' && grounds.fallen ? W.again : 'Build it', () => does(buildSite(desk.game(), id, at), W.building(SITE_TEXT[id].name)), { kind: 'main', note: `${at ? `${PLOT_NAMES[at]}, ` : ''}${groundsPrice(game, id)} crowns` });
    add.block(why); foot.append(add.node);
  }
  draw();
  const node = screen({ title: W.title, status: [purse], body: [el('div', { class: 'gr' }, el('div', { class: 'gr-side' }, view, about), rows)], left: [button('Host a tourney', () => desk.go('hosting')).node], right: [foot] });
  return { node, changed: draw };
}
