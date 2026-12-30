// src/knights/ui/houseNames.ts — what each house is called, for anything on a page. A house that changes hands changes its name, and only
// one game is ever on the screen, so the shell says which. The rules never read this: they ask `houseName(game, id)`.
import { HOUSES, type HouseId } from '../../art/knights';
import { houseName, shortHouse, type Known } from '../neighbours';

let on: Known | null = null;
/** The game being shown. */
export const showNamesOf = (game: Known | null): void => { on = game; };
export const houseNamed = (id: HouseId): string => (on ? houseName(on, id) : HOUSES[id].name);
/** For a narrow box. */
export const shortlyNamed = (id: HouseId): string => shortHouse(houseNamed(id));
