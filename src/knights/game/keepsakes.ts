// src/knights/game/keepsakes.ts — the prizes that have moved into the village, and the week each was last won.
// This season's are read from the results, so a goose is home the moment it is won. Mornings write them down,
// because the results are cleared at the end of a season.
import { BELL } from '../beasts';
import { captainOf } from '../captain';
import { turnOf } from '../house';
import { homecomingOf, KEEPSAKES, offQuesting, offTo, PRIZE_OF, questHomecoming, titleHomecoming, type Homecoming, type KeepsakeId } from '../homecoming';
import { textOf, type Competition, type Offer } from '../tourney';
import { offerIn, type Finished } from './competitions';
import { homeThisWeek } from './quests';
import { seasonEnd } from './stages';
import { trophyRide } from './trophies';
import { isRecord, type System } from './system';
import type { Game } from './systems';

/** The turn (weeks since the start) each was last won. */
export type Won = Readonly<Partial<Record<KeepsakeId, number>>>;
export interface KeepsakesState { won: Won }

export function keepsakesIn(game: Game): Won {
  const won: Partial<Record<KeepsakeId, number>> = { ...game.keepsakes.won };
  // One patrol in the square, even if the house won the Trial by Joust as well.
  if (won.goose === undefined && homeThisWeek(game).some((n) => n.questId === 'gooseHunt' && n.success)) won.goose = turnOf(game.house);
  for (const f of game.competitions.finished) {
    const offer = offerIn(game, f.id), prize = offer && PRIZE_OF[offer.competition];
    if (prize && f.finishes[0]?.place === 1) won[prize] = Math.max(won[prize] ?? 0, turnOf({ short: game.house.short, season: game.competitions.season, week: f.week }));
  }
  return won;
}

/** Two weeks to a bite, and after four bites there is nothing left but smug hens. */
export const CHEESE_BITES = 4;
/** 0 for a whole cheese, up to CHEESE_BITES when it is gone. */
export const cheeseBites = (won: number, turn: number): number => Math.min(CHEESE_BITES, Math.max(0, Math.floor((turn - won) / 2)));

/** How your knights come home from this one, or null if they slip in quietly, as anybody would who has lost a horse. */
export function comingHome(game: Game, f: Finished): Homecoming | null {
  const offer = offerIn(game, f.id);
  if (!offer || f.mourns) return null;
  const home = homecomingOf(offer.competition, f);
  if (!offer.beast?.gerald) return home;
  const day = game.competitions.gerald?.days.find((d) => d.season === offer.season && d.week === offer.week);
  const ours = day?.field.find((b) => b.ours);
  if (!day || !ours) return home;
  // The usual prize stays with the event winner. Anyone who beat Gerald earns a cheer.
  if (home?.mood === 'won') return { ...home, words: ours.result === 'bowed' ? BELL.wonBoth : BELL.wonPen };
  if (ours.id && ours.result === 'bowed') return { mood: 'won', knights: [ours.id], cargo: null, words: BELL.wonBout(day.field[0]!.name) };
  return ours.result === 'time' ? null : home;
}

/** One outing or return, and a name for it that no other has. `next` is set when they are off to a competition, which opens once they are gone. */
export interface Ride { key: string; party: Homecoming; next?: 'contest'; competition?: Competition }
/** The day the season is won, everybody rides in behind the captain: whoever went, and then whoever has a horse and an excuse. Not anybody who lost one that day, or is away on a quest. */
function titleRide(game: Game): Ride | null {
  const { house, quests, stages: { trip } } = game;
  if (seasonEnd(game)?.place !== 1) return null;
  const not = new Set([...house.diary.lines.filter((l) => l.what === 'horse').map((l) => l.knightId), ...quests.out.flatMap((e) => e.party.map((k) => k.id))]), first = captainOf(house.knights)?.id;
  const rank = (id: string): number => (id === first ? 0 : trip?.party?.includes(id) ? 1 : 2);
  const ids = house.knights.map((k) => k.id).filter((id) => !not.has(id)).sort((a, b) => rank(a) - rank(b));
  return { key: `title/${house.season}`, party: titleHomecoming(ids.length ? ids : house.knights.map((k) => k.id)) };
}
const atIt = ({ hosted, stage, road, cup }: Offer): boolean => !!(hosted || stage || road || cup);
/** Everybody who has come home lately or is on the way out. The village shows each once. */
export function ridesIn(game: Game): Ride[] {
  const { competitions: { finished, running }, quests, house } = game, turn = turnOf(house), title = titleRide(game), trophy = title ? null : trophyRide(game);
  // Nobody walks home on that day, whatever happened in the joust.
  const back = title ? [title] : finished.flatMap((f): Ride[] => {
    const party = comingHome(game, f);
    if (!party) return [];
    const competition = game.competitions.ridden.find((c) => c.offer.id === f.id);
    return [{ key: `home/${f.id}`, party, ...(competition ? { competition } : {}) }];
  });
  return [
    ...homeThisWeek(game).map((n): Ride => ({ key: `quest/${turn}/${n.questId}`, party: questHomecoming(n, turn) })), ...back,
    // After whatever was won there, so that it is the one the village shows.
    ...(trophy ? [trophy] : []),
    ...quests.out.map((trip): Ride => ({ key: `out/${trip.offer.id}`, party: offQuesting(trip) })),
    // Nobody rides out to a tourney in their own yard, or to one they are at already.
    ...(running && !atIt(running.offer) ? [{ key: `out/${running.offer.id}`, party: offTo(textOf(running.offer).title, running.mine), next: 'contest' as const, competition: running }] : []),
  ];
}

export const keepsakes: System<Game, 'keepsakes'> = {
  id: 'keepsakes',
  fresh: () => ({ won: {} }),
  // A prize this version doesn't know is left alone: it may be from a newer one.
  check: (v) => (isRecord(v) && isRecord(v.won) ? (Object.values(v.won).every((t) => Number.isInteger(t) && (t as number) >= 1) ? null : 'a prize was won in no known week') : 'no list of prizes'),
  morning: (game) => { const won = keepsakesIn(game); return KEEPSAKES.every((k) => won[k] === game.keepsakes.won[k]) ? game : { ...game, keepsakes: { won } }; },
};
