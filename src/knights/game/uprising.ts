// src/knights/game/uprising.ts — what happens when most of your land has been unhappy for a long time. It is a ladder: muttering, then
// meetings, then somebody comes to court and names the week. Only after that do they come to the gate, and every step can be seen on
// the Land page and undone. The numbers and words are src/knights/trouble/, and the page is src/knights/ui/screens/uprising.ts.
import type { FamilyId } from '../families';
import { atHome, change, knightIn, note, spend, turnOf } from '../house';
import { WEIGHTS } from '../memory';
import { branch, chance } from '../people/roll';
import { chanceAt } from '../road';
import { endingOf, UNREST as T, UNREST_WORDS as W, type ChoiceId, type TroubleState, type Uprising } from '../trouble';
import { ours, putOnRecord } from './memory';
import { moodOf } from './moods';
import { isOpen } from './opening';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const no = (message: string): Done => ({ ok: false, message });
const set = (game: Game, by: Partial<TroubleState>): Game => ({ ...game, trouble: { ...game.trouble, ...by } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });

// ── How bad it is ──────────────────────────────────────────────────────────

/** Everybody who could march. Hobb has a turnip to see to. */
const crowdOf = (game: Game): FamilyId[] => game.families.here.map((s) => s.id).filter((id) => id !== 'hobb');
/** Those with reason to, the angriest first. */
export const soreNow = (game: Game): FamilyId[] => crowdOf(game).filter((id) => ['furious', 'grumbling'].includes(moodOf(game, id).word)).sort((a, b) => moodOf(game, a).now - moodOf(game, b).now);
/** Whether this is a bad week: enough families to make a crowd, and enough of them unhappy. */
export const isRestive = (game: Game): boolean => { const all = crowdOf(game).length; return isOpen(game, 'court') && all >= T.families && soreNow(game).length >= all * T.share; };
/** 0 for quiet, up to 3. */
export const stepAt = (anger: number): number => T.steps.filter((n) => anger >= n).length;
export interface Unrest { step: number; sore: number; of: number; /** Weeks like this one until the next step, or null if there isn't one or it isn't getting worse. */ next: number | null; /** Weeks until they come, 0 on the day, or null. */ marches: number | null }
export function unrestNow(game: Game): Unrest {
  const { anger, uprising } = game.trouble, step = stepAt(anger), to = T.steps[step];
  return { step, sore: soreNow(game).length, of: crowdOf(game).length, next: to !== undefined && isRestive(game) ? to - anger : null, marches: uprising && !uprising.done ? uprising.on - turnOf(game.house) : null };
}
/** Your people are outside, and nobody has done anything about it. */
export const atTheGate = (game: Pick<Game, 'house' | 'trouble'>): Uprising | null => { const { uprising } = game.trouble; return uprising && !uprising.done && uprising.on === turnOf(game.house) ? uprising : null; };

// ── Putting it right ───────────────────────────────────────────────────────

const calmer = (game: Game, by: number): Game => set(game, { anger: Math.max(0, game.trouble.anger - by) });
export const barrelCosts = (game: Game): number => crowdOf(game).length * T.barrel.crowns;
/** Why there can't be a barrel, or null. */
export function whyNoBarrel(game: Game): string | null {
  const { barrel } = game.trouble, left = barrel ? barrel + T.barrel.again - turnOf(game.house) : 0, cost = barrelCosts(game);
  return !soreNow(game).length ? W.barrelNone : left > 0 ? W.barrelSoon(left) : cost > game.house.crowns ? `Costs ${cost} crowns and you have ${game.house.crowns}` : null;
}
export function standBarrel(game: Game): Done {
  const why = whyNoBarrel(game), sore = soreNow(game);
  if (why) return no(why);
  const paid = spend(game.house, barrelCosts(game), W.barrelFor);
  if (!paid.ok) return paid;
  const g = calmer(set({ ...game, house: paid.house }, { barrel: turnOf(game.house) }), T.barrel.calms);
  return { ok: true, game: putOnRecord(g, [{ what: 'heard', by: ours(g), to: ours(g, ...sore), weight: 1 }]) };
}
/** Light dues, whatever was said about once a season. */
export const lightDues = (game: Game): Game => ({ ...game, estate: { ...game.estate, dues: 'light', changed: game.house.season } });

// ── Being told ─────────────────────────────────────────────────────────────

/** Whoever would come to say so this morning, or null. They only come once all three steps are behind them. */
export const spokesman = (game: Game): FamilyId | null => (!game.trouble.uprising && stepAt(game.trouble.anger) >= T.steps.length && isRestive(game) ? soreNow(game)[0] ?? null : null);
/** They have said it, to you or to an empty chair, and now there is a day. */
export const nameTheDay = (game: Game, by: FamilyId): Game => { const told = turnOf(game.house); return set(game, { uprising: { told, on: told + T.notice, by } }); };
/** You met them halfway, so there is no day. */
export const metHalfway = (game: Game): Game => calmer(game, T.promised);

// ── The day ────────────────────────────────────────────────────────────────

/** What each choice would do, as numbers. */
export function atStake(game: Game): { purse: number; sacks: number } {
  return { purse: Math.min(game.house.crowns, crowdOf(game).length * -T.giveIn.crowns), sacks: Math.ceil(game.estate.store * T.talk.bad.share) };
}
export const talkChance = (game: Game, id: string): number => { const k = knightIn(game.house, id); return k ? chanceAt(k.stats.piety) : 0; };
export const couldTalk = (game: Game): string[] => atHome(game.house).sort((a, b) => b.stats.piety - a.stats.piety).map((k) => k.id);

/** Answer them. `who` is for sending somebody out. */
export function faceThem(game: Game, how: ChoiceId, who?: string): Done {
  if (!atTheGate(game)) return no(W.no.none);
  if (how === 'talk' && !(who && couldTalk(game).includes(who))) return no(W.no.who);
  return { ok: true, game: comesOut(game, how, who) };
}
function comesOut(game: Game, how: ChoiceId | 'nobody', who?: string): Game {
  const up = game.trouble.uprising!, all = crowdOf(game), good = how === 'giveIn' || (how === 'talk' && chance(branch(game.house.seed, `uprising ${up.on}`), talkChance(game, who!))), { purse, sacks } = atStake(game), raids = how === 'nobody' || (how === 'talk' && !good);
  const by = how === 'giveIn' ? { crowns: -purse, renown: T.giveIn.renown } : how === 'talk' ? { crowns: 0, renown: good ? T.talk.good.renown : T.talk.bad.renown } : { crowns: 0, renown: how === 'shut' ? T.shut.renown : T.talk.bad.renown };
  let h = by.crowns ? change(game.house, { crowns: by.crowns }, W.purseLine) : game.house;
  h = change(h, { renown: by.renown }, by.renown > 0 ? W.name : W.shame);
  let g: Game = { ...game, house: h, ...(raids ? { estate: { ...game.estate, store: game.estate.store - sacks } } : {}) };
  if (how === 'giveIn') g = lightDues(g);
  g = set(g, {
    anger: good ? 0 : T.shut.anger, ...(how === 'shut' ? { strike: turnOf(game.house) + T.shut.strike } : {}), past: [...g.trouble.past, { what: 'uprising', turn: up.on, good }],
    uprising: { ...up, done: { how, good, ...(who ? { who } : {}), crowns: h.crowns - game.house.crowns, renown: h.renown - game.house.renown, sacks: raids ? -sacks : 0 } },
  });
  const what = good ? 'heard' : how === 'talk' ? null : 'shutOut';
  if (what && all.length) g = putOnRecord(g, [{ what, by: ours(g), to: ours(g, ...all), weight: how === 'talk' ? 1 : WEIGHTS[what] }]);
  return news(g, tell(game, W.news[endingOf(how, good)], who));
}
const tell = (game: Game, text: string, who?: string): string => text.split('{who}').join((who && knightIn(game.house, who)?.name) || 'Somebody');
/** How it went, in words. */
export const uprisingStory = (game: Game, { done }: Uprising): string | null => (done ? tell(game, W.then[endingOf(done.how, done.good)], done.who) : null);

// ── The week ───────────────────────────────────────────────────────────────

/** One more week of it, or one less. */
export function brew(start: Game): Game {
  const turn = turnOf(start.house), { uprising } = start.trouble;
  if (atTheGate(start)) return comesOut(start, 'nobody');
  let game = uprising?.done && uprising.on < turn ? set(start, { uprising: null }) : start;
  const bad = isRestive(game), was = stepAt(game.trouble.anger), top = T.steps[T.steps.length - 1]!;
  if (!game.trouble.uprising || !game.trouble.uprising.done) game = set(game, { anger: bad ? Math.min(top, game.trouble.anger + 1) : Math.max(0, game.trouble.anger - T.calms) });
  // Whether they come is decided on the last night, by how everybody feels then.
  if (game.trouble.uprising && !game.trouble.uprising.done && game.trouble.uprising.on === turn + 1 && !bad) return news(set(game, { uprising: null, anger: T.steps[0]! - 1 }), W.off);
  const now = stepAt(game.trouble.anger);
  return now > was ? news(game, W.began[now]!) : was && !now ? news(game, W.better) : game;
}
