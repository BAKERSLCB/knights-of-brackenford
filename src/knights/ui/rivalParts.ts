// src/knights/ui/rivalParts.ts — what other systems add to the Rivals page (screens/rivals.ts): how a rival
// looks today, a line under their name or their house's, or a page of its own beside the houses.
//
// To add yours, write a RivalPart and put it in PARTS. The page works with none of them.
import type { Desk, Game, HousePage } from '../game';
import { asking } from './asking';
import { cups } from './cup';
import { depthPage } from './depthTable';
import { falls } from './rivalFalls';
import { fortunes } from './rivalFortunes';
import { grudges } from './grudges';
import { hats } from './rivalHats';
import { moods } from './rivalMoods';
import { race } from './rivalRace';
import { strangers } from './rivalStranger';
import type { Rival } from '../tourney';

export interface RivalPart {
  /** Change how they are drawn: another hat, a black eye. Parts run in order, each on what the last gave back. */
  look?(game: Game, rider: Rival): Rival;
  /** Something about one rider, under their record. Null for nothing to say. */
  rider?(game: Game, rider: Rival, desk: Desk<Game>): Node | null;
  /** Something about the whole house, under how it rides. */
  house?(game: Game, house: HousePage, desk: Desk<Game>): Node | null;
  /** A word or two about the house, in the list of all seven. */
  brief?(game: Game, house: HousePage): string | null;
  /** A page of its own, picked along the bottom beside Houses. */
  page?: { id: string; label: string; /** Leave it out for a page that is always there. */ when?(game: Game): boolean; draw(desk: Desk<Game>): Node[] };
  /** A button in the bottom right, such as the way to another screen. */
  button?(desk: Desk<Game>): Node | null;
}

/** Hats before moods, so that a bandage goes on the hat they are really wearing. */
export const PARTS: readonly RivalPart[] = [falls, fortunes, hats, moods, cups, grudges, asking, race, depthPage, strangers];

export const seenAs = (parts: readonly RivalPart[], game: Game, rider: Rival): Rival => parts.reduce((r, p) => p.look?.(game, r) ?? r, rider);
/** What every part has to say, leaving out those with nothing. */
export const said = (parts: readonly RivalPart[], ask: (p: RivalPart) => Node | null | undefined): Node[] => parts.flatMap((p) => ask(p) ?? []);
