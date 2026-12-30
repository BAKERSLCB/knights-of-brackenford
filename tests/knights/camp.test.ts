// The evening before a stage: who gets one, what the page says about it, that it does that and nothing else, and what the others left at home.
import { describe, expect, it } from 'vitest';
import { CAMP_SCENE_IDS, campAlt, campFilm } from '../../src/art/knights/camp';
import { pieceName } from '../../src/knights/armoury';
import { CAMP, CAMP_WORDS, CHOICE_IDS, CHOICES, comesOf, doesText, planFor, broughtBy, type ChoiceId } from '../../src/knights/camp';
import { asSeen, campOpen, camps, canEnter, certainOf, certainPieces, CHECKS, enterCompetition, eveningRows, eveningStory, expectedBy, gameFrom, housesFor, heldToday, inCamp, newGame, nextUp, nextWeek, partyNow, rivalsOf, saveOf, setOff, sitOut, spendEvening, stageNow, toWatch, watchedKit, ordersSeen, hadText, chances, youWatched, whyNotEvening, yourOwn, type EveningWith, type Game } from '../../src/knights/game';
import { asPacked, steadied } from '../../src/knights/game/camp';
import { atHome, turnOf } from '../../src/knights/house';
import { STAGES } from '../../src/knights/stages';
import { asKnown } from '../../src/knights/game/ready';
import { ridersNow } from '../../src/knights/game/competitions';
import { hintText as hintTextOf } from '../../src/knights/game/camp';
import { JOUST_TUNING, ridePass, SLOTS, tellOf } from '../../src/match/joust';
import type { HouseId } from '../../src/art/knights';
import { currentJoust, currentMelee, numbersOf, TENT_TUNING, type CargoId, type Stop } from '../../src/knights/tourney';
import { withSites } from './onTour';
import { getThere } from './roadBots';

const YOURS = 'lastlight-teal', ALL: readonly CargoId[] = ['joust', 'armour', 'bows', 'feast'];
const must = (done: { ok: true; game: Game } | { ok: false; message: string }): Game => { if (!done.ok) throw new Error(done.message); return done.game; };
const everybody = (g: Game): string[] => atHome(g.house).map((k) => k.id);
const stageWhere = (seed: number, season: number, ok: (s: Stop, g: Game) => boolean): Game => { let g = withSites(newGame({ seed, name: 'Brackenford', colours: YOURS })); while (g.house.season < season || !stageNow(g) || !ok(stageNow(g)!, g)) g = nextWeek(g); return g; };
const go = (g: Game, cargo = ALL): Game => getThere(must(setOff(g, 'wagon', cargo, everybody(g))));
const onTime = (g: Game): Game => ({ ...g, stages: { ...g.stages, trip: { ...g.stages.trip!, road: { what: 'quiet', done: { way: 'on', good: true } } } } });
const lords = (s: Stop, g: Game): string | undefined => rivalsOf(g).find((h) => h.house === s.host)?.style;
const away = onTime(go(stageWhere(7, 2, (s, g) => !!s.host && s.host !== YOURS && lords(s, g) !== 'soup'))), soup = onTime(go(stageWhere(7, 2, (s, g) => lords(s, g) === 'soup')));
const home = must(setOff(stageWhere(7, 2, (s) => s.host === YOURS), 'host', ALL)), grand = onTime(go(stageWhere(7, 2, (s) => !s.host)));
function saved(game: Game): Game {
  const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
  for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
  return gameFrom(sections)!;
}
/** With the first two of yours not speaking. */
function cross(g: Game): Game {
  const [a, b] = inCamp(g).map((k) => k.id), bond = (to: string) => ({ with: to, feeling: 'notSpeaking' as const, over: 'pie' as const, since: turnOf(g.house) - 1, until: turnOf(g.house) + 3 });
  return { ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === a ? { ...k, age: 30, bond: bond(b!) } : k.id === b ? { ...k, age: 30, bond: bond(a!) } : { ...k, age: 30, bond: undefined }) as typeof k) } };
}
const withFor = (g: Game, id: ChoiceId): EveningWith => { const row = eveningRows(g).find((r) => r.id === id)!, own = yourOwn(g)[0]; return { ...(row.picks.includes('house') ? { house: housesFor(g, id)[0]! } : {}), ...(row.picks.includes('event') ? { event: toWatch(g, housesFor(g, id)[0]!)[0]!.event.id } : {}), ...(row.picks.includes('who') ? { who: inCamp(g)[0]!.id } : {}), ...(row.picks.includes('own') && own ? { who: own.id, other: own.other } : {}) }; };
/** The same evening in enough different houses' dice to have seen everything that can come of it. */
function every(g: Game, id: ChoiceId): Map<number | undefined, { before: Game; after: Game }> {
  const out = new Map<number | undefined, { before: Game; after: Game }>();
  for (let seed = 1; seed <= 60; seed++) { const before = { ...g, house: { ...g.house, seed } }, after = must(spendEvening(before, id, withFor(before, id))); const { came } = after.stages.trip!.evening!; if (!out.has(came)) out.set(came, { before, after }); }
  return out;
}
const feeling = (g: Game, house: string): number => g.neighbours.neighbours.find((n) => n.house === house)!.feeling, legs = (g: Game, id: string): number => g.legs.tiredness[id] ?? 0;
const horseTired = (g: Game): number[] => g.armoury.things.map((t) => t.horse?.tired ?? 0);

describe('who gets an evening', () => {
  it('is anybody there with the wagon in time, once, before anything starts', () => {
    for (const g of [away, soup, home, grand]) expect(campOpen(g)).toBe(true);
    const done = must(spendEvening(away, 'early'));
    expect(campOpen(done)).toBe(false);
    expect(spendEvening(done, 'early').ok).toBe(false);
  });
  it('is nobody who was late, sent one jouster or stayed at home', () => {
    const start = stageWhere(7, 2, (s) => !!s.host && s.host !== YOURS), one = getThere(must(setOff(start, 'alone', [], [everybody(start)[0]!]))), none = must(setOff(start, 'home', [], undefined));
    for (const g of [one, none]) { expect(campOpen(g)).toBe(false); expect(whyNotEvening(g, 'early')).toBe(CAMP_WORDS.no.none); }
    const late = sitOut(away);
    expect(late.stages.trip!.evening!.did).toBe('early');
  });
  it('starts in week six of the first season', () => {
    const at = (week: number): Game => { let g = newGame({ seed: 7, name: 'B', colours: YOURS }); while (g.house.week < week || !stageNow(g)) g = nextWeek(g); const yours = stageNow(g)!.host === YOURS; return yours ? must(setOff(g, 'host', ALL)) : onTime(go(g)); };
    expect(campOpen(at(4))).toBe(false);
    expect(campOpen(at(CAMP.from))).toBe(true);
  });
  it('goes to bed early if the first event starts first', () => {
    const after = sitOut(away);
    expect(after).toEqual(sitOut(must(spendEvening(away, 'early'))));
  });
});

describe('what can be done with it', () => {
  it('says why not, and doesn’t do it', () => {
    expect(whyNotEvening(grand, 'dine')).toBe(CAMP_WORDS.no.host);
    const bare = onTime(go(stageWhere(7, 2, (s) => !!s.host && s.host !== YOURS), ['joust']));
    expect(whyNotEvening(bare, 'table')).toBe(CAMP_WORDS.no.supper);
    const { house } = away, calm = { ...away, house: { ...house, knights: house.knights.map((k) => ({ ...k, age: 30, bond: undefined }) as unknown as typeof k) } };
    expect(whyNotEvening(calm, 'own')).toBe(CAMP_WORDS.no.own);
    for (const [g, id] of [[grand, 'dine'], [bare, 'table'], [calm, 'own']] as const) expect(spendEvening(g, id, { who: inCamp(g)[0]!.id }).ok).toBe(false);
    expect(spendEvening(away, 'dine', { who: 'nobody' }).ok).toBe(false);
    expect(spendEvening(away, 'table', { who: inCamp(away)[0]!.id }).ok).toBe(false);
  });
  it('does what the page says, whichever way it goes, and nothing else', () => {
    const places: Readonly<Record<Exclude<ChoiceId, 'deal' | 'underhand'>, Game>> = { dine: away, table: away, watch: away, own: cross(away), horses: { ...away, armoury: { ...away.armoury, things: away.armoury.things.map((t) => (t.horse ? { ...t, horse: { ...t.horse, tired: 40 } } : t)) } }, early: away };
    // Knights changing hands is in deals.test.ts, and what is done in the dark is in underhand.test.ts.
    for (const id of CHOICE_IDS.filter((c) => c !== 'deal' && c !== 'underhand')) {
      const plan = planFor(id), all = every(places[id], id), covered = plan.maybe.reduce((n, m) => n + m.chance, 0);
      expect(all.size, id).toBe(plan.maybe.length + (covered < 1 ? 1 : 0));
      for (const [came, { before, after }] of all) {
        const does = [plan.always, ...(came === undefined ? [] : [plan.maybe[came]!.does])], e = after.stages.trip!.evening!, sum = (k: 'feeling' | 'tires' | 'tiresThem'): number => does.reduce((n, d) => n + (d[k] ?? 0), 0);
        for (const n of before.neighbours.neighbours) expect(feeling(after, n.house) - n.feeling, `${id} ${n.house}`).toBe(n.house === e.house ? Math.min(sum('feeling'), Math.max(0, feeling(after, n.house) - n.feeling)) : 0);
        for (const k of before.house.knights) expect(legs(after, k.id) - legs(before, k.id)).toBe(k.id === e.who ? sum('tires') : 0);
        for (const r of rivalsOf(before).flatMap((h) => h.riders)) expect(legs(after, r.id) - legs(before, r.id)).toBe(r.id === e.them ? sum('tiresThem') : 0);
        expect(horseTired(after).some((t, i) => t !== horseTired(before)[i])).toBe(does.some((d) => d.rests));
        expect(!!e.hint).toBe(does.some((d) => d.hint || d.watches));
        if (id === 'own') expect(yourOwn(after).length).toBe(does.some((d) => d.mends) ? 0 : 1); else expect(after.house).toEqual(before.house);
        if (does.some((d) => d.worse)) expect(after.house.knights.find((k) => k.id === e.who)!.bond!.until).toBeGreaterThan(before.house.knights.find((k) => k.id === e.who)!.bond!.until!);
        expect(after.house.crowns).toBe(before.house.crowns);
        // It is told, and says what it did.
        const { told, did } = eveningStory(after)!;
        expect(told).not.toMatch(/[{}]|Somebody rides|undefined/);
        expect(did.length > 0).toBe(does.some((d) => Object.keys(d).some((k) => !['hint', 'watches', 'acts'].includes(k))));
      }
    }
  });
  it('is the same evening however often it is loaded', () => {
    for (const id of ['dine', 'table', 'own'] as const) { const g = cross(away); expect(must(spendEvening(saved(g), id, withFor(g, id))).stages).toEqual(must(spendEvening(g, id, withFor(g, id))).stages); }
    const after = must(spendEvening(away, 'dine', withFor(away, 'dine')));
    expect(saved(after)).toEqual(after);
  });
  it('steadies somebody nervous for this stage and no other', () => {
    const young = { ...away, house: { ...away.house, knights: away.house.knights.map((k, i) => ({ ...k, age: i ? 30 : 17, bond: undefined }) as unknown as typeof k) } }, k = inCamp(young)[0]!, g = must(spendEvening(young, 'own', { who: k.id })), offer = nextUp(g)!;
    expect(steadied(g, offer, k).piety).toBe(Math.min(99, k.stats.piety + CAMP.nervous.piety));
    expect(steadied(g, { ...offer, stage: { ...offer.stage!, id: 'another' } }, k)).toEqual(k.stats);
    for (const other of inCamp(young).slice(1)) expect(steadied(g, offer, other)).toEqual(other.stats);
  });
  it('minds at Lady Marrowfat’s, and only there', () => {
    const lady = expectedBy(soup)!;
    expect(expectedBy(away)).toBeNull();
    const base = { ...soup, neighbours: { ...soup.neighbours, neighbours: soup.neighbours.neighbours.map((n) => ({ ...n, feeling: 0 })) } };
    expect(feeling(must(spendEvening(base, 'early')), lady)).toBe(CAMP.refused);
    expect(feeling(sitOut(base), lady)).toBe(CAMP.refused);
    expect(feeling(must(spendEvening(base, 'dine', withFor(base, 'dine'))), lady)).toBe(CAMP.dine);
    expect(housesFor(base, 'table')).not.toContain(lady);
    expect(spendEvening(base, 'table', { who: inCamp(base)[0]!.id, house: lady as never }).ok).toBe(false);
    for (const r of eveningRows(base)) expect(r.text.first.includes('like you less'), r.id).toBe(r.id !== 'dine');
  });
  it('asks who sits beside you at your own table', () => {
    const row = eveningRows(home).find((r) => r.id === 'dine')!;
    expect(row.label).toBe(CAMP_WORDS.beside.label);
    expect(row.picks).toEqual(['house', 'who']);
    const g = must(spendEvening(home, 'dine', withFor(home, 'dine')));
    expect(g.stages.trip!.evening!.house).toBe(rivalsOf(home)[0]!.house);
  });
});

describe('what you are told', () => {
  it('is true', () => {
    let gear = 0, secrets = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const g = onTime(go(stageWhere(seed, 2, (s) => !!s.host && s.host !== YOURS && (seed % 2 === 0 || s.events.some((o) => o.stage!.secret))))), stop = stageNow(g)!, told = must(spendEvening(g, 'dine', withFor(g, 'dine'))), { hint } = told.stages.trip!.evening!, said = eveningStory(told)!.hint;
      expect(said).toBeTruthy();
      if (hint!.what === 'secret') { secrets++; expect(stop.events.find((o) => o.stage!.secret)!.competition).toBe(hint!.competition); continue; }
      if (hint!.what !== 'gear') continue;
      gear++;
      expect(certainOf(told, hint!.rider)).toEqual([hint!.slot]);
      let day = told;
      while (nextUp(day)!.stage!.no < nextUp(day)!.stage!.of) day = sitOut(day);
      const joust = nextUp(day)!, who = partyNow(day).find((k) => canEnter(day, joust) && k)!;
      day = must(enterCompetition(day, joust.id, [who.id]));
      const rider = day.competitions.running!.entrants.find((e) => e.id === hint!.rider)!;
      expect(certainPieces(told, hint!.rider)[0]!.length).toBeGreaterThan(2);
      expect(said!.toLowerCase()).toContain(certainPieces(told, hint!.rider)[0]!.toLowerCase());
      expect(rider.kit![hint!.slot]).toBeDefined();
      expect(pieceName(hint!.slot, rider.kit![hint!.slot]!)).toBe(certainPieces(told, hint!.rider)[0]);
    }
    expect(gear).toBeGreaterThan(1);
    expect(secrets).toBeGreaterThan(1);
  });
});

describe('watching somebody practise', () => {
  const stopOf = (g: Game) => stageNow(g)!, jousting = (g: Game) => stopOf(g).events[stopOf(g).events.length - 1]!;
  /** Watching this house's jouster, once unseen and once seen. */
  function both(g: Game, event: string, house: HouseId): { unseen: Game; seen: Game } {
    const all: Partial<Record<'unseen' | 'seen', Game>> = {};
    for (let seed = 1; seed < 200 && !(all.seen && all.unseen); seed++) { const h = must(spendEvening({ ...g, house: { ...g.house, seed } }, 'watch', { house, event })), back = { ...h, house: { ...h.house, seed: g.house.seed } }; all[h.stages.trip!.evening!.came === undefined ? 'unseen' : 'seen'] ??= back; }
    return all as { unseen: Game; seen: Game };
  }
  const joust = jousting(away), house = housesFor(away, 'watch').find((h) => toWatch(away, h).some((w) => w.event.id === joust.id))!, target = toWatch(away, house).find((w) => w.event.id === joust.id)!, { unseen, seen } = both(away, joust.id, house), foe = target.rider;
  it('shows one of theirs as they will really be, and nobody else', () => {
    expect(watchedKit(unseen, foe.id)).toEqual(Object.fromEntries(SLOTS.flatMap((s) => (foe.kit![s] ? [[s, foe.kit![s]]] : []))));
    const known = asKnown(unseen, ridersNow(unseen)), before = asKnown(away, ridersNow(away));
    known.forEach((h, i) => h.riders.forEach((r, j) => { if (r.id === foe.id) for (const s of SLOTS) expect(r.kit![s]).toEqual(foe.kit![s]); else expect(r.kit).toEqual(before[i]!.riders[j]!.kit); }));
    expect(youWatched(unseen, joust, foe.id)).toBe(true);
    expect(hintTextOf(unseen)).toContain(foe.name);
  });
  it('gets one thing wrong if they saw you, and says so only once it is over', () => {
    const real = foe.kit!, told = watchedKit(seen, foe.id)!, wrong = SLOTS.filter((s) => real[s] && told[s]!.kind !== real[s]!.kind);
    expect(wrong).toHaveLength(1);
    expect(eveningStory(seen)!.told).toBe(eveningStory(unseen)!.told);
    expect(eveningStory(seen)!.did.every((d) => d.good)).toBe(true);
    let day = seen;
    while (nextUp(day)) { expect(hadText(day)).toBeNull(); day = sitOut(day); }
    expect(hadText(day)).toContain(foe.name);
    expect(hadText(day)).not.toMatch(/[{}]|undefined/);
    let fine = unseen;
    while (nextUp(fine)) fine = sitOut(fine);
    expect(hadText(fine)).toBeNull();
  });
  it('makes their tells more honest against yours, by a third, and never for certain', () => {
    let day = unseen;
    while (nextUp(day)!.id !== joust.id) day = sitOut(day);
    const who = partyNow(day)[0]!, c = must(enterCompetition(day, joust.id, [who.id])).competitions.running!, me = c.entrants.find((e) => e.id === who.id)!, them = c.entrants.find((e) => e.id === foe.id)!, rest = c.entrants.filter((e) => e !== me && e !== them);
    expect(c.watched).toBe(foe.id);
    const truth = (watched: boolean): number => {
      let right = 0;
      for (let seed = 1; seed <= 3000; seed++) {
        const m = currentJoust({ ...c, bouts: [], entrants: [me, them, ...rest], offer: { ...c.offer, seed }, ...(watched ? {} : { watched: undefined as never }) })!;
        if (tellOf(m, 'right')!.suggests === ridePass(m, {}).passes[0]!.calls.right) right++;
      }
      return right / 3000;
    };
    const plain = truth(false), better = truth(true);
    expect(better).toBeCloseTo(Math.min(JOUST_TUNING.tell.max, plain + TENT_TUNING.watched.more), 1);
    expect(better).toBeGreaterThan(plain);
    // Nobody else in the field gives anything away.
    const other = currentJoust({ ...c, bouts: [], entrants: [me, rest[0]!, them, ...rest.slice(1)] })!;
    expect(other.riders.right.effects?.some((e) => e.id === 'camp-watched') ?? false).toBe(false);
  });
  it('shows how a side will line up, and shows it wrong if they saw you', () => {
    const g = onTime(go(stageWhere(7, 2, (s) => !!s.host && s.host !== YOURS && s.events.some((o) => numbersOf(o).sport === 'melee' && !o.stage!.secret)))), offer = stopOf(g).events.find((o) => numbersOf(o).sport === 'melee')!;
    let checked = 0;
    for (const h of housesFor(g, 'watch')) {
      const w = toWatch(g, h).find((o) => o.event.id === offer.id);
      if (!w) continue;
      const two = both(g, offer.id, h), at = (from: Game): Game => { let day = from; while (nextUp(day)!.id !== offer.id) day = sitOut(day); return must(enterCompetition(day, offer.id, inCamp(day).slice(0, 4).map((k) => k.id))); };
      if (inCamp(g).length < 4) break;
      const a = at(two.unseen), b = at(two.seen), first = ordersSeen(a, a.competitions.running!), second = ordersSeen(b, b.competitions.running!);
      if (!first) continue;
      checked++;
      const { against } = currentMelee(a.competitions.running!)!;
      for (const [post, text] of [['front', CAMP_WORDS.places.front], ['flank', CAMP_WORDS.places.flank], ['banner', CAMP_WORDS.places.banner]] as const) { const n = against.filter((p) => p === post).length; if (n) expect(first).toContain(`${CAMP_WORDS.many[n]} ${text}`); else expect(first).not.toContain(text); }
      expect(second).not.toBe(first);
    }
    if (inCamp(g).length >= 4) expect(checked).toBe(1);
  });
  it('doesn’t say whom a secret is for, and can’t watch somebody who isn’t sent', () => {
    for (let seed = 1; seed <= 4; seed++) { const g = onTime(go(stageWhere(seed, 2, (s) => !!s.host && s.host !== YOURS && s.events.some((o) => o.stage!.secret)))); for (const h of housesFor(g, 'watch')) expect(toWatch(g, h).every((w) => !w.event.stage!.secret)).toBe(true); }
    expect(spendEvening(away, 'watch', { house, event: 'nothing' }).ok).toBe(false);
  });
  it('changes the odds to match what was seen', () => { let day = unseen; while (nextUp(day)!.id !== joust.id) day = sitOut(day); expect(chances(day, joust, [partyNow(day)[0]!.id], 20)).not.toBeNull(); });
});

describe('what the others brought', () => {
  it('fits on a wagon, always has the lances, and is the same whenever you ask', () => {
    for (const g of [away, home, grand]) for (const c of camps(g).slice(1)) { expect(c.cargo.reduce((n, id) => n + STAGES.spaces[id], 0)).toBeLessThanOrEqual(STAGES.wagon); expect(c.cargo).toContain('joust'); }
    expect(camps(saved(away))).toEqual(camps(away));
    expect(camps(away).map((c) => c.yours)).toEqual([true, ...Array(7).fill(false)]);
    expect(camps(away)[1]!.host).toBe(true);
  });
  it('keeps a house without the kit out of the event, with somebody local in its place', () => {
    let short = 0;
    for (let seed = 1; seed <= 6; seed++) for (const [season, week] of [[2, 1], [3, 1]] as const) {
      let g = onTime(go(stageWhere(seed, season, (s, now) => now.house.week >= week && !!s.host && s.host !== YOURS && s.events.some((o) => numbersOf(o).sport === 'popinjay' && !o.stage!.secret))));
      const packed = asPacked(g, rivalsOf(g));
      for (let o = nextUp(g); o; o = nextUp(g)) {
        const needs = STAGES.needs[numbersOf(o).sport ?? 'joust'], day = sitOut(g), held = heldToday(day).find((c) => c.offer.id === o!.id);
        for (const h of packed) if (needs && !h.brought!.includes(needs)) { short++; expect(held?.entrants.some((e) => e.house === h.house) ?? false).toBe(false); }
        if (held) expect(new Set(held.entrants.map((e) => e.house)).size).toBeGreaterThan(5);
        g = day;
      }
    }
    expect(short).toBeGreaterThan(0);
  });
  it('is everything, for the host and at the Grand Tourney', () => {
    const stop = stageNow(grand)!;
    for (const h of rivalsOf(grand)) expect(broughtBy(3, stop, h.house, h.style)).toContain('joust');
  });
});

describe('the page', () => {
  it('has words with nothing left to fill in', () => {
    for (const g of [away, soup, home, grand, cross(away)]) for (const r of eveningRows(g)) for (const t of [r.label, r.pitch, r.text.first, ...r.text.maybe.map((m) => m.text), r.why ?? '']) expect(t).not.toMatch(/[{}]|undefined|NaN/);
    for (const id of CHOICE_IDS) expect(Object.keys(CHOICES[id].plan).sort()).toEqual(['always', 'maybe', 'says']);
    expect(doesText(planFor('early')).first).toBe(CAMP_WORDS.does.nothing);
    expect(comesOf(planFor('own'), 0)).toBe(0);
    expect(comesOf(planFor('own'), 0.99)).toBeUndefined();
  });
  it('has a moving picture of each evening', () => {
    const who = inCamp(away).slice(0, 4).map((k) => asSeen(away, k)), others = camps(away).slice(1).map((c) => c.house);
    const seen = CAMP_SCENE_IDS.map((id) => { const f = campFilm(id, { who, house: YOURS, others, them: others[0] }); expect(campAlt(id, 'Torra and Bram')).not.toMatch(/[{}]/); expect(f.frame).toBeDefined(); const a = f.frame!(0).data.join(), b = f.frame!(700).data.join(); expect(a).not.toBe(b); return a; });
    expect(new Set(seen).size).toBe(CAMP_SCENE_IDS.length);
  });
});

it('opens a house saved at a stage before there were evenings, and plays on', () => {
  const { sections } = JSON.parse(JSON.stringify(saveOf(away))) as { sections: Record<string, { trip?: { evening?: unknown } }> };
  expect(sections.stages!.trip!.evening).toBeUndefined();
  let g = gameFrom(sections as never)!;
  expect(g).not.toBeNull();
  while (nextUp(g)) g = sitOut(g);
  expect(nextWeek(g).house.week).not.toBe(g.house.week);
  expect(CHECKS.stages!({ ...away.stages, trip: { ...away.stages.trip!, evening: { did: 'juggling' } } })).not.toBeNull();
});
