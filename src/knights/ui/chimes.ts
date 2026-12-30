// src/knights/ui/chimes.ts — the few things at home worth a noise: money going out, a building going up, a name on a
// contract. All soft, from sounds the game has already, and not one for every tap. The levels are first guesses.
import { houseAudio } from './settings';

/** Crowns have left the chest. The shell plays it, so no page has to. */
export const paidOut = (): void => houseAudio().playSfx('coins', { gain: 0.35, vary: true });
/** Two taps of a hammer, once the coins have landed. */
export function hammered(): void {
  houseAudio().playSfx('smithy', { gain: 0.4, pitch: 0.8, delay: 0.15, buzz: 'light' });
  houseAudio().playSfx('thud', { gain: 0.3, pitch: 1.6, delay: 0.15 });
}
/** The stamp on a signing. */
export const stamped = (): void => houseAudio().playSfx('thud', { gain: 0.6, pitch: 1.5, delay: 0.2, buzz: 'medium' });
