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

type Known = { readonly neighbours: Pick<NeighboursState, 'neighbours'> };
/** Who runs this house. */
export const lordAt = ({ neighbours }: Known, house: HouseId): Lord | null => { const n = neighbours.neighbours.find((o) => o.house === house); return n ? LORDS[n.who] : null; };
/** What this house is called today. Never read `HOUSES[id].name` for a rival: that is only the name of the colours. */
export const houseName = (game: Known, house: HouseId): string => lordAt(game, house)?.house ?? HOUSES[house].name;
