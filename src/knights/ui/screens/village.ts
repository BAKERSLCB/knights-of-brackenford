// src/knights/ui/screens/village.ts — the village: where the game is played from. Building, who is about, what
// is on this week, and Next week. The shell keeps it under every other screen, so it is not in game/screens.ts.
import { BARROW_AT, building, GROUP_NAMES, GROUPS, PLOTS, STAT_IDS, STAT_NAMES, TOWN, type BuildingId } from '../../../art/knights';
import { el, hintScroll } from '../../../ui/dom';
import { DUES, ESTATE_WORDS } from '../../estate';
import { BRINGS_WORDS, FAMILIES, FAMILY_WORDS, isFamilyId, type FamilyId } from '../../families';
import { asSeen, boardNow, fetchNow, goneFrom, soulsOf, familyOn, handOn, hasEarned, homeOf, isLastField, isOpen, isRaw, moodOf, rawUntil, ruinOn, runPays, SCREENS, settle, settlerIn, suits, undone, waitingAtCourt, whoDid, whyNoHelp, type Desk, type Game, type Notice } from '../../game';
import { GROUNDS_WORDS, SITE_TEXT, siteOn } from '../../grounds';
import { CLAIM_WORDS } from '../../claims';
import { SEAT_WORDS } from '../../seat';
import { buildAt, knightIn, moveBuilding, passTime, timeOfYear, sendTo, takeDown, turnOf, villageOf, weekPart, weeksIn } from '../../house';
import { GROUND_WORDS, groundOf, LAND_WORDS, nextPlot, PLOT_NAMES, WHY_WORDS, type PlotId } from '../../land';
import { textOf } from '../../tourney';
import { LOOT, RAID_WORDS } from '../../trouble';
import {
  bonusesAt, bonusesOf, BUILDABLE, checkSpot, costOf, effectWords, friendsOf, gainWords, nameOf, offerOf, openSpots, pitch, placedOf, refundFor, refusalWords, suggestSpot, TRADES, VILLAGE, visitorsOf, type Cell,
} from '../../village';
import type { Ghost } from '../../../labs/knights/villageStage';
import { crowns, face, statIcon } from '../faces';
import { whatTheyDo, whatTheyTeach } from '../brings';
import { Daily, groundsIn, homesIn, OLD } from '../daily';
import { homecomings } from '../homecoming';
import { moodOfThem, type Asked } from '../moods';
import { hammered } from '../chimes';
import { button, iconButton, picker, thumbs, toned } from '../parts';
import { lodgersAbout } from '../haunts';
import { townPicture } from '../town';
import { watchLesson } from '../watchLesson';
import { isCalm } from '../motion';
import { undoneCard } from '../undone';
import { BARROW, barrowIn, STONE } from '../barrow';
import { NOT_FORGOTTEN } from '../delveFarewell';
import { GERALD, geraldAbout } from '../geraldVillage';
import { SHELF, shelfAbout } from '../trophies';
import { CHALK, chalkAbout } from '../boast';
import { fixtureCard } from '../fixture';
import { familyLook } from '../villagers';
import { houseNamed } from '../houseNames';

const PACES = [{ id: '0', label: 'Pause' }, { id: '1', label: '1×' }, { id: '3', label: '3×' }] as const;
const TICK_MS = 1000 / VILLAGE.ticksPerSecond;
/** On the very first day the notice waits for something to be built, or for this long. */
const NOTICE_MS = 20000;
const SURE_MS = 3000;
/** The row everything that would keep is behind. */
const LATER = 'Whenever you like';
/** Things families did that go up over their roofs in one morning, at most. */
const CHEERS = 5;
/** Where the first building sits best: against the pell yard. */
const RING: Cell = { x: TOWN.gx + 13, y: TOWN.gy + 5 };

export interface VillageScreen {
  node: HTMLElement;
  frame(ms: number): void;
  changed(): void;
  /** A reminder must never get in front of a choice, a ride or a lesson. */
  idle(): boolean;
  /** Another screen is over it. */
  cover(on: boolean, watch?: string): void;
}
type Open = { kind: 'build' } | { kind: 'building'; uid: number } | { kind: 'knight'; id: string } | { kind: 'plot'; id: PlotId } | { kind: 'family'; id: FamilyId; soul?: number } | { kind: 'old'; id: string } | null;

export function openVillage(desk: Desk<Game>): VillageScreen {
  const start = desk.game(), town = townPicture(villageOf(start), start.house.colours, (id) => { const k = knightIn(desk.game().house, id); return k && asSeen(desk.game(), k); }, 'The village. Drag to look around, tap a building, a knight, a family or a plot of land.'), { stage } = town, daily = new Daily();
  let pace = isCalm() ? 0 : 1, ms = 0, spare = 0, real = 0, panel: Open = null, sureUntil = 0, drawn = '', asked: Asked = 'nothing', openTiles: { id: BuildingId; moving?: number; tiles: Cell[] } | null = null;

  // ── The corners ──────────────────────────────────────────────────────────
  const purse = el('span'), week = el('span'), sun = el('i'), speeds = picker('Speed', PACES, (p) => { pace = Number(p); speeds.show(p); });
  speeds.show(String(pace) as '0' | '1');
  const build = button('Build', () => (firstBuild() ? begin('sparringRing', suggestSpot(villageOf(desk.game()), 'sparringRing', RING, openSpots(villageOf(desk.game()), 'sparringRing')) ?? RING) : show(panel?.kind === 'build' ? null : { kind: 'build' })));
  const next = button('Next week', () => {
    // Nobody loses a thing without being told first, and then it is up to them.
    const left = undone(desk.game());
    if (left.length) { show(null); asking.ask(left); } else desk.nextWeek();
  }, { kind: 'main' });
  const notice = el('aside', { class: 'kn-card kn-paper kh-board-notice', attrs: { 'aria-label': 'On this week' } });
  hintScroll(notice);
  /** What would keep is behind one row until it is asked for, and again from the next week. */
  let unfolded = 0;
  const corners = [
    el('div', { class: 'kh-purse' }, purse, week, el('span', { class: 'kh-sun', attrs: { 'aria-hidden': 'true' } }, sun)),
    el('div', { class: 'kh-corner' }, speeds.node), notice, thumbs([], [build.node, next.node], true),
  ];

  // ── The panel ────────────────────────────────────────────────────────────
  const heading = el('h2'), body = el('div', { class: 'kh-panel-body' }), foot = el('div', { class: 'kh-panel-foot' });
  const side = el('aside', { class: 'kh-panel' }, el('header', {}, heading, iconButton('✕', 'Close', () => show(null))), body, foot);
  const cards = new Map<BuildingId, { node: HTMLElement; thumb: HTMLCanvasElement; price: HTMLElement; painted: HTMLCanvasElement | null }>();
  const tray: HTMLElement[] = GROUPS.flatMap((g) => {
    const ids = BUILDABLE.filter((id) => building(id).group === g);
    return ids.length ? [el('h3', { text: GROUP_NAMES[g] }), ...ids.map((id) => {
      const thumb = el('canvas', { attrs: { width: '210', height: '150', 'aria-hidden': 'true' } }), price = el('span');
      const node = el('button', { class: 'kn-btn kn-plain kh-build', attrs: { type: 'button' }, onClick: () => { const v = villageOf(desk.game()), near = stage.centreTile(), spots = openSpots(v, id); begin(id, suggestSpot(v, id, near, spots) ?? near, spots); } },
        thumb, el('span', {}, el('span', { class: 'kn-label', text: nameOf(id) }), el('small', { text: pitch(id) })), price);
      cards.set(id, { node, thumb, price, painted: null });
      return node;
    })] : [];
  });

  let watching: ReturnType<typeof watchLesson> = null;
  function stopWatching(): void {
    watching = null; stage.selected = null; noticed = ''; changed();
  }
  function show(to: Open): void {
    if (watching) stopWatching();
    panel = to; asked = 'nothing'; sureUntil = 0; drawn = ''; stage.selected = !to || to.kind === 'build' ? null : to.kind === 'old' ? { kind: 'family', id: `${OLD}${to.id}` } : to;
    side.hidden = to === null; node.classList.toggle('is-open', to !== null);
    if (to) fill();
    body.scrollTop = 0; stage.cover(to ? side.offsetWidth : 0);
    const p = to?.kind === 'building' ? placedOf(villageOf(desk.game()), to.uid) : undefined;
    if (p) { const { w, h } = building(p.id); stage.reveal(p.gx + w / 2, p.gy + h / 2); }
    if (to?.kind === 'family' && to.soul === undefined) { const home = homeOf(desk.game(), to.id); if (home) stage.reveal(PLOTS[home].gx + 1, PLOTS[home].gy + 1); }
    const kept = to?.kind === 'old' && desk.game().brings.old.find((o) => o.id === to.id);
    if (kept) stage.reveal(PLOTS[kept.plot].gx + 1, PLOTS[kept.plot].gy + 1);
    if (to?.kind === 'plot') { const { gx, gy, w, h } = PLOTS[to.id]; stage.reveal(gx + w / 2, gy + h / 2); }
  }
  /** Redraws the panel only when what it says has changed, so nothing moves under a finger. */
  function fill(): void {
    const game = desk.game(), v = villageOf(game);
    if (panel?.kind === 'build') {
      if (drawn !== `build/${v.cut}`) { drawn = `build/${v.cut}`; heading.textContent = 'Build'; for (const [id, c] of cards) c.price.replaceChildren(crowns(costOf(v, id))); body.replaceChildren(...(v.cut === undefined ? [] : [el('p', {}, toned('good', BRINGS_WORDS.larch))]), ...tray); foot.replaceChildren(); }
      for (const [id, c] of cards) {
        c.node.classList.toggle('is-dear', game.house.crowns < costOf(v, id));
        const art = stage.portrait(id);
        if (!art || art === c.painted) continue;
        const ctx = c.thumb.getContext('2d')!, { width, height } = c.thumb, k = Math.min(width / art.width, height / art.height, 1.6);
        ctx.clearRect(0, 0, width, height); ctx.imageSmoothingEnabled = k < 1; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(art, (width - art.width * k) / 2, height - art.height * k, art.width * k, art.height * k); c.painted = art;
      }
    } else if (panel?.kind === 'building') {
      const p = placedOf(v, panel.uid);
      if (!p) { show(null); return; }
      const o = offerOf(v, p.uid), shut = v.shut?.find((s) => s.uid === p.uid), odd = (v.quirks ?? []).filter((q) => q.id === p.id), who = visitorsOf(v, p.uid).inside.map((r) => knightIn(game.house, r.id)?.name ?? r.id), sure = real < sureUntil, run = v.runs?.find((r) => r.uid === p.uid), now = JSON.stringify([p, o, odd, shut, who, sure, run, v.buildings.length]);
      if (now === drawn) return;
      drawn = now; heading.textContent = nameOf(p.id);
      const bonuses = bonusesOf(v.buildings).get(p.uid)!, wants = friendsOf(p.id).filter((f) => !bonuses.some((b) => b.name === f.name));
      body.replaceChildren(el('p', { text: building(p.id).blurb }),
        ...(shut ? [el('p', {}, toned('bad', shut.why))] : run ? [el('p', {}, toned('good', (FAMILIES[run.by as FamilyId].one ? ESTATE_WORDS.runsOne : ESTATE_WORDS.runs)(FAMILY_WORDS.up(FAMILIES[run.by as FamilyId].name), runPays(game, run))))] : TRADES[p.id].places ? [el('p', { text: `Each visit: ${gainWords(o.gives).join(', ')}.` }), el('p', { class: 'kn-soft', text: `${who.length} of ${o.places} places taken${who.length ? `: ${who.join(', ')}` : ''}.` })] : p.id === 'keep' ? [el('p', { text: `Pays ${VILLAGE.dawnCoins} crowns as each week ends.` })] : []),
        ...(bonuses.length ? [el('h3', { text: 'Helped by' }), el('ul', {}, ...bonuses.map((b) => el('li', {}, toned('good', `${b.name}: ${effectWords(b.effect)}`))))] : []),
        ...(odd.length ? [el('h3', { text: 'Lodgers' }), el('ul', {}, ...odd.map((q) => el('li', {}, toned(q.effect.coins! < 0 || q.effect.rest! < 0 ? 'bad' : 'good', `${q.name}: ${effectWords(q.effect)}`))))] : []),
        ...(wants.length ? [el('h3', { text: 'Put it next to' }), el('ul', {}, ...wants.map((f) => el('li', { text: `${f.who[0]!.toUpperCase()}${f.who.slice(1)}: ${f.effect}` })))] : []));
      foot.replaceChildren(...SCREENS.filter((o) => [o.at].flat().includes(p.id) && o.when?.(game) !== false).map((o) => button(o.label, () => desk.go(o.id)).node), ...(p.id === 'keep' || game.house.turnedOut ? [] : [button('Move', () => begin(p.id, { x: p.gx, y: p.gy }, openSpots(villageOf(desk.game()), p.id, p.uid), p.uid)).node,
        button(sure ? `Sure? ${refundFor(p.id)} back` : 'Take down', () => {
          if (real >= sureUntil) { sureUntil = real + SURE_MS; fill(); return; }
          const done = takeDown(desk.game(), p.uid);
          if (done.ok) { desk.set(done.game); show(null); desk.say(`${nameOf(p.id)} taken down. ${refundFor(p.id)} crowns back.`); } else desk.say(done.message);
        }, { kind: 'careful' }).node]));
    } else if (panel?.kind === 'knight') {
      const { id } = panel, k = knightIn(game.house, id), r = v.residents.find((o) => o.id === id);
      if (!k || !r) { show(null); return; }
      const d = r.doing, at = d.kind === 'use' ? d.at : d.kind === 'walk' ? d.to : null, p = at === null ? undefined : placedOf(v, at);
      const doing = p ? `${d.kind === 'use' ? 'At' : 'Walking to'} the ${nameOf(p.id).toLowerCase()}.` : d.kind === 'walk' ? 'Out for a wander.' : 'Deciding what to do next.', now = JSON.stringify([id, doing, k.stats]);
      if (now === drawn) return;
      drawn = now; heading.textContent = k.name;
      body.replaceChildren(el('div', { class: 'kh-who' }, face(asSeen(game, k), game.house.colours, 64), el('div', {}, el('p', { text: k.order }), el('p', { class: 'kn-soft', text: doing }))),
        el('ul', { class: 'kh-mini' }, ...STAT_IDS.map((s) => el('li', {}, statIcon(s), el('span', { text: STAT_NAMES[s] }), el('b', { text: String(k.stats[s]) })))));
      foot.replaceChildren(button('More about them', () => desk.go('knights', id)).node);
    } else if (panel?.kind === 'plot') {
      const { id } = panel, { land } = game.house, { owner, why } = land.plots[id], ground = GROUND_WORDS[groundOf(id)], lives = familyOn(game, id), hand = handOn(game, id), site = owner === 'you' ? siteOn(game.grounds, id) : null, raw = owner === 'you' && isRaw(game, id) ? CLAIM_WORDS.raw.plot(rawUntil(game, id)) : '', looking = owner === 'you' && !raw && !lives && !hand && !site ? game.families.here.filter((s) => !homeOf(game, s.id) && suits(s.id, id)) : [], now = JSON.stringify([id, land.plots[id], nextPlot(land), game.trouble.ruins[id], lives, hand, site, looking, turnOf(game.house)]);
      if (now === drawn) return;
      drawn = now; heading.textContent = PLOT_NAMES[id];
      const whose = owner === 'wild' ? [LAND_WORDS.wild, ...(nextPlot(land) === id ? [LAND_WORDS.next] : [])] : owner === 'you' ? [why ? WHY_WORDS[why] : '', hand ? BRINGS_WORDS.hand.dues : raw ? raw : lives && lives !== 'hobb' ? ESTATE_WORDS.each(moodOf(game, lives).word === 'furious' ? 0 : DUES.rate[game.estate.dues]) : ''] : [LAND_WORDS.theirs(houseNamed(owner))];
      const who = owner !== 'you' ? [] : site ? [el('h3', { text: SITE_TEXT[site].name }), el('p', { text: site === 'field' ? GROUNDS_WORDS.taken : GROUNDS_WORDS.racing })] : lives ? [el('h3', { text: 'Who lives here' }), el('p', { text: FAMILY_WORDS.up(FAMILIES[lives].name) })]
        : hand ? [el('h3', { text: BRINGS_WORDS.hand.plot }), el('p', { text: hand.since === null ? BRINGS_WORDS.hand.promised(hand.name) : hand.title })]
        : raw ? [el('p', { text: FAMILY_WORDS.empty })] : [el('p', { text: FAMILY_WORDS.empty }), el('h3', { text: FAMILY_WORDS.suits }), ...(looking.length ? [el('ul', {}, ...looking.map((s) => el('li', { text: hasEarned(game, s) ? FAMILY_WORDS.asksNow(FAMILIES[s.id]) : FAMILY_WORDS.asksLater(FAMILIES[s.id]) })))] : [el('p', { class: 'kn-soft', text: FAMILY_WORDS.noOne })]), ...(looking.length && isLastField(game, id) ? [el('p', {}, toned('bad', `${GROUNDS_WORDS.last}.`))] : [])];
      const ruin = ruinOn(game, id), hit = !ruin ? [] : [el('p', {}, ruin.mended ? RAID_WORDS.wasMended : toned('bad', RAID_WORDS.ruined(LOOT[ruin.loot].map))), ...(ruin.loot === 'crop' ? [el('p', { class: 'kn-soft', text: RAID_WORDS.cropGone })] : [])];
      body.replaceChildren(...hit, el('p', {}, toned('good', ground.name)), el('p', { text: ground.about }), ...who, ...whose.filter(Boolean).map((text) => el('p', { class: 'kn-soft', text })));
      foot.replaceChildren(...(ruin && !ruin.mended ? [button(RAID_WORDS.after(FAMILY_WORDS.on(id)), () => desk.go('raid')).node] : []), ...(site ? [button(GROUNDS_WORDS.title, () => desk.go('grounds')).node] : lives ? [button('Meet them', () => show({ kind: 'family', id: lives })).node] : hand?.since ? [button('Meet them', () => show({ kind: 'old', id: hand.id })).node] : looking.filter((s) => hasEarned(game, s)).slice(0, 2).map((s) => button(FAMILY_WORDS.give(FAMILIES[s.id]), () => { desk.set(settle(desk.game(), s.id, id)); show({ kind: 'family', id: s.id }); }).node)));
    } else if (panel?.kind === 'family') {
      const { id, soul } = panel, f = FAMILIES[id], s = settlerIn(game, id), home = homeOf(game, id), asking = waitingAtCourt(game).some((v) => v.who === id);
      if (!s && !asking) { show(null); return; }
      const mood = s && isOpen(game, 'court') ? moodOf(game, id) : null, now = JSON.stringify([id, soul, s, home, asking, turnOf(game.house), mood, asked, whyNoHelp(game, id), game.brings]);
      if (now === drawn) return;
      drawn = now;
      const them = soul === undefined ? undefined : soulsOf(game, id).find((o) => o.n === soul)?.soul, away = goneFrom(game, id), friend = f.friend && FAMILIES[f.friend], foe = f.foe && FAMILIES[f.foe], fact = (name: string, text: string): HTMLElement => el('p', {}, el('b', { text: name }), ` ${text}`);
      heading.textContent = FAMILY_WORDS.up(f.name);
      body.replaceChildren(
        el('div', { class: 'kh-who' }, face(familyLook(id), game.house.colours, 64), el('div', {}, el('p', { text: f.role }), el('p', { class: 'kn-soft', text: asking && !s ? FAMILY_WORDS.atCourt : home ? (s!.settled === turnOf(game.house) && id !== 'hobb' ? FAMILY_WORDS.building(home) : FAMILY_WORDS.lives(home)) : FAMILY_WORDS.barn }))),
        ...(them ? [el('div', { class: 'kn-card kn-paper' }, el('p', {}, el('b', { text: them.name })), el('p', { class: 'kn-soft', text: them.job }), el('p', { text: `\u201c${them.says}\u201d` }))] : []),
        ...(mood ? [moodOfThem(game, id, asked, (next) => { asked = next; fill(); body.querySelector<HTMLElement>('.kh-loyal .kn-btn')?.focus({ preventScroll: true }); body.querySelector('.kh-loyal')?.scrollIntoView({ block: 'start' }); })] : []),
        ...(mood ? whatTheyDo(game, id, (next) => desk.set(next)) : []), ...away.map((text) => el('p', { text })), el('p', { text: f.from }), fact('Bring:', f.brings), fact('Want:', f.wants), ...(home ? [] : [fact('Need:', `${FAMILY_WORDS.up(FAMILY_WORDS.ground(f.ground))}.`)]),
        fact('Like:', friend ? `${FAMILY_WORDS.up(friend.name)}.` : `${FAMILY_WORDS.noFriend}.`), fact('Can\u2019t stand:', foe ? `${FAMILY_WORDS.up(foe.name)}.` : `${FAMILY_WORDS.noFoe}.`));
      foot.replaceChildren(...(asking ? [button('See them at court', () => desk.go('court')).node] : mood ? [button('Your land', () => desk.go('land')).node] : []));
    } else if (panel?.kind === 'old') {
      const { id } = panel, o = game.brings.old.find((h) => h.id === id && h.since !== null), now = JSON.stringify([o, turnOf(game.house), game.brings.lately, game.house.busy]);
      if (!o) { show(null); return; }
      if (now === drawn) return;
      drawn = now; heading.textContent = o.title;
      body.replaceChildren(el('div', { class: 'kh-who' }, face(o.figure, o.from ?? game.house.colours, 64), el('div', {}, el('p', { text: FAMILY_WORDS.lives(o.plot) }))), ...whatTheyTeach(game, o));
      foot.replaceChildren();
    }
  }

  // ── Placing ──────────────────────────────────────────────────────────────
  const placeName = el('h2'), placeNote = el('p'), put = button('Place', () => confirm(), { kind: 'main' });
  const placing = el('div', { class: 'kn-card kh-placing' }, el('div', { attrs: { role: 'status' } }, placeName, placeNote), button('Cancel', () => cancel()).node, put.node);
  const firstBuild = (): boolean => turnOf(desk.game().house) === 1 && villageOf(desk.game()).buildings.length === villageOf(start).buildings.length && !built && desk.game().house.crowns >= costOf(villageOf(desk.game()), 'sparringRing') && !villageOf(desk.game()).buildings.some((b) => b.id === 'sparringRing');
  let built = false;

  function begin(id: BuildingId, at: Cell, spots: readonly Cell[] = openSpots(villageOf(desk.game()), id), moving?: number): void {
    const { w, h } = building(id), tiles = new Map<string, Cell>();
    for (const s of spots) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) tiles.set(`${s.x + x},${s.y + y}`, { x: s.x + x, y: s.y + y });
    openTiles = { id, tiles: [...tiles.values()], ...(moving === undefined ? {} : { moving }) };
    show(null); node.classList.add('is-placing'); placing.hidden = false;
    aim(Math.round(at.x), Math.round(at.y)); stage.reveal(at.x + w / 2, at.y + h / 2);
    if (moving === undefined) desk.tell('building');
  }
  function aim(gx: number, gy: number): void {
    const { id, moving, tiles } = openTiles!, v = villageOf(desk.game()), check = checkSpot(v, id, gx, gy, moving);
    // Money is the one thing that doesn't stop you seeing what a spot would do.
    const bonuses = check.ok || check.why === 'coins' ? bonusesAt(v, id, gx, gy, moving) : [], names = [...new Set(bonuses.map((b) => b.name))];
    stage.ghost = { id, gx, gy, check, bonuses, open: tiles, ...(moving === undefined ? {} : { moving }) } satisfies Ghost;
    placeName.replaceChildren(nameOf(id), ' ', ...(moving === undefined ? [crowns(costOf(v, id))] : []));
    placeNote.replaceChildren(!check.ok ? toned('bad', refusalWords(v, check)) : names.length ? toned('good', `${names.join(', ')}. The buildings in gold help each other.`) : 'Tap or drag to try another spot.');
    put.block(check.ok ? null : 'Not here');
  }
  function confirm(): void {
    const g = stage.ghost;
    if (!g) return;
    const before = villageOf(desk.game()).buildings, done = g.moving === undefined ? buildAt(desk.game(), g.id, g.gx, g.gy) : moveBuilding(desk.game(), g.moving, g.gx, g.gy);
    if (!done.ok) { desk.say(done.message); aim(g.gx, g.gy); return; }
    cancel(); desk.set(done.game); hammered(); desk.say(`${nameOf(g.id)} ${g.moving === undefined ? 'built' : 'moved'}.`);
    if (g.moving !== undefined || built) return;
    built = true;
    // Pip can't wait to see the first one.
    const fresh = villageOf(done.game).buildings.find((b) => !before.some((o) => o.uid === b.uid));
    if (turnOf(done.game.house) === 1 && fresh) desk.keep(sendTo(desk.game(), 'pip', fresh.uid));
  }
  function cancel(): void { stage.ghost = null; openTiles = null; placing.hidden = true; node.classList.remove('is-placing'); }

  stage.onTap = ({ pick, tile }) => {
    const g = stage.ghost;
    if (!g && pick?.kind === 'guest' && pick.id === CHALK) { desk.go('boast'); return; }
    if (!g) { if (pick?.kind === 'guest') { if (pick.id === GERALD) desk.go('hall', 'gerald'); else if (pick.id === SHELF) desk.go('trophies'); else if (pick.id === BARROW) desk.go('delve'); else if (pick.id === STONE) desk.go('delve', NOT_FORGOTTEN); else if (pick.id.includes('/')) desk.go('court'); else desk.go('lodgers', pick.id); } else if (pick?.kind === 'family') { if (isFamilyId(pick.id)) show({ ...pick, id: pick.id }); else if (pick.id.startsWith(OLD)) show({ kind: 'old', id: pick.id.slice(OLD.length) }); } else show(pick); return; }
    const { w, h } = building(g.id); aim(Math.round(tile.x - w / 2), Math.round(tile.y - h / 2));
  };
  stage.onDragGhost = aim;
  const home = homecomings(desk, stage);
  const lodgers = lodgersAbout(() => desk.game());
  const barrow = barrowIn(() => desk.game());
  stage.guests = (at) => [...barrow.about(), ...geraldAbout(desk.game(), at), ...shelfAbout(desk.game(), at, home.carrying()), ...(home.carrying() ? [] : chalkAbout(desk.game(), at)), ...lodgers(at), ...daily.guests(at)];

  // ── Keeping up ───────────────────────────────────────────────────────────
  const asking = undoneCard([town.node, ...corners, home.node, side, placing], desk.go, () => desk.nextWeek());
  const node = el('section', { class: 'kh-village', attrs: { 'aria-label': 'The village' } }, town.node, ...corners, home.node, side, placing, asking.node);
  side.hidden = true; placing.hidden = true;
  let noticed = '', covered = false, cheered = turnOf(start.house), shownLand: unknown = null, shownHolder = '', shownRuins: Game['trouble']['ruins'] = {};
  /** On the first day things turn up one at a time: Build, then the notice, then Next week. */
  const ready = (game: Game): boolean => turnOf(game.house) > 1 || built || villageOf(game).buildings.length > villageOf(start).buildings.length || real > NOTICE_MS || game.competitions.running !== null || game.competitions.finished.length > 0;

  /** What everybody did as the week ended, over their own roofs. Said once, when there is somebody looking. */
  function cheer(game: Game): void {
    const turn = turnOf(game.house);
    if (covered || cheered === turn) return;
    cheered = turn;
    // Whatever doesn't happen every week goes first, and nobody reads more than a few.
    const often = (who: string): number => game.brings.lately.filter((d) => d.who === who).length;
    game.brings.lately.filter((d) => d.pop && d.turn === turn - 1).sort((a, b) => often(a.who) - often(b.who)).slice(0, CHEERS).forEach(({ who, pop }, i) => stage.popHome(isFamilyId(who) ? who : `${OLD}${who}`, `${whoDid(game, who)}: ${pop}`, i));
  }
  function changed(): void {
    const game = desk.game(), { house, competitions: { running } } = game, on = ready(game);
    purse.replaceChildren(crowns(house.crowns)); week.textContent = `Week ${house.week} of ${weeksIn(house)}`;
    build.block(house.turnedOut ? SEAT_WORDS.no.build : null);
    next.node.hidden = !on; build.node.classList.toggle('kn-main', !on); build.node.classList.toggle('kn-plain', on);
    const { fixture, offers, rows, later } = on ? boardNow(game) : { fixture: null, offers: [], rows: [], later: [] }, open = unfolded === turnOf(house), now = JSON.stringify([turnOf(house), open, fixture, offers.map((o) => o.id), rows, later]);
    if (watching) {
      if (!notice.contains(watching.node)) { notice.replaceChildren(watching.node); notice.hidden = false; notice.scrollTop = 0; }
    } else if (now !== noticed) {
      noticed = now; notice.hidden = !fixture && !offers.length && !rows.length && !later.length;
      const row = ({ screen, text, about }: Notice): HTMLElement => button(text, () => desk.go(screen, about)).node;
      const fold = button(`${LATER} (${later.length})`, () => { unfolded = open ? 0 : turnOf(house); changed(); notice.querySelector<HTMLElement>('.kh-later')?.focus({ preventScroll: true }); notice.querySelector('.kh-later')?.scrollIntoView({ block: 'start' }); }, { class: 'kh-later' });
      fold.node.setAttribute('aria-expanded', String(open));
      notice.replaceChildren(...(fixture ? [...(fixture.on ? [el('h3', { text: 'Waiting for you' })] : []), fixtureCard(game, fixture, () => desk.go(fixture.screen))] : []),
        ...(offers.length ? [el('h3', { text: 'On this week' })] : []), ...offers.map((o) => button(textOf(o).title, () => desk.go('entry', o.id)).node), ...rows.map(row), ...(later.length ? [fold.node, ...(open ? later.map(row) : [])] : []));
    }
    // Only while the village is what you are looking at, or the line lands on some other page.
    if (!covered) {
      if (turnOf(house) === 1 && !running) { if (offers.length) desk.tell('notice'); else if (game.competitions.finished.length) desk.tell('week'); }
      if (fetchNow(game)) desk.tell('below'); else if (game.lodgers.gate.length) desk.tell('lodger');
    }
    stage.follow(villageOf(game)); stage.setWeek(timeOfYear(house));
    // Whoever has your keep has hung their own colours on it, and on the fences.
    const holder = game.seat.away?.house ?? house.colours;
    if (house.land !== shownLand || holder !== shownHolder) { shownLand = house.land; shownHolder = holder; stage.setLand(Object.fromEntries(Object.entries(house.land.plots).flatMap(([id, { owner }]) => (owner === 'wild' ? [] : [[id, owner === 'you' ? holder : owner]])))); }
    if (game.trouble.ruins !== shownRuins) { shownRuins = game.trouble.ruins; stage.setRuins(shownRuins); }
    stage.setHomes(homesIn(game), groundsIn(game)); daily.follow(game, pace === 0); cheer(game);
    if (panel) fill();
    stage.setHouse(holder, game.seat.away ? null : game.banner.raised);
    const g = stage.ghost;
    if (g) aim(g.gx, g.gy);
  }

  function frame(passed: number): void {
    if (covered) return;
    real += passed; spare += passed * pace;
    const steps = Math.floor(spare / TICK_MS);
    if (steps) {
      spare -= steps * TICK_MS; ms += steps * TICK_MS;
      const before = desk.game(), { game, events } = passTime(before, steps);
      desk.keep(game);
      // Save a chosen yard's gain with its spent lessons and the tick just after it. A failed
      // write leaves the rider a step from finishing. Resume when there is room on the phone.
      if (events.some((e) => e.kind === 'leave' && e.gains.stats && knightIn(game.house, e.resident)?.lesson !== knightIn(before.house, e.resident)?.lesson) && !desk.saveNow()) {
        desk.keep(before); pace = 0; speeds.show('0'); return;
      }
      stage.follow(villageOf(game));
      let paid = false;
      for (const e of events) if (e.kind === 'leave') { stage.pop(e.resident, e.gains); if (e.gains.stats) stage.cast.cheer(e.resident, ms); paid ||= !!(e.gains.stats || e.gains.coins); }
      // Other visits save as usual on hiding the app, ending the week or leaving.
      if (paid) changed();
      sun.style.transform = `scaleX(${weekPart(game).toFixed(3)})`; stage.setTime(weekPart(game)); daily.step(steps * TICK_MS, timeOfYear(game.house), weekPart(game));
      if (panel) fill();
    }
    if (next.node.hidden && ready(desk.game())) changed();
    watching?.update(desk.game(), pace === 0);
    home.frame(passed); town.draw(ms + spare, real);
  }
  changed();
  const idle = (): boolean => !covered && !panel && !watching && !openTiles && home.node.hidden && asking.node.hidden && !node.hasAttribute('inert');
  return { node, frame, changed, idle, cover(on, watch) {
    covered = on; node.toggleAttribute('inert', on); asking.close();
    if (on) { cancel(); show(null); home.stop(); }
    else {
      if (watching) stopWatching();
      home.look(); cheer(desk.game());
      if (watch) watching = watchLesson(desk.game(), watch, stage, stopWatching);
      else if (barrow.look()) stage.reveal(BARROW_AT.gx, BARROW_AT.gy, true);
    }
  } };
}
