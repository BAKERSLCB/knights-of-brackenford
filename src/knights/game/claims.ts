// src/knights/game/claims.ts — land claimed from another house, and by one. Once a season you can claim a plot, if you have a reason, and
// your champion rides against theirs for it. They can do the same to you, and say so two weeks before. The joust is a competition like
// any other, and comes back through `claimRidden`. The numbers and words are src/knights/claims/, and who owns what is only ever
// changed by `movePlot`.
import { isHouseId, type HouseId } from '../../art/knights/palette';
import { isPlotId } from '../../art/knights/village/plots';
import { CLAIMS as T, CLAIM_WORDS as W, ENDINGS, REASON_IDS, type Against, type ClaimsState, type Ending, type ReasonId } from '../claims';
import { FAMILIES, FAMILY_WORDS } from '../families';
import { plotsTaken } from '../grounds';
import { change, dayOf, movePlot, note, seasonAt, seasonsSince, spend, turnOf, whereabouts, aboveGround } from '../house';
import { payPrizes } from '../houses';
import { LAND, nextPlot, plotsHeld, plotsOf, type PlotId } from '../land';
import { WEIGHTS } from '../memory';
import { feelingOf, neighbourAt, warm } from '../neighbours';
import { branch } from '../people/roll';
import { diceFor } from '../quests/dice';
import type { Competition, Offer } from '../tourney';
import { comeWith, MISSED, wouldCome } from './families';
import { rivalsOf } from './houses';
import { ours, putOnRecord } from './memory';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';
import { houseName } from '../neighbours';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const set = (game: Game, by: Partial<ClaimsState>): Game => ({ ...game, claims: { ...game.claims, ...by } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const nameOf = houseName;
const on = FAMILY_WORDS.on;

/** Whether houses claim land from each other yet. */
export const claimsOpen = ({ house }: Pick<Game, 'house'>): boolean => house.season >= T.from && !house.turnedOut;

// ── How wary they are ──────────────────────────────────────────────────────

/** The plots you took that everybody is still counting. */
const counted = ({ claims, house }: Pick<Game, 'claims' | 'house'>): ClaimsState['took'] => claims.took.filter((t) => seasonsSince(t.turn, dayOf(house)) < T.wary);
/** Points better at everything every rival rides against you. */
export const waryBy = (game: Pick<Game, 'claims' | 'house'>): number => Math.min(T.hardest, Math.ceil(counted(game).length * T.harder));
/** How many plots they are wary about, what that does, and the first season it will all be forgotten. Null while nobody minds. */
export function waryNow(game: Pick<Game, 'claims' | 'house'>): { plots: number; harder: number; until: number } | null {
  const all = counted(game), last = all[all.length - 1];
  return last ? { plots: all.length, harder: waryBy(game), until: seasonAt({ ...dayOf(game.house), turn: last.turn }) + T.wary } : null;
}

// ── Claiming theirs ────────────────────────────────────────────────────────

/** The house whose hedge has moved this season, if anybody's has. */
function hedgeMover(game: Game): HouseId | null {
  const { seed, season } = game.house, dice = diceFor(seed, season, 'claims:hedge');
  return dice.next() < T.hedge ? dice.pick(rivalsOf(game)).house : null;
}
/** The points of these two in the season just gone. */
const lastYear = ({ stages: { past }, house }: Game, id: HouseId): { yours: number; theirs: number } | null => {
  const table = past.find((p) => p.season === house.season - 1)?.table, of = (h: HouseId): number => table?.find((r) => r.house === h)?.points ?? 0;
  return table ? { yours: of(house.colours), theirs: of(id) } : null;
};
/** The best reason you have to claim land from this house, or null. */
export function reasonFor(game: Game, house: HouseId): ReasonId | null {
  const points = lastYear(game, house);
  if (game.families.gone.some((g) => g.to === house && MISSED.includes(g.why))) return 'family';
  if (points && points.yours > 0 && points.yours >= points.theirs * T.beaten) return 'beaten';
  if (game.falls.at[house]?.step === 'shaky') return 'weak';
  return hedgeMover(game) === house ? 'hedge' : null;
}
/** The plot you would have from this house: one it has round your village, or else the next wild one, for one of its own. */
export const wouldGet = ({ house: { land } }: Pick<Game, 'house'>, house: HouseId): PlotId | null => plotsOf(land, house)[0] ?? nextPlot(land);

/** Why you can't claim from this house today, or null. */
export function whyNotClaim(game: Game, house: HouseId): string | null {
  const { season, week, land } = game.house;
  if (!claimsOpen(game)) return W.no.early(T.from);
  if (game.claims.mine?.season === season) return W.no.done;
  if (week !== T.week) return W.no.week;
  if (plotsHeld(land, house) <= T.least) return W.no.least(plotsHeld(land, house));
  if (!wouldGet(game, house)) return W.no.full;
  return reasonFor(game, house) ? null : W.no.reason;
}

export interface Chance { house: HouseId; name: string; plots: number; /** Why you would, or why you can't. */ says: string; shut: boolean; plot: PlotId | null; /** Whoever would come with it. */ brings: string | null }
/** All seven, and what there is to be had from each. */
export const claimable = (game: Game): Chance[] => rivalsOf(game).map(({ house }) => {
  const no = whyNotClaim(game, house), why = reasonFor(game, house), plot = wouldGet(game, house), family = !no && plot ? wouldCome(game, house, plot) : null;
  const says = no ?? W.why[why!](nameOf(game, house), family ? FAMILY_WORDS.up(FAMILIES[family].name) : '');
  return { house, name: nameOf(game, house), plots: plotsHeld(game.house.land, house), says, shut: no !== null, plot, brings: family ? FAMILY_WORDS.up(FAMILIES[family].name) : null };
});

// ── The joust ──────────────────────────────────────────────────────────────

const offerFor = (game: Game, house: HouseId, by: 'you' | 'them', plot: PlotId): Offer => {
  const { seed, season, week } = game.house, id = `s${season}-w${week}-claim-${house}`;
  return { id, competition: 'grudge', season, week, seed: branch(seed, id).int(0, 0x7fffffff), claim: { house, by, title: W.joust(on(plot)), pitch: W.pitch[by](nameOf(game, house), on(plot)), fee: by === 'you' ? T.cost : 0, prizes: [{ place: 1, for: W.prize, crowns: 0, renown: T.won }] } };
};
/** The claim on your land that is still to be settled, or null. */
export const againstYou = ({ claims: { theirs }, house }: Pick<Game, 'claims' | 'house'>): Against | null => (theirs && !theirs.ended && house.land.plots[theirs.plot].owner === 'you' ? theirs : null);
/** Whether it is ridden this week. */
export const claimIsDue = (game: Pick<Game, 'claims' | 'house'>): boolean => againstYou(game)?.rides === turnOf(game.house);
/** The joust for your own land, this week, or null. */
export const defence = (game: Game): Offer | null => { const a = againstYou(game); return a && a.rides === turnOf(game.house) ? offerFor(game, a.house, 'them', a.plot) : null; };
/** The joust for theirs, or null if it can't be claimed today. */
export const claimOn = (game: Game, house: HouseId): Offer | null => { const plot = wouldGet(game, house); return plot && !whyNotClaim(game, house) ? offerFor(game, house, 'you', plot) : null; };
/** Every joust for land that could be ridden this week. Competitions looks here for one by its id. */
export function claimOffers(game: Game): Offer[] {
  if (!claimsOpen(game)) return [];
  const mine = defence(game);
  return [...(mine ? [mine] : []), ...(game.house.week === T.week ? rivalsOf(game).flatMap(({ house }) => claimOn(game, house) ?? []) : [])];
}

const renown = (game: Game, by: number, why: string): Game => ({ ...game, house: change(game.house, { renown: Math.max(by, -game.house.renown) }, why) });
/** One plot from a house to you, with whoever lives on it, and everybody hears of it. Null if they have none, or there is no room here. */
export function landFrom(game: Game, house: HouseId, why: 'claim' | 'fall'): Game | null {
  const plot = wouldGet(game, house);
  if (!plot) return null;
  const who = wouldCome(game, house, plot), here = plotsOf(game.house.land, house).includes(plot), moved = movePlot(game.house, { from: house, to: 'you', why, ...(here ? { plot } : {}) });
  if (!moved.ok || moved.plot !== plot) return null;
  const mine = set({ ...game, house: moved.house }, { took: [...counted(game), { house, turn: turnOf(game.house) }] });
  return who ? comeWith(mine, who, plot) : mine;
}
/** Your plot is theirs. Whoever lives on it is back in the barn when the week ends. */
function loses(game: Game, { house, plot }: Against, ended: Ending): Game {
  const moved = movePlot(game.house, { from: 'you', to: house, why: 'claim', plot });
  return moved.ok ? set({ ...game, house: moved.house }, { theirs: { ...game.claims.theirs!, ended } }) : game;
}
const tookYours = (game: Game, { house, plot }: Against): Game => putOnRecord(game, [{ what: 'landLost', by: { house, people: [] }, to: ours(game), about: plot, weight: WEIGHTS.landLost }]);

/** The joust is over, and the land goes to whoever won it. `finish` calls this. */
export function claimRidden(game: Game, c: Competition): Game {
  const { claim } = c.offer, won = c.bouts.some((b) => b.winner === c.mine[0]), { theirs } = game.claims;
  if (!claim) return game;
  const { house } = claim, name = nameOf(game, house);
  if (claim.by === 'them') {
    if (!theirs || theirs.house !== house || theirs.ended) return game;
    return won ? news(set(game, { theirs: { ...theirs, ended: 'kept' } }), W.news.kept(name, on(theirs.plot))) : news(tookYours(loses(game, theirs, 'lost'), theirs), W.news.taken(name, on(theirs.plot)));
  }
  const { season } = game.house, plot = wouldGet(game, house);
  if (game.claims.mine?.season === season || !plot) return game;
  const after = set(game, { mine: { season, house, plot, won } }), feels = (g: Game, n: number): Game => ({ ...g, neighbours: warm(g.neighbours, house, n) });
  if (!won) return feels(news(renown(after, T.lost, W.news.renown), W.news.lost(name)), T.feeling.lost);
  const yours = landFrom(after, house, 'claim');
  if (!yours) return after;
  // The lord keeps this for good. Whoever lives there gets over it.
  const told = news(yours, W.news.won(name, on(plot)));
  return feels(putOnRecord(told, [{ what: 'landTaken', by: ours(told), to: { house, people: [] }, about: plot, weight: WEIGHTS.landTaken }]), T.feeling.won);
}

// ── Claiming yours ─────────────────────────────────────────────────────────

/** The plot of yours anybody would go for: the last you won. Nobody claims what you started with, or what your showground stands on. */
const wanted = ({ house: { land }, grounds }: Game): PlotId | null => {
  const yours = plotsOf(land, 'you'), kept: readonly PlotId[] = [...LAND.start, ...plotsTaken(grounds)];
  return yours.length <= T.least ? null : yours.filter((p) => !kept.includes(p)).sort((a, b) => (land.plots[b].since ?? 0) - (land.plots[a].since ?? 0))[0] ?? null;
};
/** How likely a claim on your land is this season. */
export const claimChance = (game: Game): number => (claimsOpen(game) && wanted(game) ? Math.min(T.atMost, T.theirs + T.eachTaken * counted(game).length) : 0);
function theirReason(game: Game, house: HouseId): ReasonId {
  const points = lastYear(game, house);
  return counted(game).some((t) => t.house === house) ? 'back' : points && points.theirs > 0 && points.theirs >= points.yours * T.beaten ? 'beaten' : 'hedge';
}
/** The first morning of a season: somebody may have had enough of your fences. */
function morning(game: Game): Game {
  const { house } = game, turn = turnOf(house), plot = wanted(game);
  if (house.week !== T.week || !claimsOpen(game) || game.claims.theirs?.heard === turn) return game;
  const dice = diceFor(house.seed, house.season, 'claims:theirs'), took = counted(game), clear = { theirs: null, took };
  if (!plot || dice.next() >= claimChance(game)) return set(game, clear);
  const sour = (id: HouseId): boolean => { const n = neighbourAt(game.neighbours, id); return n !== undefined && feelingOf(n) === 'feud'; };
  const hats = rivalsOf(game).flatMap(({ house: id }) => Array<HouseId>((took.some((t) => t.house === id) ? T.grudge : 1) * (sour(id) ? T.feud : 1)).fill(id)), who = dice.pick(hats);
  return set(game, { ...clear, theirs: { house: who, why: theirReason(game, who), plot, heard: turn, rides: turn + T.defend - T.week, ended: null } });
}

/** They have been paid, and have gone away. The court takes the price itself. */
export const boughtOff = (game: Game): Game => { const a = againstYou(game); return a ? set({ ...game, houses: payPrizes(game.houses, { [a.house]: T.payOff }) }, { theirs: { ...a, ended: 'paid' } }) : game; };
/** Pay them to go away. */
export function payOff(game: Game): Done {
  if (!againstYou(game) || game.competitions.running) return { ok: false, message: W.no.gone };
  const paid = spend(game.house, T.payOff, W.court.paid);
  return paid.ok ? { ok: true, game: boughtOff({ ...game, house: paid.house }) } : paid;
}
/** Let them have it. */
export function giveUp(game: Game): Done {
  const a = againstYou(game);
  return a && !game.competitions.running ? { ok: true, game: loses(game, a, 'gave') } : { ok: false, message: W.no.gone };
}
/** What they say about it. */
export const theirClaim = (game: Game, a: Against): string => W.theirWhy[a.why](nameOf(game, a.house));
/** What a joust over land came to, for its prize-giving: who has the plot, and the renown it cost you on top of the prize. */
export function cameOf(game: Game, { offer: { claim }, bouts, mine: [me] }: Competition): { won: boolean; says: string; renown: number } | null {
  if (!claim) return null;
  const { mine, theirs } = game.claims, won = bouts.some((b) => b.winner === me), name = nameOf(game, claim.house);
  if (claim.by === 'them') return theirs?.ended ? { won, says: W.ended[theirs.ended](name, on(theirs.plot)), renown: 0 } : null;
  return mine ? { won, says: won ? W.mine.won(name, on(mine.plot)) : W.mine.lost(name), renown: won ? 0 : T.lost } : null;
}
/** How a claim on your land ended, in words. */
export const howItEnded = (game: Game, { house, plot, ended }: Against): string | null => (ended ? W.ended[ended](nameOf(game, house), on(plot)) : null);

/** The week they came, and nobody rode. If everybody you have is in bed, even they can see that it wouldn't be fair. */
function nobodyRode(game: Game): Game {
  const a = againstYou(game);
  if (!a || a.rides !== turnOf(game.house)) return game;
  if (aboveGround(game.house).every((k) => whereabouts(game.house, k.id).at === 'hurt')) return news(set(game, { theirs: { ...a, ended: 'lapsed' } }), W.ended.lapsed(nameOf(game, a.house), on(a.plot)));
  return news(tookYours(loses(game, a, 'lost'), a), W.news.late(nameOf(game, a.house), on(a.plot)));
}

const isTurn = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 1;
const isMine = (v: unknown): boolean => v === null || (isRecord(v) && isTurn(v.season) && isHouseId(v.house) && isPlotId(v.plot) && typeof v.won === 'boolean');
const isAgainst = (v: unknown): boolean => v === null || (isRecord(v) && isHouseId(v.house) && isPlotId(v.plot) && REASON_IDS.some((r) => r === v.why) && isTurn(v.heard) && isTurn(v.rides) && (v.ended === null || ENDINGS.some((e) => e === v.ended)));

/** Last in the list, so that its morning comes first and the court can bring you the news, and its week comes after a joust you walked out of has been finished. */
export const claims: System<Game, 'claims'> = {
  id: 'claims',
  fresh: () => ({ mine: null, theirs: null, took: [] }),
  check: (v) => (isRecord(v) ? firstProblem([isMine(v.mine), 'nobody knows how your claim went'], [isAgainst(v.theirs), 'a claim on your land makes no sense'], [Array.isArray(v.took) && v.took.every((t) => isRecord(t) && isHouseId(t.house) && isTurn(t.turn)), 'nobody knows whose land you took']) : 'not an object'),
  steps: [{ id: 'claims', when: 'competitions', run: nobodyRode }],
  morning,
  screens: [{
    id: 'claims', label: 'Claims', when: claimsOpen, hello: 'claims',
    notice: (game) => (game.competitions.running ? null : claimIsDue(game) ? W.notice.due(nameOf(game, againstYou(game)!.house)) : claimsOpen(game) && claimable(game).some((c) => !c.shut) ? W.notice.yours : null),
    load: () => import('../ui/screens/claims'),
  }],
};
