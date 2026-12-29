// src/knights/ui/screens/hosting.ts — your own tourney: planning it, waiting for it, holding it, and counting up afterwards.
import { withReaction } from '../../../art/knights/reaction';
import { livery } from '../../../art/knights/palette';
import { showgroundArt } from '../../../art/knights/village';
import { el } from '../../../ui/dom';
import { afterSupper, atYours, canEnter, chooseWeek, mayChoose, placeName, tourOf, eventsToHold, finishedIn, holdTourney, inTheCrowd, groundsPrice, heldHere, offerIn, onTheDay, onTour, plainEvents, sendInvitations, siteReady, yourStage, showRenown, whyNoTourney, whyNotHold, soulsOf, type Desk, type Game, type OpenScreen } from '../../game';
import {
  ARRANGED, canTwist, EVENTS, EXTRA_TEXT, EXTRAS, FAME, forecast, GATE_TEXT, gradeOf, GROUND_COSTS, GROUND_TEXT, HOSTING, lostStage, nextDay, NO_TWIST, PURSE_TEXT, PURSES, STARS_FROM, starsFrom, SUPPER_TEXT, noticed, tiltOf, VERDICTS, watched, WORDS,
  type EventId, type ExtraId, type GateId, type Held, type Plan, type PurseId, type Star, type SupperId, type TwistChoice, type YourGround,
} from '../../hosting';
import { BRINGS_WORDS, FAMILIES, FAMILY_WORDS } from '../../families';
import { isBuilt, SITE_FOR, SITE_IDS, SITE_TEXT, type SiteId } from '../../grounds';
import type { HouseId } from '../../../art/knights';
import { houseName } from '../../neighbours';
import { toCanvas } from '../../joust/canvas';
import { GROUNDS, HOST_EVENTS, textOf, TILT_IDS, TILTS, TWISTS, type CompetitionId, type TiltId } from '../../tourney';
import { crowns, face } from '../faces';
import { mark } from '../marks';
import { button, change, picker, screen, toned } from '../parts';
import { list, percent, plural } from '../words';

export const HOSTING_CSS = `
.kn .ht { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr); gap: 14px; align-items: start; }
.kn .ht-side { position: sticky; top: 0; display: grid; gap: 8px; }
.kn .ht canvas { display: block; width: 100%; height: auto; border-radius: 8px; image-rendering: pixelated; }
.kn .ht-plan canvas { width: auto; height: 124px; margin: 0 auto; } .kn .ht-plan .ht-sums { row-gap: 2px; }
.kn .ht-choices { display: grid; gap: 14px; } .kn .ht-choices section { display: grid; gap: 6px; }
.kn .ht .kn-picker { display: flex; flex-wrap: wrap; gap: 8px; }
.kn .ht-sums { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; } .kn .ht-sums dd { margin: 0; text-align: right; }
.kn .ht-stars { display: inline-flex; gap: 3px; vertical-align: middle; } .kn .ht-stars svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; } .kn .ht-stars svg.is-lit { fill: var(--kn-gold); }
.kn .ht-side small { display: block; } .kn .ht-from { display: flex; flex-wrap: wrap; gap: 2px 12px; }
.kn .ht-count { display: grid; gap: 10px; } .kn .ht-past { margin-top: 14px; } .kn .ht-past ul { margin-top: 6px; display: grid; gap: 6px; }
@container kn-page (max-width: 640px) { .kn .ht { grid-template-columns: minmax(0, 1fr); } .kn .ht-side { position: static; } }
`;
const STYLE_ID = 'kn-hosting-styles';

function stars(n: number): HTMLElement {
  const node = el('span', { class: 'ht-stars', attrs: { role: 'img', 'aria-label': `${n} of ${plural(HOSTING.stars.most, 'star')}` } });
  node.innerHTML = Array.from({ length: HOSTING.stars.most }, (_, i) => `<svg viewBox="0 0 20 20" aria-hidden="true"${i < n ? ' class="is-lit"' : ''}><path d="M10 1.8l2.5 5.3 5.7.7-4.2 4 1.1 5.8L10 14.8l-5.1 2.8L6 11.8l-4.2-4 5.7-.7z"/></svg>`).join('');
  return node;
}
/** Where each star came from. */
function listed(from: readonly Star[]): HTMLElement {
  const over = from.filter((s) => s.from !== 'caught').reduce((n, s) => n + s.n, 0) > HOSTING.stars.most;
  return el('div', { class: 'ht-from' }, ...from.map((s) => change(s.n, STARS_FROM[s.from].toLowerCase())), ...(over ? [el('small', { text: WORDS.most })] : []));
}
const fill = (text: string, words: Readonly<Record<string, string | number>>): string => text.replace(/\{(\w+)\}/g, (all, w: string) => String(words[w] ?? all));
const aSite = (id: SiteId): string => { const name = SITE_TEXT[id].name.toLowerCase(); return name.endsWith('s') ? name : `a ${name}`; };
function picture(game: Game, heads: number, extra: ExtraId): HTMLCanvasElement {
  const c = toCanvas(showgroundArt(livery(game.house.colours), { heads, extra, sites: SITE_IDS.filter((id) => siteReady(game, id)), front: heads ? inTheCrowd(game).flatMap((id) => soulsOf(game, id).map((s) => s.soul.look)) : [] }));
  c.setAttribute('aria-hidden', 'true');
  return c;
}
/** Who from your own land is at the front. */
function atTheFront(game: Game): HTMLElement[] {
  const who = inTheCrowd(game);
  return who.length ? [el('p', {}, toned('good', FAMILY_WORDS.up(BRINGS_WORDS.crowd(list(who.map((id) => FAMILIES[id].name)), who.length > 1 || !FAMILIES[who[0]!].one))))] : [];
}
const sums = (...rows: readonly (readonly [string, Node | string])[]): HTMLElement => el('dl', { class: 'ht-sums' }, ...rows.flatMap(([dt, dd]) => [el('dt', { text: dt }), el('dd', {}, dd)]));

/** Kept while the game is open, so a look at the calendar doesn't lose it. */
let plan: Plan = { event: 'quarterday', twist: 'none', purse: 'handshake', gate: 'fair', extra: 'pies' };

export function open(desk: Desk<Game>): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: HOSTING_CSS, attrs: { id: STYLE_ID } }));
  const node = el('div', { class: 'kh-fill' });
  const past = (game: Game, but?: Held): HTMLElement[] => {
    const held = game.hosting.held.filter((h) => h !== but);
    return held.length ? [el('section', { class: 'ht-past' }, el('h2', { text: 'Before now' }), el('ul', {}, ...[...held].reverse().map((h) => el('li', {}, `Season ${h.season}: ${h.title}. ${plural(h.crowd, 'head')}, ${h.champion.name} won. `, stars(h.stars)))))] : [];
  };

  // ── Your choice of week, after a good show ──────────────────────────────
  function choosing(weeks: readonly number[]): void {
    const game = desk.game(), now = yourStage(game)!.week, stops = tourOf(game); let week = now;
    const about = el('div', { attrs: { role: 'status' } }), pick = picker(WORDS.week.title, weeks.map((w) => ({ id: String(w), label: `Week ${w}` })), (id) => { week = Number(id); draw(); }), done = (to: number | null): void => { desk.set(chooseWeek(desk.game(), to)); desk.saveNow(); show(); };
    const take = el('div');
    function draw(): void {
      pick.show(String(week));
      // Whoever is before that week once yours is out of the way.
      const before = stops.filter((s) => s.week !== now && s.host).sort((a, b) => a.week - b.week)[weeks.indexOf(week)];
      about.replaceChildren(el('p', { text: `${before ? fill(WORDS.week.after, { place: placeName(game, before) }) : ''}${week === now ? ` ${fill(WORDS.week.drawn, { n: now })}` : ''}` }), ...(week === weeks[weeks.length - 1] ? [toned('good', WORDS.week.last)] : []));
      take.replaceChildren(button(fill(WORDS.week.take, { n: week }), () => done(week), { kind: 'main' }).node);
    }
    node.replaceChildren(screen({ title: WORDS.week.title, status: [el('span', { text: `Season ${game.house.season}` })], body: [el('div', { class: 'ht' }, picture(game, 0, 'none'), el('div', { class: 'ht-count' }, el('p', { text: WORDS.week.intro }), pick.node, about))], left: [button(WORDS.week.leave, () => done(null)).node], right: [take] }));
    draw();
  }

  // ── Planning ─────────────────────────────────────────────────────────────
  function planning(): void {
    const game = desk.game(), { hosting, house } = game, tour = onTour(game), events = (tour ? ['lists'] : eventsToHold()) as readonly EventId[], day = tour ? yourStage(game)!.week : nextDay(house.week)!;
    if (tour) { const here = heldHere(game), kept = plan.events?.filter((e) => here.includes(e)) ?? []; plan = { ...plan, event: 'lists', events: kept.length === 2 ? kept : plainEvents(game) }; }
    if (!tour || watched(hosting.held)) { const { tilts: _, ...fair } = plan; plan = fair; }
    const { supper: _, ...unfed } = plan; if (!tour || !atYours(game, plan).kitchens) plan = unfed;
    const purses = (Object.keys(PURSES) as PurseId[]).filter((p) => PURSES[p].fame <= hosting.fame), nextPurse = (Object.keys(PURSES) as PurseId[]).find((p) => PURSES[p].fame > hosting.fame);
    if (!events.includes(plan.event)) plan = { ...plan, event: events[0]! };
    if (!purses.includes(plan.purse)) plan = { ...plan, purse: 'handshake' };
    const view = el('div'), figures = el('div', { attrs: { role: 'status' } }), ends = el('div');
    /** Whether you have been told that somebody will go hungry. Anything you change, you are told again. */
    let told = false;
    const post = (): void => {
      if (plan.supper !== undefined && afterSupper(desk.game()).short && !told) { told = true; ends.replaceChildren(button(WORDS.anyway, post, { kind: 'careful', note: fill(WORDS.hungry, { n: afterSupper(desk.game()).short }) }).node); return; }
      const done = sendInvitations(desk.game(), plan);
      if (!done.ok) { desk.say(done.message); return; }
      desk.set(done.game); desk.saveNow(); show();
    };
    const send = button('Send the invitations', post, { kind: 'main' });
    const redraws: (() => void)[] = [];
    /** One choice: a heading, the buttons, and what the chosen one means. */
    function choice<T extends string>(name: string, ids: readonly T[], label: (id: T) => string, about: (id: T) => string, now: () => T, set: (id: T) => void, more?: string): HTMLElement {
      const words = el('p', { class: 'kn-soft' }), pick = picker(name, ids.map((id) => ({ id, label: label(id) })), (id) => { set(id); draw(); });
      redraws.push(() => { pick.show(now()); words.textContent = about(now()); });
      return el('section', {}, el('h3', { text: name }), pick.node, words, ...(more ? [el('small', { text: more })] : []));
    }
    /** At a stage the joust always goes last, and two other things go before it. A third one takes the place of the first. */
    function two(): HTMLElement {
      const here = heldHere(game), buttons = HOST_EVENTS.map((id) => {
        const b = button(textOf({ competition: id }).title, () => { const now = plan.events ?? []; plan = { ...plan, events: now.includes(id) ? now.filter((e) => e !== id) : [...now, id].slice(-2) }; draw(); });
        b.node.querySelector('.kn-label')!.prepend(mark('chosen'));
        const site = SITE_FOR[id];
        if (site && !here.includes(id)) b.block(fill(isBuilt(game.grounds, site) && !(site === 'castle' && game.grounds.fallen) ? WORDS.building : WORDS.needs, { what: aSite(site), n: groundsPrice(game, site) }));
        return { id, node: b.node };
      });
      const words = el('p', { class: 'kn-soft' });
      const at = { ...yourStage(desk.game())!.events[0]!.stage! };
      redraws.push(() => { const now: readonly CompetitionId[] = plan.events ?? []; for (const b of buttons) b.node.setAttribute('aria-pressed', String(now.includes(b.id))); words.textContent = now.map((id) => textOf({ competition: id, stage: at }).pitch).join(' '); });
      return el('section', {}, el('h3', { text: 'What goes before the joust? Choose two' }), el('div', { class: 'kn-picker', attrs: { role: 'group', 'aria-label': 'Before the joust' } }, ...buttons.map((b) => b.node)), words);
    }
    const twist = choice<TwistChoice>('Anything we should know?', ['none', ...ARRANGED], (id) => (id === 'none' ? NO_TWIST.label : TWISTS[id].title), (id) => (id === 'none' ? NO_TWIST.pitch : TWISTS[id].rule), () => plan.twist ?? 'none', (id) => { plan = { ...plan, twist: id }; });
    const extraWords = (id: ExtraId): string => { const { cost, mishap } = EXTRAS[id], { pitch } = EXTRA_TEXT[id]; return cost ? `${pitch} Costs ${cost} crowns. ${percent(mishap)} chance it goes wrong.` : pitch; };
    /** Bread and cheese, or a proper supper out of the winter's grain. */
    function supper(): HTMLElement {
      const { price, sacks } = { price: atYours(game, { ...plan, supper: 0 }).supper!, sacks: HOSTING.supper.sacks }, can = atYours(game, plan).kitchens === true;
      const node = choice<SupperId>('And to eat?', can ? ['plain', 'proper'] : ['plain'], (id) => SUPPER_TEXT[id].label, (id) => SUPPER_TEXT[id].pitch, () => (plan.supper === undefined ? 'plain' : 'proper'), (id) => { const { supper: _, ...rest } = plan; plan = id === 'proper' ? { ...rest, supper: price } : rest; });
      const more = el('div');
      if (!can) more.replaceChildren(el('small', { text: `${SUPPER_TEXT.proper.label}: ${fill(isBuilt(game.grounds, 'kitchens') ? WORDS.building : WORDS.needs, { what: aSite('kitchens'), n: groundsPrice(game, 'kitchens') }).replace(/^N/, 'n')}.` }));
      else redraws.push(() => {
        const { left, needs, coming, short } = afterSupper(desk.game()), sum = `${fill(WORDS.supper, { crowns: price, sacks })} ${left < 0 ? fill(WORDS.no.sacks, { n: -left }) : fill(coming ? WORDS.coming : WORDS.leaves, { left, needs, coming })}`;
        more.replaceChildren(el('small', { text: sum }), ...(plan.supper !== undefined && left >= 0 && short ? [toned('bad', fill(WORDS.hungry, { n: short }))] : []));
      });
      node.append(more); return node;
    }
    const ground = (): HTMLElement => choice<YourGround>('What is the ground like?', Object.keys(GROUND_TEXT) as YourGround[], (id) => GROUND_TEXT[id].label, (id) => `${GROUND_TEXT[id].pitch}${GROUND_COSTS[id] ? ` Costs ${GROUND_COSTS[id]} crowns.` : ''} ${GROUNDS[id].rule}`, () => plan.ground ?? 'firm', (id) => { const { ground: _, ...rest } = plan; plan = id === 'firm' ? rest : { ...rest, ground: id }; });
    /** Helping your own along: as many as you like, or none. */
    function tilt(): HTMLElement {
      const T = WORDS.tilt, no = watched(hosting.held), now = (): readonly TiltId[] => plan.tilts ?? [], words = el('div', { attrs: { role: 'status' } });
      const put = (tilts: readonly TiltId[]): void => { const { tilts: _, ...rest } = plan; plan = tilts.length ? { ...rest, tilts: TILT_IDS.filter((t) => tilts.includes(t)) } : rest; draw(); };
      const one = (label: string, act: () => void): HTMLElement => { const b = button(label, act); b.node.querySelector('.kn-label')!.prepend(mark('chosen')); return b.node; };
      const fair = one(T.fair, () => put([])), rows = TILT_IDS.map((id) => ({ id, node: one(TILTS[id].label, () => put(now().includes(id) ? now().filter((t) => t !== id) : [...now(), id])) }));
      if (no) return el('section', {}, el('h3', { text: T.title }), toned('bad', T.watched));
      redraws.push(() => {
        const on = now(), risk = noticed(plan); fair.setAttribute('aria-pressed', String(!on.length)); for (const r of rows) r.node.setAttribute('aria-pressed', String(on.includes(r.id)));
        words.replaceChildren(...(risk ? [toned('bad', fill(T.seen, { n: Math.round(risk * 100) }))] : tiltOf(plan) ? [el('small', { text: T.manners })] : []), ...(on.length ? on.map((id) => el('p', { class: 'kn-soft', text: `${TILTS[id].pitch} ${TILTS[id].rule}` })) : [el('p', { class: 'kn-soft', text: T.fairly })]));
      });
      return el('section', {}, el('h3', { text: T.title }), el('div', { class: 'kn-picker', attrs: { role: 'group', 'aria-label': T.title } }, fair, ...rows.map((r) => r.node)), words);
    }
    const choices = el('div', { class: 'ht-choices' },
      ...(tour ? [two()] : [choice('What is it?', [...events], (id) => EVENTS[id].label, (id) => EVENTS[id].pitch, () => plan.event, (id) => { plan = { ...plan, event: id }; })]), ...(tour ? [ground()] : []), twist,
      choice<PurseId>('What do they win?', purses, (id) => `${PURSES[id].crowns} crowns`, (id) => `${PURSE_TEXT[id].label}. ${PURSE_TEXT[id].pitch}`, () => plan.purse, (id) => { plan = { ...plan, purse: id }; },
        nextPurse && `For a ${PURSES[nextPurse].crowns} crown purse, your tourney has to be: “${FAME[PURSES[nextPurse].fame]}”.`),
      choice<GateId>('What does it cost to get in?', ['free', 'fair', 'cheeky'], (id) => GATE_TEXT[id].label, (id) => GATE_TEXT[id].pitch, () => plan.gate, (id) => { plan = { ...plan, gate: id }; }),
      choice<ExtraId>('And to look at?', Object.keys(EXTRAS) as ExtraId[], (id) => EXTRA_TEXT[id].label, extraWords, () => plan.extra, (id) => { plan = { ...plan, extra: id }; }), ...(tour ? [supper(), tilt()] : []));
    function draw(): void {
      const g = desk.game(), there = atYours(g, plan), f = forecast(there, g.house.renown, g.hosting.fame, showRenown(g));
      told = false; ends.replaceChildren(send.node); redraws.forEach((r) => r()); twist.hidden = !canTwist(plan.event);
      view.replaceChildren(picture(g, f.crowd, plan.extra));
      figures.replaceChildren(sums(['Who comes', `about ${f.crowd}`], ['You pay', crowns(f.cost)], ['They pay you', el('span', {}, 'about ', crowns(f.takings))], ['Renown', `about ${f.renown < 0 ? '−' : ''}${Math.abs(f.renown)}`], ['The day out', stars(f.stars)]), listed(f.from),
        ...(there.seats === undefined ? [] : [f.away ? toned('bad', `${fill(WORDS.room, { n: there.seats })} ${fill(WORDS.away, { n: f.away })}`) : el('small', { text: fill(WORDS.room, { n: there.seats }) })]),
        ...(there.late ? [toned('good', WORDS.late)] : []), ...leadsTo(g, f.stars, there.seats));
      send.block(whyNotHold(g, plan));
    }
    node.replaceChildren(screen({
      title: 'Host a tourney', status: [crowns(house.crowns), el('span', { text: `For week ${day}` })],
      body: [el('div', { class: 'ht' }, el('div', { class: 'ht-side ht-plan' }, view, figures, el('p', { class: 'kn-soft', text: `${FAME[hosting.fame]}. ${tour ? `All seven houses come, and it counts for points like any other stage. ${WORDS.home}` : 'One of your knights can enter, and what they win stays in the house.'}` })), choices), ...past(game)],
      left: [button('Your showground', () => desk.go('grounds')).node], right: [ends],
    }));
    draw();
  }

  /** What this many stars would lead to. */
  function leadsTo(game: Game, n: number, seats: number | undefined): HTMLElement[] {
    const grade = gradeOf({ stars: n, ...(seats === undefined ? {} : { seats }) }), { held } = game.hosting, last = held.find((h) => h.season === game.house.season - 1);
    return seats === undefined ? [] : grade === 'bad' ? [toned('bad', `${WORDS.after.bad}${last && gradeOf(last) === 'bad' ? ` ${WORDS.after.again}` : ''}`)] : grade === 'good' ? [toned('good', WORDS.after.good)] : [el('small', { text: WORDS.after.good })];
  }

  // ── Not now ──────────────────────────────────────────────────────────────
  function shut(why: string): void {
    const game = desk.game();
    node.replaceChildren(screen({ title: 'Host a tourney', body: [el('div', { class: 'ht' }, picture(game, 0, 'none'), el('div', { class: 'ht-count' }, el('h2', { text: 'Not just now' }), el('p', { text: why }), el('p', { class: 'kn-soft', text: `Once a season the tour comes to you. You put up the prize, everybody comes, and they pay to get in.` }))), ...past(game)] }));
  }

  // ── Paid for, and waiting ────────────────────────────────────────────────
  function waiting(): void {
    const game = desk.game(), booked = game.hosting.booked!, offer = offerIn(game, booked.offerId)!, { running } = game.competitions, riding = running?.offer.id === offer.id;
    const f = forecast(onTheDay(game, booked), game.house.renown, game.hosting.fame, showRenown(game)), today = booked.week === game.house.week;
    const enter = button(riding ? 'Carry on' : offer.stage ? 'To the day' : 'Choose who goes', () => (riding ? desk.go('contest') : desk.go(offer.stage ? 'stage' : 'entry', offer.stage ? '' : offer.id)), { kind: 'main' });
    if (!riding && !offer.stage) enter.block(running ? 'Finish the one you are in first' : canEnter(game, offer) ? null : 'Nobody can enter just now');
    const without = button('Hold it without one', () => { const done = holdTourney(desk.game()); if (!done) return; desk.set(done.game); desk.saveNow(); show(); });
    node.replaceChildren(screen({
      title: textOf(offer).title, status: [el('span', { text: today ? 'Today' : `Week ${booked.week}` })],
      body: [el('div', { class: 'ht' }, picture(game, today ? f.crowd : 0, booked.extra), el('div', { class: 'ht-count' },
        el('h2', { text: today ? 'They are at the gate' : `Everything is ready for week ${booked.week}` }), el('p', { text: textOf(offer).pitch }),
        ...(offer.twist ? [el('p', { text: TWISTS[offer.twist].rule })] : []),
        sums(['Coming', `about ${f.crowd}`], ...(f.away ? [['Turned away', `about ${f.away}`] as const] : []), ['First prize', crowns(offer.hosted!.prizes[0]!.crowns)], ['To look at', EXTRA_TEXT[booked.extra].label], ...(booked.tilts?.length ? [['For your own', booked.tilts.map((t) => TILTS[t].label).join(', ')] as const] : [])),
        ...(today ? atTheFront(game) : []), el('p', { class: 'kn-soft', text: today ? (offer.stage ? 'Three things to win, and everybody is on your lawn.' : 'Send one of your own in, or just stand at the front and wave.') : 'It is on the calendar. Keep somebody fit for it.' })))],
      ...(today ? { left: riding || offer.stage ? [] : [without.node], right: [enter.node] } : {}),
    }));
  }

  /** What it led to, and who minds. */
  function ledTo(game: Game, h: Held): HTMLElement[] {
    const grade = gradeOf(h), names = (all: readonly HouseId[]): string => list(all.map((o) => houseName(game, o)));
    return grade === 'good' ? [toned('good', WORDS.after.wentWell)] : grade === 'bad' ? [toned('bad', `${fill(WORDS.after.wentBadly, { who: names(h.cooler ?? []) })} ${lostStage(game.hosting.held, h.season + 1) ? WORDS.after.twice : WORDS.after.once}`)] : [];
  }

  // ── The count ────────────────────────────────────────────────────────────
  function count(h: Held): void {
    const game = desk.game(), { champion: c } = h, extra = EXTRA_TEXT[h.extra], net = h.gateMoney + h.stall + h.won - h.damage - h.cost, [from, to] = h.fame;
    node.replaceChildren(screen({
      title: h.title, status: [stars(h.stars)],
      body: [el('div', { class: 'ht' }, el('div', { class: 'ht-side' }, picture(game, h.crowd, h.mishap ? 'none' : h.extra),
        el('div', { class: 'kh-who' }, face(withReaction(c, 'victory'), c.house, 56), el('div', {}, el('h3', { text: `${c.name} won it` }), el('p', { class: 'kn-soft', text: c.mine ? 'One of yours. You looked very surprised.' : 'And told everyone on the way home how generous you are.' })))),
      el('div', { class: 'ht-count' }, el('h2', { text: VERDICTS[h.stars - 1]! }), h.mishap ? toned('bad', extra.badly) : el('p', { text: extra.well }), ...atTheFront(game),
        ...(h.caught ? [toned('bad', `${WORDS.tilt.caught} ${WORDS.tilt.cost}`)] : noticed(h) ? [toned('good', WORDS.tilt.away)] : []), listed(starsFrom(h, h.mishap, (h.away ?? 0) / (h.crowd + (h.away ?? 0)), h.caught)),
        sums(['Came through the gate', String(h.crowd)], ...(h.away ? [['Turned away', String(h.away)] as const] : []), ['Gate money', crowns(h.gateMoney)], ...(h.stall ? [['Pies', crowns(h.stall)] as const] : []), ...(h.won ? [['Won by your own knight', crowns(h.won)] as const] : []),
          ...(h.damage ? [['Damage', change(-h.damage, 'crowns')] as const] : []), ['What it cost you', crowns(h.cost)], ['All told', change(net, 'crowns')], ['For holding it', change(h.renown, 'renown')]),
        to === from ? el('p', { text: `Your tourney: ${FAME[to]!.toLowerCase()}, as before.` }) : toned(to > from ? 'good' : 'bad', `Your tourney is now: ${FAME[to]!.toLowerCase()}. ${to > from ? 'More will come next time.' : 'Fewer will come next time.'}`), ...ledTo(game, h))), ...past(game, h)],
      right: [button(desk.game().stages.trip?.how === 'host' ? 'Carry on' : 'Home', () => (desk.game().stages.trip?.how === 'host' ? desk.go('stage') : desk.home()), { kind: 'main' }).node],
    }));
  }

  function show(): void {
    const booked = desk.game().hosting.booked;
    // Over already, with or without one of yours in it, and only waiting to be counted.
    if (booked && (finishedIn(desk.game(), booked.offerId) || offerIn(desk.game(), booked.offerId)?.stage)) { const done = holdTourney(desk.game()); if (done) { desk.set(done.game); desk.saveNow(); count(done.held); return; } }
    const { hosting, house } = desk.game(), last = hosting.held[hosting.held.length - 1], why = whyNoTourney(desk.game()), weeks = mayChoose(desk.game());
    if (weeks.length) { choosing(weeks); return; }
    if (hosting.booked) waiting();
    else if (last?.season === house.season) count(last);
    else if (why) shut(why);
    else planning();
  }
  show();
  return { node };
}
