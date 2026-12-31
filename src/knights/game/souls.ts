// src/knights/game/souls.ts — everybody in every family, one by one: who is still a child, who has grown up, who is a page or rides
// for you now, and whoever a famine took. Children get a year older each season. The numbers and words are src/knights/families/growing.ts.
import { FAMILIES, GROWING, GROWING_WORDS as W, isFamilyId, type FamilyId, type Soul, type SoulId, type SoulsState } from '../families';
import { dayOf, knightIn, note, seasonAt, type Moment } from '../house';
import { settlerIn } from './families';
import { firstProblem, isRecord, type System } from './system';
import type { Game } from './systems';

const set = (game: Game, change: Partial<SoulsState>): Game => ({ ...game, souls: { ...game.souls, ...change } });
const news = (game: Game, text: string): Game => ({ ...game, house: note(game.house, { what: 'news', text }) });
const seasonOf = (game: Pick<Game, 'house'>, turn: number): number => seasonAt({ ...dayOf(game.house), turn });

// ── Who is who ─────────────────────────────────────────────────────────────

export const soulId = (family: FamilyId, n: number): SoulId => `${family}:${n}`;
const partsOf = (id: string): { family: FamilyId; n: number } | null => { const [family, n, ...more] = id.split(':'); return isFamilyId(family) && n && !more.length && FAMILIES[family].souls[Number(n)] ? { family, n: Number(n) } : null; };
/** A child keeps who they were in their id as a page, and as a knight, so anybody can ask where a knight grew up. */
const PAGE = 'child-';
export const pageIdOf = (id: SoulId): string => PAGE + id.replace(':', '-');
/** Who this page or knight was in the village, or null if they came from somewhere else. */
export const grewUpAs = (knightId: string): { family: FamilyId; soul: Soul } | null => {
  const was = knightId.startsWith(PAGE) ? partsOf(knightId.slice(PAGE.length).replace('-', ':')) : null;
  return was && { family: was.family, soul: FAMILIES[was.family].souls[was.n]! };
};

/** Where somebody is: at home, a page in the keep, riding for you, gone after riding for you, or dead. */
export type Whereabouts = 'home' | 'page' | 'rides' | 'rode' | 'lost';
export function whereIs(game: Pick<Game, 'house' | 'pages' | 'souls'>, id: SoulId): Whereabouts {
  const page = pageIdOf(id);
  if (game.souls.lost.some((l) => l.id === id)) return 'lost';
  if (game.pages.here.some((p) => p.who.id === page)) return 'page';
  return !game.pages.raised.some((r) => r.id === page) ? 'home' : knightIn(game.house, page) ? 'rides' : 'rode';
}

/** How old a child is by now. Null for anybody who was grown when they came. */
export function ageOfSoul(game: Pick<Game, 'house' | 'souls' | 'families'>, family: FamilyId, n: number): number | null {
  const { grows } = FAMILIES[family].souls[n]!, since = settlerIn(game, family)?.since;
  if (!grows) return null;
  const met = game.souls.met[family] ?? (since === undefined ? game.house.season : seasonOf(game, since));
  return grows.age + Math.max(0, game.house.season - Math.max(met, game.souls.from));
}

/** Somebody who lives at home, as they are today. */
export interface Living { id: SoulId; /** Their place in the family, which never changes. */ n: number; soul: Soul; /** Too young for a grown day's work. */ kid: boolean; age: number | null }
/** Everybody in this family who still lives at home. Whoever lives in the keep isn't counted twice. */
export function soulsOf(game: Pick<Game, 'house' | 'pages' | 'souls' | 'families'>, family: FamilyId): Living[] {
  const { souls } = FAMILIES[family];
  return souls.flatMap((soul, n): Living[] => {
    const id = soulId(family, n), age = ageOfSoul(game, family, n);
    if (whereIs(game, id) !== 'home') return [];
    if (age === null) return [{ id, n, soul, kid: false, age }];
    // Somebody you turned down goes straight to work on the farm.
    const kid = age < GROWING.grown && !(age >= GROWING.page && game.souls.asked.includes(id) && game.pages.asking?.id !== pageIdOf(id)), { kid: _, ...look } = soul.look;
    return [{ id, n, age, kid, soul: kid ? { ...soul, job: W.child(age, soul) } : { ...soul, look, works: souls[0]!.works, job: W.grown(age), says: W.says } }];
  });
}
const lostLine = (name: string, game: Game, id: SoulId): string => { const l = game.souls.lost.find((o) => o.id === id)!; return (l.below ? W.lostBelow : W.lost)(name, seasonOf(game, l.turn)); };
/** What has become of anybody who doesn't live at home any more, a line each. */
export const goneFrom = (game: Game, family: FamilyId): string[] => FAMILIES[family].souls.flatMap(({ name }, n) => {
  const id = soulId(family, n), at = whereIs(game, id);
  return at === 'home' ? [] : [at === 'page' ? W.isPage(name) : at === 'rides' ? W.rides(name) : at === 'rode' ? W.rode(name) : lostLine(name, game, id)];
});
/** Whether these words are about somebody in this family who isn't at home to be talked about. */
export const speaksOfGone = (game: Game, family: FamilyId, text: string): boolean => FAMILIES[family].souls.some(({ name, grows }, n) => whereIs(game, soulId(family, n)) !== 'home' && new RegExp(`\\b(${grows?.name ?? name}|${name.split(' ')[0]!})\\b`).test(text));

// ── Asking to be a page ────────────────────────────────────────────────────

/** The child who would come and ask next, the oldest first, or null. Tam has a week of his own at court first (families/affairs.ts), if there is time for it. */
export function nextToAsk(game: Game): { id: SoulId; family: FamilyId; soul: Soul; age: number } | null {
  const all = game.families.here.flatMap(({ id: family }) => soulsOf(game, family).flatMap(({ id, n, kid, age }) => (kid && age !== null && age >= GROWING.page && !game.souls.asked.includes(id) ? [{ id, family, soul: FAMILIES[family].souls[n]!, age }] : [])));
  return all.filter((c) => c.id !== 'tull:2' || c.age > GROWING.page || game.families.told?.tam !== undefined).sort((a, b) => b.age - a.age)[0] ?? null;
}
export const hasAsked = (game: Game, id: SoulId): Game => set(game, { asked: [...game.souls.asked.filter((o) => o !== id), id] });

/** A famine took them, or nobody went back down Barrow Hill for them. Only src/knights/game/estate.ts and below.ts decide who, and only after they have said so. */
export const lose = (game: Game, id: SoulId, turn: number, below = false): Game => set(game, { lost: [...game.souls.lost, { id, turn, ...(below ? { below: true as const } : {}) }] });

// ── The week ───────────────────────────────────────────────────────────────

/** Remember when each family with children came, and give out the birthdays. */
function weekOver(game: Game, { lastOfSeason }: Moment): Game {
  const fresh = game.families.here.filter((s) => game.souls.met[s.id] === undefined && FAMILIES[s.id].souls.some((o) => o.grows));
  const next = fresh.length ? set(game, { met: { ...game.souls.met, ...Object.fromEntries(fresh.map((s) => [s.id, Math.max(game.souls.from, seasonOf(game, s.since))])) } }) : game;
  if (!lastOfSeason) return next;
  return next.families.here.flatMap(({ id }) => soulsOf(next, id)).filter((s) => s.kid && s.age === GROWING.grown - 1).reduce((g, { soul }) => news(g, W.cameOfAge(soul.name)), next);
}

const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 1;
const isSoul = (v: unknown): boolean => typeof v === 'string' && partsOf(v) !== null;

export const souls: System<Game, 'souls'> = {
  id: 'souls',
  fresh: (house) => ({ from: house.season, met: {}, asked: [], lost: [] }),
  check: (v) => (isRecord(v) ? firstProblem([isCount(v.from), 'nobody knows how old the children are'], [isRecord(v.met) && Object.entries(v.met).every(([id, s]) => isFamilyId(id) && isCount(s)), 'nobody knows when a family came'],
    [Array.isArray(v.asked) && v.asked.every(isSoul), 'nobody knows which child asked'], [Array.isArray(v.lost) && v.lost.every((l) => isRecord(l) && isSoul(l.id) && isCount(l.turn)), 'nobody knows who died']) : 'not an object'),
  steps: [{ id: 'souls', when: 'season', run: weekOver }],
};
