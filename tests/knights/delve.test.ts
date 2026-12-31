// The hole under Barrow Hill (src/knights/delve): clues that are never lies, a fight that stops once, health and breath that carry over,
// a pile that is only yours outside, a winner every time, and nobody dying. And what it is all for: reading a clue is worth at least half as much again.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  answer, answers, canGoDeeper, deeper, delver, doorsOf, DELVE_TUNING as T, fallen, FOE_INFO, FOES, floorLine, goHome, heard, holeOf, knows, leftIn, listen, newLore, openDoor, patchUp, spare, standing, startTrip, stillUp, story, suitsKnown, tellOf, TELLS, THING_INFO, THINGS,
  type Trip, type Which,
} from '../../src/knights/delve';
import { answerShares, at, best, BLIND, FIRST, packFor, PACKINGS, party, PRESSES, tally, THINKS, trip, USUAL, watchAll } from './delveBots';

const start = (seed: number, level = 55): Trip => startTrip({ seed, party: party(USUAL, level), bag: ['net', 'bandages'] });
/** Down as far as it goes, always giving the same sort of answer, with every trip there was on the way. */
const played = (seed: number, level = 55, say: 'hold' | 'swap' | 'finish' = 'hold'): Trip[] => {
  let t = start(seed, level); const all = [t], to = (n: Trip): void => { t = n; all.push(n); };
  while (t.at !== 'over') {
    if (t.at === 'doors') to(openDoor(t, (seed % 2) as Which, standing(t)[seed % standing(t).length]!.who.id));
    else if (t.at === 'fight') { const a = answers(t); to(answer(t, a.find((x) => x.is === say) ?? { is: 'hold' })); } else to(canGoDeeper(t) ? deeper(t) : goHome(t));
  }
  return all;
};
const seeds = Array.from({ length: 80 }, (_, i) => i + 1);

describe('what is down there', () => {
  it('is the same hole for the same seed, with two different things behind two different doors', () => {
    for (const s of seeds) {
      const hole = holeOf(s); expect(hole).toHaveLength(T.floors); expect(hole).toEqual(holeOf(s));
      hole.forEach(([a, b], i) => {
        expect(a.foe).not.toBe(b.foe); expect(a.loot).not.toBe(b.loot);
        for (const d of [a, b]) { expect(T.foes[d.foe].from).toBeLessThanOrEqual(i + 1); if (i) expect(hole[i - 1]!.map((x) => x.foe)).not.toContain(d.foe); }
      });
    }
    expect(new Set(seeds.map((s) => JSON.stringify(holeOf(s)))).size).toBe(seeds.length);
  });
  it('never puts a lie on a door, nor says the same thing twice', () => {
    for (const s of seeds) {
      const tells = holeOf(s).flat().map((d) => { expect(tellOf(d.tell).of).toContain(d.foe); return d.tell; }); expect(new Set(tells).size).toBe(tells.length);
      // What can be heard from the top is always there to be met, before the Black Door.
      const loud = heard(s).map((t) => tellOf(t)); expect(new Set(loud.map((t) => t.of[0])).size).toBe(2);
      for (const t of loud) { expect(t.of).toHaveLength(1); expect(holeOf(s).slice(0, 3).flat().map((d) => d.foe)).toContain(t.of[0]); }
    }
  });
  it('gives each of them a few clues of its own, and none that could be more than two', () => {
    for (const f of FOES) { const own = TELLS.filter((t) => t.of.length === 1 && t.of[0] === f); expect(own.length).toBeGreaterThanOrEqual(3); }
    for (const t of TELLS) { expect(t.of.length).toBeLessThanOrEqual(2); expect(t.text.length).toBeLessThan(56); for (const f of t.of) expect(t.text.toLowerCase()).not.toContain(FOE_INFO[f].name.toLowerCase().replace('the ', '')); }
  });
  it('has a different right answer for every one of them', () => {
    const right = FOES.map((f) => `${T.foes[f].weapon.good} ${T.foes[f].armour.good}`); expect(new Set(right).size).toBe(FOES.length);
    for (const f of FOES) { const { weapon, armour } = T.foes[f]; expect(weapon.good).not.toBe(weapon.bad); expect(armour.good).not.toBe(armour.bad); }
  });
});

describe('a trip', () => {
  it('goes the same way every time for the same choices', () => { for (const s of seeds.slice(0, 20)) expect(played(s)).toEqual(played(s)); });
  it('stops once a fight, when somebody has something to lose, and always has more than one thing to say', () => {
    let asked = 0;
    for (const s of seeds) for (const t of played(s)) if (t.at === 'fight') {
      asked++; const f = t.fight!, all = answers(t); expect(f.asked).toBe('now'); expect(all.slice(0, 2)).toEqual([{ is: 'finish' }, { is: 'hold' }]);
      expect(delver(t, f.front).health).toBeGreaterThan(0); expect(delver(t, f.front).health <= f.from * T.ask.mine || leftIn(t, f).theirs <= T.ask.theirs || f.rounds.length >= T.ask.rounds).toBe(true);
      // Asked and answered: never again on this floor.
      for (const a of all) expect(answer(t, a).at).not.toBe('fight');
    }
    expect(asked).toBeGreaterThan(100);
  });
  it('is over one way or the other: they win what it was sitting on, or all three of them are down', () => {
    for (const s of seeds) for (const say of ['hold', 'finish'] as const) for (const t of played(s, 45, say)) {
      const f = t.fight; if (!f?.end || t.at === 'fight') continue;
      expect(['beaten', 'lost']).toContain(f.end); expect(f.end === 'beaten' ? stillUp(f).filter((i) => !f.pack[i]!.gone) : standing(t).map((d) => d.who.id)).toEqual([]);
      if (f.end === 'beaten') expect(t.log[t.log.length - 1]!.crowns).toBe(f.door.crowns);
      // A rush by the sixth round, and another two after each of them that goes down.
      expect(f.rounds.length).toBeLessThanOrEqual(T.rounds + T.again * 2 + 2);
    }
  });
  it('puts one of the two of them down in a rush, and the bars say which is likelier', () => {
    let won = 0, lost = 0; const by = [[0, 0], [0, 0]];
    for (const s of seeds) for (const t of played(s, 50)) if (t.at === 'fight') {
      const { mine, theirs } = leftIn(t, t.fight!), after = answer(t, { is: 'finish' }), rush = after.fight!.rounds[t.fight!.rounds.length]!.acts.find((a) => a.is === 'rush')!; if (rush.is !== 'rush') throw new Error('No rush');
      if (rush.won) { won++; expect(rush.left.every((n) => n === 0)).toBe(true); } else { lost++; expect(delver(after, rush.by).health).toBe(0); }
      const row = by[mine > theirs ? 1 : 0]!; row[1]!++; if (rush.won) row[0]!++;
    }
    expect(won).toBeGreaterThan(20); expect(lost).toBeGreaterThan(20); expect(by[1]![0]! / by[1]![1]!).toBeGreaterThan(by[0]![0]! / by[0]![1]! + 0.2);
  });
  it('carries health and breath down with them, and never grows any back but by supper and bandages', () => {
    for (const s of seeds) { const all = played(s); all.forEach((t, i) => { if (t.at !== 'stairs' || i === 0) return; const was = all[i - 1]!, fed = t.log[t.log.length - 1]!.end === 'beaten' && t.log[t.log.length - 1]!.door.loot === 'supper'; for (const d of t.party) expect(d.health).toBeLessThanOrEqual(delver(was, d.who.id).health + (fed ? T.supper.health : 0)); }); }
  });
  it('sends in whoever was asked for, and spends what was used', () => {
    const t = seeds.flatMap((s) => played(s)).find((x) => x.at === 'fight' && answers(x).some((a) => a.is === 'swap') && x.bag.includes('net'))!, swap = answers(t).find((a) => a.is === 'swap')!, to = swap.is === 'swap' ? swap.to : '';
    const after = answer(t, swap), said = after.fight!.rounds[t.fight!.rounds.length]!.acts[0]!; expect(said).toEqual({ is: 'swap', from: t.fight!.front, to }); expect(after.log[after.log.length - 1]!.answer).toEqual(swap);
    expect(answer(t, { is: 'use', thing: 'net' }).bag).not.toContain('net');
    expect(() => answer(t, { is: 'swap', to: 'nobody' })).toThrow(/Nobody/);
  });
  it('gives nobody to swap to once somebody has to be carried, and turns back with two', () => {
    let one = 0, two = 0;
    for (const s of seeds) for (const t of played(s, 55, 'swap')) {
      const down = fallen(t).length;
      if (down === 1 && t.at === 'fight') { one++; expect(spare(t, t.fight!.front)).toHaveLength(0); expect(answers(t).some((a) => a.is === 'swap')).toBe(false); }
      if (down === 2 && t.at === 'stairs') { two++; expect(canGoDeeper(t)).toBe(false); expect(() => deeper(t)).toThrow(); expect(goHome(t).out).toBe('home'); }
    }
    expect(one).toBeGreaterThan(5); expect(two).toBeGreaterThan(5);
  });
  it('is only theirs if they walk out with it, and everybody comes back either way', () => {
    let home = 0, carried = 0;
    for (const s of seeds) {
      const all = played(s, 50), t = all[all.length - 1]!, took = t.log.reduce((n, l) => n + l.crowns, 0); expect(t.party).toHaveLength(T.party);
      if (t.out === 'home') { home++; expect(t.pile).toBe(took); expect(standing(t).length).toBeGreaterThan(0); } else { carried++; expect(t.out).toBe('carried'); expect(t.pile).toBe(0); expect(standing(t)).toHaveLength(0); }
      expect(story(t)).toBeTruthy(); for (const l of t.log) expect(floorLine(l, (id) => delver(t, id).who.name)).not.toMatch(/undefined|k\d/);
    }
    expect(home).toBeGreaterThan(3); expect(carried).toBeGreaterThan(20);
  });
  it('tells it as it was: who went down, who won it flat out, and no crowns kept when there were none', () => {
    const t = start(1), log = { floor: 1, door: { ...doorsOf(t)[0], foe: 'ghost' as const }, front: 'k0', end: 'beaten' as const, crowns: 12, down: ['k1'], answer: null, hurt: 9, last: 'k2', rushed: true }, name = (id: string): string => delver(t, id).who.name;
    expect(floorLine(log, name)).toBe('Bo went down. Cob won the last rush.'); expect(floorLine({ ...log, down: [] }, name)).toBe('Flat out, once. Cob got up.');
    const over = { ...t, at: 'over' as const, out: 'carried' as const }; expect(story({ ...over, log: [{ ...log, crowns: 0 }] })).not.toContain('kept'); expect(story({ ...over, log: [log] })).toContain('kept');
  });
  it('says what a net holds, and means it', () => { expect(THING_INFO.net.about).toBe('Holds boars, and anything with a beak.'); expect(FOES.filter((f) => T.foes[f].stops.net)).toEqual(['boar', 'basilisk', 'goose']); });
  it('teaches the same boar, wolves and bear as the Beast Pen', () => {
    // What the pen's own page says it takes, which is what its bots found.
    const row = (name: string): string[] => readFileSync('docs/knights/beasts.md', 'utf8').split('\n').find((l) => l.startsWith(`| ${name} |`))!.toLowerCase().split('|').slice(2, 5), suit = row('Suits it'), not = row('Doesn\'t'), coat = { light: 'padded coat', mail: 'mail', plate: 'plate' };
    (['boar', 'wolves', 'bear'] as const).forEach((foe, i) => {
      const { weapon, armour, stops } = T.foes[foe]; expect(suit[i], foe).toContain(weapon.good); expect(suit[i], foe).toContain(coat[armour.good]); expect(not[i], foe).not.toContain(weapon.good); expect(suit[i], foe).not.toContain(weapon.bad); expect(suit[i], foe).not.toContain(coat[armour.bad]);
      expect(Object.keys(stops), foe).toHaveLength(1); expect(suit[i], foe).toContain(Object.keys(stops)[0]);
    });
  });
  it('sends the goose away at once, for bread', () => {
    let gone = 0;
    for (let s = 1; s < 1500 && gone < 5; s++) {
      let t = startTrip({ seed: s, party: party(USUAL, 75), bag: ['bread'] });
      while (t.at !== 'over') {
        if (t.at === 'doors') { const i = doorsOf(t).findIndex((d) => d.foe === 'goose'); t = openDoor(t, (i < 0 ? 0 : i) as Which, standing(t)[0]!.who.id); }
        else if (t.at === 'fight') { const goose = t.fight!.door.foe === 'goose'; t = answer(t, goose ? { is: 'use', thing: 'bread' } : { is: 'hold' }); if (goose) { gone++; expect(t.log[t.log.length - 1]).toMatchObject({ end: 'beaten' }); expect(t.fight!.pack[0]).toMatchObject({ gone: true }); break; } }
        else t = canGoDeeper(t) ? deeper(t) : goHome(t);
      }
    }
    expect(gone).toBe(5);
  });
  it('has one lot of bandages, for somebody who needs them', () => {
    const t = seeds.flatMap((s) => played(s)).find((x) => x.at === 'stairs' && x.party.some((d) => d.health > 0 && d.health < 8))!, who = t.party.find((d) => d.health > 0 && d.health < 8)!, after = patchUp(t, who.who.id);
    expect(delver(after, who.who.id).health).toBe(who.health + T.bandages); expect(() => patchUp(after, who.who.id)).toThrow();
  });
  it('refuses a party of two, the same knight twice, a pole, and more than will fit in the bag', () => {
    const p = party(USUAL), go = (o: Partial<Parameters<typeof startTrip>[0]>) => () => startTrip({ seed: 1, party: p, bag: [], ...o });
    expect(go({ party: p.slice(0, 2) })).toThrow(); expect(go({ party: [p[0]!, p[0]!, p[1]!] })).toThrow(); expect(go({ party: [p[0]!, p[1]!, { ...p[2]!, weapon: { kind: 'pole' as never } }] })).toThrow(); expect(go({ bag: [...THINGS] })).toThrow(); expect(go({ seed: 1.5 })).toThrow();
  });
});

describe('what anybody knows before they start', () => {
  it('is everything about a boar, a wolf and a bear, and nothing about the rest until somebody says', () => {
    const lore = newLore(); for (const f of FOES) expect(knows(lore, f, 'weapon') && knows(lore, f, 'armour'), f).toBe(['boar', 'wolves', 'bear'].includes(f));
    expect(suitsKnown(lore, 'troll', party([['axe', 'plate'], ['axe', 'plate'], ['axe', 'plate']])[0]!)).toEqual({ weapon: 0, armour: 0 });
  });
  it('is one true thing more from the goatherd, about something that can be heard from the top and that nobody would know', () => {
    const told = new Set<string>();
    for (const s of seeds) {
      const lore = newLore(), tip = listen(lore, s), loud = heard(s).map((t) => tellOf(t).of[0]); told.add(tip.text);
      expect(loud).toContain(tip.foe); expect(['boar', 'wolves', 'bear']).not.toContain(tip.foe); expect(knows(lore, tip.foe, tip.fact)).toBe(true); expect(knows(lore, tip.foe, tip.fact === 'weapon' ? 'armour' : 'weapon')).toBe(false);
      const { weapon, armour } = T.foes[tip.foe], word = tip.fact === 'weapon' ? weapon.good : { light: 'padded coat', mail: 'mail', plate: 'plate' }[armour.good]; expect(tip.text.toLowerCase()).toContain(word); expect(tip.text.length).toBeLessThan(58);
      expect(listen(newLore(), s)).toEqual(tip);
    }
    expect(told.size).toBeGreaterThan(7);
  });
});

// Fewer trips than the tables in docs/knights/delve.md, so with a little room either side.
describe('whether it is worth thinking', () => {
  const N = 700, thinks = best(THINKS, N).crowns;
  it('makes reading the clue worth at least half as much again as ignoring it', () => { for (const level of [45, 55, 65]) expect(best(THINKS, N, level).crowns / best(BLIND, N, level).crowns).toBeGreaterThan(1.4); }, 60_000);
  it('makes every part of the thinking count: the door, who goes first, and the answer', () => {
    for (const [without, gap] of [[{ door: 'any' }, 1.08], [{ front: 'fresh' }, 1.15], [{ front: 'any' }, 1.4], [{ answer: 'hold' }, 1 / 0.85], [{ answer: 'finish' }, 1 / 0.85], [{ answer: 'swap' }, 1 / 0.85], [{ answer: 'use' }, 1.1], [{ answer: 'any' }, 1.2]] as const) expect(thinks / best({ ...THINKS, ...without }, N).crowns, JSON.stringify(without)).toBeGreaterThan(gap);
  }, 60_000);
  it('makes every kind of answer the best one a fair amount of the time it is offered', () => {
    // A fifth, in the tables. There is a good deal of luck in this few.
    for (const [k, { offered, best: right }] of Object.entries(answerShares(90, -6))) { expect(offered, k).toBeGreaterThan(150); expect(right / offered, k).toBeGreaterThan(0.14); }
  }, 60_000);
  it('is worth reading on the very first trip, and more than twice what pressing things is', () => {
    const reads = best(FIRST, N).crowns; expect(reads / best({ ...BLIND, first: true }, N).crowns).toBeGreaterThan(1.15); expect(reads / best(PRESSES, N).crowns).toBeGreaterThan(1.7);
  }, 60_000);
  it('has no door and no floor that is always right', () => {
    for (const door of ['left', 'rich', 'poor', 'supper'] as const) expect(thinks / best({ ...THINKS, door }, N).crowns, door).toBeGreaterThan(1.05);
    for (let stop = 1; stop <= T.floors; stop++) expect(thinks / tally({ ...THINKS, stop }, N).crowns, `home after ${stop}`).toBeGreaterThan(1.08);
  }, 60_000);
  it('has no one set of gear that beats packing for what can be heard', () => {
    const at = (h: Parameters<typeof tally>[0]): number => tally({ ...h, care: 1, bag: ['net', 'bandages'] }, 1200).crowns, listens = at({ ...THINKS, pack: 'heard' });
    for (const pack of PACKINGS) expect(listens, JSON.stringify(pack)).toBeGreaterThan(at({ ...THINKS, pack }) * 0.99);
    expect(new Set(seeds.map((s) => JSON.stringify(packFor(s)))).size).toBeGreaterThan(5);
  }, 60_000);
  it('makes the way down tempting, and the Black Door frightening', () => {
    const t = tally(THINKS, N); expect(t.at.slice(2).every((n) => n > 0.03)).toBe(true); expect(t.lost).toBeGreaterThan(0.06); expect(t.lost).toBeLessThan(0.25);
    expect(tally({ ...THINKS, stop: T.black }, N).lost).toBeLessThan(0.25); expect(tally({ ...THINKS, stop: T.floors }, N).lost).toBeGreaterThan(0.33);
  });
  it('is short, and nearly everything in it does something', () => {
    for (const h of [THINKS, BLIND]) {
      const all = watchAll(h, 40), swings = all.reduce((n, w) => n + w.swings, 0); expect(at(all.map((w) => w.seconds), 0.5)).toBeGreaterThan(10); expect(at(all.map((w) => w.seconds), 0.5)).toBeLessThan(16); expect(at(all.map((w) => w.seconds), 0.9)).toBeLessThan(24);
      expect(all.reduce((n, w) => n + w.nothing, 0) / swings).toBeLessThan(0.1); expect(all.filter((w) => !w.big.length).length / all.length).toBeLessThan(0.03);
    }
  }, 60_000);
  it('is the same trip for the same bot', () => { expect(trip(7, THINKS)).toEqual(trip(7, THINKS)); });
});
