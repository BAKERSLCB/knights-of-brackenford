// Grudges that travel: who goes home sore, who they go looking for at the next stage, and how it ends.
import { describe, expect, it } from 'vitest';
import { canEnter, CHECKS, enterCompetition, finish, gameFrom, grudgesNow, holdTheRest, isOver, latest, leaveThemToIt, newGame, nextUp, nextWeek, othersAt, rivalsOf, saveOf, sitOut, stageNow, talkBefore, toMine, whyLoyal, whyNot, type Game } from '../../src/knights/game';
import { comeFor, dayAfter } from '../../src/knights/game/grudges';
import { printCrier } from '../../src/knights/crier';
import { asOf, badly, grudgesAt, newLedger, noteCompetition, recordOf, RIVALS_TUNING as T, seeking, stageOver, temperOf, type Grudge, type RivalLedger } from '../../src/knights/rivals';
import { facing, stageDraw, TOUR, type Bout, type Competition, type Entrant, type Offer } from '../../src/knights/tourney';
import { readyFor, setOut } from './onTour';

const start = (seed = 5): Game => newGame({ seed, name: 'House Test', colours: 'dragon' });
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const bout = (over: Partial<Bout>): Bout => ({ label: 'Final', left: 'torra', right: 'ann', winner: 'torra', by: 'points', score: { left: 6, right: 1 }, fallen: null, ...over });
/** Two champions, and one joust between them at a stage. */
function met(b: Partial<Bout>, stage = 's1-w4', id = stage): Competition {
  const offer: Offer = { id: `${id}-lists`, competition: 'lists', season: 1, week: 4, seed: 9, stage: { id: stage, host: 'emerald', no: 1, of: 1 } };
  const who = (n: string, house: Entrant['house']): Entrant => ({ id: n, name: n, house, order: 'Squire', stats: { strength: 50, speed: 50, defense: 50, melee: 50, archery: 50, piety: 50 } as Entrant['stats'] });
  // A full knockout, where the other seven jousts are nobody's business here.
  const rest = ['bo', 'cy', 'di', 'ed', 'fi', 'gu'], pair = (left: string, right: string): Bout => ({ ...bout({ left, right, winner: left, score: { left: 1, right: 0 } }) });
  const first = bout(b), through = first.winner;
  return { offer, mine: ['torra'], calls: [], entrants: [who('torra', 'dragon'), who('ann', 'emerald'), ...rest.map((n) => who(n, 'silverwind'))], bouts: [first, pair('bo', 'cy'), pair('di', 'ed'), pair('fi', 'gu'), pair('bo', through), pair('di', 'fi'), pair('bo', 'di')].map((x) => (x.winner === through || x.right === through ? { ...x } : x)) };
}
const grudge = (over: Partial<Grudge> = {}): Grudge => ({ by: 'ann', on: 'torra', house: 'emerald', why: 'grass', from: 's1-w2', left: 2, ...over });
const holding = (...grudges: Grudge[]): RivalLedger => ({ ...newLedger(), grudges });

describe('who goes home sore', () => {
  it('is whoever fell in the first pass, or was a long way behind', () => {
    expect(badly(bout({ early: true, fallen: 'ann' }))).toBe('grass');
    expect(badly(bout({ fallen: 'ann' }))).toBeNull();
    expect(badly(bout({ score: { left: T.grudge.points, right: 0 } }))).toBe('points');
    expect(badly(bout({ score: { left: T.grudge.points - 1, right: 0 } }))).toBeNull();
    expect(badly(bout({ by: 'walkover', score: { left: 9, right: 0 } }))).toBeNull();
  });

  it('goes for either side, one at a time for a house and only so many in a season', () => {
    const { ledger, news } = noteCompetition(newLedger(), met({}));
    expect(ledger.grudges).toEqual([{ by: 'ann', on: 'torra', house: 'emerald', why: 'points', from: 's1-w4', left: T.grudge.stages }]);
    expect(news.find((n) => n.kind === 'sworn')!.line).toMatch(/ann.*torra/);
    const lost = noteCompetition(newLedger(), met({ winner: 'ann', score: { left: 0, right: 7 } })).ledger;
    expect(lost.grudges).toMatchObject([{ by: 'torra', on: 'ann', mine: true }]);
    expect(noteCompetition(holding(grudge({ by: 'bea' })), met({})).ledger.grudges).toHaveLength(1);
    expect(noteCompetition({ ...newLedger(), sworn: T.grudge.season }, met({})).ledger.grudges).toBeUndefined();
    // The count starts again with the season. The grudges don't.
    expect(asOf({ ...ledger, sworn: 3 }, 2)).toMatchObject({ grudges: ledger.grudges }); expect(asOf({ ...ledger, sworn: 3 }, 2).sworn).toBeUndefined();
  });
});

describe('meeting again', () => {
  it('is the end of it whoever wins, once, and pays you only if you did', () => {
    const won = noteCompetition(holding(grudge()), met({})), lost = noteCompetition(holding(grudge()), met({ winner: 'ann', score: { left: 0, right: 7 } }));
    for (const { ledger, news } of [won, lost]) {
      expect(ledger.grudges).toBeUndefined(); expect(news.map((n) => n.kind)).toEqual(['settled']);
      expect(recordOf(ledger, 'ann')).toMatchObject({ heat: 0, owed: false, settled: 1 });
    }
    expect(won.renown).toBe(T.settling[1]); expect(lost.renown).toBe(0);
    expect(noteCompetition(won.ledger, met({})).renown).toBe(0);
  });

  it('has to wait for another stage, and a stage without a meeting uses up one of its chances', () => {
    const fresh = holding(grudge({ from: 's1-w4' }));
    expect(noteCompetition(fresh, met({})).ledger.grudges).toHaveLength(1);
    expect(stageOver(fresh, 's1-w4').ledger).toBe(fresh);
    const once = stageOver(fresh, 's1-w6'), twice = stageOver(once.ledger, 's1-w8');
    expect(once.kept).toMatchObject([{ left: 1 }]); expect(twice.gone).toHaveLength(1); expect(twice.ledger.grudges).toEqual([]);
  });

  it('is ridden better against the one, and worse against the rest', () => {
    const [torra, ann, bo] = met({}).entrants as [Entrant, Entrant, Entrant], sore = { ...ann, after: 'torra' };
    expect(facing(sore, [torra]).stats.speed).toBe(50 + TOUR.spite); expect(facing(sore, [bo]).stats.speed).toBe(50 - TOUR.spite); expect(facing(ann, [bo])).toBe(ann);
  });
});

describe('on the tour', () => {
  /** At the melee of season one, with somebody from each house still about, and a grudge on. */
  function ready(mine: boolean): { game: Game; offer: Offer; g: Grudge; rival: string } {
    let game = start();
    while (stageNow(game)?.events.length !== 2 || !stageNow(game)!.events.some((o) => o.competition === 'popinjay')) game = nextWeek(game);
    game = readyFor(game, 'lists');
    const offer = nextUp(game)!, house = rivalsOf(game)[2]!, usual = othersAt(game, offer, ['torra']).find((r) => r.house === house.house)!.id, rival = house.riders.find((r) => r.id !== usual && !othersAt(game, offer, ['torra']).some((o) => o.id === r.id))!.id;
    const g: Grudge = mine ? grudge({ by: 'torra', on: rival, house: house.house, mine: true }) : grudge({ by: rival, house: house.house });
    const beaten = { met: 1, won: mine ? 0 : 1, metNow: 1, wonNow: mine ? 0 : 1, heat: 3, owed: mine, settled: 0, last: { season: 1, week: 2, won: !mine } };
    return { game: { ...game, rivals: { ...game.rivals, rivals: { ...game.rivals.rivals, [rival]: beaten }, grudges: [g] } }, offer, g, rival };
  }

  it('brings them to whatever your knight enters, and nobody else, and says so', () => {
    for (const mine of [false, true]) {
      const { game, offer, rival } = ready(mine);
      expect(grudgesNow(game, offer.stage!.id)).toMatchObject([{ rival: { id: rival }, yours: { id: 'torra' }, renown: T.settling[1] }]);
      expect(othersAt(game, offer, ['torra']).map((r) => r.id)).toContain(rival);
      expect(othersAt(game, offer, ['pip']).map((r) => r.id)).not.toContain(rival);
      const entered = enterCompetition(game, offer.id, ['torra']); if (!entered.ok) throw new Error(entered.message);
      const c = entered.game.competitions.running!;
      expect(c.entrants.filter((e) => e.after).map((e) => [e.id, e.after])).toEqual([mine ? ['torra', rival] : [rival, 'torra']]);
      expect(comeFor(game, offer, 'torra')).toEqual(mine ? { after: rival } : {});
      const then = enterCompetition(game, offer.id, ['pip']); if (!then.ok) throw new Error(then.message);
      expect(then.game.competitions.running!.entrants.some((e) => e.after)).toBe(false);
    }
  });

  it('brings them to a fight between houses as well, however good somebody else is', () => {
    const { game, rival } = ready(false), offer: Offer = { id: 'x', competition: 'melee', season: 1, week: 8, seed: 3, stage: { id: 's1-w8', host: 'emerald', no: 1, of: 2 } };
    const torra = { ...met({}).entrants[0]! }, field = stageDraw(offer, [torra], seeking(rivalsOf(game), game.rivals, 's1-w8'), 'dragon');
    expect(field).toHaveLength(32); expect(field.find((e) => e.id === rival)!.after).toBe('torra');
  });

  it('says what it is about before they ride, and ends in the paper', () => {
    let talked = 0, over = 0;
    for (let seed = 1; seed <= 30 && !(talked && over); seed++) {
      const { game, offer, rival, g } = ready(false), done = enterCompetition({ ...game, competitions: { ...game.competitions, calendar: game.competitions.calendar.map((o) => (o.id === offer.id ? { ...o, seed: seed * 101 } : o)) } }, offer.id, ['torra']);
      if (!done.ok) throw new Error(done.message);
      let now = toMine(saved(done.game));
      while (!isOver(now.competitions.running!)) {
        const talk = talkBefore(now);
        if (talk?.last) { talked++; expect(talk.record).toContain('on the grass'); expect(talk.renown).toBe(T.settling[1]); expect(temperOf(now.rivals, offer, { id: rival })).toBe('furious'); }
        now = leaveThemToIt(now);
      }
      const { game: home, news } = finish(now);
      if (!news.some((n) => n.kind === 'settled')) { if (home.rivals.grudges?.some((o) => o.by === g.by)) expect(home.rivals.grudges).toContainEqual({ ...g, left: 1 }); continue; }
      over++; expect(grudgesNow(home).some((t) => t.grudge.by === rival)).toBe(false); expect(recordOf(home.rivals, rival).settled).toBe(1);
      const next = nextWeek(home), stories = [latest(next)!.lead, ...latest(next)!.others].map((s) => s.kind);
      expect(next.house.lastWeek!.lines.some((l) => l.what === 'feud')).toBe(true);
      const paper = printCrier({ house: { ...next.house, lastWeek: { ...next.house.lastWeek!, lines: next.house.lastWeek!.lines.filter((l) => l.what === 'feud') } } })!;
      expect(paper.lead.kind).toBe('feud'); expect(stories.length).toBeGreaterThan(0);
    }
    expect(talked).toBeGreaterThan(0); expect(over).toBeGreaterThan(0);
  });

  it('is carried once and then forgotten, and your own knight minds being left out, once', () => {
    const { game } = ready(true), before = game.house.knights.find((k) => k.id === 'torra')!.loyalty.now, home = holdTheRest(game), torra = home.house.knights.find((k) => k.id === 'torra')!;
    expect(home.rivals.grudges).toMatchObject([{ left: 1 }]);
    expect(home.house.diary.lines.some((l) => l.text.includes('will try again'))).toBe(true);
    expect(torra.loyalty.now).toBe(before - 2); expect(whyLoyal(home, torra).some((r) => r.text.includes('another go'))).toBe(true);
    const again = dayAfter(home, 's1-w99');
    expect(again.rivals.grudges).toEqual([]); expect(again.house.knights.find((k) => k.id === 'torra')!.loyalty.now).toBe(torra.loyalty.now);
    expect(again.house.diary.lines.some((l) => l.text.includes('That is that'))).toBe(true);
  });

  it('goes with whoever goes, and is no trouble to an old save', () => {
    const { game, offer } = ready(false), gone = nextWeek({ ...game, house: { ...game.house, knights: game.house.knights.filter((k) => k.id !== 'torra') } });
    expect(gone.rivals.grudges).toEqual([]);
    const { grudges: _, ...old } = game.rivals, before = { ...game, rivals: old };
    expect(saved(before)).toEqual(before); expect(grudgesNow(before)).toEqual([]); expect(saved(game)).toEqual(game);
    expect(othersAt(before, offer, ['torra'])).toHaveLength(7);
    expect(CHECKS['rivals']!({ ...game.rivals, grudges: [{ by: 3 }] })).toMatch(/grudge/);
  });

  it('begins and ends by itself over a season of jousts, and never more than the rules allow', () => {
    let begun = 0, ended = 0;
    for (const seed of [3, 8, 21]) {
      let g = start(seed);
      while (g.house.season === 1) {
        g = setOut(g);
        for (let o = nextUp(g); o; o = nextUp(g)) {
          const id = g.house.knights.find((k) => whyNot(g, o!, k.id) === null)?.id, done = id && o.competition === 'lists' && canEnter(g, o) ? enterCompetition(g, o.id, [id]) : null;
          if (!done?.ok) { g = sitOut(g); continue; }
          g = done.game; while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
          const f = finish(g); g = f.game; begun += f.news.filter((n) => n.kind === 'sworn').length; ended += f.news.filter((n) => n.kind === 'settled').length;
          const list = g.rivals.grudges ?? []; expect(new Set(list.map((x) => x.house)).size).toBe(list.length); expect(g.rivals.sworn ?? 0).toBeLessThanOrEqual(T.grudge.season);
          expect(grudgesAt(g.rivals, o.stage!.id).every((x) => x.from !== o!.stage!.id)).toBe(true);
        }
        g = nextWeek(g);
      }
    }
    expect(begun).toBeGreaterThan(0); expect(ended).toBeLessThanOrEqual(begun);
  });
});
