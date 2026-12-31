// src/knights/ui/screens/pages.ts — the children learning to be knights and whoever teaches them, the coach, and everybody who grew up
// here. The rules are src/knights/game/pages.ts. Picking a teacher says what they teach and which habits come with it.
import { STAT_NAMES } from '../../../art/knights';
import { el } from '../../../ui/dom';
import { asCoach, asSeen, grewUpAs, nextToAsk, chooseCoached, coachedNow, giveTo, letCoachGo, oldEnough, pageBeds, pageIn, pageOf, ridesAfter, sendHome, stayAsCoach, teacherIn, whyNotCoach, retiring, type Desk, type Game, type OpenScreen } from '../../game';
import { FAMILIES, GROWING_WORDS } from '../../families';
import { BOOKS } from '../../delve';
import { atHome, dayOf, downTheHole, seasonAt, knightIn, type HouseKnight } from '../../house';
import { canCoach, mostly, PAGE_WORDS as W, type Page, type Teacher } from '../../pages';
import { learns, trait } from '../../people';
import { crowns, face } from '../faces';
import { button, screen, toned } from '../parts';
import { statList, traitList } from '../people';

export const PAGES_CSS = `
.kh .kh-young { display: grid; gap: 14px; }
.kh .kh-young > section { display: grid; gap: 10px; }
.kh .kh-prentices { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 10px; align-items: start; }
.kh .kh-prentices > li { display: grid; gap: 10px; }
.kh .kh-prentices > .is-choosing { grid-column: 1 / -1; }
.kh .kh-teachers { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.kh .kh-teachers .kn-btn[aria-pressed="true"] small { color: inherit; }
.kh .kh-grown { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 6px 16px; }
`;

const stat = (t: Pick<Teacher, 'stat'>): string => STAT_NAMES[t.stat].toLowerCase();
const habits = (ids: readonly string[]): string => ids.map((id) => trait(id).name).join(', ');

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  const young = el('section'), coaching = el('section', { class: 'kn-card' }), grown = el('section'), status = el('span');
  /** Whose teacher is being chosen, whose stats are showing, and who has been asked about twice. */
  let choosing: string | null = about && pageIn(desk.game(), about) ? about : null, reading: string | null = null, sure: string | null = null, whom = false;
  const act = (done: ReturnType<typeof giveTo>, said?: string): void => { if (done.ok) { desk.set(done.game); if (said) desk.say(said); } else desk.say(done.message); draw(); };

  /** Everybody who could teach this page, with what they teach and the habits that come with it. */
  function teachers(game: Game, p: Page): HTMLElement {
    const all = [...game.house.knights.map((k) => k.id), ...(game.pages.coach ? [game.pages.coach.id] : [])].map((id) => teacherIn(game, id)!);
    const pick = (label: string, note: string, id: string | null, blocked: string | null): HTMLElement => {
      const b = button(label, () => { choosing = null; act(giveTo(desk.game(), p.who.id, id)); }, { note });
      if (p.teacher === id) b.node.setAttribute('aria-pressed', 'true');
      b.block(blocked);
      return b.node;
    };
    return el('div', { class: 'kh-teachers', attrs: { role: 'group', 'aria-label': `Who teaches ${p.who.name}` } }, ...all.map((t) => {
      const has = pageOf(game, t.id);
      return pick(t.name, [`${STAT_NAMES[t.stat]} ${t.best}`, habits(t.traits)].filter(Boolean).join('. '), t.id, downTheHole(game.house, t.id) ? BOOKS.errand : has && has !== p ? W.refuses.teaches(has.who.name) : null);
    }), pick(W.nobodyYet, W.nobodyNote, null, null));
  }

  function card(game: Game, p: Page): HTMLElement {
    const { who } = p, by = teacherIn(game, p.teacher), most = mostly(p), pickingNow = choosing === who.id, open = reading === who.id;
    const pick = button(by ? W.change : W.choose, () => { choosing = pickingNow ? null : who.id; sure = null; draw(); }), more = button(open ? 'Hide' : 'More', () => { reading = open ? null : who.id; draw(); });
    pick.node.setAttribute('aria-expanded', String(pickingNow)); more.node.setAttribute('aria-expanded', String(open));
    const home = button(sure === who.id ? W.homeSure : W.home, () => {
      if (sure !== who.id) { sure = who.id; draw(); return; }
      sure = null; desk.set(sendHome(desk.game(), who.id)); desk.say(W.sentHome(who.name)); draw();
    }, { kind: 'careful' });
    return el('li', { class: `kn-card${pickingNow ? ' is-choosing' : ''}` },
      el('div', { class: 'kh-who' }, face(who, game.house.colours, 64), el('div', {}, el('h3', { text: who.name }), el('p', { text: `Aged ${who.age}. ${who.order}, rated ${who.overall}, could be ${who.potential}` }),
        oldEnough(p) ? toned('mixed', W.waits) : el('p', { class: 'kn-soft', text: W.from(seasonAt({ ...dayOf(game.house), turn: ridesAfter(game, p) + 1 })) }))),
      by ? el('p', { text: `${W.learnsFrom(by.name, stat(by))}.${downTheHole(game.house, by.id) ? ` ${BOOKS.errand}.` : ''}` }) : toned('bad', W.nobody),
      ...(pickingNow ? [teachers(game, p)] : []),
      ...(open ? [el('p', { text: who.background }), ...(most ? [el('p', { class: 'kn-soft', text: W.taughtMost(most.name, most.weeks) })] : []), statList(who), ...traitList(who.traits)] : []),
      el('div', { class: 'kh-row' }, pick.node, more.node, ...(open ? [home.node] : [])));
  }

  function drawCoach(game: Game): void {
    const { coach, staying } = game.pages, could = game.house.knights.filter((k) => retiring(game, k.id));
    const asks = could.filter((k) => staying?.id !== k.id).map((k) => {
      const c = asCoach(game, k), b = button(W.ask(k.name), () => act(stayAsCoach(desk.game(), k.id), W.willStay(k.name)), { note: W.askNote(c.pay, stat(c), c.best, coach?.name ?? null) });
      b.block(whyNotCoach(game, k.id));
      return b.node;
    });
    const now = coachedNow(game), pupils = coach ? atHome(game.house).filter((k: HouseKnight) => learns(k.age) && canCoach(coach, k)) : [], chosen = game.pages.pupil !== null && pupils.some((k) => k.id === game.pages.pupil) ? game.pages.pupil : null;
    const choice = (label: string, id: string | null): HTMLElement => { const b = button(label, () => { whom = false; desk.set(chooseCoached(desk.game(), id)); draw(); }); if (id === chosen) b.node.setAttribute('aria-pressed', 'true'); return b.node; };
    const go = button(sure === 'coach' ? W.homeSure : W.letGo, () => { if (sure !== 'coach') { sure = 'coach'; draw(); return; } sure = null; desk.set(letCoachGo(desk.game())); draw(); }, { kind: 'careful' });
    const change = button(W.whom, () => { whom = !whom; draw(); }); change.node.setAttribute('aria-expanded', String(whom));
    coaching.replaceChildren(el('h2', { text: 'Coach' }), ...(coach ? [
      el('div', { class: 'kh-who' }, face(coach.figure, game.house.colours, 64), el('div', {}, el('h3', { text: coach.title }), el('p', {}, W.coaches(stat(coach)), ' ', crowns(coach.pay), ' a week, half of what they used to cost.'), el('p', { class: 'kn-soft', text: W.most(stat(coach), coach.best) }))),
      coach.paid ? now ? el('p', { text: W.lessonsFor(now.name) }) : el('p', { class: 'kn-soft', text: W.nobodyToCoach }) : toned('bad', W.unpaid),
      ...(whom ? [el('div', { class: 'kh-teachers', attrs: { role: 'group', 'aria-label': W.whom } }, choice(W.needsMost, null), ...pupils.map((k) => choice(k.name, k.id)))] : []),
      el('div', { class: 'kh-row' }, ...(pupils.length ? [change.node] : []), go.node),
    ] : [el('p', { text: W.noCoach })]), ...(staying ? [toned('good', W.willStay(staying.name))] : []), ...(asks.length ? [el('div', { class: 'kh-teachers' }, ...asks)] : []));
  }

  function draw(): void {
    const game = desk.game(), { here, raised } = game.pages, beds = pageBeds(game), kept = here.length >= beds ? nextToAsk(game) : null;
    status.textContent = W.beds(here.length, beds);
    young.replaceChildren(el('h2', { text: 'Pages' }), el('p', { text: W.about }), ...(kept ? [toned('mixed', GROWING_WORDS.wouldAsk(kept.soul.name))] : []), here.length ? el('ul', { class: 'kh-prentices' }, ...here.map((p) => card(game, p))) : el('p', { class: 'kn-soft', text: W.empty }));
    drawCoach(game);
    grown.hidden = !raised.length;
    grown.replaceChildren(el('h2', { text: W.raisedHere }), el('ul', { class: 'kh-grown' }, ...[...raised].reverse().map((r) => {
      const k = knightIn(game.house, r.id);
      return el('li', { class: 'kh-who' }, ...(k ? [face(asSeen(game, k), game.house.colours, 44)] : []), el('div', {}, el('b', { text: r.name }), ...(grewUpAs(r.id) ? [el('p', { text: W.fromLand(FAMILIES[grewUpAs(r.id)!.family].name) })] : []), el('p', { text: `${W.raisedBy(r.by?.name ?? null, r.trait ? trait(r.trait).name : null)}.` }), ...(k ? [] : [el('small', { text: W.gone })])));
    })));
  }
  draw();
  return { node: screen({ title: W.title, status: [status], body: [el('style', { text: PAGES_CSS }), el('div', { class: 'kh-young' }, young, coaching, grown)] }), changed: draw };
}
