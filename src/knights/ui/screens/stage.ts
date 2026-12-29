// src/knights/ui/screens/stage.ts — this week of the tour. In a stage's week: how you are going, what is on next, and how it ended.
// In a week at home: where the tour goes next, and who trains hard.
import { HOUSES } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { ordinal } from '../../../utils/ordinal';
import { asSeen, canEnter, drillThem, drilling, isOpen, kitFor, legsIn, nextUp, placeName, setOffWith, sitOut, stageNow, tableAt, tourOf, whyNotDrill, whyNotGo, type Desk, type Game, type OpenScreen } from '../../game';
import { atHome } from '../../house';
import { packFor, STAGE_WORDS as SAY, type WayThere } from '../../stages';
import { textOf, type CargoId, type Stop } from '../../tourney';
import { crowns, face } from '../faces';
import { mark } from '../marks';
import { button, picker, screen, toned } from '../parts';
import { eventRow, seasonHouses, stageHouses } from '../tourTable';
import { packer } from '../wagon';
import { LEGS_WORDS, list } from '../words';

const TIRED: readonly string[] = ['tired', 'spent'];
const HOW = ['wagon', 'alone', 'home'] as const;
type How = (typeof HOW)[number];

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' }), back = { name: 'Back to the village', go: (): void => desk.home() };
  const purse = (): Node[] => [crowns(desk.game().house.crowns), el('span', { text: `Week ${desk.game().house.week}` })];
  const save = (next: Game): void => { desk.set(next); desk.saveNow(); show(); };

  const events = (game: Game, stop: Stop): HTMLElement => {
    const { trip } = game.stages, there = trip !== null && trip.how !== 'home', next = trip ? nextUp(game)?.id : undefined, result = game.stages.results.find((r) => r.id === stop.id);
    return el('ol', { class: 'kh-events' }, ...stop.events.map((o) => eventRow(game, o, { result: result?.events.find((e) => e.id === o.id), next: o.id === next, there })));
  };

  // ── Before anybody has gone ──────────────────────────────────────────────
  function setting(game: Game, stop: Stop): void {
    const yours = stop.host === game.house.colours, kits = new Set(stop.events.filter((o) => !o.stage!.secret).flatMap((o) => kitFor(o) ?? []));
    let how: WayThere = yours ? 'host' : 'wagon', cargo: readonly CargoId[] = packFor(kits);
    const about = el('p', { class: 'kn-soft' }), wagon = packer(cargo, kits, (now) => { cargo = now; draw(); }), go = button(yours ? SAY.page.open : SAY.page.go, () => { const done = setOffWith(desk.game(), how, cargo); if (done.ok) save(done.game); else desk.say(done.message); }, { kind: 'main' });
    const ways = picker<How>(SAY.page.how, HOW.map((id) => ({ id, label: SAY.ways[id].label })), (id) => { how = id; draw(); });
    function draw(): void {
      if (how !== 'host') { ways.show(how as How); about.textContent = SAY.ways[how as How].pitch; }
      wagon.hidden = how !== 'wagon'; go.block(whyNotGo(desk.game(), how, cargo));
      go.node.querySelector('.kn-label')!.lastChild!.textContent = how === 'home' ? SAY.page.stay : yours ? SAY.page.open : SAY.page.go;
    }
    const free = atHome(game.house), tired = free.filter((k) => TIRED.includes(legsIn(game, k.id))).length;
    node.replaceChildren(screen({
      title: placeName(game, stop), back, status: purse(),
      body: [el('div', { class: 'kh-split' },
        el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.on }), events(game, stop), ...(stop.events.length === 1 ? [el('p', { text: SAY.score.only })] : []), el('p', { class: 'kn-soft', text: `${SAY.page.points} ${stop.host ? '' : `${SAY.page.double} `}${SAY.page.twice}` })),
        el('div', { class: 'kh-knight' }, ...(yours ? [el('p', { text: SAY.page.yours }), ...(game.hosting.booked ? [] : [toned('bad', SAY.page.unbooked)])] : [el('h2', { text: SAY.page.how }), ways.node, about, wagon]))),
        el('h2', { class: 'kh-gap', text: SAY.page.table }), seasonHouses(game)],
      left: [el('span', { class: 'kh-total', text: SAY.page.fit(free.length, tired) })], right: [go.node],
    }));
    draw();
    desk.tell('stage');
  }

  // ── The day itself ───────────────────────────────────────────────────────
  function during(game: Game, stop: Stop): void {
    const next = nextUp(game)!, can = canEnter(game, next), { running } = game.competitions, title = textOf(next).title;
    const enter = running ? button('Carry on', () => desk.go('contest'), { kind: 'main' }) : button(SAY.page.who, () => desk.go('entry', next.id), { kind: 'main', note: title });
    if (!running && !can) enter.block('Nobody can enter this one');
    const result = game.stages.results.find((r) => r.id === stop.id);
    node.replaceChildren(screen({
      title: placeName(game, stop), back, status: purse(),
      body: [el('div', { class: 'kh-split' }, el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.on }), events(game, stop), el('p', { class: 'kn-soft', text: SAY.page.twice })),
        el('div', { class: 'kh-knight' }, el('h2', { text: result ? SAY.page.day : SAY.page.table }), result ? stageHouses(game, stop, result) : seasonHouses(game)))],
      left: running ? [] : [button(SAY.page.sit, () => save(sitOut(desk.game()))).node], right: [enter.node],
    }));
  }

  // ── All over ─────────────────────────────────────────────────────────────
  function after(game: Game, stop: Stop): void {
    const result = game.stages.results.find((r) => r.id === stop.id)!, table = tableAt(game, result), at = table.findIndex((r) => r.house === game.house.colours), { points } = table[at]!, place = placeName(game, stop), best = HOUSES[table[0]!.house].name;
    const takings = game.hosting.booked?.week === stop.week && stop.host === game.house.colours, past = game.stages.past[game.stages.past.length - 1], ended = !stop.host && past?.season === game.house.season ? past.table : null, champion = ended?.[0];
    const said = at === 0 ? SAY.won(place, points) : game.stages.trip?.how === 'home' ? SAY.missed(place, best) : SAY.took(place, best, ordinal(at + 1), points);
    node.replaceChildren(screen({
      title: place, back, status: purse(),
      body: [el('section', { class: `kn-card kn-paper kh-result${at === 0 || champion?.house === game.house.colours ? ' is-won' : ''}` }, el('p', { text: said }), ...(stop.events.length === 1 ? [el('p', { text: SAY.score.onlyWas })] : []),
        ...(champion ? [el('h2', { text: champion.house === game.house.colours ? SAY.champion(champion.points) : SAY.season(HOUSES[champion.house].name, champion.points, ordinal(ended!.findIndex((r) => r.house === game.house.colours) + 1)) })] : [])),
      el('div', { class: 'kh-split' }, el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.done }), events(game, stop), ...(stop.events.length > 1 ? [el('p', { class: 'kn-soft', text: SAY.score.from })] : []), stageHouses(game, stop, result)), el('div', { class: 'kh-knight' }, el('h2', { text: SAY.page.table }), seasonHouses(game)))],
      right: [takings ? button('Count the takings', () => desk.go('hosting'), { kind: 'main' }).node : button(SAY.page.home, () => desk.home(), { kind: 'main' }).node],
    }));
  }

  // ── A week at home ───────────────────────────────────────────────────────
  function atHomeThisWeek(game: Game): void {
    const { house } = game, next = tourOf(game).find((s) => s.week > house.week);
    const pitch = next ? [el('p', { text: SAY.week.next(next.week - house.week, placeName(game, next)) }), el('p', { class: 'kn-soft', text: `${list([...next.events.map((o) => (o.stage!.secret ? SAY.week.secret : textOf(o).title))])}.` })] : [el('p', { text: SAY.week.none })];
    const cards = house.knights.map((k) => {
      const why = whyNotDrill(game, k.id), on = drilling(game).includes(k.id), legs = legsIn(game, k.id), word = LEGS_WORDS[legs];
      return el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(on), ...(why ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!why) save(drillThem(desk.game(), k.id, !on)); } },
        face(asSeen(game, k), house.colours, 52), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label' }, mark(why ? 'locked' : 'chosen'), k.name), el('small', {}, `${k.order}. `, TIRED.includes(legs) ? toned('bad', word) : word), el('small', { class: 'kh-odds', text: why ?? (on ? SAY.week.on : SAY.week.off) })));
    });
    node.replaceChildren(screen({
      title: SAY.week.title, back, status: purse(),
      body: [el('div', { class: 'kh-split' },
        el('div', { class: 'kh-knight' }, el('div', { class: 'kn-card kn-paper' }, ...pitch), el('h2', { text: SAY.page.table }), seasonHouses(game)),
        el('div', { class: 'kh-knight' }, el('h2', { text: SAY.week.drill }), el('p', { class: 'kn-soft', text: SAY.week.drillPitch }), el('div', { class: 'kh-picks', attrs: { role: 'group', 'aria-label': SAY.week.drill } }, ...cards)))],
      left: [button(SAY.week.calendar, () => desk.go('calendar')).node, ...(isOpen(game, 'quests') ? [button(SAY.week.quests, () => desk.go('quests')).node] : [])], right: [button(SAY.page.home, () => desk.home(), { kind: 'main' }).node],
    }));
  }

  function show(): void {
    const game = desk.game(), stop = stageNow(game), scroll = node.querySelector('.kn-body')?.scrollTop ?? 0;
    if (!stop) { atHomeThisWeek(game); node.querySelector('.kn-body')!.scrollTop = scroll; return; }
    if (!game.stages.trip) setting(game, stop);
    else if (game.competitions.running || nextUp(game)) during(game, stop);
    else after(game, stop);
  }
  show();
  return { node };
}
