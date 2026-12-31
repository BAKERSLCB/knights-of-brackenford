// src/knights/ui/screens/contest.ts — the competition you are in: where it has got to, your jousts, and the
// prize-giving. It works everything out from the saved competition, so closing the game anywhere picks up here.
import type { HouseId } from '../../../art/knights';
import { withReaction } from '../../../art/knights/reaction';
import { el } from '../../../ui/dom';
import { tellOf, withAsk } from '../../../match/joust';
import { asSeen, callIn, cameOf, honoursSince, seatCameTo, doJob, finish, isOver, isPen, leaveThemToIt, nextJoust, ordersSeen, riderIn, sportFor, talkBefore, tentIn, toMine, type Desk, type Game, type OpenScreen, type Rider } from '../../game';
import { followingFor } from '../../crowd';
import { beastName, type BeastPlan } from '../../beasts';
import type { BeastSpeed } from '../../beasts/screen';
import type { Orders } from '../../chariots';
import type { Speed as RaceSpeed } from '../../chariots/screen';
import { knightIn, weeksHurt } from '../../house';
import { billTotal, costText, DEATH, dueNow, horseText, WHY, type Bill, type HorseNews } from '../../armoury';
import { learns } from '../../people';
import { afterBaths } from '../../keep';
import type { RivalNews } from '../../rivals';
import { openJoust, type Speed } from '../../joust';
import { pairCall, soloCall } from '../../pairs';
import type { Speed as FootSpeed } from '../../pairs/screen';
import { JOB_INFO } from '../../siege';
import { crewOn, lordOf, ordersPicker, raceBoard, rigOf, stillOf, toldOf } from '../chariots';
import { bedForGerald, bellNews } from '../gerald';
import { atTheGate, fightOf, foughtBeast, PEN_CSS, penBoard } from '../beasts';
import { CREW_CSS } from '../crewStyle';
import { endedAs, faceToFace, FOOT_CSS, foughtAsPair, foughtOnFoot, pairToPair, type ToldOnFoot, type ToldPair } from '../foot';
import { competitionPostcard } from '../../postcard';
import { beastAt, beastCall, blowsIn, crewIn, firstEver, groundOf, nextRace, currentContest, currentJoust, laterToday, currentMelee, currentPopinjay, currentStorm, isFinal, kitOn, nextTie, numbersOf, QUIRKS, scoutOf, underfoot, type Bout, type NextTie, type Competition, type CompetitionResult, type Entrant, type LiveBout, type SportId, textOf } from '../../tourney';
import { face } from '../faces';
import { drawHorse } from '../horses';
import { hatPage, hatStory } from '../hatDare';
import { beatenWords } from '../beaten';
import { honourPage } from '../honour';
import { talkCard } from '../rivalTalk';
import { tieBoard } from '../ties';
import { aheadText, earnedText, lameText } from '../tourTable';
import { button, change, iconButton, screen, toned } from '../parts';
import { houseAudio, wordyTells } from '../settings';
import { tentScreen } from '../tent';
import { winnings } from '../winnings';
import { ORDINAL, plural } from '../words';
import { caseButton } from './stranger';
import { houseNamed } from '../houseNames';

/** Kept from one joust to the next. */
let speed: Speed = 1;

/** What a sport's screen is given to play on. */
export interface Floor {
  game(): Game;
  /** Where the screen goes. */
  host: HTMLElement;
  /** The competition as it stands. */
  competition(): Competition;
  /** Anyone in it, with all it takes to draw them. */
  rider(id: string): Rider;
  /** How the others will line up, if you watched them last night. */
  orders?: string | undefined;
  /** Make your call and save it. Null if it could not be saved: then nothing has happened, so ask again. */
  call(call: string): LiveBout | null;
  /** The speed button remembers its setting from one contest to the next. */
  speed: Speed;
  onSpeed(speed: Speed): void;
  /** For the top bar: the way out. */
  back: HTMLElement;
  /** The player has seen how it ended. */
  after(): void;
}
/** Opens a sport's screen part way or fresh, but never once it is over. */
export type Opener = (floor: Floor) => { close(): void };
type LoadSport = () => Promise<Opener>;

/** Wait for this sport's drawing code in the shell's usual load step, with its Back and Reload safeguards.
 * A race or fight saves a call as soon as it opens. Nothing here should start it while the file is away. */
function forSport<M>(load: () => Promise<M>, play: (screen: M, floor: Floor) => ReturnType<Opener>): LoadSport {
  return async () => {
    const screen = await load();
    return (floor) => play(screen, floor);
  };
}

/** Pies, dragons, poetry and hats share a screen: everybody at once, a move each round. */
const odd = forSport(() => import('../../contest/screen'), ({ openContest }, { host, competition, rider, call, back, after }) => {
  const c = competition(), figures = Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)]));
  return openContest(host, {
    contest: currentContest(c)!, figures, occasion: `Week ${c.offer.week}`, audio: houseAudio(), tools: { start: [back] },
    onCall: (move) => {
      const bout = call(move);
      return bout && bout.sport !== 'joust' && bout.sport !== 'popinjay' && bout.sport !== 'melee' && bout.sport !== 'castle' && bout.sport !== 'chariots' && bout.sport !== 'foot' && bout.sport !== 'pairs' && bout.sport !== 'beasts' ? bout.match : null;
    },
    endings: [{ label: 'Carry on', act: after }],
  });
});
const popinjay = forSport(() => import('../../popinjay'), ({ openPopinjay }, { host, competition, rider, call, speed: at, onSpeed, back, after }) => {
  const c = competition(), { me, game } = currentPopinjay(c)!;
  return openPopinjay(host, {
    game, me, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)])), occasion: `Week ${c.offer.week}`, speed: at, onSpeed, audio: houseAudio(), tools: { start: [back] },
    onCall: (stand) => { const bout = call(stand); return bout?.sport === 'popinjay' ? bout.match.game : null; },
    endings: [{ label: 'Carry on', act: after }],
  });
});
const melee = forSport(() => import('../../melee/screen'), ({ openMelee }, { host, competition, orders, rider, call, speed: at, onSpeed, back, after }) => {
  const c = competition();
  return openMelee(host, {
    called: houseNamed, muster: currentMelee(c)!, orders, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)])), occasion: textOf(c.offer).title, speed: at, onSpeed, audio: houseAudio(), tools: { start: [back] },
    onCall: (order) => { const bout = call(order); return bout?.sport === 'melee' ? bout.match : null; },
    endings: [{ label: 'Carry on', act: after }],
  });
});
const castle = forSport(() => import('../../siege/screen'), ({ openSiege }, { host, competition, orders, rider, call, speed: at, onSpeed, back, after }) => {
  const c = competition();
  return openSiege(host, {
    called: houseNamed, storm: currentStorm(c)!, orders, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)])), occasion: textOf(c.offer).title, speed: at, onSpeed, audio: houseAudio(), tools: { start: [back] },
    onCall: (order) => { const bout = call(order); return bout?.sport === 'castle' ? bout.match : null; },
    endings: [{ label: 'Carry on', act: after }],
  });
});
/** What your crew are told before the next race. */
let orders: Orders = 'inside';
/** Races have speeds of their own. */
let raceSpeed: RaceSpeed = 1;
/** There is one call, which is the orders, and it is made as the page opens. So the race is saved before anybody sees it. */
const chariots = forSport(() => import('../../chariots/screen/screen'), ({ openChariots }, { game, host, competition, call, back, after }) => {
  const c = competition(), { label } = nextRace(c)!, bout = call(orders), day = bout?.sport === 'chariots' ? bout.match : null, race = day?.race;
  if (!race) { queueMicrotask(after); return { close: () => {} }; }
  const rigs = race.grid.map(({ who }) => rigOf(game(), who.id as HouseId, crewOn(game(), c, who.id as HouseId), who.build));
  return openChariots(host, { race, rigs, me: race.grid.findIndex((x) => x.who.id === day!.me), occasion: label, speed: raceSpeed, onSpeed: (s) => { raceSpeed = s; }, audio: houseAudio(), tools: { start: [back] }, endings: [{ label: 'Carry on', act: after }] });
});
/** What yours was told last time. They will be told it again unless you think of something better. */
let told: ToldOnFoot = { stance: 'wait', yields: false };
let footSpeed: FootSpeed = 1;
/** Like a race: they are told as the page opens, and the fight is saved before anybody sees it. Finals, and anybody with something to settle, get no geese. */
const foot = forSport(() => import('../../pairs/screen/screen'), ({ openPairs }, { game, host, competition, rider, call, back, after }) => {
  const c = competition(), next = nextJoust(c)!, straight = isFinal(c) || !!talkBefore(game())?.renown, bout = call(soloCall(told.stance, told.yields)), fight = bout?.sport === 'foot' ? bout.match.fight : null;
  if (!fight) { queueMicrotask(after); return { close: () => {} }; }
  return openPairs(host, { fight, figures: { [next.left]: rider(next.left), [next.right]: rider(next.right) }, occasion: next.label, straight, speed: footSpeed, onSpeed: (s) => { footSpeed = s; }, audio: houseAudio(), tools: { start: [back] }, endings: [{ label: 'Carry on', act: after }] });
});
/** The same for a pair. */
let toldPair: ToldPair = { way: 'each', down: 'fetch' };
const pairs = forSport(() => import('../../pairs/screen/screen'), ({ openPairs }, { host, competition, rider, call, back, after }) => {
  const { label } = nextTie(competition())!, bout = call(pairCall(toldPair.way, toldPair.down)), fight = bout?.sport === 'pairs' ? bout.match.fight : null;
  if (!fight) { queueMicrotask(after); return { close: () => {} }; }
  return openPairs(host, { fight, figures: Object.fromEntries(fight.men.map((m) => [m.who.id, rider(m.who.id)])), occasion: label, straight: label === 'Final', speed: footSpeed, onSpeed: (s) => { footSpeed = s; }, audio: houseAudio(), tools: { start: [back] }, endings: [{ label: 'Carry on', act: after }] });
});
/** What yours was told last time somebody opened a gate. */
let toldAtGate: BeastPlan = { stance: 'stand', help: 'net' };
let penSpeed: BeastSpeed = 1;
/** Like a fight on foot: they are told as the page opens, and it is saved before anybody sees it. */
const beasts = forSport(() => import('../../beasts/screen/screen'), ({ openBeast }, { host, competition, rider, call, back, after }) => {
  const bout = call(beastCall(toldAtGate)), c = competition(), id = c.mine[0]!, fight = bout ? fightOf(c, id) : null;
  if (!fight) { queueMicrotask(after); return { close: () => {} }; }
  return openBeast(host, { fight, figure: rider(id), ...(c.offer.stage?.host ? { host: c.offer.stage.host } : {}), occasion: textOf(c.offer).title, speed: penSpeed, onSpeed: (s) => { penSpeed = s; }, audio: houseAudio(), tools: { start: [back] }, endings: [{ label: 'Carry on', act: after }] });
});
/** One for each sport that isn't a joust and is `playable()` (src/knights/game/competitions.ts). */
export const OPENERS: Partial<Record<SportId, LoadSport>> = { popinjay, melee, castle, chariots, foot, pairs, beasts, pies: odd, dragons: odd, poetry: odd, hats: odd };

/** The first joust and a saved prize-giving need none of the other sports' screens. */
export async function forCompetition(c?: Competition | null) {
  const sport = c && !isOver(c) ? sportFor(c.offer.competition) : undefined;
  const load = sport && OPENERS[sport];
  const ready = sport && load ? { sport, play: await load() } : undefined;
  return { open: (desk: Desk<Game>) => open(desk, ready) };
}

export function open(desk: Desk<Game>, ready?: { sport: SportId; play: Opener }): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let playing: { close(): void } | null = null;
  /** What became of anybody's hat since the last page. */
  let hats: string[] = [];
  const running = (): Competition => desk.game().competitions.running!;
  const rider = (c: Competition, id: string): Rider => riderIn(desk.game(), c, id);
  const name = (c: Competition, id: string, winner?: string): HTMLElement => {
    const r = rider(c, id), mine = c.mine.includes(id);
    return el('span', { class: `kh-rider${mine ? ' is-mine' : ''}` }, face(withReaction(r, winner === undefined ? undefined : winner === id ? 'victory' : 'defeat'), r.house, 32), el('span', { text: r.name }), ...(mine ? [el('small', { text: 'yours' })] : []));
  };

  /** Every joust so far, a column for each round. */
  function board(c: Competition): HTMLElement {
    const rounds = new Map<string, Bout[]>(), single = numbersOf(c.offer).shape !== 'knockout', onFoot = numbersOf(c.offer).sport === 'foot';
    for (const b of c.bouts) { const at = single ? 'So far' : b.label; rounds.set(at, [...(rounds.get(at) ?? []), b]); }
    const next = nextJoust(c), later = single ? [] : laterToday(c);
    if (next && !single && !rounds.has(next.label)) rounds.set(next.label, []);
    const waiting = (label: string): HTMLElement[] => (next && !single && next.label === label ? [el('div', { class: 'kh-bout is-next' }, el('p', {}, name(c, next.left)), el('p', {}, name(c, next.right))), ...later.map((p) => el('div', { class: 'kh-bout' }, el('p', {}, name(c, p.left)), el('p', {}, name(c, p.right))))] : []);
    return el('div', { class: 'kh-board' }, ...[...rounds].map(([label, bouts]) => el('section', {}, el('h3', { text: label }), ...bouts.map((b) => el('div', { class: 'kh-bout' },
      ...([[b.left, b.score.left], [b.right, b.score.right]] as const).map(([id, score]) => el('p', { class: b.winner === id ? 'is-through' : 'is-out' }, name(c, id, b.winner), el('b', { text: onFoot ? endedAs(b, id) : b.by === 'walkover' ? (b.winner === id ? 'Rode over' : 'No horse') : b.fallen === id ? 'Fell off' : String(score) }), el('span', { class: 'kn-spoken', text: b.winner === id ? 'won' : 'lost' }))))), ...waiting(label))),
    ...(next && single ? [el('section', {}, el('h3', { text: 'Next' }), el('div', { class: 'kh-bout is-next' }, el('p', {}, name(c, next.left)), el('p', {}, name(c, next.right))))] : []));
  }

  /** Make a call and save it. */
  function call(choice: string): LiveBout | null {
    // Nothing the steward says is worth missing it for.
    desk.tell(null);
    const old = desk.game(), { game, bout } = callIn(old, choice);
    desk.keep(game);
    // Not saved, not played: otherwise closing the game would be a second go.
    if (!desk.saveNow()) { desk.keep(old); return null; }
    hats.push(...hatStory(old, game));
    houseAudio().feel('tick');
    return bout;
  }
  const back = (): HTMLElement => iconButton('‹', 'Back to the village', () => desk.home());
  const after = (): void => { playing?.close(); playing = null; show(); };
  const remember = (s: Speed): void => { speed = s; };

  /** Everyone in one contest: no board to look at, so it goes straight there. */
  function play(c: Competition): void {
    if (ready?.sport !== sportFor(c.offer.competition)) throw new Error(`No screen for ${c.offer.competition}`);
    node.replaceChildren();
    playing = ready.play({ game: () => desk.game(), host: node, competition: running, orders: ordersSeen(desk.game(), c) ?? undefined, rider: (id) => rider(running(), id), call, speed, onSpeed: remember, back: back(), after });
  }

  /** Between jousts there is time for one job. The first of the day has no tent, so it goes straight to the lists. */
  function getReady(): void {
    const tent = tentIn(desk.game());
    if (!tent) { toLists(); return; }
    node.replaceChildren(tentScreen({
      tent, kits: () => { const c = running(); return { knight: kitOn(c, tent.knight.id), rival: kitOn(c, tent.rival.id) }; }, back: { name: 'Back to the results', go: show }, onRide: toLists,
      onJob: (job) => {
        const old = desk.game();
        desk.keep(doJob(old, job));
        if (desk.saveNow()) return tentIn(desk.game());
        desk.keep(old);
        return null;
      },
    }));
  }

  const hatNews = (): HTMLElement[] => { const told = hats.map((text) => el('p', { class: 'kn-card kn-paper kh-hat-news', text })); hats = []; return told; };

  /** Ride, once anything about hats has been said. */
  function toLists(): void { const page = hatPage(desk, ride); if (page) node.replaceChildren(page); else ride(); }
  function ride(): void {
    if (playing) return;
    const c = running(), m = currentJoust(c), next = nextJoust(c);
    if (!m || !next) { show(); return; }
    let bluffed = false;
    // The joust only covers this page. Left there, a key could still press its buttons.
    node.replaceChildren();
    playing = openJoust(node, {
      following: followingFor(desk.game(), m),
      joust: m, called: houseNamed, figures: { left: rider(c, next.left), right: rider(c, next.right) }, occasion: numbersOf(c.offer).shape === 'duel' ? textOf(c.offer).title : next.label, field: c.offer.competition, under: underfoot(c.offer, isFinal(c)), speed, onSpeed: remember, audio: houseAudio(), words: wordyTells(firstEver(c.offer)), scout: scoutOf(c),
      tools: { start: [back()] },
      onCall: (choice, before, move) => {
        const sign = tellOf(before, 'right'), bout = call(withAsk(choice, move));
        if (bout?.sport !== 'joust') return null;
        const pass = bout.match.passes[bout.match.passes.length - 1]!;
        bluffed ||= sign !== null && sign.suggests !== pass.calls.right;
        return bout.match;
      },
      endings: [{ label: 'Carry on', act: () => { if (bluffed) desk.tell('bluff'); after(); } }],
    });
    desk.tell('tell');
  }

  /** What the next one is for, on the tour. */
  const ahead = (c: Competition): HTMLElement[] => { const text = aheadText(c); return [...(text ? [el('p', { class: 'kh-ahead', text })] : []), ...(underfoot(c.offer, isFinal(c)) === 'sun' ? [el('p', { class: 'kh-ahead' }, toned('mixed', QUIRKS.sun.name), ' ', QUIRKS.sun.rule)] : [])]; };

  function show(): void {
    if (!isOver(running())) desk.set(toMine(desk.game()));
    const c = running();
    if (isOver(c)) { result(c); return; }
    const { title } = textOf(c.offer), tie = nextTie(c);
    if (tie) { between(c, tie); return; }
    if (numbersOf(c.offer).races) { races(c); return; }
    if (isPen(c.offer)) { atGate(c); return; }
    if (numbersOf(c.offer).shape === 'contest') { play(c); return; }
    if (numbersOf(c.offer).sport === 'foot') { onFoot(c); return; }
    const next = nextJoust(c)!, them = rider(c, next.right), tent = tentIn(desk.game()) !== null, talk = talkCard(desk.game());
    node.replaceChildren(screen({
      title, status: [el('span', { text: next.label })],
      body: [...hatNews(), ...ahead(c), ...(talk ? [talk] : []), board(c)],
      left: [button('Let them ride without me', () => { const old = desk.game(); desk.set(leaveThemToIt(old)); hats.push(...hatStory(old, desk.game())); show(); }).node],
      right: [button(tent ? 'To the tent' : 'Ride', getReady, { kind: 'main', note: `${tent ? 'before' : 'against'} ${them.name}` }).node],
    }));
  }

  /** Before one against one: the two of them, and what to tell yours. */
  function onFoot(c: Competition): void {
    const next = nextJoust(c)!, talk = talkCard(desk.game());
    node.replaceChildren(screen({
      title: textOf(c.offer).title, status: [el('span', { text: next.label })],
      body: [el('style', { text: FOOT_CSS }), ...hatNews(), faceToFace(desk.game(), c, told, (now) => { told = now; }), ...ahead(c), ...(talk ? [talk] : []), board(c)],
      left: [button('Let them fight without me', () => { desk.set(leaveThemToIt(desk.game())); show(); }).node],
      right: [button('Fight', () => play(running()), { kind: 'main', note: `against ${rider(c, next.right).name}` }).node],
    }));
  }

  /** Before the gate opens: what is behind it, and what to tell yours. */
  function atGate(c: Competition): void {
    node.replaceChildren(screen({
      title: textOf(c.offer).title, status: [el('span', { text: 'One at a time' })],
      body: [el('style', { text: PEN_CSS }), ...hatNews(), atTheGate(desk.game(), c, toldAtGate, (now) => { toldAtGate = now; })],
      left: [button('Let them fight without me', () => { desk.set(leaveThemToIt(desk.game())); show(); }).node],
      right: [button('Open the gate', () => play(running()), { kind: 'main', note: c.offer.beast?.gerald ? 'for Gerald' : `on ${beastName(beastAt(c.offer)).toLowerCase()}` }).node],
    }));
  }

  /** Before one of your house's fights: who is left, and who is next. */
  function between(c: Competition, tie: NextTie): void {
    const pair = numbersOf(c.offer).sport === 'pairs' ? [el('style', { text: FOOT_CSS }), pairToPair(desk.game(), c, toldPair, (now) => { toldPair = now; })] : [];
    node.replaceChildren(screen({
      title: textOf(c.offer).title, status: [el('span', { text: tie.label })], body: [...hatNews(), ...pair, ...ahead(c), tieBoard(c)],
      left: [button('Let them fight without me', () => { desk.set(leaveThemToIt(desk.game())); show(); }).node],
      right: [button(pair.length ? 'Fight' : 'To the field', () => play(running()), { kind: 'main', note: `against ${houseNamed(tie.right)}` }).node],
    }));
  }

  /** Before one of your races: how the other one went, who is on the line, and what to tell them. */
  function races(c: Competition): void {
    const next = nextRace(c)!, game = desk.game(), ran = c.races ?? [], other = ran[ran.length - 1], crew = crewIn(c, game.house.colours), last = [...ran].reverse().find((r) => r.carts.some((x) => x.house === game.house.colours));
    orders = last?.carts.find((x) => x.house === game.house.colours)!.orders ?? crew[0].chariot!.build.orders;
    node.replaceChildren(screen({
      title: textOf(c.offer).title, status: [el('span', { text: next.label })],
      body: [el('style', { text: CREW_CSS }), ...hatNews(), el('div', { class: 'kh-race-next' }, el('div', {}, ...(other && !other.carts.some((x) => x.house === game.house.colours) ? toldOf(game, other).map((text) => el('p', { text })) : []),
        ...(next.final ? [el('p', { class: 'kh-ahead', text: 'You’re in the final. They have done what they can with the cart.' })] : []), el('h2', { text: `What do you tell ${crew[0].name}?` }), ordersPicker(orders, (o) => { orders = o; })), stillOf(rigOf(game, game.house.colours, crewOn(game, c, game.house.colours), crew[0].chariot!.build), groundOf(c.offer))), raceBoard(game, c)],
      left: [button('Let them race without me', () => { desk.set(leaveThemToIt(desk.game())); show(); }).node],
      right: [button('Watch the race', () => play(running()), { kind: 'main', note: `against ${next.houses.filter((h) => h !== game.house.colours).map((h) => lordOf(game, h).split(' ').pop()).join(', ')}` }).node],
    }));
  }

  function result(c: Competition): void {
    const { house: was } = desk.game(), { game, result: r, news, bill, horses } = finish(desk.game()), { title } = textOf(c.offer), hatsToo = hatNews();
    desk.set(game); desk.saveNow();
    // The event stops for a horse. Prizes can wait.
    const died = horses.filter((h) => h.what === 'died'), earned = honoursSince(was, game.house, c.mine), page = (): void => {
      const lost = died.shift();
      if (lost) { node.replaceChildren(farewell(lost, title, page)); return; }
      // And for anybody who has become somebody.
      const honour = earned.shift();
      if (honour) node.replaceChildren(honourPage(desk, c, honour, title, page)); else prizeGiving();
    };
    const prizeGiving = (): void => node.replaceChildren(screen({ title, body: [...hatsToo, ...(c.offer.beast?.gerald ? bellNews(desk, c.offer) : []), prizes(desk.game(), c, r, news), ...stable(horses), ...bills(bill), ...(c.races?.length ? [el('style', { text: CREW_CSS }), raceBoard(game, c)] : isPen(c.offer) ? [el('style', { text: PEN_CSS }), penBoard(c)] : c.ties?.length ? [tieBoard(c)] : c.bouts.length > 1 ? [board(c)] : [])],
      left: c.offer.competition === 'stranger' ? [caseButton(desk)] : c.offer.beast?.gerald ? bedForGerald(desk, prizeGiving) : [], right: [...competitionPostcard(game, c), c.offer.hosted ? button('Count the takings', () => desk.go('hosting'), { kind: 'main' }).node : c.offer.stage || c.offer.road || c.offer.claim || c.offer.cup ? button('Carry on', () => desk.go(c.offer.road ? 'road' : c.offer.claim ? (c.offer.claim.seat ? 'seat' : 'claims') : 'stage'), { kind: 'main' }).node : button('Home', () => desk.home(), { kind: 'main' }).node] }));
    page();
    if (c.offer.competition === 'goose' && !horses.some((h) => h.what === 'died')) desk.tell(r.finishes[0]?.place === 1 ? 'gooseWon' : 'gooseLost');
  }

  /** A horse who died: who it was, and nothing else on the page. */
  function farewell({ horse, coat, rider, risked, pulling }: HorseNews, title: string, go: () => void): HTMLElement {
    const { house } = desk.game(), k = knightIn(house, rider!.id), art = el('canvas', { attrs: { 'aria-hidden': 'true' } });
    drawHorse(art, coat!);
    return screen({ title, body: [el('section', { class: 'kn-card kn-paper kh-farewell' }, art, el('div', {}, el('h2', { text: DEATH.title(horse) }), el('p', { text: (pulling ? DEATH.pulled : DEATH.how)(horse, k?.name ?? rider!.name) }), el('p', { text: DEATH.crowd }), ...(risked ? [toned('bad', DEATH.risked(horse, WHY[risked]))] : []), el('p', { class: 'kn-soft', text: DEATH.stone })))],
      left: [], right: [button(DEATH.go, go, { kind: 'main' }).node] });
  }

  /** What else became of the horses. */
  function stable(horses: readonly HorseNews[]): HTMLElement[] {
    return horses.length ? [el('section', { class: 'kn-card kn-paper kh-bill' }, el('h2', { text: 'The horses' }), ...horses.map((h) => toned(h.what === 'knows' ? 'good' : 'bad', `${horseText(h)}.`)))] : [];
  }

  /** What it broke. Lances are paid for already; the rest is waiting for the smith. */
  function bills(bill: Bill): HTMLElement[] {
    if (!bill.length) return [];
    const total = billTotal(bill), paid = dueNow(bill);
    return [el('section', { class: 'kn-card kn-paper kh-bill' }, el('h2', { text: 'The bill' }), el('ul', {}, ...bill.map((x) => el('li', {}, el('span', { text: costText(x) }), x.crowns ? el('b', { text: `${x.crowns}` }) : el('b', { text: 'Gone' })))),
      el('p', {}, `${plural(total, 'crown')} in all.${total > paid ? ` ${paid ? `${total - paid} of that is` : 'All of that is'} for the smith.` : ''}`))];
  }

  /** Who put them out of a chariot, and who they put out of one. */
  function crashes(c: Competition, id: string): string {
    const all = blowsIn(c), named = (e: Entrant): string => e.name, felled = all.filter((b) => b.by?.who.id === id).map((b) => `${b.what === 'wrecked' ? 'Wrecked' : 'Knocked out'} ${named(b.on.people[0]!)}`), by = all.filter((b) => b.on.people.some((e) => e.id === id)).map((b) => (b.by ? `${named(b.by.who)} ${b.what === 'wrecked' ? 'wrecked them' : 'knocked them out'}` : 'The cart came to bits by itself'));
    return [...felled, ...by].map((text) => ` ${text}.`).join('');
  }
  /** What one of yours did in the melee, at the castle, or in a race. */
  function fought(c: Competition, id: string): string | null {
    if (numbersOf(c.offer).sport === 'foot') return foughtOnFoot(c, id);
    if (numbersOf(c.offer).sport === 'pairs') return foughtAsPair(c, id);
    if (isPen(c.offer)) return foughtBeast(c, id);
    if (c.ties) {
      const all = c.ties.flatMap((t) => (t.did?.[id] ? [{ t, d: t.did[id] }] : [])), house = c.entrants.find((e) => e.id === id)!.house, sum = (of: 'floored' | 'tended'): number => all.reduce((n, { d }) => n + d[of], 0), up = all[all.length - 1]?.d.up;
      return all.length ? `Won ${all.filter(({ t }) => t.winner === house).length} of ${plural(all.length, 'fight')}. Floored ${plural(sum('floored'), 'rival')}${sum('tended') ? `, picked up ${plural(sum('tended'), 'friend')}` : ''}, and ended ${up ? 'on their feet' : 'on the floor'}.` : null;
    }
    if (c.races) {
      const mine = c.races.flatMap((r) => { const at = r.carts.findIndex((x) => x.house === c.entrants.find((e) => e.id === id)!.house); return at < 0 ? [] : [{ r, cart: r.carts[at]!, place: r.places.indexOf(at) + 1 }]; }), last = mine[mine.length - 1];
      if (!last) return null;
      const drove = crewIn(c, last.cart.house)[0].id === id;
      return `${drove ? 'Drove' : 'Stood behind'}. ${mine.map(({ r, place }) => `${ORDINAL[place]} in the ${r.label.toLowerCase()}`).join(', ')}${last.cart.out !== null ? ', and walked home' : !drove && last.cart.alone ? ', and left early' : ''}.${crashes(c, id)}`;
    }
    const stormer = currentStorm(c)?.siege?.men.find((k) => k.who.id === id);
    if (stormer?.camp === 'storm') return `${JOB_INFO[stormer.job].name}. Put ${plural(stormer.floored, 'rival')} out of it${stormer.tended ? `, got ${plural(stormer.tended, 'friend')} back up` : ''}, and ended ${stormer.wind > 0 ? 'on their feet' : 'sat on the grass'}.`;
    const man = currentMelee(c)?.melee?.men.find((k) => k.who.id === id);
    return man ? `Floored ${plural(man.floored, 'rival')}${man.tended ? `, picked up ${plural(man.tended, 'friend')}` : ''}, and ended ${man.wind > 0 ? 'on their feet' : 'on the floor'}.` : null;
  }

  function prizes(game: Game, c: Competition, r: CompetitionResult, talk: readonly RivalNews[]): HTMLElement {
    const earned = earnedText(c), lame = lameText(c);
    const { house } = game, land = seatCameTo(game, c) ?? cameOf(game, c), best = r.finishes[0]!, { asHouse: team, riders, shape } = numbersOf(c.offer), jousting = sportFor(r.competition) === 'joust', beaten = beatenWords(game, c, r);
    return el('section', { class: `kn-card kn-paper kh-result${best.place === 1 ? ' is-won' : ''}` },
      ...(team ? [el('h2', { text: best.for })] : []),
      ...r.finishes.map((f) => {
        const k = knightIn(house, f.knightId)!, rode = r.record[k.id]!, hurt = afterBaths(game.keep, weeksHurt(house.diary.lines, [k.id]));
        return el('div', { class: 'kh-who' }, face(withReaction(asSeen(game, k), f.place === 1 ? 'victory' : 'defeat'), house.colours, 72), el('div', {}, el('h2', { text: team ? k.name : `${k.name}: ${f.for}` }),
          el('p', { text: fought(c, k.id) ?? (!jousting ? `${ORDINAL[f.place]} of ${riders}.` : `${team || land || shape === 'bridge' || shape === 'duel' || !ORDINAL[f.place] ? '' : `${ORDINAL[f.place]} place. `}Won ${rode.won} of ${plural(rode.ridden - (lame ? 1 : 0), 'joust')}${rode.unhorsings ? `, and put ${rode.unhorsings} on the ground` : ''}.`) }),
          ...(beaten?.id === k.id ? [el('p', { class: 'kh-beaten', text: beaten.says })] : []),
          el('p', {}, ...(r.xp[k.id] && learns(k.age) ? [change(r.xp[k.id]!, 'experience')] : [])), ...(hurt ? [toned('bad', `Hurt for ${plural(hurt, 'week')}`)] : [])));
      }),
      ...(lame ? [toned('bad', lame)] : []), ...(earned ? [el('p', { class: 'kh-earned', text: earned })] : []),
      // What the rivals make of it, or what the Stranger gave away.
      ...talk.map((n) => el('p', {}, el('span', { text: n.line }), ...(n.renown ? [document.createTextNode(' '), change(n.renown, 'renown')] : []))),
      ...(land ? [toned(land.won ? 'good' : 'bad', land.says), ...(r.renown + land.renown ? [el('p', {}, change(r.renown + land.renown, 'renown'))] : [])] : [el('p', { class: 'kn-big kh-winnings' }, ...winnings(r.crowns, r.renown))]));
  }

  if (!desk.game().competitions.running) throw new Error('Nobody is competing');
  const c = running();
  // One joust needs no bracket: straight to the lists. Unless it was already won or lost when the game closed, or they have something to say.
  if (numbersOf(c.offer).shape === 'duel' && !isOver(c) && !talkCard(desk.game())) toLists(); else show();
  return { node, close: () => { playing?.close(); playing = null; } };
}
