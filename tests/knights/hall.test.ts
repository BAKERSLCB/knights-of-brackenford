// The same people all the way from their first tilt to the morning after their last supper.
import { describe, expect, it } from 'vitest';
import { niche } from '../../src/art/knights/hall';
import * as G from '../../src/knights/game';
import { leftThere } from '../../src/knights/game/below';
import { enterResult } from '../../src/knights/game/hall';
import { takeOver } from '../../src/knights/game/deals';
import { sellKnight } from '../../src/knights/game/memory';
import { dayOf, hiredKnight, hurt, knightIn, turnOf, weeksIn } from '../../src/knights/house';
import { asFitted, makeRecruit } from '../../src/knights/people';
import { HALL_CSS } from '../../src/knights/ui/hallStyle';
import { comfortProblems } from '../../src/knights/ui/rules';
import { ridePass } from '../../src/match/joust';
import { signedForGood } from './forGood';

const start = (seed = 7): G.Game => signedForGood(G.newGame({ seed, name: 'Briarwood', colours: 'lastlight-teal' }));
function saved(g: G.Game, earlier = false): G.Game {
  const sections = JSON.parse(JSON.stringify(G.saveOf(g).sections)) as Record<string, unknown>;
  if (earlier) delete sections.hall;
  for (const [key, v] of Object.entries(sections)) expect(G.CHECKS[key]!(v), key).toBeNull();
  return G.gameFrom(sections)!;
}
function ride(seed: number) {
  const g0 = start(), { competitions } = g0;
  const game = { ...g0, competitions: { ...competitions, calendar: competitions.calendar.map((o, i) => i ? o : { ...o, seed }) } };
  const entered = G.enterCompetition(game, G.onThisWeek(game)[0]!.id, ['torra']);
  if (!entered.ok) throw new Error(entered.message);
  let g = entered.game;
  while (!G.isOver(g.competitions.running!)) g = G.leaveThemToIt(g);
  return { ...G.finish(g), card: g.competitions.running! };
}
function winter(g: G.Game, ...ids: string[]): G.Game {
  const house = { ...g.house, week: weeksIn(g.house) };
  return G.nextWeek({ ...g, house, ageing: { ...g.ageing, notices: Object.fromEntries(ids.map((id) => [id, turnOf(house)])) } });
}
function sell(g: G.Game, id: string): G.Game {
  for (const h of G.rivalsOf(g)) {
    const done = sellKnight(g, id, h.house, 25, 'Sold at the fair');
    if (done.ok) return done.game;
  }
  throw new Error('No buyer');
}
function comeBack(g: G.Game, id: string): G.Game {
  const rider = G.rivalsOf(g).flatMap((o) => o.riders).find((r) => r.id === id)!;
  return takeOver(g, { id, rider, crowns: 0, left: 2, wage: rider.wage }, false)!;
}

describe('the book of service', () => {
  it('counts the paid event once, with separate columns for putting someone down and coming off', () => {
    let down = 0, off = 0;
    // With the same field, seed 2 puts a rival down and seed 45 puts Torra down.
    for (const seed of [1, 2, 3, 7, 45]) {
      const { card, result, game } = ride(seed), record = result.record.torra!;
      const falls = card.bouts.filter((b) => b.fallen === 'torra').length;
      const took = card.bouts.filter((b) => (b.left === 'torra' || b.right === 'torra') && b.fallen && b.fallen !== 'torra').length;
      const page = G.careerPage(saved(game), 'torra')!;
      expect(page).toMatchObject({ partial: false, record, years: [{ season: 1, ...record, starts: 1, firsts: Number(result.finishes[0]!.place === 1), falls, unhorsings: took }] });
      expect(G.careerPage(G.nextWeek(game), 'torra')!.counted).toEqual(page.counted);
      down += took; off += falls;
    }
    expect(down).toBeGreaterThan(0); expect(off).toBeGreaterThan(0);
  });

  it('keeps the official tally but cannot invite someone the knight only met by walkover', () => {
    const { card, result } = ride(2);
    const filed = enterResult(start(), { ...card, bouts: card.bouts.map((b) => ({ ...b, by: 'walkover', fallen: null })) }, result);
    expect(filed.hall.book.torra?.rivals).toBeUndefined();
    expect(filed.hall.book.torra?.years[0]?.ridden).toBe(result.record.torra!.ridden);
  });

  it('joins a sale and a return on id, even in the same year', () => {
    const g = G.nextWeek(ride(7).game), before = G.careerPage(g, 'torra')!;
    const out = saved(sell(g, 'torra')), away = G.careerPage(out, 'torra')!;
    expect(away).toMatchObject({ departed: { how: 'sold', turn: turnOf(g.house) }, colours: before.colours, figure: before.figure, record: before.record, years: before.years });
    expect(G.guestsFor(out, 'torra')).toEqual([]);
    const back = saved(G.nextWeek(comeBack(out, 'torra')));
    expect(G.careers(back).filter((p) => p.id === 'torra')).toHaveLength(1);
    expect(G.careerPage(back, 'torra')).toMatchObject({ record: before.record, years: before.years });
    expect(G.careerPage(back, 'torra')!.departed).toBeUndefined();
    expect(G.guestsFor(winter(back, 'torra'), 'torra').map((guest) => guest.who.id)).toContain(g.hall.book.torra!.rivals![0]);
    const old = saved(out, true);
    expect(G.careerPage(old, 'torra')).toMatchObject({ partial: true, record: before.record, years: [] });
  });

  it('keeps a recruit’s quiet seasons without inventing years away', () => {
    const g = start(), recruit = hiredKnight(makeRecruit(13, { tier: 'solid' }), dayOf(g.house)), id = recruit.id;
    const first = signedForGood({ ...g, house: { ...g.house, knights: [...g.house.knights, recruit] } });
    const next = saved(winter(first));
    expect(G.careerPage(next, id)!.years.map((y) => [y.season, y.starts])).toEqual([[1, 0], [2, 0]]);
    const away = sell(next, id), later = { ...away, house: { ...away.house, season: 4 } };
    const back = saved(comeBack(later, id));
    expect(G.careerPage(back, id)!.years.map((y) => y.season)).toEqual([1, 2, 4]);
  });

  it('leaves holes in older books and keeps any totals that survived', () => {
    const g = G.nextWeek(ride(5).game), k = knightIn(g.house, 'torra')!, old = saved(g, true);
    expect(k.record.ridden).toBeGreaterThan(0);
    expect(G.careerPage(saved(old), k.id)).toMatchObject({ partial: true, record: k.record, counted: { ridden: 0, falls: 0, starts: 0 } });
    expect(G.careerPage(saved(winter(g, k.id), true), k.id)).toMatchObject({ partial: true, record: k.record, departed: { how: 'retired' }, years: [] });
    expect(G.careerPage(saved(start(), true), 'pip')!.partial).toBe(false);
  });

  it('can still find everyone when the keep is lost, including a portrait on the wall', () => {
    let g = G.nextWeek(start());
    for (const k of g.house.knights) g = G.setPortrait(g, k.id);
    const out = saved(G.turnedOut(g, ['owed', 'last']));
    expect(out.house.knights.length).toBeLessThan(g.house.knights.length);
    for (const k of g.house.knights) {
      const page = G.careerPage(out, k.id)!;
      expect(page.name).toBe(k.name);
      if (!knightIn(out.house, k.id)) expect(page.departed).toEqual({ how: 'left', turn: turnOf(g.house) });
      expect(G.takeDown(out, k.id).hall.wall).not.toContain(k.id);
    }
  });

  it('reads a coach, a cottage and an old roll of honour without guessing at missing faces or dates', () => {
    const g = start(), torra = knightIn(g.house, 'torra')!, out = G.leaveTable(winter(g, 'torra', 'aldous'));
    const coach = { ...G.asCoach(g, knightIn(g.house, 'aldous')!), since: 13 };
    const old = saved(saved({ ...out, pages: { ...out.pages, coach },
      brings: { ...out.brings, old: [{ id: torra.id, name: torra.name, title: torra.title, from: null,
        figure: { look: torra.look, mount: torra.mount }, plot: 'rows', overall: 50, since: 12 }] },
      longTable: { honours: [{ id: 'once', name: 'Daisy', season: 1 }] },
    }, true));
    for (const id of ['torra', 'aldous']) {
      const page = G.careerPage(old, id)!;
      expect(page).toMatchObject({ partial: true, departed: { how: 'retired', turn: 12 }, years: [] });
      expect(page.figure?.look).toEqual(knightIn(g.house, id)!.look);
      expect(G.guestsFor(old, id)).toEqual([]);
    }
    const only = G.careers(old).find((p) => p.id === 'once')!;
    expect(only).toMatchObject({ name: 'Daisy', awards: [1], partial: true, years: [] });
    expect(only.departed).toBeUndefined(); expect(only.figure).toBeUndefined();
  });

  it('makes a memorial from a death below, even if the portrait is already hanging', () => {
    const game = start(), first = G.packFor(game).party[0]!, id = first.who;
    const who = G.asDelver(game, knightIn(game.house, id)!, first.kit);
    let g = G.nextWeek(leftThere(G.setPortrait(game, id), { who, floor: 5, foe: 'troll', tell: 'ceiling' }, G.nextHomeTurn(game)!));
    while (g.delve.below) g = G.nextWeek(g);
    const back = saved(g), page = G.careerPage(back, id)!;
    expect(back.hall.wall).toEqual([id]);
    expect(page).toMatchObject({ name: who.name, departed: { how: 'lost', line: g.delve.graves![0]!.line } });
    expect(G.guestsFor(back, id)).toEqual([]);
    const earlier = G.careerPage(saved(g, true), id)!;
    expect(earlier.record).toBeUndefined(); expect(earlier.partial).toBe(true);
    const damaged = JSON.parse(JSON.stringify(g)) as G.Game;
    Reflect.deleteProperty(damaged.delve.graves![0]!, 'figure');
    const stone = G.careerPage(saved(saved(damaged, true)), id)!;
    expect(stone.departed?.how).toBe('lost'); expect(stone.figure).toBeUndefined();
  });
});

describe('the farewell', () => {
  const taught = (): G.Game => {
    const g = start();
    return { ...g, pages: { ...g.pages, raised: [{ id: 'pip', name: 'Pip', by: { id: 'aldous', name: 'Aldous' }, turn: 4 }] } };
  };

  it('keeps two retirements separate, including a vote after the last ride', () => {
    let g = saved(winter(taught(), 'aldous', 'torra'));
    expect(G.guestsFor(g, 'torra')).toEqual([]);
    expect(G.guestsFor(g, 'aldous')).toMatchObject([{ who: { id: 'pip' }, as: 'pupil' }]);
    for (let i = 0; i < 8 && G.tableScenes(g)[G.atLongTable(g)!.at]!.kind !== 'vote'; i++) g = G.nextToast(g);
    g = saved(G.voteFor(g, 'torra'));
    expect(G.careerPage(g, 'torra')).toMatchObject({ awards: [1], departed: { how: 'retired', turn: 12 } });
    expect(G.careerPage(g, 'aldous')!.awards).toEqual([]);
    expect(G.careerPage(G.leaveTable(g), 'torra')!.awards).toEqual([1]);
  });

  it('can be played or skipped without settling, paying or hurting anybody', () => {
    const g = saved(winter(taught(), 'aldous')), before = JSON.stringify(g), first = G.farewellRide(g, 'aldous', 'pip')!;
    let m = first.joust;
    while (!m.verdict) m = ridePass(m);
    expect(m.passes.length).toBeGreaterThan(0);
    expect(G.farewellRide(saved(g), 'aldous', 'pip')).toEqual(first);
    expect(JSON.stringify(g)).toBe(before);
    expect(G.farewellRide(g, 'aldous', 'cael')).toBeNull();
    expect(G.guestsFor({ ...g, house: hurt(g.house, 'pip', 2, 'a fall') }, 'aldous')).toEqual([]);
    const tomorrow = G.nextWeek(g);
    expect(tomorrow.hall.rides).toBeUndefined(); expect(G.guestsFor(tomorrow, 'aldous')).toEqual([]);
  });

  it('shows both fittings and counts their joust effects once, even after retirement', () => {
    const g = taught();
    const knights = g.house.knights.map((k) => k.id === 'aldous' ? { ...k, look: { ...k.look, fitted: 'hook' as const } }
      : k.id === 'pip' ? { ...k, look: { ...k.look, fitted: 'ladle' as const } } : k);
    const house = { ...g.house, knights };
    const back = saved(winter({ ...g, house }, 'aldous')), p = G.careerPage(back, 'aldous')!;
    expect(p.figure?.look.fitted).toBe('hook');
    const { joust: { riders }, figures } = G.farewellRide(back, 'aldous', 'pip')!;
    expect(figures.left.look.fitted).toBe('hook'); expect(figures.right.look.fitted).toBe('ladle');
    expect(riders.left.effects?.filter((e) => e.id === 'fitting-hook')).toHaveLength(1);
    expect(riders.left.stats.speed).toBe(asFitted('joust', knightIn(house, 'aldous')!.stats, figures.left.look).speed);
    expect(riders.right.stats.strength).toBe(asFitted('joust', knightIn(back.house, 'pip')!.stats, figures.right.look).strength);
  });

  it('waits for a real retirement and never calls an injured knight out of bed', () => {
    const g = taught();
    let next = winter({ ...g, house: hurt({ ...g.house, week: weeksIn(g.house) }, 'aldous', 2, 'a fall') }, 'aldous');
    expect(G.careerPage(next, 'aldous')!.departed).toBeUndefined();
    expect(G.guestsFor(next, 'aldous')).toEqual([]);
    for (let i = 0; i < 3 && knightIn(next.house, 'aldous'); i++) next = G.nextWeek(next);
    expect(G.careerPage(next, 'aldous')!.departed).toEqual({ turn: turnOf(next.house) - 1, how: 'retired' });
    expect(G.guestsFor(saved(next), 'aldous')).toHaveLength(1);
  });
});

describe('six hooks', () => {
  it('fills, replaces and takes down without losing a single page', () => {
    const first = start(), more = [3, 5, 9].map((seed) => hiredKnight(makeRecruit(seed), dayOf(first.house)));
    let g: G.Game = { ...first, house: { ...first.house, knights: [...first.house.knights, ...more] } };
    const ids = g.house.knights.map((k) => k.id), last = ids[6]!;
    for (const id of ids.slice(0, 6)) g = G.setPortrait(g, id);
    expect(G.setPortrait(g, last)).toBe(g); expect(G.setPortrait(g, 'nobody', ids[0])).toBe(g);
    const replacement = saved(G.setPortrait(g, last, ids[1]));
    expect(replacement.hall.wall).toEqual([ids[0], last, ...ids.slice(2, 6)]);
    expect(G.setPortrait(replacement, last, ids[2])).toBe(replacement);
    expect(G.takeDown(replacement, last).hall.wall).toHaveLength(5);
    expect(G.careers(replacement)).toHaveLength(7);
  });
  it('checks the saved book and the phone rules', () => {
    const g = winter(start(), 'aldous'), check = G.CHECKS.hall!;
    expect(check({ ...g.hall, wall: ['x', 'x'] })).toBeTruthy();
    expect(check({ ...g.hall, book: { x: { years: [{ won: -1 }] } } })).toBeTruthy();
    expect(check({ ...g.hall, rides: { x: {} } })).toBeTruthy();
    expect(comfortProblems(HALL_CSS)).toEqual([]);
    expect(niche(g.house.colours, true, true)).not.toEqual(niche(g.house.colours, true, false));
  });
});
