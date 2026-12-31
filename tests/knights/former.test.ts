// Knights who used to be yours: how they left, what each of you knows about the other, that they ask to meet you, what beating them pays,
// that what they are to you goes with them, and coming home.
import { describe, expect, it } from 'vitest';
import {
  callIn, CHECKS, enterCompetition, finish, formerKnight, gameFrom, habitSeen, isOver, joinRivals, leaveThemToIt, newGame, nextJoust, nextWeek, onThisWeek, partingOf, putOnRecord, returnTerms, rideCall, saveOf, sellKnight, sendAway, talkBefore, toMine, topple, waitingAtCourt,
  welcomeBack, whyTheyLeft, wouldComeBack, type Game,
} from '../../src/knights/game';
import { gaveWord, ours } from '../../src/knights/game/memory';
import { knightIn, turnOf } from '../../src/knights/house';
import { involving, WEIGHTS } from '../../src/knights/memory';
import { asOf, FORMER_NEWS, FORMER_TAUNTS, FORMER_WORDS, formerEffects, habitIn, newLedger, noteCompetition, recordOf, RIVALS_TUNING, STYLES, withCall, type Former, type Parting } from '../../src/knights/rivals';
import { SPORTS, stageDraw, type Bout, type Competition, type Entrant, type Offer } from '../../src/knights/tourney';
import { CALLS, habitsOf, withAsk, type Call } from '../../src/match/joust';
import { wins } from './formerBots';
import { readyFor } from './onTour';

const T = RIVALS_TUNING.former, HOWS = Object.keys(FORMER_TAUNTS) as Parting[];
const start = (seed = 5): Game => newGame({ seed, name: 'House Test', colours: 'dragon' });
const weeksOn = (g: Game, n: number): Game => (n > 0 ? weeksOn(nextWeek(g), n - 1) : g);
const saved = (game: Game): Game => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
};
const loyal = (g: Game, id: string, now: number): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, loyalty: { ...k.loyalty, now } } : k)) } });
/** Torra is out of the door, and in with whoever is first on the list. */
function gone(g: Game = start(), id = 'torra'): Game {
  const k = knightIn(g.house, id)!, away = sendAway(g, id);
  if (!away.ok) throw new Error(away.message);
  return joinRivals(away.game, k, g.houses.houses[0]!.house)!.game;
}
const them = (g: Game, id = 'torra') => formerKnight(g, id)!;
/** The same, with what they are changed. */
const changed = (g: Game, more: { age?: number; since?: number; loyalty?: number }): Game => ({ ...g, houses: { ...g.houses, houses: g.houses.houses.map((h) => ({ ...h, riders: h.riders.map((r) => (r.id === 'torra' ? { ...r, age: more.age ?? r.age, yours: { ...r.yours!, since: more.since ?? r.yours!.since, loyalty: more.loyalty ?? r.yours!.loyalty ?? 0 } } : r)) })) } });
const habit = (call: Call, n: number): Call[] => Array.from({ length: n }, () => call);

describe('how they left', () => {
  it('comes from what really happened', () => {
    const g = start(), torra = knightIn(g.house, 'torra')!, ends = (game: Game) => putOnRecord(joinRivals({ ...game, house: { ...game.house, knights: game.house.knights.filter((k) => k.id !== 'torra') } }, knightIn(game.house, 'torra')!, 'emerald')!.game, [{ what: 'ranOut', by: ours(game), to: ours(game, 'torra'), weight: WEIGHTS.ranOut }], game);
    expect(torra).toBeTruthy();
    const sold = sellKnight(g, 'torra', 'emerald', 90, 'Sold'); if (!sold.ok) throw new Error(sold.message);
    const told: [Game, Parting][] = [[gone(g), 'letGo'], [sold.game, 'sold'], [ends(loyal(g, 'torra', T.fond - 1)), 'walked'], [ends(loyal(g, 'torra', T.fond)), 'friends'], [gone(gaveWord(g, 'torra', 'broke')), 'wronged']];
    for (const [game, how] of told) { expect(partingOf(game, them(game)), how).toBe(how); expect(whyTheyLeft(game, them(game)), how).not.toBeNull(); expect(partingOf(saved(game), them(saved(game))), how).toBe(how); }
  });
  it('has something to say for each of them, and all of it fits on a phone', () => {
    for (const how of HOWS) {
      const all = [...FORMER_TAUNTS[how].first, ...FORMER_TAUNTS[how].again, FORMER_NEWS.won[how], FORMER_NEWS.lost[how]];
      for (const line of all) { expect(line, line).toContain('{rival}'); expect(line.length, line).toBeLessThanOrEqual(110); }
      expect(FORMER_WORDS.how[how]).toBeTruthy();
    }
  });
  it('forgets nothing for a save from before it was written down', () => {
    const g = gone(), old = { ...g, houses: { ...g.houses, houses: g.houses.houses.map((h) => ({ ...h, riders: h.riders.map((r) => { if (!r.yours) return r; const { loyalty: _, ...yours } = r.yours; return { ...r, yours }; }) })) } }, back = saved(old);
    expect(partingOf(back, them(back))).toBe('letGo'); expect(wouldComeBack(back, them(back))).toBe(false);
  });
});

describe('what they know', () => {
  function enter(game: Game, id: string): Game {
    const entry = enterCompetition(game, onThisWeek(game)[0]!.id, [id]);
    if (!entry.ok) throw new Error(entry.message);
    return toMine(entry.game);
  }

  it('remembers what you called on the screen when you meet again', () => {
    // Torra rides the trial and the Pig Fair, then leaves. Cael meets her at the first stage.
    let g = start(3), passes = 0;
    for (let week = 1; week <= 2; week++) {
      g = enter(g, 'torra');
      while (!isOver(g.competitions.running!)) {
        g = toMine(callIn(g, 'brace').game);
        passes++;
      }
      g = nextWeek(finish(g).game);
    }
    const up = enter(readyFor(nextWeek(gone(saved(g))), 'lists'), 'cael');
    expect(nextJoust(up.competitions.running!)!.right).toBe('torra');
    expect(passes).toBeGreaterThanOrEqual(T.fewest);
    expect(talkBefore(up)?.former?.about).toContain(`${passes} of your last ${passes}`);
    expect(up.rivals.calls).toEqual(habit('brace', passes));
  });

  it('records only the base call once, even with a move, a retry and automatic passes', () => {
    const g = start(3), day = enter({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => k.id === 'torra' ? { ...k, move: 'tin-opener' } : k) },
      rivals: { ...g.rivals, calls: habit('high', T.calls) } }, 'torra');
    const call = withAsk('brace', 'tin-opener'), screen = callIn(day, call), direct = rideCall(day, 'brace', 'tin-opener');
    expect(screen.bout).toEqual({ sport: 'joust', match: direct.joust });
    expect(screen.game.rivals.calls).toEqual([...habit('high', T.calls - 1), 'brace']);
    expect(screen.game).toEqual(direct.game);
    // Discard the first write. Retry from the unchanged slot, then leave the rest to the knight.
    expect(day.rivals.calls).toEqual(habit('high', T.calls));
    let resumed = saved(callIn(day, call).game);
    while (!isOver(resumed.competitions.running!)) resumed = leaveThemToIt(resumed);
    expect(finish(resumed).game.rivals.calls).toEqual(screen.game.rivals.calls);
  });

  it('learns nothing about your riding from a pie contest', () => {
    const g = nextWeek(start()), offer: Offer = { id: 'pies', competition: 'pies', season: 1, week: 2, seed: 3 };
    const day = enter({ ...g, competitions: { ...g.competitions, calendar: [offer] } }, 'torra');
    expect(callIn(day, SPORTS.pies.calls[0]!).game.rivals.calls).toBeUndefined();
  });

  it('is the call you make more than half the time, out of your last few', () => {
    expect(habitIn(habit('high', T.fewest - 1))).toBeNull();
    expect(habitIn(habit('high', T.fewest))).toEqual({ call: 'high', times: T.fewest, of: T.fewest });
    expect(habitIn(Array.from({ length: 30 }, (_, i) => CALLS[i % 3]!))).toBeNull();
    expect(habitIn([...habit('high', 15), ...habit('spur', 15)])).toBeNull();
    // An old habit is forgotten once you have dropped it.
    let calls: readonly Call[] = habit('high', 30);
    for (const c of habit('brace', 16)) calls = withCall(calls, c);
    expect(calls).toHaveLength(T.calls); expect(habitIn(calls)!.call).toBe('brace');
  });
  it('makes one call every time clearly worse against them than mixing, and leaves mixing as good as it was', () => {
    const each = 150, mixed = wins('mixed', true, each);
    for (const call of CALLS) {
      const same = wins(call, true, each);
      expect(mixed - same, call).toBeGreaterThan(0.05); expect(wins(call, false, each) - same, call).toBeGreaterThan(0.04);
    }
    expect(Math.abs(mixed - wins('mixed', false, each))).toBeLessThan(0.04);
    // And anybody who watches them for the tell does better than with a stranger.
    expect(wins('reads', true, each)).toBeGreaterThan(wins('reads', false, each) + 0.015);
  }, 60_000);
  it('touches nothing but which call they lean to and how honest they are, and doesn’t add to spying on them', () => {
    const f: Former = { how: 'walked', knows: { call: 'high', times: 20, of: 30 } };
    expect(formerEffects(f).flatMap((e) => e.rules.map((r) => r.kind))).toEqual(['watched', 'lean']);
    expect(formerEffects(f, true).flatMap((e) => e.rules.map((r) => r.kind))).toEqual(['lean']);
    expect(formerEffects({ how: 'walked' }, true)).toEqual([]);
  });
});

/** Torra has gone, you always aim high, and it is the morning of a joust at a stage. */
function morning(seed: number): { game: Game; offer: Offer } {
  const g = weeksOn(gone(start(seed)), 3), at = readyFor({ ...g, rivals: { ...g.rivals, calls: habit('high', 20) } }, 'lists');
  return { game: at, offer: at.competitions.calendar.find((o) => o.competition === 'lists' && o.stage)! };
}

describe('meeting them', () => {
  it('happens at the first joust at a stage that both of you go to, in your first tilt, and they bring what they know', () => {
    let met = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { game, offer } = morning(seed), mine = game.house.knights.find((k) => enterCompetition(game, offer.id, [k.id]).ok);
      if (!mine) continue;
      const entry = enterCompetition(game, offer.id, [mine.id]); if (!entry.ok) throw new Error(entry.message);
      const c = entry.game.competitions.running!, torra = c.entrants.find((e) => e.id === 'torra')!;
      if (!torra) continue;
      met++;
      expect(torra.former).toEqual({ how: 'letGo', first: true, knows: { call: 'high', times: 20, of: 20 } });
      const up = saved(toMine(entry.game)), talk = talkBefore(up)!;
      expect(nextJoust(up.competitions.running!)).toMatchObject({ left: mine.id, right: 'torra' });
      expect(FORMER_TAUNTS.letGo.first.map((l) => l.replace(/{rival}/g, torra.name).replace(/{knight}/g, mine.name))).toContain(talk.taunt);
      expect(talk.former!.about).toContain('20 of your last 20'); expect(talk.record).toContain(torra.name);
      // How you ride counts for more than how their new house does, and nothing says otherwise.
      expect(talk.riding).toBeNull(); expect(habitsOf(rideCall(up, 'brace').joust.riders.right).favourite).toBe('spur');
      // Your calls go on being counted, and what they knew this morning stays as it was.
      const rode = rideCall(up, 'brace').game;
      expect(rode.rivals.calls!.slice(-1)[0]).toBe('brace'); expect(rode.competitions.running!.entrants.find((e) => e.id === 'torra')!.former).toEqual(torra.former);
      let g = saved(rode); while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
      const done = finish(g);
      expect(done.news.filter((n) => n.kind === 'former')).toHaveLength(1); expect(recordOf(done.game.rivals, 'torra')).toMatchObject({ faced: true });
    }
    expect(met).toBeGreaterThanOrEqual(3);
  }, 60_000);

  const who = (n: string, house: Entrant['house'], former?: Former): Entrant => ({ id: n, name: n, house, order: 'Squire', stats: { strength: 50, speed: 50, defense: 50, melee: 50, archery: 50, piety: 50 } as Entrant['stats'], ...(former ? { former } : {}) });
  function day(former: Former, won: boolean, id: string, more: Partial<Offer> = {}): Competition {
    const offer: Offer = { id, competition: 'grudge', season: 1, week: 4, seed: 9, ...more }, winner = won ? 'cael' : 'torra';
    return { offer, mine: ['cael'], calls: [], entrants: [who('cael', 'dragon'), who('torra', 'emerald', former)], bouts: [{ label: 'Final', left: 'cael', right: 'torra', winner, by: 'points', score: won ? { left: 2, right: 1 } : { left: 1, right: 2 }, fallen: null } as Bout] } as unknown as Competition;
  }
  const extra = (n: ReturnType<typeof noteCompetition>): number => n.news.filter((x) => x.kind === 'former').reduce((a, x) => a + x.renown, 0);
  it('pays extra renown for beating somebody who walked out on you, once', () => {
    const f: Former = { how: 'walked', first: true, renown: T.renown }, lost = noteCompetition(newLedger(), day(f, false, 'a'));
    expect(extra(lost)).toBe(0); expect(lost.news.filter((n) => n.kind === 'former')).toHaveLength(1);
    const won = noteCompetition(lost.ledger, day({ how: 'walked', renown: T.renown }, true, 'b'));
    expect(extra(won)).toBe(T.renown);
    // Even if somebody was entered for two things before the first was paid.
    expect(extra(noteCompetition(won.ledger, day({ how: 'walked', renown: T.renown }, true, 'c')))).toBe(0);
    expect(extra(noteCompetition(asOf(won.ledger, 2), day({ how: 'walked', renown: T.renown }, true, 'd', { season: 2 })))).toBe(0);
    expect(extra(noteCompetition(newLedger(), day({ how: 'sold', first: true }, true, 'e')))).toBe(0);
  });
  it('leaves everybody else in the field as they were', () => {
    const { game, offer } = morning(3), rivals = game.houses.houses.map((h) => ({ house: h.house, name: h.house, style: h.style, riders: h.riders })) as unknown as Parameters<typeof stageDraw>[2];
    const plain = stageDraw(offer, [], rivals, 'dragon'), marked = stageDraw(offer, [], rivals.map((h) => ({ ...h, riders: h.riders.map((r) => (r.yours ? { ...r, former: { how: 'letGo' as const, first: true as const } } : r)) })), 'dragon');
    // You aren't in it, so they have nobody to ask for.
    expect(marked.map((e) => e.id)).toEqual(plain.map((e) => e.id));
  });
});

describe('what goes with them', () => {
  it('is their record, their byname and their look, and the hats they won', () => {
    const g = start(), torra = { ...knightIn(g.house, 'torra')!, byname: 'the Late', record: { ...knightIn(g.house, 'torra')!.record, ridden: 9, won: 6 } }, before: Game = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === 'torra' ? torra : k)) } };
    const owner = before.houses.houses.find((h) => h.house !== g.houses.houses[0]!.house)!.riders[0]!;
    const hatted: Game = { ...before, hats: { ...before.hats, taken: [{ owner: owner.id, by: 'torra', hat: { headgear: 'pot', house: owner.house, metal: 'steel' } }] } };
    const after = saved({ ...nextWeek(gone(hatted)), });
    expect(them(after)).toMatchObject({ byname: 'the Late', look: torra.look, yours: { record: { ridden: 9, won: 6 } } });
    expect(after.hats.taken.map((t) => t.by)).toEqual(['torra']);
  });
  it('is their history, wherever they go next, even if their new house falls', () => {
    const g = gone(weeksOn(start(), 6)), fell = topple(g, them(g).house);
    expect(them(fell)).toMatchObject({ id: 'torra', yours: { joined: them(g).yours!.joined } });
    expect(partingOf(fell, them(fell))).toBe('letGo'); expect(fell.hiring.candidates.some((c) => c.recruit.id === 'torra')).toBe(false);
  });
});

describe('spying on them', () => {
  it('says what they will really go by', () => {
    const { game, offer } = morning(1), r = them(game), watched = (g: Game): Game => ({ ...g, stages: { ...g.stages, trip: { ...g.stages.trip!, evening: { ...g.stages.trip!.evening, hint: { what: 'watched', event: offer.id, rider: 'torra' } } as never } } });
    expect(r).toBeTruthy(); expect(habitSeen(watched(game), 'torra')).toBe(FORMER_WORDS.seen);
    expect(habitSeen(watched({ ...game, rivals: { ...game.rivals, calls: [] } }), 'torra')).toBe(STYLES[r.style].habit);
  });
});

describe('coming home', () => {
  const base = weeksOn(start(), 1), fond = (more: Parameters<typeof changed>[1] = {}, g = gone(base)): Game => { const x = changed(g, { age: T.back.age, since: turnOf(g.house) - T.back.weeks, loyalty: 80, ...more }); return { ...x, house: { ...x.house, owed: 0 } }; };
  const asks = (g: Game): boolean => wouldComeBack(g, them(g));
  it('is for somebody who left on good terms, a while ago, near the end', () => {
    expect(asks(fond())).toBe(true);
    expect(asks(fond({ age: T.back.age - 1 }))).toBe(false); expect(asks(fond({ loyalty: T.fond - 1 }))).toBe(false); expect(asks(fond({ since: turnOf(base.house) - T.back.weeks + 1 }))).toBe(false);
    expect(asks(fond({}, gone(gaveWord(base, 'torra', 'broke'))))).toBe(false);
    const g = fond(); expect(asks({ ...g, house: { ...g.house, owed: 5 } })).toBe(false); expect(asks({ ...g, stranger: { ...g.stranger, who: 'torra' } })).toBe(false);
  });
  it('is all they come about: anything else they were waiting to say goes with them', () => {
    const turn = turnOf(base.house), waits = (matter: 'tiredLegs' | 'askBack', g: Game) => waitingAtCourt({ ...g, court: { ...g.court, waiting: [{ matter, who: 'torra', about: [], since: turn, until: turn + 1 }] } });
    expect(waits('tiredLegs', fond())).toEqual([]); expect(waits('askBack', fond())).toHaveLength(1);
  });
  it('brings back the same knight, with what they did for you, for less than they would ask of anybody else', () => {
    const g = fond(), { wage, usual } = returnTerms(g, them(g)), was = them(g), home = saved(welcomeBack(g, 'torra')), k = knightIn(home.house, 'torra')!;
    expect(wage).toBeLessThan(usual); expect(k).toMatchObject({ name: was.name, wage, record: was.yours!.record, look: was.look }); expect(k.contract!.until).toBeGreaterThan(turnOf(g.house));
    expect(home.house.crowns).toBe(g.house.crowns); expect(formerKnight(home, 'torra')).toBeUndefined();
    expect(involving(home.memory, { person: 'torra' }).some((f) => f.what === 'cameHome')).toBe(true);
    expect(k.loyalty.now).toBeGreaterThanOrEqual(50);
    // If they leave again, it is this time that counts.
    const again = gone(weeksOn(home, 1)); expect(partingOf(again, them(again))).toBe('letGo');
  });
});
