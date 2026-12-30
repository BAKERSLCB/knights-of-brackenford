// How a house deals with bids at the morning court, and with asking about other houses' riders. The deal tent's half is in campBots.ts,
// and both judge a deal the same way.
import * as G from '../../src/knights/game';
import { knightIn, overallOf, wageBill } from '../../src/knights/house';
import { isRestless, loyaltyWord } from '../../src/knights/loyalty';
import type { PromiseId } from '../../src/knights/promises';

/** `reads` sells whoever it can spare and buys whoever would be among its best, `trades` sells and buys everybody it can, `never` keeps everybody and asks about nobody. `tempts` never pays a lord: it asks about whoever would listen, and goes to them after dark. */
export type FairPlan = 'reads' | 'trades' | 'tempts' | 'never';

/** Weeks of wages they keep back, the same as when they hire. */
const KEEP = 4;
const ranked = (game: G.Game): number[] => game.house.knights.map(overallOf).sort((a, b) => b - a);
const weeksAfter = (game: G.Game, crowns: number, wage: number): number => (game.house.crowns - crowns) / (wageBill(game.house) + wage);
/** Somebody better than the fourth best they have, whom they can pay for and still pay everybody. */
function worthBuying(game: G.Game, plan: FairPlan, r: { overall: number; age: number; wage: number; order: Parameters<typeof G.takesPlaceOf>[1]['order'] }, crowns: number): number {
  if (plan === 'trades') return weeksAfter(game, crowns, r.wage) >= 1 ? 1 + r.overall / 100 : 0;
  const better = r.overall - (ranked(game)[3] ?? 0) - Math.max(0, r.age - 33);
  return better >= 5 && weeksAfter(game, crowns, r.wage) >= KEEP && !G.takesPlaceOf(game, r).length ? better : 0;
}
const riders = (game: G.Game) => G.rivalsOf(game).flatMap((h) => h.riders);

export function askAround(game: G.Game, plan: FairPlan): G.Game {
  if (plan === 'never' || G.whyNotAsk(game)) return game;
  const [best] = riders(game).filter((r) => plan !== 'tempts' || G.wouldListen(game, r.id)).map((r) => ({ r, worth: worthBuying(game, plan, r, plan === 'tempts' ? G.costsAfterDark(game, r.id) : G.wouldCost(game, r.id)) })).filter((o) => o.worth > 0).sort((a, b) => b.worth - a.worth).filter((o, i) => i < 8 && (plan === 'tempts' || G.wouldJoin(game, o.r.id).yes));
  const done = best && G.askAbout(game, best.r.id);
  return done?.ok ? done.game : game;
}

export function answerDeal(start: G.Game, v: G.Visit, plan: FairPlan, swears: (id: PromiseId) => boolean): G.Game {
  let game = start;
  // Asking for more brings them straight back.
  for (let i = 0; i < 3 && G.waitingAtCourt(game).some((o) => o.matter === v.matter && o.who === v.who); i++) {
    const { answers } = G.sceneAt(game, v), can = answers.map((a, at) => ({ a, at })).filter(({ a }) => G.cantSay(game, a, v.who) === null), say = pick(game, v, plan, can.map((c) => c.a), swears), at = can.find((c) => c.a === say)?.at;
    const done = at === undefined ? null : G.answerAtCourt(game, v, at);
    if (!done?.ok) return game;
    game = done.game;
  }
  return game;
}
function pick(game: G.Game, v: G.Visit, plan: FairPlan, all: readonly G.Answer[], swears: (id: PromiseId) => boolean): G.Answer | undefined {
  if (v.matter === 'whisper') {
    // Keep whoever rides, and take what there is for anybody else. A house that keeps everybody means it.
    const about = knightIn(game.house, v.about[0]!)!, rides = overallOf(about) >= (ranked(game)[4] ?? 0), keep = all.find((a) => a.crowns && !a.deal), sell = all.find((a) => a.deal);
    if (plan === 'never') return keep ?? all.find((a) => a.marks);
    return (rides ? keep : undefined) ?? sell ?? keep ?? all.find((a) => a.marks);
  }
  if (v.matter === 'askedAbout') {
    if (plan === 'tempts') return all.find((a) => a.deal?.what === 'tempt') ?? all.find((a) => !a.deal && !a.crowns);
    const deal = all.find((a) => a.deal?.what === 'buy'), r = deal && riders(game).find((o) => o.id === deal.deal!.id);
    return deal && r && worthBuying(game, plan, r, deal.deal!.crowns) > 0 ? deal : all.find((a) => !a.deal && !a.crowns);
  }
  const k = knightIn(game.house, v.who)!, rated = ranked(game), weeks = game.house.crowns / Math.max(1, wageBill(game.house)), spare = rated.length > 7 && overallOf(k) < (rated[6] ?? 0), broke = weeks < 1.5 && rated.length > 4;
  const sell = all.find((a) => a.deal), more = all.find((a) => a.back), going = loyaltyWord(k.loyalty.now) === 'leaving' && rated.length > 4;
  if (plan === 'trades' ? rated.length > 5 : (plan === 'reads' || plan === 'tempts') && !G.brokenBySale(game, k.id) && (spare || broke || going)) return broke || going ? sell : more ?? sell;
  return (isRestless(k.loyalty) && all.find((a) => a.promise && swears(a.promise))) || all.find((a) => a.marks);
}
