// src/knights/delve/expedition.ts — a rival's trip. The same doors, bells, fights and way out as ours.
// Nobody looks behind a door. They know the beasts from the pen, the goatherd's tip and what they meet.
import type { PairFighter } from '../pairs';
import { answer, canGoDeeper, deeper, delver, doorsOf, fallen, goHome, openDoor, patchUp, rings, spare, standing, startTrip } from './delve';
import { paysFor } from './house';
import { knows, listen, meet, newLore, suitsKnown, surely, type Lore } from './lore';
import { DELVE_TUNING as T } from './tuning';
import type { Answer, Door, Trip, Which } from './types';

/** One useful piece of kit is worth a few scratches. Avoid ringing a bell. Take supper when hurt. */
function choose(t: Trip, lore: Lore): { which: Which; who: string } {
  const up = standing(t), hurt = up.some((d) => d.health <= T.health - T.supper.health);
  const way = (door: Door, which: Which) => {
    const foe = surely(lore, door.tell);
    return up.map((d) => {
      const kit = foe ? suitsKnown(lore, foe, d.who) : null;
      const suits = kit ? kit.weapon + kit.armour : 0;
      const supper = hurt && door.loot === 'supper' ? 1 : 0;
      const trouble = Number(rings(t, door, d)) + Number(door.loot === 'chest');
      return { which, who: d.who.id, worth: d.health + T.supper.health * (suits + supper - trouble) };
    });
  };
  const [a, b] = doorsOf(t);
  return [...way(a, 0), ...way(b, 1)].reduce((x, y) => y.worth > x.worth ? y : x);
}

function say(t: Trip, lore: Lore): Answer {
  const { front, door: { foe } } = t.fight!;
  if (t.bag.includes('net') && knows(lore, foe, 'thing') && T.foes[foe].stops.net) return { is: 'use', thing: 'net' };
  const leader = delver(t, front), fresh = [...spare(t, front)].sort((a, b) => b.health - a.health)[0];
  return leader.health < T.shovel.swapBelow && fresh && fresh.health > leader.health ? { is: 'swap', to: fresh.who.id } : { is: 'hold' };
}

/** A trip all the way to its real end. They always carry their own out and walk past the wall. */
export function expedition(seed: number, party: readonly PairFighter[], hard: number): Trip {
  const lore = newLore();
  listen(lore, seed);
  let trip = startTrip({ seed, party, bag: ['net', 'bandages'], hard, pays: paysFor(hard) });
  for (;;) {
    const { which, who } = choose(trip, lore);
    trip = openDoor(trip, which, who);
    if (trip.at === 'fight') trip = answer(trip, say(trip, lore));
    if (trip.at === 'over') return trip;
    const { door } = trip.log[trip.log.length - 1]!;
    meet(lore, door.foe, door.tell);
    if (!canGoDeeper(trip)) return goHome(trip);
    const worst = [...standing(trip)].sort((a, b) => a.health - b.health)[0]!;
    if (trip.bag.includes('bandages') && worst.health <= T.health - T.bandages) trip = patchUp(trip, worst.who.id);
    const want = T.shovel.reserve[trip.floor]! + (fallen(trip).length ? T.shovel.carrying : 0);
    if (standing(trip).reduce((sum, d) => sum + d.health, 0) < want) return goHome(trip);
    trip = deeper(trip);
  }
}
