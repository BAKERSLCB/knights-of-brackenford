// src/knights/ui/screens/knights.ts — your knights: a list down the left, one in full on the right. `about` is a knight's id.
import { el, hintScroll } from '../../../ui/dom';
import { bondText, TOGETHER } from '../../bonds';
import { admirersOf, BECAUSE_OF, captainOf, heroOf } from '../../captain';
import { asSeen, grewUpAs, giveRaise, ifCaptain, crashOf, fetchNow, hasPlume, ifTheyWent, inTalks, isKnown, isOpen, isUnderpaid, legsIn, makeCaptain, makeUp, oathOn, pageOf, pupilsOf, raisedHere, retiring, rippleText, sendAway, soupAt, whyLoyal, whyNotCaptain, wordOn, type Desk, type Game, type OpenScreen } from '../../game';
import { BOOKS, HAND } from '../../delve';
import { FAMILIES } from '../../families';
import { askingWage, dayOf, downTheHole, knightIn, letGo, overallOf, spend, TRAINING, turnOf, wageBill, whereabouts, type HouseKnight } from '../../house';
import { ageOf, horseLegs, isHorse, knowsRider, thingIn } from '../../armoury';
import { AMBITIONS, isRestless, LOYALTY, LOYALTY_NAMES, loyaltyWord, MEANS } from '../../loyalty';
import { weeksUntil } from '../../tourney';
import { PAGE_WORDS } from '../../pages';
import { argument, knownAs, learns, OATHS, sulking, trait } from '../../people';
import { crowns, face } from '../faces';
import { STAGE_WORDS } from '../../stages';
import { contractText } from './contract';
import { signed } from '../marks';
import { training, trainingButton } from '../training';
import { button, screen, toned } from '../parts';
import { oathWords, promiseWords, statList, traitList, yearsText } from '../people';
import { legsText, LEGS_WORDS, list, plural } from '../words';

const where = (game: Game, k: HouseKnight, hasButton: boolean): HTMLElement => {
  const at = whereabouts(game.house, k.id);
  if (downTheHole(game.house, k.id)) return el('span', { class: 'kn-soft', text: BOOKS.errand });
  return at.at === 'hurt' ? toned('bad', `In the infirmary, ${plural(at.weeks, 'week')} left`) : el('span', { text: at.at === 'busy' ? `Busy: ${at.errand.title}` : sulking(k, turnOf(game.house)) ? 'At home, and sulking' : learns(k.age) ? hasButton ? 'At home' : 'At home, and training' : 'At home, keeping a hand in' });
};

/** Whom they feel strongly about, and what that does to a quest. Nothing at all for most of a new house. */
function tie(k: HouseKnight, all: readonly HouseKnight[]): HTMLElement[] {
  const text = bondText(k, all), feeling = k.bond?.feeling;
  if (!text || !feeling) return [];
  return [el('p', { class: 'kh-tie' }, feeling === 'rivals' ? el('b', { text }) : toned(feeling === 'friends' ? 'good' : 'bad', text), ` ${TOGETHER[feeling]}`)];
}

/** Who to show first: anybody with something to say about an oath or a promise, or whoever is at the top. */
function upset(game: Game): HouseKnight {
  const { knights } = game.house, at = (now: string): HouseKnight | undefined => knights.find((k) => oathOn(game, k)?.now === now);
  return knights.find((k) => wordOn(game, k)?.atRisk) ?? at('sulking') ?? at('atRisk') ?? knights[0]!;
}

/** The horse they usually have. The one they came with is only a picture: horses are the house's. */
function ridesWhat({ armoury, house }: Game, k: HouseKnight): string {
  const t = thingIn(armoury, armoury.wearing[k.id]?.horse);
  if (!isHorse(t)) return 'Rides whatever the village lends.';
  const legs = horseLegs(t);
  return `Rides ${t.horse.name}, a ${t.horse.coat}, ${ageOf(t.horse, dayOf(house))} years old${knowsRider(t, k.id) ? ', who knows them' : ''}${legs === 'tired' || legs === 'spent' ? `. ${LEGS_WORDS[legs]} just now` : ''}.`;
}

/** How old they are, and what that means. */
function yearsOfTheirs(game: Game, k: HouseKnight): HTMLElement {
  const last = retiring(game, k.id), text = yearsText(k.age, last);
  return el('p', {}, last ? toned('mixed', text) : text);
}

/** For the list: whether their contract is ending, whether they are tired or, if not, whether this is their last season. */
function inShort(game: Game, id: string): string {
  const legs = legsIn(game, id), k = knightIn(game.house, id);
  if (downTheHole(game.house, id)) return BOOKS.errand.toLowerCase();
  if (k && (k.contract.over || inTalks(game, k))) return 'contract ending';
  return retiring(game, id) && (legs === 'fresh' || legs === 'fine') ? 'last season' : LEGS_WORDS[legs].toLowerCase();
}

/** How tired they are, what it costs them, and how long at home would put it right. */
function legsOf(game: Game, k: HouseKnight): HTMLElement {
  const legs = legsIn(game, k.id), weeks = weeksUntil('fine', game.legs.tiredness[k.id], k.age, soupAt(game.house));
  if (legs === 'fresh' || legs === 'fine') return el('p', { text: `${LEGS_WORDS[legs]}. ${legsText([k.name], legs)}` });
  return el('p', {}, toned('bad', legsText([k.name], legs)), ...(downTheHole(game.house, k.id) ? [] : [` ${plural(weeks, 'week')} at home would put that right.`]));
}

/** How much of the answer to "why?" is showing. */
type Asked = 'nothing' | 'most' | 'all';
/** How loyal they are, what that means, and why once you ask. The word itself is the button. */
function loyaltyOf(game: Game, k: HouseKnight, asked: Asked, ask: (next: Asked) => void): HTMLElement {
  const word = loyaltyWord(k.loyalty.now), low = isRestless(k.loyalty), means = MEANS[word].split('{name}').join(k.name), open = asked !== 'nothing';
  const why = button(LOYALTY_NAMES[word], () => ask(open ? 'nothing' : 'most'), { note: open ? 'Hide why' : 'Why?' });
  why.node.setAttribute('aria-expanded', String(open));
  return el('div', { class: 'kh-loyal' }, el('div', { class: 'kh-row' }, why.node, low ? toned('bad', means) : el('p', { text: means })), ...(open ? [reasonsFor(game, k, asked, ask)] : []));
}

/** What has moved it, whatever moved it most first. Three to begin with, and every last one if you ask again. */
function reasonsFor(game: Game, k: HouseKnight, asked: Asked, ask: (next: Asked) => void): HTMLElement {
  const all = whyLoyal(game, k), shown = asked === 'all' ? all : all.slice(0, LOYALTY.reasons), more = all.length - shown.length, { now, from } = k.loyalty;
  return el('div', { class: 'kh-why' },
    el('p', { text: `Loyalty ${now} out of 100. It started at ${from}.${all.length ? '' : ' Nothing has happened to change it yet.'}` }),
    ...(all.length ? [el('ul', {}, ...shown.map((r) => el('li', {}, toned(r.points > 0 ? 'good' : 'bad', signed(r.points)), el('span', { text: `${r.text}${r.double ? ' Counts double, because of what they want most.' : ''}` }))))] : []),
    ...(more ? [button(`Show ${more} more`, () => ask('all')).node] : []));
}

/** The one thing they want, how to give it to them, and what it makes them touchy about. */
function wantOf({ loyalty: { wants } }: HouseKnight): HTMLElement {
  const { short, how, double } = AMBITIONS[wants];
  return el('div', { class: 'kh-want' }, el('p', {}, 'Wants most: ', el('b', { text: short })), el('p', { class: 'kn-soft', text: `${how} ${double}` }));
}

/** How long they are yours for, and the way to a new contract once they will talk about one. */
function contractOf(desk: Desk<Game>, k: HouseKnight): HTMLElement {
  const game = desk.game(), text = contractText(game, k), met = k.contract.met !== undefined, talks = inTalks(game, k);
  return el('div', { class: 'kh-row' }, talks || k.contract.over ? toned('bad', met ? `${text} Another house has met the release price.` : text) : el('span', { text }), ...(k.contract.release && !met ? [el('span', { class: 'kn-soft', text: `Release price ${k.contract.release} crowns` })] : []),
    ...(talks ? [button('Talk about a new one', () => desk.go('contract', k.id), { note: 'See what they ask' }).node] : []));
}

/** Who leads, whom this one looks up to, and who looks up to them: one unhappy knight can be a problem for the whole house. */
function following(desk: Desk<Game>, k: HouseKnight, sure: boolean, ask: (sure: boolean) => void): HTMLElement {
  const game = desk.game(), { knights } = game.house, captain = captainOf(knights), hero = heroOf(k, knights), fans = admirersOf(k.id, knights).map((o) => o.name);
  const choose = button(sure ? `Sure? ${k.name} for captain` : 'Make captain', () => {
    if (captain && !sure) { ask(true); return; }
    const done = makeCaptain(desk.game(), k.id);
    if (done.ok) { desk.set(done.game); desk.say(`${k.name} is your captain.`); } else desk.say(done.message);
    ask(false);
  }, { note: captain ? `Instead of ${captain.name}` : 'You have no captain yet' });
  choose.block(whyNotCaptain(game, k.id));
  return el('div', { class: 'kh-want kh-following' },
    ...(fans.length ? [el('p', {}, el('b', { text: `${list(fans)} ${fans.length === 1 ? 'looks' : 'look'} up to ${k.name}.` }), ` They feel a third of whatever moves ${k.name}\u2019s loyalty.`)] : []),
    ...(hero ? [el('p', { text: `Looks up to ${hero.name}, ${BECAUSE_OF[k.hero!.over]}.` })] : []),
    captain === k ? el('p', {}, el('b', { text: 'Your captain.' }), ` Everybody feels a tenth of whatever moves ${k.name}\u2019s loyalty.`)
      : el('div', { class: 'kh-row' }, choose.node, ...(sure ? [toned('bad', rippleText(ifCaptain(game, k.id) ?? []))] : [])));
}

/** Who taught them, if they were a page here, whom they are teaching and whom they have taught. */
function schooling(desk: Desk<Game>, k: HouseKnight): HTMLElement[] {
  const game = desk.game(), land = grewUpAs(k.id), was = raisedHere(game, k.id), now = pageOf(game, k.id), done = pupilsOf(game, k.id).map((r) => r.name);
  return [...(land ? [el('p', { text: PAGE_WORDS.fromLand(FAMILIES[land.family].name) })] : []), ...(was ? [el('p', { text: PAGE_WORDS.grewUp(was.by?.name ?? null, was.trait ? trait(was.trait).name : null) })] : []), ...(done.length ? [el('p', { text: PAGE_WORDS.taught(list(done)) })] : []),
    ...(now ? [el('div', { class: 'kh-row' }, el('span', { text: PAGE_WORDS.teaching(now.who.name, now.who.age) }), button('See the pages', () => desk.go('pages')).node)] : [])];
}

/** What you swore to them, how it is going, and the way out of it. */
function promise(desk: Desk<Game>, k: HouseKnight, draw: () => void): HTMLElement[] {
  const game = desk.game(), o = oathOn(game, k);
  if (!o || !k.oath) return [];
  const pay = button('Pay to end the oath', () => {
    const done = makeUp(desk.game(), k.id);
    if (done.ok) { desk.set(done.game); desk.say(`${k.name} has torn up the small print, and kept the pieces.`); } else desk.say(done.message);
    draw();
  }, { note: `${o.owes} crowns, what it took off the fee` }), may = spend(game.house, o.owes, '');
  pay.block(downTheHole(game.house, k.id) ? BOOKS.errand : may.ok ? null : may.message);
  return [el('h3', { text: 'You gave your word' }), oathWords(k.oath.id), ...(o.now === 'sulking' ? [el('p', { text: argument(k.oath, k.name) })] : []),
    el('div', { class: 'kh-row' }, o.now === 'kept' ? toned('good', 'Kept so far') : toned('bad', o.now === 'sulking' ? `Broken. Won’t train for ${plural(o.weeks, 'week')}` : `Will be broken when the week ends. That means ${plural(OATHS.sulk, 'week')} of sulking`), pay.node)];
}

/** What you promised them, how long you have, and the raise if it was one. */
function wordTo(desk: Desk<Game>, k: HouseKnight, draw: () => void): HTMLElement[] {
  const game = desk.game(), w = wordOn(game, k);
  if (!w) return [];
  const { raise } = w, give = raise === null ? [] : [button('Give the raise', () => {
    const done = giveRaise(desk.game(), k.id);
    if (done.ok) { desk.set(done.game); desk.say(`${k.name} has the raise you promised, and has told the horse.`); } else desk.say(done.message);
    draw();
  }, { note: `${raise} more a week, for good` }).node];
  return [el('h3', { text: 'You gave your word' }), promiseWords(w),
    el('div', { class: 'kh-row' }, w.atRisk ? toned('bad', 'Will be broken when this week ends. Everybody at home will see') : el('span', { text: w.weeks === 1 ? 'Settled when this week ends' : `${plural(w.weeks, 'week')} to go` }), ...give)];
}

/** Whoever is down the hole is there on the list, but faint. */
const CSS = '.kh .kh-pick.is-below > :first-child { opacity: .5; }';

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  let shown = about && knightIn(desk.game().house, about) ? about : upset(desk.game()).id, sure = false, leading = false, asked: Asked = 'nothing';
  const rows = el('div', { class: 'kh-roster', attrs: { role: 'group', 'aria-label': 'Your knights' } }), card = el('section', { class: 'kn-card kh-knight' }), purse = el('span');

  let practice: OpenScreen | null = null;
  function back(): void {
    if (!practice) { desk.home(); return; }
    practice.close?.(); practice = null; root.replaceChildren(node); draw();
    card.querySelector<HTMLElement>('.kh-training .kn-btn')?.focus({ preventScroll: true });
  }
  function practise(k: HouseKnight): void {
    practice = training(desk, k, back); root.replaceChildren(practice.node);
    practice.node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
  }
  function draw(): void {
    const game = desk.game(), { house } = game, k = knightIn(house, shown) ?? house.knights[0]!;
    purse.replaceChildren(`${house.knights.length} knights, `, crowns(wageBill(house)), ' a week');
    rows.replaceChildren(...house.knights.map((o) => el('button', { class: `kn-btn kn-plain kh-pick${downTheHole(house, o.id) ? ' is-below' : ''}`, attrs: { type: 'button', 'aria-pressed': String(o === k) }, onClick: () => { shown = o.id; sure = false; leading = false; asked = 'nothing'; draw(); card.scrollTop = 0; } },
      face(asSeen(game, o), house.colours, 44), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label', text: o.name }), el('small', { text: `${o.captain ? 'Captain' : o.order}, ${whereabouts(house, o.id).at === 'hurt' ? 'hurt' : sulking(o, turnOf(house)) && !downTheHole(house, o.id) ? 'sulking' : inShort(game, o.id)}` }),
        isRestless(o.loyalty) ? toned('bad', LOYALTY_NAMES[loyaltyWord(o.loyalty.now)]) : el('small', { text: LOYALTY_NAMES[loyaltyWord(o.loyalty.now)] })),
      el('b', { class: 'kn-big kh-rated' }, el('span', { class: 'kn-spoken', text: 'Rated ' }), String(overallOf(o))))));
    const go = button(sure ? 'Sure? They won’t be back' : 'Send them away', () => {
      if (!sure) { sure = true; leading = false; draw(); card.querySelector('.kh-go')?.scrollIntoView({ block: 'end' }); return; }
      const done = sendAway(desk.game(), k.id), next = house.waiting[0]; sure = false;
      if (done.ok) {
        desk.set(done.game);
        desk.say(`${k.name} has gone. That saves ${k.wage} crowns a week.${next ? ` ${next.name} gets the bed.` : ''}`);
      } else desk.say(done.message);
      draw();
    }, { kind: 'careful', note: k.promise?.id === 'stay' ? 'Breaks your word to them' : sure && k.finds?.length ? `Takes ${list(k.finds.map((f) => f.name))} too` : `Saves ${k.wage} crowns a week` });
    const may = letGo(house, k.id);
    go.block(may.ok ? null : may.message);
    // A promise that is about to be broken comes first, so nobody has to look for it.
    const { record: r } = k, crash = crashOf(game, k.id), word = wordTo(desk, k, draw), late = wordOn(game, k)?.atRisk === true, felt = sure ? rippleText(ifTheyWent(game, k.id) ?? []) : '';
    const lesson = trainingButton(game, k, () => practise(k));
    const horse = el('p', { class: 'kn-soft', text: `${k.background ? `${k.background} ` : ''}${ridesWhat(game, k)}` });
    card.replaceChildren(
      el('div', { class: 'kh-who' }, face(asSeen(game, k), house.colours, 84), el('div', {}, el('h2', { text: k.title }), el('p', { text: `${k.byname ? `${knownAs(k)}. ` : ''}${k.order}, rated ${overallOf(k)}` }), el('p', {}, where(game, k, !!lesson.length)), ...(lesson.length ? [] : [horse]))),
      ...(late ? word : []),
      ...(lesson.length ? [...lesson, horse] : []),
      yearsOfTheirs(game, k),
      contractOf(desk, k),
      loyaltyOf(game, k, asked, (next) => { asked = next; draw(); card.querySelector<HTMLElement>('.kh-loyal .kn-btn')?.focus({ preventScroll: true }); card.querySelector('.kh-why')?.scrollIntoView({ block: 'nearest' }); }),
      wantOf(k),
      following(desk, k, leading, (next) => { leading = next; sure = false; draw(); card.querySelector<HTMLElement>('.kh-following .kn-btn')?.focus({ preventScroll: true }); }),
      ...schooling(desk, k),
      legsOf(game, k),
      ...promise(desk, k, draw),
      ...(late ? [] : word),
      statList(k),
      el('p', { class: 'kn-soft', text: 'Archery makes no difference in a joust. Everything else does.' }),
      ...(k.look.fitted ? [el('p', {}, el('strong', { text: HAND.choice[k.look.fitted] }), ' ', toned('good', HAND.good[k.look.fitted]), ' ', toned('bad', HAND.bad[k.look.fitted]))] : []),
      ...traitList(k.traits),
      ...tie(k, house.knights),
      el('p', { text: r.ridden ? `Won ${r.won} of ${plural(r.ridden, 'joust')} and put ${r.unhorsings} on the ground.` : 'Has not ridden for you yet.' }),
      ...(crash ? [el('p', { text: crash })] : []),
      ...(hasPlume(game, k.id) ? [el('p', {}, toned('good', STAGE_WORDS.plume.wears))] : []), ...(isKnown(game, k.id) ? [el('p', {}, toned('good', STAGE_WORDS.cup.isKnown))] : []),
      ...(felt ? [el('p', { class: 'kh-felt' }, toned('bad', felt))] : []),
      el('div', { class: 'kh-row kh-go' }, el('span', {}, 'Wage ', crowns(k.wage), ' a week'), ...(isUnderpaid(k) ? [toned('bad', `Worth ${askingWage(k)} now, and minds it as each season ends`)] : []), ...(learns(k.age) ? [el('span', { text: `${Math.max(0, TRAINING.perPoint - k.xp)} experience to the next point` })] : []), go.node),
    );
  }
  draw();
  const node = screen({ title: 'Your knights', status: [purse], body: [el('style', { text: CSS }), el('div', { class: 'kh-split is-list is-apart' }, rows, card)],
    left: desk.game().house.season > 1 ? [button('Hall of Legends', () => desk.go('hall', shown)).node] : [],
    right: isOpen(desk.game(), 'hiring') ? [button('Hire a knight', () => desk.go('hiring')).node] : [] });
  if (desk.game().house.knights.some((k) => retiring(desk.game(), k.id))) desk.tell('retiring');
  if (fetchNow(desk.game())) desk.tell('below');
  const root = el('div', { class: 'kh-fill' }, node), unwatchRows = hintScroll(rows), unwatchCard = hintScroll(card);
  return { node: root, back, changed: draw, close() { practice?.close?.(); unwatchRows(); unwatchCard(); } };
}
