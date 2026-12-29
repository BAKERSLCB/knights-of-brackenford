// src/knights/tourney/tilt.ts — what a host can do to help their own, in the joust at their own stage.
//
// A tilt is kept on the hosted offer, so the odds before you enter already count it. It only ever touches a joust that one of
// yours is in. `rule` is what the player is told, so if what one does changes, change `rule` to match. How far each one goes, and
// who notices, is in src/knights/hosting/.
import type { Effect } from '../../match/joust';
import { TILT_NUMBERS } from './tuning';
import type { Competition, Offer } from './types';

export const TILTS = {
  draw: { label: 'A kind draw', pitch: 'The names come out of a hat. You own the hat.', rule: 'Your champion meets the worst jouster first.' },
  wet: { label: 'Their end is wet', pitch: 'Somebody left a gate open, and then a sluice.', rule: 'Whoever meets your champion sets off from the wet end, and is hit 6 times in a hundred more often.' },
  word: { label: 'A word with the judge', pitch: 'It was a short word. He is getting a new roof.', rule: 'A pass that would be level goes to yours, by a point.' },
} as const;
export type TiltId = keyof typeof TILTS;
export const TILT_IDS = Object.keys(TILTS) as TiltId[];

/** Whether the host has done this. One an old save remembers and the game has dropped does nothing. */
export const tilted = ({ hosted }: Pick<Offer, 'hosted'>, id: TiltId): boolean => hosted?.tilts?.includes(id) ?? false;

const WORD: Effect = { id: 'tilt-word', name: TILTS.word.label, line: 'Level, by any fair count. The judge gives it to {name}.', rules: [{ kind: 'level', points: 1 }] };
const WET: Effect = { id: 'tilt-wet', name: TILTS.wet.label, line: '{name}’s horse set off from a puddle, and never quite got over it.', rules: [{ kind: 'dodge', by: -TILT_NUMBERS.wet }] };
/** What somebody gets out of it, or suffers, against this rival, as rows for the joust. Between two of yours, or two of theirs, it is all fair. */
export function tiltEffects({ offer, mine }: Pick<Competition, 'offer' | 'mine'>, id: string, rival: string): Effect[] {
  const yours = mine.includes(id);
  return yours === mine.includes(rival) ? [] : yours ? (tilted(offer, 'word') ? [WORD] : []) : tilted(offer, 'wet') ? [WET] : [];
}
