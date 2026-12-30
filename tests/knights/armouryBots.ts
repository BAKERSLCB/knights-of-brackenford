// Somebody to see to the armoury for the bots in gameBots.ts. They buy, mend, upgrade and choose through the same calls the Armoury page and
// the entry desk make, so they meet the same prices, workshops, racks and horse dealer that you do. What it comes to: docs/knights/balance.md.
import type { Orders } from '../../src/knights/chariots';
import { bestAgainst, horseLegs, isForFoot, kitOf, OLD_SET, ready, upgradeOf, usualKit, type Choices, type FOR_SALE, type Wearing } from '../../src/knights/armoury';
import * as G from '../../src/knights/game';
import type { Game } from '../../src/knights/game';
import { mindsGiving } from '../../src/knights/game/minds';
import { turnOf, wageBill } from '../../src/knights/house';
import type { GroundId, Offer } from '../../src/knights/tourney';
import { GEAR, SLOTS, type Kit, type Slot } from '../../src/match/joust';

type Worn = Exclude<Slot, 'lance'>;
const WORN = SLOTS.filter((s): s is Worn => s !== 'lance');
/** What a house works towards, in order: one of every kind, and then a second of whatever is out most weeks, so that a cup and a tourney can both be dressed for. */
const WANTS: readonly [Worn, string][] = [['horse', 'heavy'], ['horse', 'fast'], ['shield', 'curved'], ['armour', 'mail'], ['saddle', 'high'], ['shield', 'small'], ['armour', 'plate'], ['saddle', 'straps'], ['horse', 'steady'], ['shield', 'tower'], ['armour', 'light'], ['saddle', 'low'],
  ['horse', 'heavy'], ['horse', 'fast'], ['armour', 'plate'], ['shield', 'tower'], ['saddle', 'high'], ['shield', 'curved']];

/** Weeks of wages they will go short of what they keep back, for a cart: it can win some of it back. */
const EARNS = 2;
const RACES = [['cart', 'racer'], ['weapon', 'pole'], ['part', 'ram']] as const;

export interface Shopper {
  /** Weeks of wages always kept back. */
  keep: number;
  /** Crowns being put by for something else, such as a room, which nothing but mending may touch. */
  saving?: (g: Game) => number;
}

/** A sensible Monday at the armoury, from the week it opens: mend what the smith hasn't got to, buy one thing, and set each workshop going. */
export function shop(game: Game, { keep, saving }: Shopper): Game {
  if (!G.armouryOpen(game)) return game;
  const did = (done: ReturnType<typeof G.mendThing>): boolean => { if (done.ok) game = done.game; return done.ok; };
  for (const t of game.armoury.things) if (t.mend) did(G.mendThing(game, t.id));
  const spare = (): number => game.house.crowns - keep * wageBill(game.house) - (saving?.(game) ?? 0);
  // A cart from the third season, once there is a field to hold a stage on, then something for whoever stands behind, then something to bolt on.
  if (G.racesOn() && game.house.season > 2) for (const [slot, kind] of RACES) {
    if (game.armoury.things.some((t) => t.slot === slot)) continue;
    const next = G.buyThing(game, slot, kind), was = game;
    if (next.ok) { game = next.game; if (spare() + (slot === 'cart' ? EARNS : 0) * wageBill(game.house) < 0) game = was; }
    break;
  }
  // Something heavier than the old sword, once there is a season behind them.
  if (G.footOn() && game.house.season > 1 && !game.armoury.things.some((t) => t.slot === 'weapon' && isForFoot(t))) {
    const next = G.buyThing(game, 'weapon', 'spear'), was = game;
    if (next.ok) { game = next.game; if (spare() < 0) game = was; }
  }
  const stalls = G.atDealer(game) ?? [], has = (slot: Worn, kind: string): number => game.armoury.things.filter((t) => t.slot === slot && t.kind === kind).length;
  const missing = WANTS.filter(([slot, kind], i) => has(slot, kind) <= WANTS.slice(0, i).filter(([s, k]) => s === slot && k === kind).length);
  for (const [slot, kind] of missing) {
    const horse = slot === 'horse' ? stalls.find((h) => h.kind === kind) : undefined;
    if (slot === 'horse' && !horse) continue;
    const next = horse ? G.buyHorse(game, horse.id) : G.buyThing(game, slot as (typeof FOR_SALE)[number], kind as never);
    if (!next.ok) continue;
    // The first they want of what's here. If it's too dear they wait for it.
    const was = game;
    game = next.game;
    if (spare() < 0) game = was;
    break;
  }
  const jobs = [...game.armoury.things.map((t) => ({ id: t.id, up: upgradeOf(t) })), { id: 'lances', up: upgradeOf('lances', game.armoury.lances) }].filter((j) => j.up).sort((x, y) => x.up!.step - y.up!.step || x.up!.crowns - y.up!.crowns);
  for (const { id, up } of jobs) if (spare() >= up!.crowns) did(G.improveThing(game, id));
  return game;
}

/** What a crew takes and is told: whatever looks best against these rivals, out of what the house owns. The orders first, then what's bolted on, then what's held. */
export function harnessed(game: Game, offer: Offer, ids: readonly string[]): G.Racing | null {
  const usual = G.usualCrew(game);
  if (!usual) return null;
  const points = (racing: G.Racing): number => G.chances(game, offer, ids, 12, undefined, racing)?.points ?? 0, best = (all: G.Racing[]): G.Racing => all.map((racing) => ({ racing, at: points(racing) })).sort((a, b) => b.at - a.at)[0]!.racing;
  const owned = (place: 'part' | 'held'): string[] => G.crewChoices(game, place).filter((c) => !c.why).map((c) => c.thing.id);
  let racing = best((['inside', 'hunt', 'save'] as Orders[]).map((orders) => ({ crew: usual, orders })));
  for (const place of ['part', 'held'] as const) { const other = owned(place).filter((id) => id !== racing.crew[place]); if (other.length) racing = best([racing, ...other.map((id) => ({ ...racing, crew: { ...racing.crew, [place]: id } }))]); }
  return racing;
}
/** The same for a fight on foot: whatever the house has that looks best against these rivals, weapon first. Two of them go one after the other, and share. */
export function armed(game: Game, offer: Offer, ids: readonly string[]): G.Asked {
  const points = (asked: G.Asked): number => G.chances(game, offer, ids, 12, asked)?.points ?? 0;
  let best: { asked: G.Asked; at: number } = { asked: {}, at: points({}) };
  for (const id of ids) for (const place of ['weapon', 'armour'] as const) for (const c of G.choicesFor(game, offer, ids, best.asked, id, place)) {
    if (c.why || c.chosen) continue;
    const asked = G.putOn(game, offer, ids, best.asked, id, place, c), at = points(asked);
    if (at > best.at) best = { asked, at };
  }
  return best.asked;
}
/** Which two to send to a fight in pairs, out of the best three at it: friends can be worth more than somebody better. */
export function bestTwo(game: Game, offer: Offer, ranked: readonly { id: string }[]): string[] {
  const [a, b, c] = ranked.map((k) => k.id), twos = c === undefined ? [[a, b]] : [[a, b], [a, c], [b, c]];
  return b === undefined ? [] : twos.map((ids) => ({ ids: ids as string[], at: G.chances(game, offer, ids as string[], 24)?.points ?? 0 })).sort((x, y) => y.at - x.at)[0]!.ids;
}
/**
 * What a careful player puts each rider in: whatever does best against what these rivals had on when last seen, or what their house likes, on this ground.
 * The first rider chooses first, and whatever somebody found is shared out. Nobody is given a horse if somebody else would mind. Tired horses stay at home, unless they are `bold`.
 */
export function dressed(game: Game, ids: readonly string[], foes: readonly string[], bold = false, ground: GroundId = 'firm'): G.Asked {
  const { armoury: a } = game, turn = turnOf(game.house), taken = new Set<string>(), out: Record<string, Wearing> = {};
  const homes = game.houses.houses, known = foes.flatMap((id): Kit[] => {
    const seen = G.watchedKit(game, id) ?? a.seen?.[id]?.kit, home = homes.find((h) => h.riders.some((r) => r.id === id));
    return seen ? [seen] : home ? [usualKit(home.riders.find((r) => r.id === id)!.mount.coat, home.style)] : [];
  }).slice(0, 3);
  // Only strangers: whatever they had on, or whatever the squire would say.
  if (!known.length) return {};
  for (const id of ids) {
    const free = (slot: Worn): unknown[] => [OLD_SET[slot], ...a.things.filter((t) => t.slot === slot && !taken.has(t.id) && ready(t, turn) && (bold || horseLegs(t) !== 'tired') && !mindsGiving(game, t, id).length).map(({ kind, step, id }) => ({ kind, step, id }))];
    const choices = Object.fromEntries(SLOTS.map((s) => [s, s === 'lance' ? GEAR.lance.map((kind) => ({ kind, step: a.lances })) : free(s)])) as unknown as Choices;
    const kit = bestAgainst(choices, known, { ...OLD_SET, lance: { ...OLD_SET.lance, step: a.lances } }, ground), on: Record<string, string> = { lance: kit.lance!.kind };
    for (const s of WORN) { const thing = kit[s]?.id; if (thing) { on[s] = thing; taken.add(thing); } }
    const luck = a.things.filter((t) => t.slot === 'treasure' && !taken.has(t.id) && ready(t, turn)).sort((x, y) => y.step - x.step)[0];
    if (luck) { on['treasure'] = luck.id; taken.add(luck.id); }
    out[id] = on;
  }
  return out;
}

/** What a rider really goes out in, as kinds, to see whether anybody ever changes. */
export const kindsWorn = (game: Game, ids: readonly string[], asked: G.Asked | undefined): Record<string, string> => {
  const sets = G.setsFor(game, ids, asked);
  return Object.fromEntries(ids.map((id) => { const kit = kitOf(game.armoury, sets[id], id); return [id, SLOTS.map((s) => kit[s]?.kind).join()]; }));
};
