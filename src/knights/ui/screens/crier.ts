// src/knights/ui/screens/crier.ts — the week's paper, what was said about it at supper, and the week's books.
import { el } from '../../../ui/dom';
import { ordinal } from '../../../utils/ordinal';
import type { Column, Story } from '../../crier';
import { atCourt, atSupper, canWatchQuest, homeThisWeek, houseThen, knightOfSeason, latest, mail, remembered, seasonEnd, type Desk, type Game, type OpenScreen } from '../../game';
import { answerName, knightIn, nameOffers, turnOf, wageBill, WAGES, type Line } from '../../house';
import { TABLE_WORDS } from '../../stages';
import { crierPostcard } from '../../postcard';
import { bellNews } from '../gerald';
import { storyFigure } from '../../postcard/moments';
import { likenessOf } from '../delveFarewell';
import { crowns, dressed, face } from '../faces';
import { button, change, screen, toned } from '../parts';
import { pigeonColumn } from '../results';
import { plural } from '../words';

const TONES: Partial<Readonly<Record<Line['what'], 'good' | 'bad'>>> = { hurt: 'bad', fit: 'good', left: 'bad', joined: 'good', champions: 'good', stageWon: 'good', plumeWon: 'good', knighted: 'good', fetched: 'good', leftBelow: 'bad' };

/** Every line of the week, except each point gained, which are added up for each knight. */
function books(game: Game): HTMLElement[] {
  const lines = game.house.lastWeek?.lines ?? [], better = new Map<string, number>(), out: HTMLElement[] = [];
  const lost = lines.some((l) => l.what === 'lostBelow');
  for (const l of lines) {
    if (lost && !['lostBelow', 'left', 'joined', 'retired', 'stat'].includes(l.what) && !l.crowns && !l.renown) continue;
    if (l.what === 'stat' && l.knightId) { better.set(l.knightId, (better.get(l.knightId) ?? 0) + (l.points ?? 0)); continue; }
    const tone = TONES[l.what];
    out.push(el('li', {}, tone ? toned(tone, l.text) : el('span', { text: l.text }), ...(l.crowns ? [change(l.crowns, 'crowns')] : []), ...(l.renown ? [change(l.renown, 'renown')] : [])));
  }
  const learnt = [...better].flatMap(([id, n]) => { const k = knightIn(game.house, id); return k ? [change(n, k.name)] : []; });
  if (learnt.length) out.unshift(el('li', { class: 'kh-learnt' }, el('span', { text: 'Points gained' }), ...learnt));
  return out;
}

/** A little more ink than an ad. Everything here, even the colours, comes off the printed page. */
function column({ title, text, source, faces }: Column): HTMLElement {
  return el('section', { class: 'kh-column' },
    ...(faces.length ? [el('div', { class: 'kh-column-faces' }, ...faces.map((f) => dressed(face(f.figure, f.house, 40), f.house)))] : []),
    el('div', {}, el('h3', { text: title }), el('p', { text }), el('p', { class: 'kn-soft', text: source })));
}

export function open(desk: Desk<Game>, edition?: string): OpenScreen {
  const start = desk.game(), paper = latest(start), { house } = start;
  if (!paper) throw new Error('No paper has been printed yet');
  const story = (s: Story, lead = false): HTMLElement => {
    const k = storyFigure(start, s), grave = s.kind === 'lostBelow' ? remembered(start).find((g) => g.id === s.knightId) : undefined;
    return el('article', { class: lead ? 'kh-lead' : 'kh-story' }, ...(k ? [face(k, house.colours, lead ? 84 : 44)] : grave ? [likenessOf(grave, house.colours, 84)] : []), el('div', {}, el(lead ? 'h2' : 'h3', { text: s.headline }), el('p', { text: s.under }), ...(s.report ? [el('p', { class: 'kn-soft', text: s.report })] : [])));
  };
  const names = el('div', { class: 'kh-names' });
  const askNames = (): void => {
    const [n] = nameOffers(desk.game().house);
    if (!n) { names.replaceChildren(); return; }
    const answer = (sticks: boolean) => (): void => {
      const done = answerName(desk.game().house, n.knightId, n.id, sticks);
      if (done.ok) desk.set({ ...desk.game(), house: done.house }); else desk.say(done.message);
      askNames();
    };
    names.replaceChildren(el('section', { class: 'kn-card kn-paper' }, el('h3', { text: `“${knightIn(house, n.knightId)?.name ?? ''} ${n.name}”` }),
      el('p', { text: `${n.because}${n.instead ? ` It would replace “${n.instead}”.` : ''}` }), el('div', { class: 'kh-row' }, button('It sticks', answer(true)).node, button('Never again', answer(false)).node)));
  };
  // In the week the house has lost somebody there is that, and the sums. Everything else can wait for next week's.
  const lost = paper.lead.kind === 'lostBelow';
  if (!lost) askNames();

  // The paper is the village talking. This is the house, so it goes under the paper and not in it.
  const heard = lost ? null : atSupper(start), about = heard?.knightId ? knightIn(house, heard.knightId) : undefined;
  const supper = heard && el('section', { class: 'kn-card kh-supper' }, ...(about ? [face(about, house.colours, 44)] : []),
    el('div', {}, el('h2', { text: 'Overheard at supper' }), el('p', { text: heard.text })));

  // Season's end: the week printed is the last one, and the house has a finished season with that number.
  const year = !lost && house.week === 1 ? house.seasons.find((s) => s.season === paper.season) : undefined;
  const end = year && seasonEnd(start, year.season), won = end?.place === 1;
  const knight = year && knightOfSeason(start, year.season);
  const summary = year && el('section', { class: 'kn-card kn-paper kh-year' }, el('h2', { text: `Season ${year.season}, all told` }),
    el('dl', {}, ...([...(end ? [['You came', ordinal(end.place)], ['Champions', won ? house.name : houseThen(start, end.champion, turnOf(house) - 1)]] as const : []), ...(knight ? [[TABLE_WORDS.award, knight.name]] as const : []), ['Jousts won', `${year.won} of ${year.ridden}`], ['Knocked off their horse', String(year.unhorsings)], ['Crowns in', String(year.earned)], ['Crowns out', String(year.spent)], ['Renown', String(year.renown)]] as const)
      .flatMap(([dt, dd]) => [el('dt', { text: dt }), el('dd', { text: dd })])));
  const { crowns: c, renown: r } = paper;
  // Use the empty half of a row when there is one. Otherwise the column sits beside the small ads.
  const spare = paper.others.length === 1 && paper.sport;
  const bells = lost ? [] : bellNews(desk, paper, true);
  const post = !lost && !year ? pigeonColumn(start, edition === 'fresh' && !bells.length) : null;
  const front = summary && won ? [] : [story(paper.lead, true)];
  if (post?.first) front.unshift(post.node);
  else if (post) front.push(post.node);
  const fight = !lost && homeThisWeek(start).find((n) => canWatchQuest(start, n));
  const node = screen({
    title: 'The Brackenford Crier', status: [el('span', { text: `Season ${paper.season}, week ${paper.week}` })],
    // Sums first, unless the season is yours. Then there is only one thing anybody wants to read.
    body: [...(summary && won ? [el('div', { class: 'kn-card kn-paper kh-paper kh-year' }, story(paper.lead, true))] : []), ...(summary ? [summary] : []),
      ...bells,
      el('div', { class: 'kn-card kn-paper kh-paper' }, ...front, ...paper.others.map((s) => story(s)), ...(spare ? [column(spare)] : []),
      ...(paper.elsewhere ? [el('section', { class: 'kh-elsewhere' }, el('h3', { text: 'Comings and goings' }), ...paper.elsewhere.map((text) => el('p', { text })))] : []),
      ...(paper.ads.length ? [el('div', { class: 'kh-ads' }, ...(!spare && paper.sport ? [column(paper.sport)] : []), ...paper.ads.map((a) => el('p', { text: a.text })))] : [])), ...(supper ? [supper] : []), names,
    el('section', { class: 'kn-card kh-books' }, el('h2', { text: 'The books' }), el('p', { class: 'kh-row' }, el('span', {}, 'Purse ', crowns(c.to)), change(c.to - c.from, 'crowns'), change(r.to - r.from, 'renown')), el('ul', {}, ...books(start)))],
    left: lost ? [] : fight ? [button('Watch the fight', () => desk.go('quests', `watch-${fight.questId}`)).node] : homeThisWeek(start).length ? [button('Home from a quest', () => desk.go('quests')).node] : mail(start).length ? [button('A letter from the road', () => desk.go('quests', `out-${mail(start)[0]!.trip.offer.id}`)).node] : [],
    right: [...(lost ? [] : [crierPostcard(start, paper)]), atCourt(start).length ? button('Morning court', () => desk.go('court'), { kind: 'main', note: `${plural(atCourt(start).length, 'person').replace('persons', 'people')} to see you` }).node
      : button(year ? `Start season ${house.season}` : 'Back to work', () => desk.home(), { kind: 'main' }).node],
  });
  if (year) desk.tell('season');
  else if (house.crowns < wageBill(house) * 2 + WAGES.leave && desk.game().steward.said.includes('wages')) desk.tell('poor');
  else if (Object.keys(house.hurt).length && desk.game().steward.said.includes('wages')) desk.tell('hurt');
  else desk.tell('wages');
  return post ? { node, close: post.close } : { node };
}
