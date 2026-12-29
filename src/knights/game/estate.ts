// src/knights/game/estate.ts — what the land gives and what it eats: dues each week, the harvest in week 9, the winter after it,
// the places families run in town, and the families who have had enough. The sums are src/knights/estate/, how a family feels is
// moods.ts, and the page is src/knights/ui/screens/land.ts.
import { building } from '../../art/knights/village/catalogue';
import { DUES, DUES_IDS, eatenBy, eatenIn, ESTATE_WORDS as W, feltAfter, grainPrice, HARD, HARVEST, harvestOf, isWinter, LEAVING, TOWN, weatherOf, WEATHER_IDS, winterLeft, WINTER, WORK, type DuesId, type EstateState, type Harvest } from '../estate';
import { BRINGS, isFamilyId, type FamilyId, type SoulId } from '../families';
import { change, note, dayOf, endOf, fallsNow, seasonAt, spend, turnOf, weekFor } from '../house';
import { groundOf } from '../land';
import { WEIGHTS } from '../memory';
import { diceFor } from '../quests/dice';
import { offerOf, type Run } from '../village';
import { beesHelp, fedByRooks, hasMutton, helps, oldHands } from './brings';
import { homeOf, onRaw, turnAway } from './families';
import { ours, putOnRecord } from './memory';
import { moodOf } from './moods';
import { isOpen } from './opening';
import { pageMouths } from './pages';
import { lose, soulsOf } from './souls';
import { firstProblem, isRecord, type System } from './system';
import { cantPay, cropLost } from './troubled';
import type { Game } from './systems';

type Done = { ok: true; game: Game } | { ok: false; message: string };
const set = (game: Game, change: Partial<EstateState>): Game => ({ ...game, estate: { ...game.estate, ...change } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const everybody = (game: Game): FamilyId[] => game.families.here.map((s) => s.id);
/** Everybody but whoever came with land you have just won. They keep themselves to themselves, and their own grain. */
const ofYours = (game: Game): FamilyId[] => everybody(game).filter((id) => !onRaw(game, id));

// ── Dues ───────────────────────────────────────────────────────────────────

/** Whoever pays: every family with a plot but Hobb, and nobody who is furious, has just been raided or is on strike. */
export const payers = (game: Game): FamilyId[] => ofYours(game).filter((id) => id !== 'hobb' && homeOf(game, id) && moodOf(game, id).word !== 'furious' && !cantPay(game, id));
/** Crowns a week at this rate, as everybody feels today. */
export const duesAt = (game: Game, dues: DuesId = game.estate.dues): number => payers(game).length * DUES.rate[dues];

/** Why the dues can't be changed, or null. */
export const whyNotDues = ({ estate: { changed }, house }: Game): string | null => (changed === house.season ? W.locked : null);
/** Change what every family pays, from this week. Once a season. */
export function setDues(game: Game, dues: DuesId): Done {
  const message = whyNotDues(game);
  if (message) return { ok: false, message };
  return { ok: true, game: dues === game.estate.dues ? game : news(set(game, { dues, changed: game.house.season }), W.set(dues)) };
}

// ── The town ───────────────────────────────────────────────────────────────

/** What a week of somebody running this building pays. */
export const runPays = ({ village }: Pick<Game, 'village'>, { uid, visits }: Run): number => (village.shut?.some((s) => s.uid === uid) ? 0 : Math.round((offerOf(village, uid).gives.coins ?? 0) * visits * TOWN.share));

/** Who runs what in town this week. The keenest go where the money is, and Hobb always goes to a field. */
function runsFor(game: Game): Run[] {
  if (!isOpen(game, 'court') || game.house.turnedOut) return [];
  const keen = ofYours(game).map((id) => ({ id, ...WORK[moodOf(game, id).word] })).filter((f) => f.places).sort((a, b) => b.visits - a.visits);
  const open = game.village.buildings.filter((b) => TOWN.runs.includes(b.id)).sort((a, b) => (offerOf(game.village, b.uid).gives.coins ?? 0) - (offerOf(game.village, a.uid).gives.coins ?? 0) || a.uid - b.uid);
  const out: Run[] = [], take = (f: (typeof keen)[number], at: number): void => { const [b] = open.splice(at, 1); if (b) out.push({ uid: b.uid, by: f.id, visits: f.visits }); };
  const hobb = keen.find((f) => f.id === 'hobb'), field = open.findIndex((b) => b.id === 'field');
  if (hobb && field >= 0) take(hobb, field);
  for (let round = 0; round < 2; round++) for (const f of keen) if (f.places > round && out.filter((r) => r.by === f.id).length <= round) take(f, 0);
  return out;
}
const staffed = (game: Game): Game => {
  const { runs: _, ...village } = game.village, runs = runsFor(game);
  return runs.length || game.village.runs ? { ...game, village: runs.length ? { ...village, runs } : village } : game;
};

// ── The store ──────────────────────────────────────────────────────────────

/** Everybody who has to eat: every family but those on land you have only just won, down to the smallest, your knights, and the pages and the coach. */
export const mouthsIn = (game: Game): number => ofYours(game).reduce((n, id) => n + soulsOf(game, id).length, game.house.knights.length + oldHands(game).length + pageMouths(game));
/** Everybody the winter's grain has to feed, which is fewer if some of them eat something nobody mentions. */
export const eatingGrain = (game: Game): number => mouthsIn(game) - fedByRooks(game).reduce((n, id) => n + soulsOf(game, id).length, 0);
/** What the harvest would come to if it came in today, or did, whatever the weather. */
export function harvestNow(game: Game, weather?: Harvest['weather']): Harvest {
  const bees = beesHelp(game), hands = ofYours(game).map((id) => { const home = homeOf(game, id); return { ...(id === 'tull' && helps(game, id) ? { extra: BRINGS.tull.sacks } : {}), ...(bees.includes(id) ? { bees: BRINGS.crabb.harvest } : {}), mood: moodOf(game, id).word, grown: soulsOf(game, id).filter((s) => !s.kid).length, soil: home !== null && groundOf(home) === 'soil' && !cropLost(game, home) }; });
  return harvestOf(hands, game.village.buildings.filter((b) => b.id === 'field').length, weather);
}

export interface Larder { store: number; mouths: number; /** What this winter will still eat. */ needs: number; /** Sacks the harvest should add, or 0 once it is in. */ coming: number; /** Short of that, or 0. */ short: number; price: number; /** Whether the harvest is in, and the winter not yet over. */ winter: boolean }
export function larder(game: Game): Larder {
  const { house, estate: { store } } = game, { week } = house, reaped = weekFor(house, HARVEST.week), mouths = mouthsIn(game), coming = week <= reaped ? harvestNow(game, hardYear(game) ? 'ruined' : undefined).sacks : 0, needs = eatenBy(eatingGrain(game), winterLeft(house));
  return { store, mouths, needs, coming, short: Math.max(0, needs - store - coming), price: grainPrice(house), winter: week > reaped };
}
export function buyGrain(game: Game, sacks: number): Done {
  const cost = sacks * grainPrice(game.house);
  if (sacks < 1) return { ok: false, message: W.enough };
  const paid = spend(game.house, cost, W.bought(sacks));
  return paid.ok ? { ok: true, game: { ...set(game, { store: game.estate.store + sacks }), house: paid.house } } : { ok: false, message: W.poor(cost, game.house.crowns) };
}

// ── A hard year ────────────────────────────────────────────────────────────

/** Whether this year's harvest has been said to fail, and will, or has. */
export const hardYear = ({ estate, house }: Pick<Game, 'estate' | 'house'>): boolean => estate.omen === house.season;
/** Whether next week is when somebody notices the crops. The year has its own dice, so a good year's weather is what it always was. */
function foretold(game: Game): boolean {
  const { house, estate: { harvest, omen } } = game, { season, seed, week } = house;
  return isOpen(game, 'court') && season >= HARD.from && omen !== season && week + 1 === weekFor(house, HARD.told) && !(harvest?.weather === 'ruined' && harvest.season === season - 1) && diceFor(seed, season, 'estate:hard').next() < HARD.chance;
}
/** Whoever would be the first to go, if they are here. Nobody is, in a village without them. */
const frailest = (game: Game): { id: SoulId; name: string } | null => {
  const all = ofYours(game).flatMap((id) => soulsOf(game, id)), id = HARD.frail.find((f) => all.some((s) => s.id === f));
  return id ? { id, name: all.find((s) => s.id === id)!.soul.name } : null;
};
/** What this week of winter is short of, or 0. */
const lacks = (game: Game): number => (isWinter(game.house) && game.estate.harvest?.season === game.house.season ? Math.max(0, eatenIn(eatingGrain(game), game.house) - game.estate.store) : 0);
/** Whether somebody could still die this winter: the harvest failed, the house has kept its own bread, and nobody has died yet. */
const deadly = (game: Game): boolean => hardYear(game) && game.estate.half !== game.house.season && !game.souls.lost.some((l) => seasonAt({ ...dayOf(game.house), turn: l.turn }) === game.house.season);
/** Whoever dies as this week ends, unless something is done. They have always been named the week before, at the least. */
export const atRisk = (game: Game): { id: SoulId; name: string } | null => (game.estate.frail === game.house.season && deadly(game) && lacks(game) ? frailest(game) : null);

/** Why the house can't go on half bread, or null. */
export const whyNotHalf = (game: Game): string | null => (game.estate.half === game.house.season ? W.halfDone : !hardYear(game) || game.house.week <= weekFor(game.house, HARVEST.week) ? W.halfNo : null);
/** The way out that needs no money and no luck. The knights pay for it. */
export function halfBread(game: Game): Done {
  const message = whyNotHalf(game);
  if (message) return { ok: false, message };
  const { house } = game;
  return { ok: true, game: news(putOnRecord(set(game, { half: house.season }), [{ what: 'halfBread', by: ours(game), to: ours(game, ...house.knights.map((k) => k.id)), weight: WEIGHTS.halfBread }]), W.halfNews) };
}

/** Sacks a harvest supper takes: a week of winter, or half as much with mutton. */
export const supperTakes = (game: Game): number => Math.ceil(mouthsIn(game) * (hasMutton(game) ? BRINGS.sallow.supper : 1));
/** Why there can't be a harvest supper, or null. It comes out of what the winter doesn't need. */
export function whyNoSupper(game: Game): string | null {
  const { house, estate } = game, { week, season } = house, reaped = weekFor(house, HARVEST.week), cost = supperTakes(game) + larder(game).needs;
  return estate.supper === season ? W.supperDone : week <= reaped ? W.supperEarly(reaped) : estate.store < cost ? W.supperShort(cost - estate.store) : null;
}
/** One evening when everybody eats too much, together. It takes a week of winter out of the store. */
export function harvestSupper(game: Game): Done {
  const message = whyNoSupper(game);
  if (message) return { ok: false, message };
  const eaten = set(game, { store: game.estate.store - supperTakes(game), supper: game.house.season });
  return { ok: true, game: news(toAll(eaten, 'harvestSupper'), W.supperNews) };
}
const toAll = (game: Game, what: 'hungry' | 'wintered' | 'harvestSupper' | 'starved'): Game => (ofYours(game).length ? putOnRecord(game, [{ what, by: ours(game), to: ours(game, ...ofYours(game)), weight: WEIGHTS[what] }]) : game);

// ── Leaving ────────────────────────────────────────────────────────────────

/** Whoever has something to say about it and hasn't said it yet, the angriest first. Hobb never leaves. */
export const fedUp = (game: Game): FamilyId[] => everybody(game).filter((id) => id !== 'hobb' && !game.estate.warned[id] && moodOf(game, id).word === 'furious').sort((a, b) => moodOf(game, a).now - moodOf(game, b).now);
/** They have told you. */
export const hearThem = (game: Game, id: FamilyId): Game => set(game, { warned: { ...game.estate.warned, [id]: turnOf(game.house) } });
/** The turn they go if nothing changes, or null if they have said nothing or feel better. */
export function leavesOn(game: Game, id: FamilyId): number | null {
  const told = game.estate.warned[id];
  return told === undefined || moodOf(game, id).word !== 'furious' ? null : endOf(game.house, seasonAt({ ...dayOf(game.house), turn: told + LEAVING.notice }));
}

// ── The week ───────────────────────────────────────────────────────────────

/** What the week brings in, and what it eats. */
function weekOf(start: Game): Game {
  const { season, seed } = start.house, turn = turnOf(start.house);
  let game = start;
  if (start.house.turnedOut) return start;
  const n = payers(game).length, runs = (game.village.runs ?? []).filter((r) => game.village.buildings.some((b) => b.uid === r.uid)), made = runs.reduce((sum, r) => sum + runPays(game, r), 0);
  if (n) game = { ...game, house: change(game.house, { crowns: duesAt(game) }, W.paid(n)) };
  if (made) game = { ...game, house: change(game.house, { crowns: made }, W.town) };
  // Nobody counts sacks until there is somebody to count them for.
  if (!isOpen(game, 'court')) return game;
  if (fallsNow(start.house, HARVEST.week)) {
    const h = harvestNow(game, hardYear(game) ? 'ruined' : weatherOf(diceFor(seed, turn, 'estate:weather').next()));
    game = news(set(game, { harvest: { ...h, season }, store: game.estate.store + h.sacks }), W.harvest(h.sacks, h.weather));
  }
  // A first winter with no harvest behind it is somebody else's: an older save, opened in the snow.
  if (isWinter(start.house) && game.estate.harvest?.season === season) {
    const eats = eatenIn(eatingGrain(game), start.house), { store, short } = game.estate, left = Math.max(0, store - eats), dies = atRisk(game);
    game = news(set(game, { store: left }), W.ate(Math.min(store, eats), left));
    if (store < eats && short !== season) game = news(toAll(set(game, { short: season }), 'hungry'), W.short);
    if (dies) game = news(toAll(lose(game, dies.id, turn), 'starved'), W.died(dies.name));
    // The week before, at the least, everybody is told who it will be.
    else if (store < eats && deadly(game) && game.estate.frail !== season) { const next = frailest(game); if (next) game = news(set(game, { frail: season }), W.frail(next.name)); }
  }
  return game;
}

/** Last thing: another week of these dues, and at the season's end, whoever said they would go. */
function weekOver(start: Game, turn: number, last: boolean): Game {
  let game = isOpen(start, 'court') ? set(start, { felt: feltAfter(start.estate.felt, start.estate.dues) }) : start;
  if (last) {
    for (const id of everybody(game)) if (leavesOn(game, id) === turn) game = turnAway(game, id, 'unhappy');
    const { store, harvest, short } = game.estate, season = game.house.season;
    if (harvest?.season === season) {
      if (short !== season) game = news(toAll(game, 'wintered'), W.through);
      const keeps = Math.floor(store * WINTER.keeps);
      if (store) game = news(set(game, { store: keeps }), W.mice(keeps));
    }
  }
  if (foretold(start)) game = news(set(game, { omen: start.house.season }), W.omen(weekFor(start.house, HARVEST.week)));
  // Anybody who has gone, or has got over it, starts afresh if it ever comes to that again.
  const warned = Object.fromEntries(Object.entries(game.estate.warned).filter(([id]) => isFamilyId(id) && everybody(game).includes(id) && moodOf(game, id).word === 'furious'));
  return Object.keys(warned).length === Object.keys(game.estate.warned).length ? game : set(game, { warned });
}

/** What a building is called when somebody is said to run it. */
export const runName = (game: Game, { uid }: Run): string => { const b = game.village.buildings.find((o) => o.uid === uid); return b ? building(b.id).name : ''; };

const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const isHarvest = (v: unknown): boolean => v === null || (isRecord(v) && ['plots', 'hands', 'town', 'sacks', 'season'].every((k) => isCount(v[k])) && WEATHER_IDS.some((w) => w === v.weather));

export const estate: System<Game, 'estate'> = {
  id: 'estate',
  fresh: () => ({ dues: 'fair', changed: 0, felt: 0, store: 0, harvest: null, short: 0, supper: 0, warned: {} }),
  check: (v) => (isRecord(v) ? firstProblem([DUES_IDS.some((d) => d === v.dues), 'nobody knows what the dues are'], [['changed', 'store', 'short', 'supper'].every((k) => isCount(v[k])) && Number.isInteger(v.felt) && ['omen', 'frail', 'half'].every((k) => v[k] === undefined || isCount(v[k])), 'the grain has been counted wrong'],
    [isHarvest(v.harvest), 'the harvest makes no sense'], [isRecord(v.warned) && Object.values(v.warned).every(isCount), 'somebody is leaving and nobody knows who']) : 'not an object'),
  steps: [{ id: 'estate', when: 'village', run: weekOf }, { id: 'estate-over', when: 'season', run: (game, { turn, lastOfSeason }) => weekOver(game, turn, lastOfSeason) }],
  morning: staffed,
  screens: [{
    id: 'land', label: 'Land', when: (game) => isOpen(game, 'court'), hello: 'land',
    notice: (game) => { const l = larder(game), risk = atRisk(game); return risk ? W.riskNotice(risk.name) : isOpen(game, 'court') && game.house.week >= weekFor(game.house, HARVEST.week) && l.short && game.estate.short !== game.house.season && (l.winter ? game.estate.harvest?.season === game.house.season : true) ? W.notice(l.short) : null; },
    load: () => import('../ui/screens/land'),
  }],
};
