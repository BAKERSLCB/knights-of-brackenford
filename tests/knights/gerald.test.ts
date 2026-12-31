// One real return. Replay the same bills to check a missed day, a draw and a day with two winners.
import { beforeAll, describe, expect, it } from 'vitest';
import { beastArt, BEAST_STILL } from '../../src/art/knights/beasts';
import { geraldStory } from '../../src/labs/knights/story/gerald';
import { afterGerald, beastAtWork, beastHelp, beastWeapon, bellRecord, BELL, huntOf, nextGerald, rememberedBy, retirement, type Beast, type GeraldBout, type GeraldCard } from '../../src/knights/beasts';
import { beastAt as shownAt, filmBeast } from '../../src/knights/beasts/screen';
import { kitted } from '../../src/knights/pairs/screen';
import * as G from '../../src/knights/game';
import { checkCompetitions, drawAgain } from '../../src/knights/game/competitions';
import { decodeSave } from '../../src/knights/save/envelope';
import { beastAt, currentPen, housePoints, numbersOf, placings, rivalHouses, textOf, tourCalendar, type Offer } from '../../src/knights/tourney';
import { foughtBeast } from '../../src/knights/ui/beasts';
import { hunt, huntRate } from './beastsBots';
import { storySave } from './storyBots';

function reopen(g: G.Game) {
  const read = decodeSave(storySave(g), G.CHECKS);
  if (read.status !== 'ok') throw new Error(read.status);
  return G.gameFrom(read.saved.sections)!;
}
function enter(g: G.Game, id: string, offer: Offer = G.nextUp(g)!) {
  const calendar = g.competitions.calendar.map((o) => o.id === offer.id ? offer : o);
  const start = G.enterCompetition({ ...g, competitions: { ...g.competitions, calendar } }, offer.id, [id]);
  if (!start.ok) throw new Error(start.message);
  return start.game;
}
function playStory() {
  const chapters = geraldStory();
  let next = chapters.next();
  while (!next.done) next = chapters.next();
  return next.value;
}
const geraldIn = (g: G.Game) => g.competitions.calendar.find((o) => o.beast?.gerald);

describe('Gerald’s visits to Lady Blunt', () => {
  let first: G.Game, again: G.Game, win: G.Game;
  beforeAll(() => { ({ first, return: again, win } = playStory()); }, 90000);

  it('has his own colours and one bill from year two, with no change of dates, dice, prizes or opening', () => {
    expect(beastArt('bear', BEAST_STILL, 'gerald')).not.toEqual(beastArt('bear', BEAST_STILL, 'scarred'));
    for (const seed of [1, 11, 7000]) for (const season of [1, 2, 3, 4, 5]) {
      const yours = first.house.colours, rivals = rivalHouses(seed, season, yours);
      const plain = tourCalendar(seed, season, { yours, rivals });
      const named = tourCalendar(seed, season, { yours, rivals, gerald: nextGerald()! });
      expect(named.filter((o) => o.beast?.gerald)).toHaveLength(season === 1 ? 0 : 1);
      expect(named.map((o, i) => o.beast?.gerald ? { ...o, beast: plain[i]!.beast } : o)).toEqual(plain);
      expect(named.map(numbersOf)).toEqual(plain.map(numbersOf));
    }
    expect(G.nextUp(first)).toMatchObject({ season: 2, week: 12, beast: { gerald: { wins: 0, draws: 0 } } });
    expect(first.competitions.gerald).toBeUndefined();
    expect(textOf(G.nextUp(first)!).title).toContain('Gerald');
  });

  it('records each real fight once, in event order, including the holding net and the draws', () => {
    const before = enter(reopen(first), 'torra'), over = G.callIn(reopen(before), 'at.net').game;
    const c = over.competitions.running!, day = currentPen(c)!;
    expect(over.competitions.gerald).toBeUndefined();
    const got = G.finish(reopen(over)).game, book = got.competitions.gerald!;
    expect(book.days).toHaveLength(1);
    expect(bellRecord(book.days)).toEqual({ wins: 4, draws: 4, losses: 0 });
    expect(book.days[0]!.field[0]).toMatchObject({ name: 'Pagan', result: 'time' });
    expect(book.days[0]!.field.find((r) => r.ours)).toMatchObject({ id: 'torra', name: 'Torra', house: 'Honeyhill', result: 'mauled', held: 1 });
    for (const p of day.places!) {
      const who = day.hunters.find((h) => h.id === p.id)!;
      const fight = huntOf(day.seed, day.beast, { who, plan: p.plan }), acts = fight.rounds.flatMap((r) => r.acts);
      expect(book.days[0]!.field[p.place - 1]).toMatchObject({
        name: who.name, result: fight.verdict!.by, rounds: fight.rounds.length,
        weapon: who.weapon.kind, ...p.plan, blows: acts.filter((a) => a.is === 'strike' && a.hurt).length,
        held: acts.find((a) => a.is === 'help')?.holds ?? 0,
      });
    }
    expect(Object.values(housePoints(c, placings(c))).sort((a, b) => b! - a!)).toEqual([10, 7, 5, 3, 2, 1, 1, 0]);
    expect(G.eventOver(got, c).competitions.gerald).toEqual(book);
    expect(G.finish(over).game.competitions.gerald).toEqual(book);
    expect(G.bringGeraldHome(got)).toBe(got);
    expect(again.competitions.gerald).toEqual(book);
  });

  it('shows why he ducks before any kit is chosen, then bows alive and retires only once', () => {
    const start = reopen(again), offer = G.nextUp(start)!, card = offer.beast!.gerald!;
    expect(offer).toMatchObject({ season: 3, week: 10 });
    expect(card).toEqual({ wins: 4, draws: 4, learned: { name: 'Torra', trick: 'net', season: 2 } });
    expect(rememberedBy(card)).toContain('Torra’s net held. He ducks now.');
    expect(rememberedBy(card)).toContain('60 times in 100, down from 95');
    expect(beastHelp(beastAt(offer), 'net')).toContain('60 times in 100');
    expect(BELL.fans(card.wins)).toBe('6 Bell Ringers');
    expect(drawAgain(start, {}).find((o) => o.beast?.gerald)?.beast).toEqual(offer.beast);
    const running = reopen(win).competitions.running!, pen = currentPen(running)!;
    const fight = huntOf(pen.seed, pen.beast, { who: pen.hunters.find((h) => h.id === 'cael')!, plan: pen.places![0]!.plan });
    expect(fight.verdict).toEqual({ won: true, by: 'bowed' });
    expect(fight.rounds.some((r) => r.acts.some((a) => a.is === 'strike' && a.killed))).toBe(false);
    const film = filmBeast(fight, kitted(G.riderIn(win, running, 'cael'), fight.who));
    expect(film.cues.filter((c) => c.noise === 'bell')).toHaveLength(2);
    expect(film.cues.some((c) => c.noise === 'kill')).toBe(false);
    for (const calm of [false, true]) {
      expect(shownAt(film, 0, film.length, calm)).toMatchObject({ down: false, there: true, pose: { bloody: 0, blink: true } });
    }
    const over = G.finish(reopen(win)).game, bed = G.bringGeraldHome(over), book = bed.competitions.gerald!;
    expect(book.days[1]!.field[0]).toMatchObject({ id: 'cael', result: 'bowed', ours: true });
    expect(bellRecord(book.days)).toEqual({ wins: 6, draws: 9, losses: 1 });
    expect(afterGerald(book.days[1]!)).toContain('Cael beat Gerald and won the Pen');
    expect(nextGerald(book)).toBeNull();
    expect(G.comingHome(over, over.competitions.finished.find((f) => f.id === offer.id)!)).toMatchObject({ mood: 'won', cargo: 'tusks', words: BELL.wonBoth });
    expect(bed.house).toBe(over.house);
    expect(G.bringGeraldHome(bed)).toBe(bed);
    let next = reopen(bed);
    while (next.house.season === 3) next = G.nextWeek(next);
    expect(geraldIn(next)).toBeUndefined();
    expect(next.competitions.gerald).toEqual(book);
    expect(next.competitions.calendar.some((o) => o.competition === 'beasts')).toBe(true);
  });

  it('can award a Pen for a draw, or a bout and a bed to someone in second place', () => {
    const play = (seed: number) => G.callIn(enter(first, 'torra', { ...G.nextUp(first)!, seed }), 'at.net').game;
    const draw = play(12), drew = G.finish(draw).game, day = drew.competitions.gerald!.days[0]!;
    expect(day.field[0]).toMatchObject({ id: 'torra', result: 'time' });
    expect(afterGerald(day)).toContain('Torra won the Pen. Nobody beat Gerald.');
    expect(foughtBeast(draw.competitions.running!, 'torra')).toContain('A draw with Gerald. 1st in the event.');
    expect(G.bringGeraldHome(drew)).toBe(drew);
    expect(G.comingHome(drew, drew.competitions.finished.find((f) => f.id === G.nextUp(first)!.id)!)).toMatchObject({ cargo: 'tusks', words: BELL.wonPen });
    const two = play(16), beaten = G.finish(two).game, last = beaten.competitions.gerald!.days[0]!;
    expect(last.field.filter((b) => b.result === 'bowed')).toHaveLength(2);
    expect(afterGerald(last)).toContain(`${last.field[0]!.name} beat Gerald and won the Pen. Torra beat him too.`);
    expect(foughtBeast(two.competitions.running!, 'torra')).toContain('Beat Gerald. 2nd in the event.');
    expect(G.bringGeraldHome(beaten).competitions.gerald?.home).toBe(true);
    expect(G.comingHome(beaten, beaten.competitions.finished.find((f) => f.id === G.nextUp(first)!.id)!)).toMatchObject({
      mood: 'won', cargo: null, words: BELL.wonBout(last.field[0]!.name),
    });
  });

  it('names an away winner without claiming our knight fought, both sitting out and letting the rest go by', () => {
    expect(G.sitOut(first).competitions.gerald?.days[0]!.field.every((r) => !r.ours)).toBe(true);
    const missed = G.sitOut(again), week = reopen(G.nextWeek(again));
    expect(week.competitions.gerald).toEqual(missed.competitions.gerald);
    const day = week.competitions.gerald!.days[1]!;
    expect(day.field.some((r) => r.ours)).toBe(false);
    expect(day.field[0]).toMatchObject({ name: 'Adbert', result: 'bowed' });
    expect(afterGerald(day)).toContain('Adbert beat Gerald and won the Pen.');
    expect(retirement(day)).toBe(BELL.away);
    expect(G.bringGeraldHome(week)).toBe(week);
    expect(nextGerald(week.competitions.gerald)).toBeNull();
  });

  it('can leave the gate to the knight, then sell them without rewriting the book', () => {
    const before = enter(first, 'torra'), byHand = G.finish(G.leaveThemToIt(before)).game;
    expect(G.nextWeek(before).competitions.gerald).toEqual(byHand.competitions.gerald);
    const paid = G.finish(win).game, next = G.nextWeek(paid);
    const sold = G.sellKnight(next, 'cael', next.houses.houses[0]!.house, 90, 'Sold');
    if (!sold.ok) throw new Error(sold.message);
    const after = reopen(sold.game);
    expect(after.house.knights.some((k) => k.id === 'cael')).toBe(false);
    expect(after.competitions.gerald).toEqual(paid.competitions.gerald);
    expect(after.competitions.gerald!.days[1]!.field[0]).toMatchObject({ id: 'cael', house: 'Honeyhill', ours: true });
    expect(G.bringGeraldHome(after).competitions.gerald?.home).toBe(true);
  });

  it('leaves an old calendar alone and rejects a damaged book or impossible invitation', () => {
    const calendar = first.competitions.calendar.map((o): Offer => o.beast?.gerald ? { ...o, beast: { kind: 'wolves', mood: 'young' } } : o);
    const old = reopen({ ...first, competitions: { ...first.competitions, calendar } });
    expect(geraldIn(old)).toBeUndefined();
    const sections = G.saveOf(old).sections;
    delete sections.competitions;
    expect(geraldIn(G.gameFrom(sections)!)).toBeUndefined();
    expect(drawAgain(old, {}).some((o) => o.beast?.gerald)).toBe(false);
    const sat = G.sitOut(old);
    expect(sat.competitions.gerald).toBeUndefined();
    let next = sat;
    while (next.house.season === 2) next = G.nextWeek(next);
    expect(geraldIn(next)?.beast?.gerald).toEqual({ wins: 0, draws: 0 });
    expect(next.competitions.gerald).toBeUndefined();
    const c = again.competitions, day = c.gerald!.days[0]!;
    const wrong = c.calendar.map((o) => o.beast?.gerald ? { ...o, beast: { ...o.beast, gerald: { wins: 0, draws: 0 } } } : o);
    expect(checkCompetitions({ ...c, calendar: wrong })).toBeTruthy();
    for (const broken of [{ days: [] }, { days: [day], home: true }, { days: [day, day] }, { days: [{ ...day, field: day.field.slice(1) }] }]) {
      expect(checkCompetitions({ ...c, gerald: broken })).toBeTruthy();
    }
  });
});

describe('One trick, shared by the field', () => {
  const base: Beast = { kind: 'bear', mood: 'scarred', fierce: 67, gerald: { wins: 0, draws: 0 } };
  const learned = (trick: NonNullable<GeraldCard['learned']>['trick']): Beast => ({
    ...base, gerald: { wins: 4, draws: 4, learned: { season: 2, name: 'Pip', trick } },
  });
  it('learns only a trick that worked, and replaces it with the last day’s lesson', () => {
    const bout: GeraldBout = { name: 'Pip', id: 'pip', house: 'Honeyhill', ours: true, stance: 'at', help: 'net', held: 0, weapon: 'axe', blows: 0, rounds: 8, result: 'time' };
    const day = { season: 2, week: 2, field: [bout] };
    expect(nextGerald({ days: [day] })?.learned).toBeUndefined();
    const weapon = { season: 3, week: 2, field: [{ ...bout, blows: 2 }] };
    expect(nextGerald({ days: [day, weapon] })?.learned?.trick).toBe('axe');
    const meat = { ...day, season: 4, field: [{ ...bout, blows: 1, help: 'meat' as const, held: 2 }] };
    expect(nextGerald({ days: [day, weapon, meat] })?.learned?.trick).toBe('meat');
    expect(beastWeapon(learned('axe'), 'axe')).toContain('8 points');
    expect(beastWeapon(learned('axe'), 'sword')).toEqual(beastWeapon(base, 'sword'));
  });
  it('gives a knight a reason to change kit, including when Gerald knows the favourite', () => {
    const rate = (beast: Beast, weapon: 'axe' | 'sword' | 'mace') => huntRate(beast, [weapon, 'light', 'at', 'meat'], 350);
    expect(rate(base, 'axe')).toBeGreaterThan(rate(base, 'sword') + 0.1);
    expect(rate(learned('axe'), 'axe')).toBeLessThan(rate(base, 'axe'));
    expect(rate(learned('axe'), 'mace')).toBe(rate(base, 'mace'));
  });
  it('explains only the blows, nets and meat he actually avoided through remembering', () => {
    for (const trick of ['net', 'meat', 'axe'] as const) {
      const beast = learned(trick), help = trick === 'axe' ? 'torch' : trick;
      let changed = 0;
      for (let seed = 1; seed <= 80; seed++) {
        const run = (b: Beast) => hunt(seed, b, ['axe', 'light', 'at', help]);
        const then = run(base), now = run(beast);
        const noticed = beastAtWork(now).some((work) => work.short === 'He remembers!');
        if (noticed) changed++;
        // The explanation for a close hit may change. Compare the blows and holds themselves.
        const outcome = (f: typeof then) => f.rounds.flatMap((r) => r.acts.map((a) =>
          a.is === 'help' ? a.holds : a.is === 'strike' ? a.hurt : null));
        const was = outcome(then), current = outcome(now);
        expect(noticed).toBe(was.length !== current.length || was.some((v, i) => current[i] !== v));
      }
      expect(changed).toBeGreaterThan(0);
      expect(changed).toBeLessThan(80);
    }
  });
});
