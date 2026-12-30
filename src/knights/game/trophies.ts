// src/knights/game/trophies.ts — the seven silly trophies in the house game: which house each belongs to, and what a finished stage does to
// them. The rules are src/knights/trophies/. They change no crowns, points, dice or news, so every season goes as it would have without them.
import type { HouseId } from '../../art/knights';
import type { Homecoming } from '../homecoming';
import { turnOf } from '../house';
import { calledFor, lordAt, seatOf } from '../neighbours';
import type { StageResult } from '../stages';
import type { Stop } from '../tourney';
import { checkTrophies, newTrophies, settleStage, TROPHIES, TROPHY_IDS, TROPHY_NUMBERS, TROPHY_WORDS as SAY, trophyRecord, type TrophiesState, type TrophyId } from '../trophies';
import type { System } from './system';
import type { Game } from './systems';
import { tableAt } from './tour';

type Lords = Pick<Game, 'neighbours'>;
/** The trophy that belongs to this house, or null if it is yours, or nobody we know. */
export function trophyOf({ neighbours }: Lords, house: HouseId): TrophyId | null {
  const n = neighbours.neighbours.find((o) => o.house === house);
  return n ? TROPHY_IDS.find((id) => TROPHIES[id].from === seatOf(n.who)) ?? null : null;
}
/** The house a trophy belongs to. */
export const houseOfTrophy = (game: Lords, id: TrophyId): HouseId | null => game.neighbours.neighbours.find((n) => trophyOf(game, n.house) === id)?.house ?? null;
/** What whoever it belongs to is called today: "Lord Grubb". */
export function ownerOf(game: Lords, id: TrophyId): string { const house = houseOfTrophy(game, id), lord = house && lordAt(game, house); return lord ? calledFor(lord) : ''; }

/** Whether there is a shelf for them yet. */
export const trophiesOpen = ({ house }: Pick<Game, 'house'>): boolean => turnOf(house) >= TROPHY_NUMBERS.opens;

/** The one a stage is for, and whether you have it. Null at your own, and at the Grand Tourney. */
export function trophyAt(game: Pick<Game, 'neighbours' | 'trophies' | 'house'>, { host }: Pick<Stop, 'host'>): { id: TrophyId; yours: boolean } | null {
  const id = host && host !== game.house.colours ? trophyOf(game, host) : null;
  return id && { id, yours: trophyRecord(game.trophies, id).yours };
}

/** The day is over. `settleUp` calls this once for each stage, and a second time would change nothing. */
export function settleTrophies(game: Game, result: StageResult): Game {
  const { colours } = game.house, { trip } = game.stages, there = new Set(result.events.flatMap((e) => Object.keys(e.points)));
  const places = tableAt(game, result).filter((r) => there.has(r.house)).flatMap(({ house }): (TrophyId | 'you')[] => { const who = house === colours ? 'you' as const : trophyOf(game, house); return who ? [who] : []; });
  return { ...game, trophies: settleStage(game.trophies, {
    id: result.id, turn: turnOf(game.house), host: !result.host ? null : result.host === colours ? 'you' : trophyOf(game, result.host), places, ...(trip?.stage === result.id && trip.party ? { party: trip.party } : {}),
  }) };
}

/** Whoever brings one home, for the village: the last stage's, until there is another. The seventh brings everybody out. */
export function trophyRide({ trophies: { last, settled, all } }: Pick<Game, 'trophies'>): { key: string; party: Homecoming } | null {
  if (!last?.won || !last.party?.length) return null;
  const { party: knights } = last, key = `trophy/${last.stage}`;
  return { key, party: all === settled ? { mood: 'won', knights, cargo: 'all-seven', words: SAY.homeAll, title: true } : { mood: 'won', knights, cargo: `trophy-${last.won}`, words: SAY.home(TROPHIES[last.won].name) } };
}

export const trophies: System<Game, 'trophies'> = {
  id: 'trophies',
  // An older house starts with none of them, and a stage it has settled already isn't gone over again.
  fresh: (): TrophiesState => newTrophies(),
  check: checkTrophies,
  screens: [{ id: 'trophies', label: SAY.title, when: trophiesOpen, load: () => import('../ui/screens/trophies') }],
};
