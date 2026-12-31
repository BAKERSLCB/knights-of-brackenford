// src/knights/ui/screens/entry.ts — one competition and who to send. `about` is the offer's id.
import { el } from '../../../ui/dom';
import { armouryOpen, bestPick, betterArrows, chances, decreeNow, dressesFor, enterCompetition, feeFor, finishedIn, hintText, horseWarnings, leavesOut, legsAfter, legsIn, offerIn, othersAt, ratedFor, scoutText, tipFor, unfit, prizesFor, seatsFor, toMine, whyNot, whyNotEnter, wouldBreak, youWatched, asSeen, type Asked, type Desk, type Game, type OpenScreen, type Rider } from '../../game';
import { kitWords } from '../../armoury';
import { feelingBetween } from '../../bonds';
import { PAIR_FEELING } from '../../pairs';
import { CAMP_WORDS } from '../../camp';
import { BRINGS_WORDS } from '../../families';
import { turnOf, type HouseKnight } from '../../house';
import { DECREES } from '../../liege';
import { FORMER_WORDS } from '../../rivals';
import { dayNote, isStranger, numbersOf, shareOf, textOf, type Offer } from '../../tourney';
import { BELL } from '../../beasts';
import { behindTheGate } from '../beasts';
import { crowns, face } from '../faces';
import { openCrew } from '../crew';
import { grudgeNote } from '../grudges';
import { mark } from '../marks';
import { yardGain } from '../lessons';
import { isCalm } from '../motion';
import { eventGround } from '../ground';
import { button, screen, toned } from '../parts';
import { readyPage } from '../ready';
import { MOOD_WORDS } from '../rivalMoods';
import { twistNote } from '../twist';
import { howMany, isBig, legsText, LEGS_WORDS, list, oddsText, percent, plural, shapeOf, whoFor } from '../words';
import { caseButton } from './stranger';
import { houseNamed } from '../houseNames';

/** Who to have picked already: whoever is best to send. On the first day that is Torra, who is sensible. */
export function firstPick(game: Game, offer: Offer): string[] {
  const torra = turnOf(game.house) === 1 && numbersOf(offer).enter[0] === 1 && game.house.knights.some((k) => k.id === 'torra' && whyNot(game, offer, k.id) === null);
  return torra ? ['torra'] : bestPick(game, offer);
}

const lowerFirst = (s: string): string => s[0]!.toLowerCase() + s.slice(1);
const HEAVY = ['spent', 'tired'] as const;

/** Somebody else who will be there. Their face shows their mood, so it is said as well for anybody who can't see it at this size. */
function other(r: Rider, watched = false, /** It is a joust at a stage, where somebody can ask for you. */ leads = false): HTMLElement {
  const temper = r.look.face?.temper;
  return el('li', {}, face(r, r.house, 52), el('div', {}, el('b', { text: r.name }),
    ...(isStranger(r) ? [] : [el('small', { text: houseNamed(r.house) })]), ...(r.legs ? [el('small', { text: LEGS_WORDS[r.legs] })] : []), ...(temper ? [el('small', { class: 'kh-mood', text: MOOD_WORDS[temper] })] : []), ...(r.former ? [toned('mixed', leads && r.former.first ? FORMER_WORDS.seeks : FORMER_WORDS.tag)] : []), ...(watched ? [toned('good', CAMP_WORDS.watched)] : [])));
}

/** A house and everybody it is bringing, where they fight as one. */
function houseList(riders: readonly Rider[], watched: (r: Rider) => boolean): HTMLElement[] {
  return [...new Set(riders.map((r) => r.house))].map((house) => { const men = riders.filter((r) => r.house === house); return el('li', {}, face(men[0]!, house, 52), el('div', {}, el('b', { text: houseNamed(house) }), el('small', { text: list(men.map((r) => r.name)) }), ...(men.some(watched) ? [toned('good', CAMP_WORDS.watched)] : []))); });
}

export function open(desk: Desk<Game>, about = ''): OpenScreen {
  const start = desk.game(), offer = offerIn(start, about);
  if (!offer || finishedIn(start, offer.id)) throw new Error(`Nothing to enter called ${about}`);
  if (numbersOf(offer).races) return openCrew(desk, offer);
  const { house } = start, { title, pitch } = textOf(offer), seats = seatsFor(start, offer), [, most] = seats, fee = feeFor(start, offer), decree = decreeNow(start);
  const { shape, sport = 'joust', teams = false } = numbersOf(offer), onHorse = sport === 'joust';
  const dresses = dressesFor(offer) && armouryOpen(start), root = el('div', { class: 'kh-fill' });
  const seen = (r: Rider): boolean => youWatched(start, offer, r.id), night = start.stages.trip?.evening?.hint, spied = [night?.what === 'watched' && night.event === offer.id ? hintText(start) : null, scoutText(start, offer.id)].filter(Boolean).join(' ') || null;
  const note = dayNote(offer);
  let picked = firstPick(start, offer), closed = false, asked: Asked = {};

  const enter = (): void => {
    const done = enterCompetition(desk.game(), offer.id, picked, asked);
    if (!done.ok) { desk.say(done.message); return; }
    desk.set(toMine(done.game));
    const saved = desk.saveNow();
    // The village shows them riding out, then opens it. Not to a tourney in your own yard, or when they are there already, as they are at any stage, or for anyone who asked for less motion.
    if (saved && (offer.hosted || offer.stage || offer.road || offer.claim || offer.cup || isCalm())) desk.go('contest'); else if (saved) desk.home();
    if (picked.includes('pip')) desk.tell('pip');
  };
  /** What everybody wears, once it's known who is going. What was chosen is kept while they go back and forth. */
  const dress = (): void => {
    root.replaceChildren(readyPage({ desk, offer, ids: picked, others: othersAt(start, offer, picked), asked, onAsked: (now) => { asked = now; }, onBack: () => { root.replaceChildren(node); show(); rate(); }, onRide: enter }));
    if (!offer.beast?.gerald) desk.tell('ready');
  };
  const ride = button(dresses ? 'Get ready' : onHorse ? 'Ride' : sport === 'melee' || sport === 'castle' || sport === 'foot' || sport === 'pairs' || sport === 'beasts' ? 'March out' : 'Enter', dresses ? dress : enter, { kind: 'main' }), total = el('p', { class: 'kh-total', attrs: { role: 'status' } }), oaths = el('div', { class: 'kh-warned', attrs: { role: 'status' } }), weary = el('div', { class: 'kh-weary', attrs: { role: 'status' } }), others = el('ul', { class: 'kh-others' });

  const cards = house.knights.map((k) => {
    const why = whyNot(start, offer, k.id), legs = legsIn(start, k.id), word = LEGS_WORDS[legs], heavy = legs === 'tired' || legs === 'spent', wanted = offer.stage ? grudgeNote(start, offer.stage.id, k.id) : null, odds = el('small', { class: 'kh-odds', text: why ?? 'Working out the odds' });
    const node = el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': 'false', ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!why) toggle(k.id); } },
      face(asSeen(start, k), house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, why ? mark('locked') : mark('chosen'), k.name), el('small', {}, `${k.order}. `, heavy ? toned('bad', word) : word), ...(wanted ? [el('small', { text: wanted })] : []), ...yardGain(house, k), odds));
    return { k, why, odds, node, all: null as number | null };
  });
  function toggle(id: string): void {
    // Where only one can go, a tap swaps them. Otherwise the last seat is given up for the new one.
    picked = picked.includes(id) ? (most === 1 ? picked : picked.filter((p) => p !== id)) : [...picked.slice(0, most - 1), id];
    show();
  }
  function show(): void {
    for (const c of cards) if (!c.why) c.node.setAttribute('aria-pressed', String(picked.includes(c.k.id)));
    const why = whyNotEnter(desk.game(), offer!, picked);
    ride.block(why);
    // Every knight you send takes somebody else's place.
    others.replaceChildren(...(teams ? houseList(othersAt(start, offer!, picked), seen) : othersAt(start, offer!, picked).map((r) => other(r, seen(r), onHorse && !!offer!.stage))));
    const going = cards.filter((c) => picked.includes(c.k.id)).map((c) => c.k);
    const [a, b] = going, feeling = sport === 'pairs' && a && b ? feelingBetween(a, b) : null;
    weary.replaceChildren(...(feeling ? [toned(feeling === 'notSpeaking' ? 'bad' : 'good', PAIR_FEELING[feeling])] : []), ...legsNow(going), ...(onHorse ? horseWarnings(desk.game(), offer!, picked, asked).map(({ tone, text }) => toned(tone, text)) : []), ...legsNext(going));
    oaths.replaceChildren(...unfit(desk.game(), picked).map((k) => toned('bad', BRINGS_WORDS.quinceWarns(k.name))), ...going.flatMap((k) => { const rule = wouldBreak(desk.game(), k.id, { competition: offer!.competition }); return rule ? [toned('bad', `Breaks your word to ${k.name}: ${rule}`)] : []; }),
      ...leavesOut(desk.game(), offer!, picked).map((k) => toned('bad', `Leaves out ${k.name}, and breaks your word: you said they would ride in this.`)));
    cost();
  }
  /** What they pay, and the chance of winning the lot for anybody whose card is too kind to say. */
  function cost(): void {
    const all = cards.find((c) => c.k.id === picked[0])?.all ?? null;
    total.replaceChildren(howMany(offer!, seats), '. ', ...(fee ? [`${plural(picked.length, 'knight')} for `, crowns(fee * picked.length)] : ['Free to enter']), ...(all === null || picked.length > 1 ? [] : [`. ${percent(all)} to win it all`]));
  }

  // Both are said in the foot, where they can always be seen and nothing moves under a finger.
  /** What their legs are doing to whoever is picked. */
  function legsNow(going: readonly HouseKnight[]): HTMLElement[] {
    return HEAVY.flatMap((legs) => { const who = going.filter((k) => legsIn(start, k.id) === legs).map((k) => k.name); return who.length ? [toned('bad', legsText(who, legs))] : []; });
  }
  /** Whom this would tire out, so the price of riding them is known before it is paid. */
  function legsNext(going: readonly HouseKnight[]): HTMLElement[] {
    return HEAVY.flatMap((legs) => {
      const who = going.filter((k) => legsAfter(start, k.id, sport, shareOf(offer!)) === legs && legsIn(start, k.id) !== legs).map((k) => k.name);
      return who.length ? [el('p', { class: 'kn-soft', text: `This will leave ${list(who)} ${LEGS_WORDS[legs].toLowerCase()}.` })] : [];
    });
  }

  // Just the one of them fits under the notice, where nobody has to scroll to see it.
  const alone = shape === 'duel', rivals = [el('h2', { class: 'kh-others-title', text: alone || shape === 'house' || shape === 'bridge' || sport === 'melee' || sport === 'castle' || sport === 'pairs' ? 'Who are you up against?' : 'Who else is going?' }), others];
  const arrows = betterArrows(start, sport), tip = tipFor(start, offer), only = whoFor(offer), purse = el('ul', { class: 'kh-prizes' }, ...prizesFor(start, offer).map((p) => el('li', {}, el('span', { text: p.for }), el('span', { class: 'kh-pay' }, ...(p.crowns ? [crowns(p.crowns)] : []), ...(p.renown ? [`${p.renown} renown`] : [])))));
  const gerald = offer.beast?.gerald;
  const node = screen({
    title, ...(turnOf(house) === 1 ? {} : { back: { name: 'Back', go: () => desk.go(offer.road ? 'road' : offer.claim ? (offer.claim.seat ? 'seat' : 'claims') : offer.stage || offer.cup ? 'stage' : 'calendar') } }), status: [crowns(house.crowns)],
    body: [...(gerald ? [behindTheGate(offer)] : []), el('div', { class: 'kh-split' },
      el('div', {}, el('div', { class: 'kn-card kn-paper kh-notice' }, el('p', { text: gerald ? BELL.rules : pitch }), ...twistNote(offer, true), ...(!gerald && sport === 'beasts' ? [behindTheGate(offer)] : []), ...(note ? [el('p', { text: note })] : []), ...eventGround(start, offer), el('p', { class: 'kn-soft', text: `${shapeOf(offer)}.${only ? ` ${only}` : ''}` }), ...(decree?.answer === 'obey' ? [el('small', { text: `You are obeying ${DECREES[decree.id].title}. It is all counted here.` })] : []), ...(arrows ? [toned('good', BRINGS_WORDS.dunnock(arrows))] : []), ...(spied ? [el('p', {}, el('b', { text: `${CAMP_WORDS.watched}. ` }), spied)] : []), ...(tip ? [el('p', {}, el('b', { text: `${BRINGS_WORDS.finch}. ` }), `${tip.name} is bringing ${lowerFirst(kitWords(tip.kit))}.${tip.habit ? ` ${tip.habit}` : ''}`)] : []), purse, ...(offer.competition === 'stranger' ? [caseButton(desk, `entry:${offer.id}`)] : [])), ...(alone ? rivals : [])),
      el('div', {}, el('h2', { text: onHorse ? 'Who rides?' : sport === 'melee' || sport === 'foot' || sport === 'pairs' || sport === 'beasts' ? 'Who fights?' : 'Who goes?' }), oaths, el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': 'Your knights' } }, ...cards.map((c) => c.node)), ...(alone ? [] : rivals)))],
    left: [el('div', {}, weary, total)], right: [ride.node],
  });
  show();
  if (turnOf(house) === 1) desk.tell('rider');
  else if (house.knights.some((k) => legsIn(start, k.id) === 'tired' || legsIn(start, k.id) === 'spent')) desk.tell('tired');
  else if (offer.hosted) desk.tell('hostDay');
  else if (isBig(offer) && sport === 'joust') desk.tell('bigDay');
  else if (sport === 'melee') desk.tell('melee');
  else if (sport === 'castle') desk.tell('castle');
  else if (sport === 'foot' || sport === 'pairs' || sport === 'beasts') { if (!gerald) desk.tell(sport); }
  else if (shape === 'knockout') desk.tell('knockout');
  else if (shape === 'contest') desk.tell('odd');

  // The odds take a moment, so they are worked out one knight at a time after the page is up.
  const numbers = numbersOf(offer);
  let waiting: typeof cards = [], rated = 0;
  const next = (run: number): void => {
    const c = run === rated ? waiting.shift() : undefined;
    if (closed || !c) return;
    if (numbers.enter[0] > 1) c.odds.textContent = `Rated ${ratedFor(start, offer, c.k)}`;
    else { const o = chances(desk.game(), offer, [c.k.id], 60, asked); const t = o && oddsText(o, !!offer.stage); c.odds.textContent = t?.says ?? `Rated ${ratedFor(start, offer, c.k)}`; c.all = t?.all ?? null; if (picked.includes(c.k.id)) cost(); }
    setTimeout(() => next(run), 0);
  };
  /** From the top, since what they wear changes it. */
  function rate(): void { const run = ++rated; waiting = cards.filter((c) => !c.why); setTimeout(() => next(run), 60); }
  rate();
  root.append(node);
  return { node: root, close: () => { closed = true; } };
}
