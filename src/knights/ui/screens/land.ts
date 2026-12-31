// src/knights/ui/screens/land.ts — your land: what families pay, what there is to eat, and how everybody feels about it.
// The rules are src/knights/game/estate.ts and moods.ts. Changing the dues takes two taps, because it can only be done once a season.
import { el } from '../../../ui/dom';
import { CLAIM_WORDS } from '../../claims';
import { DUES, DUES_IDS, ESTATE_WORDS as W, HARVEST, type DuesId } from '../../estate';
import { FAMILIES, FAMILY_WORDS, type FamilyId } from '../../families';
import { againstYou, atRisk, halfBread, hardYear, whyNotHalf, buyGrain, cantPay, claimsOpen, duesAt, freePlots, harvestSupper, homeOf, isRaw, larder, moodOf, oldHands, payers, runName, runPays, setDues, strikeLeft, supperTakes, theirClaim, whyNoSupper, whyNotDues, type Desk, type Game, type OpenScreen } from '../../game';
import { weekFor } from '../../house';
import { MOVES } from '../../loyalty';
import { RAID_WORDS, UNREST_WORDS } from '../../trouble';
import { whatTheyDo, whatTheyTeach } from '../brings';
import { crowns, face } from '../faces';
import { mark } from '../marks';
import { moodOfThem, type Asked } from '../moods';
import { button, screen, toned } from '../parts';
import { SEAT_WORDS } from '../../seat';
import { houseNamed } from '../houseNames';
import { TROUBLE_CSS, unrestCard } from '../trouble';
import { familyLook } from '../villagers';
import { plural } from '../words';

export const LAND_CSS = `
.kh .kh-land { display: grid; gap: 14px; }
.kh .kh-land > section { display: grid; gap: 10px; }
.kh .kh-dues { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--kn-size-gap); }
.kh .kh-dues .kn-btn { justify-content: flex-start; padding: 10px 12px; }
.kh .kh-dues .kn-btn[aria-pressed="true"] small { color: inherit; }
.kh .kh-dues .is-sure { border: 2px dashed var(--kn-gold); }
.kh .kh-grain { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 6px 16px; margin: 0; }
.kh .kh-grain dt { font-size: var(--kn-text-small); color: var(--kn-soft); }
.kh .kh-grain dd { font: 400 var(--kn-text-title)/1.05 var(--kn-pixel); }
.kh .kh-tenants { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 10px; align-items: start; }
.kh .kh-tenants > li { display: grid; gap: 8px; }
`;

/** Where they live and what they do for you, in one line. */
function doing(game: Game, id: FamilyId): string {
  const home = homeOf(game, id), runs = (game.village.runs ?? []).filter((r) => r.by === id);
  return [home ? FAMILY_WORDS.lives(home) : FAMILY_WORDS.barn, ...runs.map((r) => W.at(runName(game, r).toLowerCase(), runPays(game, r)))].join('. ');
}

export function open(desk: Desk<Game>): OpenScreen {
  const dues = el('section', { class: 'kn-card' }), grain = el('section', { class: 'kn-card' }), claims = el('section', { class: 'kn-card' }), people = el('section'), unrest = el('div'), seat = el('section', { class: 'kn-card' }), status = el('span');
  let sure: DuesId | null = null, asked: { id: FamilyId; much: Asked } | null = null;

  function drawDues(game: Game): void {
    const { dues: now } = game.estate, blocked = whyNotDues(game), n = payers(game).length, others = game.families.here.map((s) => s.id).filter((id) => { const home = homeOf(game, id); return id !== 'hobb' && home && !isRaw(game, home); }), hit = others.filter((id) => cantPay(game, id) === 'ruined').length, sulk = strikeLeft(game) ? 0 : others.length - hit - n, empty = freePlots(game).length;
    const choices = DUES_IDS.map((id) => {
      const { name, about } = W.dues[id], on = id === now, check = sure === id;
      const b = button(check ? `Sure? ${name}` : name, () => {
        if (on) { sure = null; draw(); return; }
        if (!check) { sure = id; draw(); dues.querySelector<HTMLElement>('.is-sure')?.focus({ preventScroll: true }); return; }
        sure = null;
        const done = setDues(desk.game(), id);
        if (done.ok) { desk.set(done.game); desk.say(W.set(id)); } else desk.say(done.message);
      }, { note: check ? W.sure : about, class: check ? 'is-sure' : '' });
      if (on) { b.node.setAttribute('aria-pressed', 'true'); b.node.querySelector('.kn-label')!.prepend(mark('chosen')); } else if (blocked) b.block(blocked);
      b.node.querySelector('small')!.before(el('span', {}, ...(n ? [crowns(duesAt(game, id)), ` a week, ${W.rate(DUES.rate[id])}`] : [crowns(DUES.rate[id]), ' a week from each plot'])));
      return b.node;
    });
    dues.replaceChildren(el('h2', { text: 'Dues' }), el('p', {}, ...(n ? [`${W.paying(n)} `] : sulk ? [] : [`${W.nobodyPays} `]), ...(sulk ? [toned('bad', W.sulking(sulk)), ' '] : []), ...(strikeLeft(game) ? [toned('bad', UNREST_WORDS.strike(strikeLeft(game))), ' '] : hit ? [toned('bad', RAID_WORDS.excused(hit)), ' '] : []), W.once), el('div', { class: 'kh-dues', attrs: { role: 'group', 'aria-label': 'Dues' } }, ...choices),
      el('p', { class: 'kn-soft', text: `${empty ? `${W.empty(empty)} ` : ''}${W.hobbFree}` }));
  }

  /** What a hard year says: that it is coming, that it is here, or who won't see the end of it. */
  function hard(game: Game): HTMLElement[] {
    const risk = atRisk(game), reaped = weekFor(game.house, HARVEST.week), half = game.estate.half === game.house.season;
    return !hardYear(game) ? [] : [el('p', {}, half ? toned('good', W.halfOn) : toned('bad', risk ? W.risk(risk.name) : game.house.week <= reaped ? W.omenCard(reaped) : W.hardCard))];
  }
  function drawGrain(game: Game): void {
    const l = larder(game), { harvest, short } = game.estate, { season, week } = game.house, reaped = weekFor(game.house, HARVEST.week), hungry = short === season;
    const fact = (name: string, n: string): HTMLElement => el('div', {}, el('dt', { text: name }), el('dd', { text: n }));
    const says = hungry ? toned('bad', W.short) : l.needs === 0 ? el('span', { text: W.after }) : l.short ? toned('bad', W.shortBy(l.short)) : toned('good', W.plenty);
    // Each button is the whole job: what is missing, or as much of it as there is money for.
    const can = Math.floor(game.house.crowns / l.price), sacks = Math.min(l.short, Math.max(1, can));
    const buy = button(W.buy(sacks), () => { const done = buyGrain(desk.game(), sacks); if (done.ok) desk.set(done.game); else desk.say(done.message); }, { note: `${sacks * l.price} crowns, ${l.price} a sack` });
    if (can < 1) buy.block(W.poor(l.price, game.house.crowns));
    const supper = button(W.supper, () => { const done = harvestSupper(desk.game()); if (done.ok) { desk.set(done.game); desk.say(W.supperNews); } else desk.say(done.message); }, { note: W.supperMore(supperTakes(game)) });
    supper.block(whyNoSupper(game));
    const half = button(W.half, () => { const done = halfBread(desk.game()); if (done.ok) { desk.set(done.game); desk.say(W.halfNews); } else desk.say(done.message); }, { note: W.halfMore(-MOVES.halfBread!.points) });
    const from = harvest?.season === season ? harvest : null;
    const facts = el('dl', { class: 'kh-grain' }, fact('In the barn', W.sacks(l.store)), ...(week <= reaped ? [fact(`Harvest, week ${reaped}`, `about ${l.coming}`)] : []), fact('Winter eats', W.sacks(l.needs)), fact('To feed', plural(l.mouths, 'mouth')));
    const harvestNote = el('p', { class: 'kn-soft', text: from ? W.from(from.plots, from.hands, from.town, from.weather) : W.prices });
    const choices = el('div', { class: 'kh-row' }, ...(l.short && (!hungry || hardYear(game)) ? [buy.node] : []), ...(whyNotHalf(game) ? [] : [half.node]), supper.node);
    const details = [el('p', {}, says), harvestNote];
    grain.replaceChildren(el('h2', { text: 'Grain' }), ...(atRisk(game)
      ? [...hard(game), choices, facts, ...details]
      : [facts, ...hard(game), ...details, choices]));
  }

  function drawPeople(game: Game): void {
    // Whoever is worst off first: they are the ones to do something about.
    const all = [...game.families.here].sort((a, b) => moodOf(game, a.id).now - moodOf(game, b.id).now);
    people.replaceChildren(el('h2', { text: 'Who lives here' }), el('ul', { class: 'kh-tenants' }, ...all.map(({ id }) => {
      const name = FAMILY_WORDS.up(FAMILIES[id].name);
      return el('li', { class: 'kn-card', attrs: { 'data-family': id, 'aria-label': name } },
        el('div', { class: 'kh-who' }, face(familyLook(id), game.house.colours, 48), el('div', {}, el('h3', { text: name }), el('p', { class: 'kn-soft', text: `${doing(game, id)}.` }))),
        moodOfThem(game, id, asked?.id === id ? asked.much : 'nothing', (much) => {
          asked = { id, much }; draw();
          const card = people.querySelector(`[data-family="${id}"]`);
          card?.querySelector<HTMLElement>('.kh-loyal .kn-btn')?.focus({ preventScroll: true }); card?.scrollIntoView({ block: 'nearest' });
        }), ...whatTheyDo(game, id, (next) => desk.set(next)));
    }), ...oldHands(game).map((o) => el('li', { class: 'kn-card', attrs: { 'aria-label': o.title } }, el('div', { class: 'kh-who' }, face(o.figure, o.from ?? game.house.colours, 48), el('div', {}, el('h3', { text: o.title }), el('p', { class: 'kn-soft', text: `${FAMILY_WORDS.lives(o.plot)}.` }))), ...whatTheyTeach(game, o)))));
  }

  /** The way to the claims, and whatever is going on there. */
  function drawClaims(game: Game): void {
    const a = againstYou(game);
    claims.hidden = !claimsOpen(game);
    claims.replaceChildren(el('h2', { text: CLAIM_WORDS.land }), a ? el('p', {}, toned('bad', theirClaim(game, a))) : el('p', { class: 'kn-soft', text: CLAIM_WORDS.landPitch }), el('div', { class: 'kh-row' }, button(CLAIM_WORDS.see, () => desk.go('claims')).node));
  }

  /** How safely you are standing, and the way to the page about it. */
  function drawSeat(game: Game): void {
    const { away, step } = game.seat, { name, about } = SEAT_WORDS.step[step];
    seat.replaceChildren(el('h2', { text: SEAT_WORDS.land.title }), el('p', {}, away ? toned('bad', SEAT_WORDS.away.says(houseNamed(away.house))) : toned(step === 'steady' ? 'good' : step === 'shaky' ? 'bad' : 'mixed', `${name}. ${about}`)), el('div', { class: 'kh-row' }, button(away ? SEAT_WORDS.land.barn : SEAT_WORDS.land.see, () => desk.go('seat')).node));
  }

  function draw(): void {
    const game = desk.game();
    status.replaceChildren(crowns(game.house.crowns));
    drawDues(game); drawGrain(game); drawClaims(game); drawPeople(game); drawSeat(game);
    // Somebody else is collecting the dues.
    if (game.house.turnedOut) for (const part of [dues, grain, claims]) part.hidden = true; else { dues.hidden = false; grain.hidden = false; }
    unrest.replaceChildren(...unrestCard(desk)); unrest.hidden = !unrest.childElementCount;
  }
  draw();
  // If someone won't make it through this week, open at the grain, even on a small phone.
  const turnedOut = desk.game().house.turnedOut;
  const stores = !turnedOut && atRisk(desk.game()) ? [grain, unrest, dues] : [unrest, ...(turnedOut ? [seat] : []), dues, grain];
  const node = screen({ title: 'Your land', status: [status], body: [el('style', { text: LAND_CSS + TROUBLE_CSS }), el('div', { class: 'kh-land' }, ...stores, claims, ...(turnedOut ? [] : [seat]), people)] });
  return { node, changed: draw };
}
