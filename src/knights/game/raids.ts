// src/knights/game/raids.ts — raiders on your land: when they come, who stands against them, and what is left. They come in a stage's
// week, instead of whatever else would have gone on at home, and the week before is for doing something about it. Nobody ever dies in one.
// The numbers and words are src/knights/trouble/, and the page is src/knights/ui/screens/raid.ts.
import { houseThen } from './falls';
import { FAMILIES, FAMILY_WORDS } from '../families';
import { HARVEST } from '../estate';
import { atHome, change, hurt, note, overallOf, spend, turnOf, weekFor, type HouseKnight } from '../house';
import { groundOf, type PlotId } from '../land';
import { WEIGHTS } from '../memory';
import { warm } from '../neighbours';
import { branch, chance } from '../people/roll';
import { LOOT, RAID_WORDS as W, RAIDS as T, type LootId, type Raid, type RaidDone, type RaidPlan, type TroubleState } from '../trouble';
import { helps } from './brings';
import { againstYou } from './claims';
import { familyOn, homeOf, isRaw } from './families';
import { ours, putOnRecord } from './memory';
import { moodOf } from './moods';
import { tourOf } from './tour';
import { raidComing, raidToday, ruinOn } from './troubled';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const no = (message: string): Done => ({ ok: false, message });
const set = (game: Game, by: Partial<TroubleState>): Game => ({ ...game, trouble: { ...game.trouble, ...by } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const up = FAMILY_WORDS.up;
/** Seasons there have been raids for, before this one. */
const years = (season: number): number => Math.max(0, season - T.from);
/** Where there is something to take. New land has nothing yet, and another house's champion is trouble enough for a plot. */
const lived = (game: Game): PlotId[] => game.families.here.flatMap(({ id }) => homeOf(game, id) ?? []).filter((p) => !isRaw(game, p) && againstYou(game)?.plot !== p);

// ── When, and how many ─────────────────────────────────────────────────────

/** The week of this season they come, or null. A stage's week, not your own stage nor the last, with two quiet weeks before it: one for the news and one for getting ready. */
export function raidWeek(game: Game): number | null {
  const { seed, season, colours } = game.house, dice = branch(seed, `raid ${season}`), comes = chance(dice, T.comes);
  const weeks = tourOf(game).filter((s) => s.host && s.host !== colours && s.week > 2).map((s) => s.week);
  return season >= T.from && (comes || game.trouble.paid) && weeks.length ? dice.pick(weeks) : null;
}
/** Two weeks before they come, as the week ends: somebody finds the tracks. */
export function hearOfRaid(game: Game): Game {
  const { house, trouble } = game, plots = lived(game), week = raidWeek(game);
  if (week !== house.week + 2 || !plots.length || raidComing(game)) return game;
  const dice = branch(house.seed, `raid ${house.season} where`), plot = dice.pick(plots), cold = game.neighbours.neighbours.filter((n) => n.feeling <= T.cold), sent = chance(dice, T.sent) && cold.length ? dice.pick(cold).house : null;
  const size = Math.round(T.size + game.families.here.length * T.perFamily + years(house.season) * T.perSeason + (trouble.paid ? T.paid : 0));
  return news(set(game, { raid: { turn: turnOf(house) + 2, plot, by: sent, size, plan: 'stand', watch: false }, paid: false }), W.hear(FAMILY_WORDS.on(plot)));
}

// ── Who would be there ─────────────────────────────────────────────────────

export interface Hand { kind: 'knight' | 'family' | 'watch'; id: string; name: string; hands: number; note: string }
export interface Sides { ours: Hand[]; total: number; theirs: number; chance: number; /** Whoever would be in front, or null. */ front: HouseKnight | null }
export const knightHands = (k: HouseKnight): number => Math.max(1, Math.round(overallOf(k) / T.knight));
/** Everybody on your side if these knights went to the tourney, the most use first. Families who are Grumbling or worse are in it with nothing, because the player should see that. */
export function sidesFor(game: Game, raid: Raid, party: readonly string[] = []): Sides {
  const home = atHome(game.house).filter((k) => !party.includes(k.id)).sort((a, b) => overallOf(b) - overallOf(a));
  const knights = home.map((k): Hand => ({ kind: 'knight', id: k.id, name: k.name, hands: knightHands(k), note: W.knight }));
  const families = game.families.here.map(({ id }): Hand => {
    const { word } = moodOf(game, id), vanes = id === 'vane' && helps(game, id), hands = T.family[word] + (vanes ? T.vanes : 0);
    return { kind: 'family', id, name: up(FAMILIES[id].name), hands, note: hands ? (vanes ? W.vanes : '') : FAMILIES[id].one ? W.indoors : W.indoorsMany };
  });
  const all = [...knights, ...families, ...(raid.watch ? [{ kind: 'watch', id: 'watch', name: W.watch, hands: T.watch, note: W.watchNote } as const] : [])].sort((a, b) => b.hands - a.hands), total = all.reduce((n, h) => n + h.hands, 0);
  return { ours: all, total, theirs: raid.size, chance: Math.max(T.least, Math.min(T.most, T.even + (total - raid.size) * T.hand)), front: home[0] ?? null };
}

// ── What you do about it ───────────────────────────────────────────────────

export const raidPrice = ({ house }: Pick<Game, 'house'>): number => T.pay[0] + years(house.season) * T.pay[1];
export const watchCosts = ({ house }: Pick<Game, 'house'>): number => T.watchCosts[0] + years(house.season) * T.watchCosts[1];
/** Change your mind, as often as you like until they come. */
export function planFor(game: Game, plan: RaidPlan): Done {
  const raid = raidComing(game);
  return raid ? { ok: true, game: set(game, { raid: { ...raid, plan } }) } : no(W.none);
}
export function hireWatch(game: Game): Done {
  const raid = raidComing(game);
  if (!raid) return no(W.none);
  if (raid.watch) return no(W.hired);
  const paid = spend(game.house, watchCosts(game), W.purse.watch);
  return paid.ok ? { ok: true, game: { ...set(game, { raid: { ...raid, watch: true } }), house: paid.house } } : no(W.poor(watchCosts(game), game.house.crowns));
}
/** They go somewhere else, and they will be back. */
export function payRaiders(game: Game): Done {
  const raid = raidComing(game), cost = raidPrice(game);
  if (!raid) return no(W.none);
  const paid = spend(game.house, cost, W.purse.paid);
  if (!paid.ok) return no(W.poor(cost, game.house.crowns));
  const gone = set(over(game, raid, { how: 'pay', good: true, ours: 0, crowns: -cost, renown: 0, sacks: 0 }), { paid: true });
  return { ok: true, game: news({ ...gone, house: paid.house }, W.news.paid) };
}

/** What they would take from a plot today. */
export function lootAt(game: Game, plot: PlotId, turn = turnOf(game.house)): LootId {
  const ground = groundOf(plot), { house } = game, reaped = weekFor(house, HARVEST.week), week = house.week + turn - turnOf(house);
  return ground === 'grazing' ? 'herd' : ground === 'timber' ? 'logs' : week <= reaped ? 'crop' : 'grain';
}

// ── The day ────────────────────────────────────────────────────────────────

const over = (game: Game, raid: Raid, done: RaidDone): Game => set(game, { raid: { ...raid, done }, past: [...game.trouble.past, { what: 'raid', turn: turnOf(game.house), good: done.good }] });
/** They come while everybody is away. Whoever isn't at the tourney is here. `settleUp` calls this once the stage is over. */
export function meetRaid(game: Game): Game {
  const raid = raidToday(game);
  if (!raid) return game;
  const plot = FAMILY_WORDS.on(raid.plot), family = familyOn(game, raid.plot);
  if (raid.plan === 'hide') {
    const h = change(change(game.house, { crowns: T.hid.crowns }, W.purse.left), { renown: T.hid.renown }, W.purse.shame);
    return news({ ...over(game, raid, { how: 'hide', good: true, ours: 0, crowns: h.crowns - game.house.crowns, renown: h.renown - game.house.renown, sacks: 0 }), house: h }, W.news.hid);
  }
  const { ours: all, total, chance: odds, front } = sidesFor(game, raid), dice = branch(game.house.seed, `raid ${raid.turn}`), good = chance(dice, odds), who = front ? { who: front.id } : {};
  if (good) {
    let h = change(game.house, { crowns: T.won.crowns }, W.purse.dropped);
    if (raid.by) h = change(h, { crowns: T.won.hush }, W.purse.dropped);
    h = change(h, { renown: T.won.renown }, W.purse.name);
    const g = { ...over(game, raid, { how: 'stand', good, ours: total, ...who, crowns: h.crowns - game.house.crowns, renown: T.won.renown, sacks: 0 }), house: h, ...(raid.by ? { neighbours: warm(game.neighbours, raid.by, T.won.feeling) } : {}) };
    const came = all.filter((o) => o.kind === 'family' && o.hands).map((o) => o.id), them = [...new Set([...came, ...(family ? [family] : [])])];
    return news(them.length ? putOnRecord(g, [{ what: 'defended', by: ours(g), to: ours(g, ...them), weight: WEIGHTS.defended }]) : g, W.news.won(plot));
  }
  const loot = lootAt(game, raid.plot), sacks = loot === 'grain' ? Math.min(T.sacks, game.estate.store) : 0, hits = !!front && chance(dice, T.lost.hurts);
  let h = change(game.house, { renown: T.lost.renown }, W.purse.shame);
  if (hits) h = hurt(h, front!.id, T.lost.weeks, W.title.toLowerCase());
  let g = over(game, raid, { how: 'stand', good, ours: total, ...who, ...(hits ? { hurt: true as const } : {}), crowns: 0, renown: h.renown - game.house.renown, sacks: -sacks, loot });
  g = { ...set(g, { ruins: { ...g.trouble.ruins, [raid.plot]: { turn: raid.turn, loot } } }), house: h, estate: { ...g.estate, store: g.estate.store - sacks } };
  return news(family ? putOnRecord(g, [{ what: 'raided', by: ours(g), to: ours(g, family), weight: WEIGHTS.raided }]) : g, W.news.lost(plot));
}

// ── Afterwards ─────────────────────────────────────────────────────────────

/** Why a plot can't be put right, or null. */
export function whyNotRebuild(game: Game, plot: PlotId): string | null {
  const ruin = ruinOn(game, plot);
  if (!ruin || ruin.mended) return W.wasMended;
  return game.house.crowns < T.mends ? W.poor(T.mends, game.house.crowns) : null;
}
export function rebuildPlot(game: Game, plot: PlotId): Done {
  const why = whyNotRebuild(game, plot), ruin = ruinOn(game, plot), family = familyOn(game, plot);
  if (why || !ruin) return no(why ?? W.none);
  const paid = spend(game.house, T.mends, W.purse.mends(FAMILY_WORDS.on(plot)));
  if (!paid.ok) return paid;
  const g: Game = { ...set(game, { ruins: { ...game.trouble.ruins, [plot]: { ...ruin, mended: true } } }), house: paid.house };
  return { ok: true, game: family ? putOnRecord(g, [{ what: 'rebuilt', by: ours(g), to: ours(g, family), weight: WEIGHTS.rebuilt }]) : g };
}
/** The plots still waiting to be put right, the latest first. */
export const toRebuild = ({ trouble: { ruins } }: Pick<Game, 'trouble'>): PlotId[] => (Object.keys(ruins) as PlotId[]).filter((id) => !ruins[id]!.mended).sort((a, b) => ruins[b]!.turn - ruins[a]!.turn);

/** How it went, in words. */
export function raidStory(game: Game, { plot, by, turn, done }: Raid): string[] {
  if (!done) return [];
  if (done.how === 'pay') return [W.pay.then(-done.crowns)];
  if (done.how === 'hide') return [W.hid];
  const who = done.who === undefined ? null : game.memory.names[done.who] ?? game.house.knights.find((k) => k.id === done.who)?.name ?? null;
  if (done.good) return [W.won[turn % W.won.length]!, ...(who ? [W.wonBy(who)] : []), ...(by ? [W.hush(houseThen(game, by, turn), T.won.hush)] : [])];
  return [W.lost(who), LOOT[done.loot ?? lootAt(game, plot)].gone, ...(done.hurt && who ? [W.hurt(who)] : []), ...(done.sacks ? [W.sacks(-done.sacks)] : [])];
}
/** A new year: what was burnt has grown back. */
export const newYear = (game: Game): Game => (Object.keys(game.trouble.ruins).length ? set(game, { ruins: {} }) : game);
