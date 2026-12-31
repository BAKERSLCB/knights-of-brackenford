// What a party can tell before opening either door, and what actually happens when they do.
import { describe, expect, it } from 'vitest';
import {
  answer, could, counter, deeper, DELVE_TUNING as T, doorsOf, guarded, holeOf, learn, meet, newLore, openDoor, rings,
  sightings, startFetch, startTrip, surely, type Thing, type Trip,
} from '../../src/knights/delve';
import { party, playOut, THINKS, USUAL } from './delvePlay';

const start = (seed: number, bag: Thing[] = []): Trip => startTrip({ seed, party: party(USUAL), bag });
const first = (t: Trip): string => playOut(t, { ...THINKS, stop: 1 }).trip.log[0]!.door.tell;

describe('a bell on one of the doors', () => {
  it('has a quiet way past on every floor, on either side, and never adds a trap to a rescue', () => {
    const sides = [new Set(), new Set()];
    for (let seed = 1; seed <= 50; seed++) {
      for (const doors of holeOf(seed)) {
        expect(doors.filter((d) => d.bell)).toHaveLength(1);
        doors.forEach((d, i) => { if (d.bell) sides[i]!.add(d.bell); });
      }
      const [who, other] = party(USUAL);
      const rescue = startFetch({ seed, party: [other!], bag: [], fetch: { who: who!, floor: 5, foe: 'boar', tell: 'boar.1' } });
      for (let floor = rescue.floor; floor <= rescue.fetch!.floor; floor++) {
        expect(doorsOf({ ...rescue, floor }).every((d) => !d.bell && !d.crowns)).toBe(true);
      }
    }
    for (const side of sides) expect(side).toEqual(new Set(T.bell.kinds));
  });

  it('changes the choice on the same dice with a different bag or a limping party', () => {
    // A quiet bear guards 19 crowns. Across the way, a net muffles the bell for a boar and supper.
    expect(first(start(35, ['meat']))).toBe('bear.2');
    expect(first(start(35, ['net']))).toBe('boar.2');
    // The right-hand bear pays twice as well. A tired leader would raise the alarm.
    const fit = start(317), lame = { ...fit, party: fit.party.map((p) => ({ ...p, health: T.bell.lift - 1 })) };
    expect(first(fit)).toBe('bear.3');
    expect(first(lame)).toBe('boar.1');
    const marked = doorsOf(fit)[1];
    expect(rings(fit, marked, { ...fit.party[0]!, health: T.bell.lift })).toBe(false);
    expect(openDoor(lame, 1, 'k0').fight!.door).toMatchObject({ alert: true, fierce: marked.fierce + T.bell.alarm });
    expect(openDoor(lame, 0, 'k0').fight!.door).toEqual(doorsOf(fit)[0]);
  });

  it('lets the whole party reach with a spear, while its owner can stand', () => {
    const t = startTrip({ seed: 17, party: party([['spear', 'mail'], USUAL[1], USUAL[2]]), bag: [] });
    const down = { ...t, party: t.party.map((p, i) => i ? p : { ...p, health: 0 }) };
    expect(first(t)).toBe('bear.1'); expect(first(start(17))).toBe('wolves.2');
    expect(openDoor(t, 1, 'k1').fight!.door).toMatchObject({ bell: 'spear', alert: false });
    expect(openDoor(down, 1, 'k1').fight!.door.alert).toBe(true);
  });

  it('keeps the torch until it is used in the fight and settles the guard once, even after a swap or reload', () => {
    const t = start(8, ['net', 'torch']), door = doorsOf(t)[1], fight = openDoor(t, 1, 'k0'), inside = fight.fight!.door;
    expect(fight.at).toBe('fight'); expect(fight.bag).toEqual(t.bag);
    expect(inside).toMatchObject({ bell: 'torch', alert: false, fierce: door.fierce - T.bell.quiet });
    expect(answer(fight, { is: 'swap', to: 'k1' }).log[0]!.door).toEqual(inside);
    const stairs = answer(JSON.parse(JSON.stringify(fight)), { is: 'use', thing: 'torch' });
    expect(stairs.bag).toEqual(['net']); expect(stairs.pile).toBe(door.crowns);
    expect(guarded(stairs, stairs.log[0]!.door, stairs.party[0]!)).toEqual(inside);
    const next = deeper(stairs);
    expect(openDoor(next, 1, 'k1').fight!.door).toMatchObject({ bell: 'torch', alert: true, fierce: doorsOf(next)[1].fierce + T.bell.alarm });
    expect(doorsOf(t)[1]).toEqual(door);
  });
});

describe('the house notebook', () => {
  it('keeps a shared clue uncertain and records only the encounters they actually had', () => {
    const lore = newLore();
    learn(lore, 'goose');
    expect(sightings(lore, 'goose')).toEqual([]);
    meet(lore, 'basilisk', 'feathers'); meet(lore, 'basilisk', 'feathers');
    expect(sightings(lore, 'basilisk')).toEqual(['One white feather.']);
    expect(sightings(lore, 'goose')).toEqual([]);
    expect(could(lore, 'feathers')).toEqual(['basilisk', 'goose']);
    expect(surely(lore, 'feathers')).toBeNull();
    expect(counter(lore, 'feathers', start(1))).toBeNull();
    meet(lore, 'goose', 'feathers');
    expect(sightings(lore, 'goose')).toEqual(['One white feather.']);
  });

  it('shows only known help, from tools still in the bag and knights still standing', () => {
    const lore = newLore(), t = start(1, ['net']);
    expect(counter(lore, 'basilisk.1', t)).toBeNull();
    learn(lore, 'basilisk', 'weapon'); lore.tells.add('basilisk.1');
    expect(counter(lore, 'basilisk.1', t)).toEqual({ name: 'Mace', ready: true });
    meet(lore, 'basilisk', 'basilisk.1');
    expect(counter(lore, 'basilisk.1', t)).toEqual({ name: 'Net', ready: true });
    const hurt = t.party.map((d, i) => i === 2 ? { ...d, health: 0 } : d);
    expect(counter(lore, 'basilisk.1', { bag: [], party: hurt })).toEqual({ name: 'Mace', ready: false });
  });
});
