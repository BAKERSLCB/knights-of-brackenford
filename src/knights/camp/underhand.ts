// src/knights/camp/underhand.ts — three things nobody should do the night before a stage, how likely each is, and who does them to you. Pure.
// What comes of them in the house is src/knights/game/underhand.ts. Nobody is ever hurt by any of it: a loose girth is a fall and a red face.
import type { HouseId } from '../../art/knights/palette';
import type { StyleId } from '../rivals/styles';

export const TRICK_IDS = ['girth', 'rumour', 'bows'] as const;
export type TrickId = (typeof TRICK_IDS)[number];

export const UNDERHAND = {
  /** The chance each one works, and the chance whoever you send is caught at it. Caught, it is put right, and never works. */
  tricks: { girth: { works: 0.55, caught: 0.25 }, rumour: { works: 0.65, caught: 0.15 }, bows: { works: 0.6, caught: 0.2 } } as Readonly<Record<TrickId, { works: number; caught: number }>>,
  /** Speed over 50 and Piety under it make it likelier by this much a point, and the other way round, up to `most` in all. */
  who: { each: 0.005, most: 0.15 },
  /** Being caught once doubles it for the rest of the season. */
  watched: 2,
  /** Weeks their best two don't speak, and how much worse each is at anything done as a side. */
  rumour: { weeks: 4, worse: 8 },
  /** How much worse their archer shoots. */
  bows: 10,
  /** Caught: what that house thinks of you, what the rest do, and what it costs in renown. */
  cost: { them: -3, others: -1, renown: -10 },
  /** What being asked does to the loyalty of whoever you send. */
  asked: { enjoys: 3, minds: -4 },
  /** The two sorts who would have done it anyway. */
  enjoys: ['daredevil', 'poor-loser'] as readonly string[],
  /** Who does it to you, once a season at most, on nights when you are above them in the table. */
  theirs: { styles: ['hedge', 'bills'] as readonly StyleId[], chance: 0.15, tricks: ['girth', 'bows'] as readonly TrickId[] },
} as const;

export type Came = 'works' | 'caught' | 'nothing';
/** What was done, and to whom. `rider` is whoever it was done to, and `other` the second of two who aren't speaking. */
export interface Trick { what: TrickId; rider: string; other?: string; came: Came }
/** The same, done to you. The page only says whose doing it was if they were caught. */
export interface DoneToYou extends Trick { by: HouseId }

export interface Odds { works: number; caught: number }
/** How it would go, with this one sent to do it. */
export function trickOdds(what: TrickId, { speed, piety }: { speed: number; piety: number }, watched = false): Odds {
  const { works, caught } = UNDERHAND.tricks[what], { each, most } = UNDERHAND.who, by = Math.max(-most, Math.min(most, (speed - 50 + (50 - piety)) * each)), risk = caught * (watched ? UNDERHAND.watched : 1);
  return { caught: risk, works: Math.min(1 - risk, works + by) };
}
export const comesOfTrick = (roll: number, { works, caught }: Odds): Came => (roll < caught ? 'caught' : roll < caught + works ? 'works' : 'nothing');
export const enjoysIt = ({ traits }: { traits: readonly string[] }): boolean => traits.some((t) => UNDERHAND.enjoys.includes(t));

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isTrick = (v: unknown): boolean => isRecord(v) && TRICK_IDS.some((t) => t === v.what) && typeof v.rider === 'string' && ['works', 'caught', 'nothing'].some((c) => c === v.came) && (v.other === undefined || typeof v.other === 'string') && (v.by === undefined || typeof v.by === 'string');

export const TRICK_WORDS = {
  pick: 'Choose what to do', which: 'What, exactly?', who: 'Who does it?', whom: 'To whom?',
  girth: { label: 'Loosen a girth', does: (rider: string) => `${rider} starts the first joust as if one hit had landed already.` },
  rumour: { label: 'Start a rumour', does: (rider: string, other = '') => `${rider} and ${other} don’t speak for ${UNDERHAND.rumour.weeks} weeks, and are ${UNDERHAND.rumour.worse} worse at anything done as a side.` },
  bows: { label: 'Swap the bows', does: (rider: string) => `${rider} shoots ${UNDERHAND.bows} worse.` },
  about: (works: string, caught: string) => `Works ${works} of the time, more or less. Caught ${caught}.`, odds: (works: string, caught: string) => `Works ${works} of the time. Caught ${caught}.`,
  caught: (house: string) => `Caught, and it is put right. ${house} thinks a lot less of you, everybody else a bit less, you lose ${-UNDERHAND.cost.renown} renown, and it is in the Crier. Nobody forgets it, and you are watched all season.`,
  nobody: 'Nobody is ever hurt by it.', watched: 'You have been caught once this season, so everybody is looking. It is twice as likely again.',
  enjoys: (name: string) => `${name} would enjoy it. More loyal.`, minds: (name: string) => `${name} won’t like being asked. Less loyal.`,
  range: 'How likely depends on who you send: quick is good, and pious is not.',
  told: {
    girth: { works: '{who} was back before the soup. {rider} will be getting on tomorrow, and then getting off.', caught: '{who} was found under a horse at midnight, holding a buckle, and said good evening.', nothing: '{who} undid a girth, and the horse did not care for it. They ran.' },
    rumour: { works: '{who} told one person, in confidence. By midnight {rider} was asking {other} about it, loudly.', caught: '{who} told one person, in confidence. It was {rider}.', nothing: '{who} started a rumour. It came back round before bed, and it was about {who}.' },
    bows: { works: '{who} swapped the good bow for one that has been a coat hook since spring.', caught: '{who} was stopped with a bow down each leg, and couldn’t sit down to explain.', nothing: '{who} swapped the bows in the dark, and then swapped them back in the dark.' },
  },
  did: { works: 'It worked.', nothing: 'Nothing came of it, and nobody saw.', caught: (house: string) => `Caught. ${house} thinks a lot less of you, and everybody else a bit less.`, renown: `${-UNDERHAND.cost.renown} renown gone.`, watched: 'You are watched for the rest of the season.' },
  /** In the morning, when it was done to you. */
  toYou: {
    girth: { works: 'Somebody has been at {rider}’s girth in the night. It is too late to do much about it: {rider} starts the first joust as if one hit had landed already.', caught: 'Somebody from {house} was found under {rider}’s horse at midnight, holding a buckle. It is put right, and it is their scandal.' },
    bows: { works: '{rider}’s bow has been swapped in the night for something that was holding a tent up. {rider} shoots 10 worse today.', caught: 'Somebody from {house} was stopped with {rider}’s bow down one leg. It is back where it was, and it is their scandal.' },
    nobody: 'Nobody saw who.', horses: 'You were with the horses, so you saw all of it.',
  },
  /** In the Crier, and in the house's own news. */
  crier: { yours: (house: string, them: string) => `${house} has been caught at ${them}’s camp in the middle of the night. Everybody has counted their buckles.`, theirs: (them: string, house: string) => `${them} has been caught at ${house}’s camp in the middle of the night, and says it was looking for a cat.` },
  no: { none: 'Nobody is worth it tonight', trick: 'That can’t be done to them' },
} as const;
