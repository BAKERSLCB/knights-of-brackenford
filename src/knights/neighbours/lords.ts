// src/knights/neighbours/lords.ts — whoever runs a house today, and what it is called: ask here, because a house can change hands.
import { HOUSES, type HouseId } from '../../art/knights/palette';
import { NEIGHBOURS, type NeighbourId } from './content';
import { HEIRS, type HeirId } from './heirs';
import type { NeighboursState } from './types';

export type LordId = NeighbourId | HeirId;
export interface Lord { name: string; opinion: string; /** What they call the house, if it isn't what it always was. */ house?: string; /** Whose seat they took. */ of?: NeighbourId }

const LORDS: Readonly<Record<LordId, Lord>> = { ...NEIGHBOURS, ...HEIRS };
export const LORD_IDS = Object.keys(LORDS) as LordId[];
export const lordOf = (who: LordId): Lord => LORDS[who];
/** Whose seat this was to begin with. What a house has always been like goes by this. */
export const seatOf = (who: LordId): NeighbourId => LORDS[who].of ?? (who as NeighbourId);
/** Whoever would have the house after this one, or null if it has changed hands already. */
export const heirTo = (who: LordId): HeirId | null => (Object.keys(HEIRS) as HeirId[]).find((id) => HEIRS[id].of === who) ?? null;

const surname = ({ name }: Lord): string => name.split(' ').pop()!;
/** "Lady Marrowfat", but "Sir Percival": a lord goes by the last of their names and a knight by the first. */
export const calledFor = (lord: Lord): string => { const [title, first] = lord.name.split(' '); return title === 'Sir' || title === 'Dame' ? `${title} ${first}` : `${title} ${surname(lord)}`; };

/** Whoever runs each rival, and your own colours and the name you gave them. A whole `Game` will do. */
export type Known = { readonly neighbours: Pick<NeighboursState, 'neighbours'>; readonly house?: { readonly colours: HouseId; readonly name: string } };
/** Who runs this house. */
export const lordAt = ({ neighbours }: Known, house: HouseId): Lord | null => { const n = neighbours.neighbours.find((o) => o.house === house); return n ? LORDS[n.who] : null; };
/** What this house is called today: yours is what you typed, and a rival is named after whoever runs it. Never read `HOUSES[id].name`: that is only the name of the colours. */
export function houseName(game: Known, house: HouseId): string {
  if (house === game.house?.colours) return game.house.name;
  const lord = lordAt(game, house);
  return lord ? lord.house ?? `House ${surname(lord)}` : HOUSES[house].name;
}
/** The part of a name that can go where there isn't room. "House of Pies" keeps all of it. */
export const SPARE_HOUSE = /^House (?!of )(?=\S)/;
/** The same where there isn't room: "Marrowfat". */
export const shortHouse = (name: string): string => name.replace(SPARE_HOUSE, '');
