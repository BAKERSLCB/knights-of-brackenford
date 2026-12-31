// src/knights/ui/screens/stage.ts — this week of the tour. In a stage's week: how you are going, what is on next, and how it ended.
// In a week at home: where the tour goes next, and who trains hard.
import { el } from '../../../ui/dom';
import { ordinal } from '../../../utils/ordinal';
import { asSeen, bestParty, campOpen, camps, canEnter, canGoOn, concernThisWeek, couldCome, cupOffer, drillThem, drilling, eveningStory, expectedBy, goingOn, hadText, homeStory, howFar, isOpen, kitFor, legsIn, legsThere, mindedBy, nextStop, nextUp, nightNews, onTheRoad, placeName, roadStory, roadTo, scoutText, seeEnd, setOffWith, sitOut, stablingFor, stageKits, stageNow, tableAt, tentsBy, tourOf, whyNoChariot, whyNotDrill, whyNotGo, whyNotOn, whyNotParty, knightHands, lootAt, raidToday, sidesFor, type Desk, type Game, type OpenScreen } from '../../game';
import { CAMP_WORDS as CAMP } from '../../camp';
import { FAMILY_WORDS } from '../../families';
import { atHome, knightIn, turnOf, whereabouts } from '../../house';
import { lordAt } from '../../neighbours';
import { CONCERNS, homeText, ROAD_WORDS as ROAD, statWord } from '../../road';
import { CARGO, ONWARD_WORDS as ONWARD, packFor, STAGE_WORDS as SAY, STAGES, type WayThere } from '../../stages';
import { RAID_WORDS } from '../../trouble';
import { plumePostcard } from '../../postcard';
import { numbersOf, textOf, type CargoId, type Stop } from '../../tourney';
import { cupCard } from '../cup';
import { crowns, face } from '../faces';
import { grudgeCards, grudgeNote } from '../grudges';
import { mark } from '../marks';
import { yardGain } from '../lessons';
import { groundNote } from '../ground';
import { askOnward, weekInTents, whoComesToo, whoGoesOn } from '../onward';
import { button, screen, toned } from '../parts';
import { sumsLine } from '../sums';
import { eventRow, jousters, seasonHouses, stageHouses } from '../tourTable';
import { trophyLine, trophyNews } from '../trophies';
import { ifHid, ifLost, ifWon, raidTold, scales, TROUBLE_CSS } from '../trouble';
import { editLoad, loaded, missedEvents, programme } from '../departure';
import { WAGON_CSS } from '../wagonStyle';
import { LEGS_WORDS, list, percent, plural } from '../words';
import { houseNamed } from '../houseNames';
import { lordFace } from '../lordFaces';
import { boastQuote } from '../boast';

const TIRED: readonly string[] = ['tired', 'spent'];

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let previous: (() => void) | null = null;
  const purse = (): Node[] => [crowns(desk.game().house.crowns), el('span', { text: `Week ${desk.game().house.week}` })];
  /** Whoever's stage it is, beside its name. */
  const host = (game: Game, stop: Stop): HTMLElement | null => (stop.host ? lordFace(game, stop.host, 40) : null);
  const save = (next: Game): void => { desk.set(next); desk.saveNow(); show(); };

  const events = (game: Game, stop: Stop): HTMLElement => {
    const { trip } = game.stages, there = trip !== null && trip.how !== 'home', next = trip ? nextUp(game)?.id : undefined, result = game.stages.results.find((r) => r.id === stop.id);
    return el('ol', { class: 'kh-events' }, ...stop.events.map((o) => eventRow(game, o, { result: result?.events.find((e) => e.id === o.id), next: o.id === next, there })));
  };

  // ── Before anybody has gone ──────────────────────────────────────────────
  const leave = (how: WayThere, cargo: readonly CargoId[], party?: readonly string[]): void => {
    const done = setOffWith(desk.game(), how, cargo, party);
    if (!done.ok) { desk.say(done.message); return; }
    previous = null;
    if (!onTheRoad(done.game) && !campOpen(done.game)) { save(done.game); return; }
    desk.set(done.game); desk.saveNow(); desk.go(onTheRoad(done.game) ? 'road' : 'camp');
  };
  function setting(game: Game, stop: Stop, had?: readonly CargoId[]): void {
    const yours = stop.host === game.house.colours, { noCart, kits } = stageKits(game, stop), cargo = had ?? packFor(kits);
    const free = atHome(game.house), tired = free.filter((k) => TIRED.includes(legsIn(game, k.id))).length;
    const ready = el('span', { class: 'kh-total kh-free' }, el('span', { text: SAY.page.fit(free.length, tired) }), el('span', { text: SAY.page.ready(free.length, tired) }));
    const back = (next = cargo): void => {
      previous = null;
      setting(desk.game(), stop, next);
      node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
    };
    // These are steps within the stage. Both the phone's Back and the on-screen one return to the same load.
    const step = (openStep: () => void): void => {
      previous = () => back(); desk.tell(null); openStep();
      node.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });
    };
    const edit = (): void => step(() => node.replaceChildren(editLoad(game, stop, cargo, () => back(), back)));
    const send = (how: 'wagon' | 'alone'): void => step(() => whoGoes(game, stop, how, cargo, () => back()));
    const skip = (): void => step(() => node.replaceChildren(screen({
      title: SAY.page.atHome, back: { name: 'Back', go: () => back() }, status: purse(),
      body: [el('section', { class: 'kn-card kn-paper' }, el('h2', { text: placeName(game, stop) }), el('p', { text: SAY.ways.home.pitch }))],
      left: [button(SAY.ways.wagon.label, () => back()).node], right: [button(SAY.page.skip, () => leave('home', []), { kind: 'main' }).node],
    })));
    const go = button(yours ? SAY.page.open : ROAD.people.go, () => yours ? leave('host', []) : send('wagon'), { kind: 'main' });
    go.block(whyNotGo(game, yours ? 'host' : 'wagon', cargo));
    const other = (label: string, press: () => void): HTMLElement => button(label, press, { class: 'kh-other-way' }).node;
    const right = yours ? el('div', { class: 'kh-knight' }, el('p', { text: SAY.page.yours }), ...(game.hosting.booked ? [] : [toned('bad', SAY.page.unbooked)])) : loaded(game, cargo, edit);
    const trophies = trophyLine(desk, stop);
    const page = screen({
      title: placeName(game, stop), whose: host(game, stop), status: [...(yours ? [] : [el('span', { text: ROAD.far[howFar(game, stop)] })]), ...purse()],
      body: [el('style', { text: WAGON_CSS }),
        el('div', { class: 'kh-departure' }, programme(stop, yours ? null : cargo, noCart, trophies), right),
        ...(noCart ? [el('p', { class: 'kh-no-cart' }, toned('bad', `${SAY.page.noCart} ${noCart}.`), ' ', button('The Armoury', () => desk.go('armoury', 'shop')).node)] : []),
        ...sumsLine(game), ...boastQuote(game, stop), ...grudgeCards(game, stop.id),
        el('div', { class: 'kh-travel-notes' }, ...groundNote(game, stop),
          ...(yours ? [] : [el('p', { class: 'kn-soft', text: `${SAY.ways.wagon.pitch} ${ROAD.legs[howFar(game, stop)]}` })]),
          el('p', { class: 'kn-soft', text: `${SAY.page.points}${stop.host ? '' : ` ${SAY.page.double}`} ${stop.events.length > 1 ? SAY.page.twice : SAY.score.only}` })),
        el('h2', { class: 'kh-gap', text: SAY.page.table }), seasonHouses(game), jousters(game)],
      left: yours ? [] : [other(SAY.ways.alone.label, () => send('alone')), other(SAY.ways.home.label, skip)],
      right: [ready, go.node],
    });
    page.classList.add('kh-setting');
    if (stop.events.length > 2 && trophies.length && !yours) page.classList.add('kh-long-day');
    node.replaceChildren(page);
    desk.tell('stage');
  }

  /** Who goes, and so who stays, and what that means for whatever is going on at home. */
  function whoGoes(game: Game, stop: Stop, how: 'wagon' | 'alone', cargo: readonly CargoId[], again: () => void): void {
    const { people, home } = ROAD, only = how === 'alone', concern = only ? null : concernThisWeek(game), raid = raidToday(game), watch = el('div', { class: 'kn-card kn-paper kh-home-watch', attrs: { role: 'status' } }), count = el('p', { class: 'kh-total', attrs: { role: 'status' } });
    let party = bestParty(game, stop, how, cargo);
    const go = button(SAY.page.go, () => leave(how, cargo, party), { kind: 'main' }), free = new Set(atHome(game.house).map((k) => k.id));
    const cards = game.house.knights.map((k) => {
      const can = free.has(k.id), at = whereabouts(game.house, k.id), legs = legsThere(game, stop, k.id), goes = el('small', { class: 'kh-odds' }), takes = concern ? CONCERNS[concern].takes : null, wanted = grudgeNote(game, stop.id, k.id);
      const card = el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': 'false', ...(can ? {} : { 'aria-disabled': 'true' }) }, onClick: () => { if (!can) return; party = only ? [k.id] : party.includes(k.id) ? party.filter((id) => id !== k.id) : [...party, k.id]; draw(); } },
        face(asSeen(game, k), game.house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(can ? 'chosen' : 'locked'), k.name), el('small', {}, `${k.order}. `, ...(can ? [TIRED.includes(legs) ? toned('bad', people.there(LEGS_WORDS[legs])) : people.there(LEGS_WORDS[legs])] : [])), ...(takes && can ? [el('small', { text: `${statWord(takes)} ${k.stats[takes]}` })] : raid?.plan === 'stand' && can ? [el('small', { text: `Raiders: ${RAID_WORDS.brings(knightHands(k))}` })] : []), ...(wanted ? [el('small', { text: wanted })] : []), ...yardGain(game.house, k), goes));
      return { id: k.id, can, why: at.at === 'hurt' ? people.hurt : at.at === 'busy' ? at.errand.title : '', card, goes };
    });
    function draw(): void {
      for (const c of cards) { const on = party.includes(c.id); if (c.can) c.card.setAttribute('aria-pressed', String(on)); c.goes.textContent = c.can ? (on ? people.goes : people.stays) : c.why; }
      go.block(whyNotParty(game, how, party)); const bill = stablingFor(game, stop, only ? [] : cargo, party); count.textContent = `${people.count(party.length, free.size - party.length)}${bill ? ` ${SAY.page.stabling(bill)}` : ''}`;
      if (raid) {
        const plot = FAMILY_WORDS.on(raid.plot), hides = raid.plan === 'hide';
        watch.replaceChildren(el('b', { text: RAID_WORDS.today(plot) }), ...(hides ? [el('p', { text: RAID_WORDS.hide.chosen }), toned('bad', ifHid())] : [el('p', { text: RAID_WORDS.staying }), scales(sidesFor(game, raid, party)), toned('good', ifWon()), toned('bad', ifLost(lootAt(game, raid.plot)))]), button(RAID_WORDS.choose, () => desk.go('raid')).node);
      }
      if (!concern) return;
      const { concern: c, who, chance } = mindedBy(game, concern, party);
      watch.replaceChildren(el('b', { text: `${home.title}: ${lower(c.title)}` }), el('p', { text: c.pitch }), el('p', { text: `${home.takes(statWord(c.takes))} ${who ? home.minds(who.name, percent(chance)) : home.empty(percent(chance))}` }), toned('good', `${home.if} ${homeText(c.good)}`), toned('bad', `${home.else} ${homeText(c.bad)}`));
    }
    const missed = only ? [] : missedEvents(stop, cargo);
    const pitch = missed.length ? toned('bad', SAY.page.missed(list(missed))) : only ? SAY.ways.alone.pitch : people.pitch;
    const wants = stop.events.filter((o) => !o.stage!.secret && (only ? kitFor(o) === 'joust' : !kitFor(o) || cargo.includes(kitFor(o)!))).map((o) => people.needs(numbersOf(o).enter[1], textOf(o).title));
    node.replaceChildren(screen({
      title: only ? people.titleOne : people.title, back: { name: 'Back', go: again }, status: [el('span', { text: ROAD.far[howFar(game, stop)] }), ...purse()],
      body: [el('div', { class: 'kh-split' },
        el('div', { class: 'kh-knight' }, el('p', {}, pitch), el('p', { class: 'kn-soft', text: `${wants.join(' ')} ${!only && cupOffer(game) ? `${SAY.cup.needs} ` : ''}${ROAD.legs[howFar(game, stop)]}` }), ...(concern || raid ? [el('style', { text: TROUBLE_CSS }), watch] : [])),
        el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': people.title } }, ...cards.map((c) => c.card)))],
      left: [count], right: [go.node],
    }));
    draw();
    if (concern) desk.tell('minding');
  }

  // ── The day itself ───────────────────────────────────────────────────────
  /** Not there yet: whatever is in the way comes first. */
  function onTheWay(game: Game, stop: Stop): void {
    const { title, pitch } = roadStory(game)!;
    node.replaceChildren(screen({ title: ROAD.onTheWay(placeName(game, stop)), whose: host(game, stop), status: purse(), body: [el('div', { class: 'kn-card kn-paper' }, el('h2', { text: title }), el('p', { text: pitch }))], right: [button(ROAD.toIt, () => desk.go('road'), { kind: 'main' }).node] }));
  }
  function during(game: Game, stop: Stop): void {
    const next = nextUp(game)!, can = canEnter(game, next), { running } = game.competitions, title = textOf(next).title;
    const enter = running ? button('Carry on', () => desk.go('contest'), { kind: 'main' }) : button(SAY.page.who, () => desk.go('entry', next.id), { kind: 'main', note: title });
    if (!running && !can) enter.block((numbersOf(next).races && whyNoChariot(game)) || 'Nobody can enter this one');
    // With the season nearly over, the season is what everybody is looking at. The day goes under it.
    const sums = sumsLine(game), result = game.stages.results.find((r) => r.id === stop.id), road = game.stages.trip?.road, open = campOpen(game), lady = expectedBy(game), night = eveningStory(game);
    // Whoever left something at home has locals standing in for it.
    const kit = kitFor(next), left = kit && kit !== 'joust' ? camps(game).filter((c) => !c.yours && !c.host && stop.host && !c.cargo.includes(kit)).map((c) => houseNamed(c.house)) : [];
    const dark = nightNews(game), scout = game.stages.trip?.week?.scout, seen = scoutText(game), notes = [seen ? `${ONWARD.doing.saw(knightIn(game.house, scout?.who ?? '')?.name ?? 'Somebody')}: ${seen}` : '', hadText(game) ?? '', ...(open ? [lady ? CAMP.expected(lordAt(game, lady)!.name) : '', CAMP.still] : [night?.hint ? `${CAMP.went}: ${night.hint}` : '']), left.length ? CAMP.locals(list(left), CARGO[kit!].name.toLowerCase()) : ''].filter(Boolean);
    node.replaceChildren(screen({
      title: placeName(game, stop), whose: host(game, stop), status: purse(),
      body: [...(running ? [] : boastQuote(game, stop)), ...sums, ...(running ? [] : cupCard(desk, save)), ...(road?.what === 'quiet' && !result ? [el('p', { class: 'kh-ahead', text: roadStory(game)!.pitch })] : []), ...(dark ? [el('p', { class: 'kh-ahead' }, toned(dark.good ? 'good' : 'bad', dark.text))] : []), ...notes.map((text) => el('p', { class: 'kh-ahead', text })), el('div', { class: 'kh-split' }, el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.on }), events(game, stop), ...groundNote(game, stop), el('p', { class: 'kn-soft', text: SAY.page.twice })),
        el('div', { class: 'kh-knight' }, ...(result && !sums.length ? [] : [el('h2', { text: SAY.page.table }), seasonHouses(game)]), ...(result ? [el('h2', { ...(sums.length ? { class: 'kh-gap' } : {}), text: SAY.page.day }), stageHouses(game, stop, result)] : []))), ...grudgeCards(game, stop.id)],
      left: running ? [] : [...(couldCome(game).length ? [button(ONWARD.more.ask, () => whoComesToo(desk, stop, (page) => node.replaceChildren(page), (next) => (next ? save(next) : show()))).node] : []), ...(open ? [button(CAMP.door, () => desk.go('camp')).node] : []), button(SAY.page.sit, () => save(sitOut(desk.game()))).node], right: [enter.node],
    }));
  }

  // ── All over ─────────────────────────────────────────────────────────────
  function after(game: Game, stop: Stop): void {
    const result = game.stages.results.find((r) => r.id === stop.id)!, table = tableAt(game, result), at = table.findIndex((r) => r.house === game.house.colours), { points } = table[at]!, place = placeName(game, stop), best = houseNamed(table[0]!.house);
    const takings = game.hosting.booked?.week === stop.week && stop.host === game.house.colours, past = game.stages.past[game.stages.past.length - 1], ended = !stop.host && past?.season === game.house.season ? past.table : null, champion = ended?.[0];
    const plume = !stop.host && game.stages.plume?.season === game.house.season ? game.stages.plume : null;
    const onward = canGoOn(game) ? nextStop(game) : null, stays = whyNotOn(game), on = goingOn(game).length > 0, straight = button(on ? ONWARD.change : ONWARD.look, () => whoGoesOn(desk, (page) => node.replaceChildren(page), (next) => (next ? save(next) : show())));
    straight.block(stays);
    const watched = game.stages.trip?.home, found = watched?.done, { raid } = game.trouble, raided = raid?.done && raid.done.how !== 'pay' && raid.turn === turnOf(game.house) ? raid : null, had = hadText(game);
    const said = at === 0 ? SAY.won(place, points) : game.stages.trip?.how === 'home' ? SAY.missed(place, best) : SAY.took(place, best, ordinal(at + 1), points);
    node.replaceChildren(screen({
      title: place, whose: host(game, stop), status: purse(),
      body: [el('section', { class: `kn-card kn-paper kh-result${at === 0 || champion?.house === game.house.colours ? ' is-won' : ''}` }, el('p', { text: said }), ...trophyNews(game, stop), ...(stop.events.length === 1 ? [el('p', { text: SAY.score.onlyWas })] : []),
        ...(champion ? [el('h2', { text: champion.house === game.house.colours ? SAY.champion(champion.points) : SAY.season(houseNamed(champion.house), champion.points, ordinal(ended!.findIndex((r) => r.house === game.house.colours) + 1)) })] : []),
        ...(plume ? [el('p', { text: plume.house === game.house.colours ? SAY.plume.won(plume.name, plural(plume.points, 'point')) : SAY.plume.lost(plume.name, houseNamed(plume.house), plural(plume.points, 'point')) })] : [])),
      ...(onward && !stays ? [askOnward(game, onward)] : []), ...(had ? [el('section', { class: 'kn-card kh-notice kh-home-was' }, el('p', { text: had }))] : []), ...(found ? [el('section', { class: 'kn-card kh-notice kh-home-was' }, el('h2', { text: `${ROAD.home.was}: ${lower(CONCERNS[watched!.concern].title)}` }), el('p', { text: homeStory(game, watched!.concern, found) }), ...(homeText(CONCERNS[watched!.concern][found.good ? 'good' : 'bad']) ? [toned(found.good ? 'good' : 'bad', homeText(CONCERNS[watched!.concern][found.good ? 'good' : 'bad']))] : []))] : []),
      ...(raided ? [el('section', { class: 'kn-card kh-notice kh-home-was' }, el('h2', { text: `${ROAD.home.was}: ${lower(RAID_WORDS.title)}` }), ...raidTold(game, raided), el('div', { class: 'kh-row' }, button(RAID_WORDS.over, () => desk.go('raid')).node))] : []),
      el('div', { class: 'kh-split' }, el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.done }), events(game, stop), ...(stop.events.length > 1 ? [el('p', { class: 'kn-soft', text: SAY.score.from })] : []), stageHouses(game, stop, result)), el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.table }), seasonHouses(game), jousters(game)))],
      ...(onward ? { left: [straight.node] } : {}),
      right: [...(plume ? plumePostcard(game) : []), takings ? button('Count the takings', () => desk.go('hosting'), { kind: 'main' }).node : button(SAY.page.home, () => desk.home(), { kind: 'main' }).node],
    }));
  }

  // ── A week at home ───────────────────────────────────────────────────────
  function atHomeThisWeek(game: Game): void {
    const { house } = game, next = tourOf(game).find((s) => s.week > house.week);
    const pitch = next ? [el('p', { text: SAY.week.next(next.week - house.week, placeName(game, next)) }), el('p', { class: 'kn-soft', text: `${list([...next.events.map((o) => (o.stage!.secret ? SAY.week.secret : textOf(o).title))])}.` }), ...groundNote(game, next)] : [el('p', { text: SAY.week.none })];
    const cards = house.knights.map((k) => {
      const why = whyNotDrill(game, k.id), on = drilling(game).includes(k.id), legs = legsIn(game, k.id), word = LEGS_WORDS[legs];
      return el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(on), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!why) save(drillThem(desk.game(), k.id, !on)); } },
        face(asSeen(game, k), house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(why ? 'locked' : 'chosen'), k.name), el('small', {}, `${k.order}. `, TIRED.includes(legs) ? toned('bad', word) : word), el('small', { class: 'kh-odds', text: why ?? (on ? SAY.week.on : SAY.week.off) })));
    });
    node.replaceChildren(screen({
      title: SAY.week.title, status: purse(),
      body: [...sumsLine(game), el('div', { class: 'kh-split' },
        el('div', { class: 'kh-knight' }, el('div', { class: 'kn-card kn-paper' }, ...pitch), el('h2', { text: SAY.page.table }), seasonHouses(game), jousters(game)),
        el('div', { class: 'kh-knight' }, el('h2', { text: SAY.week.drill }), el('p', { class: 'kn-soft', text: SAY.week.drillPitch }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.week.drill } }, ...cards)))],
      left: [button(SAY.week.calendar, () => desk.go('calendar')).node, ...(isOpen(game, 'quests') ? [button(SAY.week.quests, () => desk.go('quests')).node] : [])], right: [button(SAY.page.home, () => desk.home(), { kind: 'main' }).node],
    }));
  }

  function show(): void {
    const game = desk.game(), stop = stageNow(game), scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    if ((game.stages.empty ?? 0) >= STAGES.tents.empty) desk.tell('empty');
    if (!stop && onTheRoad(game)) { onTheWay(game, roadTo(game)!); return; }
    if (!stop) { if (tentsBy(game)) { node.replaceChildren(weekInTents(desk, save, show)); desk.tell('tents'); } else atHomeThisWeek(game); node.querySelector('.kn-body')!.scrollTop = scroll; return; }
    if (!game.stages.trip) setting(game, stop);
    else if (onTheRoad(game)) onTheWay(game, stop);
    else if (game.competitions.running || nextUp(game)) during(game, stop);
    else { after(game, stop); desk.set(seeEnd(game)); }
  }
  show();
  return { node, back: () => previous ? previous() : desk.home() };
}
