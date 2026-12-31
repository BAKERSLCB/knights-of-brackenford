// src/knights/ui/settings.ts — what this device remembers for every house: the text size, the sound, the buzz, and whether tells are put in words.
import { browserStorage } from '../../core/storage/local';
import { Buzz } from '../../fx/buzz';
import type { TextSize } from '../../ui/textSize';
import { applyTextSize, textSizeOf } from '../../ui/textSize';
import { tellsInWords } from '../joust/tells'; // Not the index: that would load the whole joust with the village.
import { openKnightsAudio, type KnightsAudio } from '../sound';
import { isCalm } from './motion';

const KEY = 'brackenford-settings', VOLUME = 0.8;
export interface Settings {
  textSize: TextSize;
  muted: boolean;
  /** Hits are felt in the hand. Its own switch: muting the sound leaves it alone. */
  buzz: boolean;
  /** Print a rival's tell as well as showing it. Unset until the player picks, and until then it follows the text size. */
  tellWords?: boolean;
}

function read(): Settings {
  let kept: Partial<Settings> | null = null;
  try { kept = JSON.parse(browserStorage()?.getItem(KEY) ?? '{}') as Partial<Settings> | null; } catch { /* Start from the usual ones. */ }
  return { textSize: textSizeOf(kept?.textSize), muted: kept?.muted === true, buzz: kept?.buzz !== false, ...(typeof kept?.tellWords === 'boolean' ? { tellWords: kept.tellWords } : {}) };
}
let now: Settings | null = null, sound: KnightsAudio | null = null, buzz: Buzz | null = null;
export const settings = (): Settings => now ??= read();

export function changeSettings(change: Partial<Settings>, remember = true): void {
  now = { ...settings(), ...change };
  applyTextSize(now.textSize); sound?.applyMasterGain();
  if (!remember) return;
  try { browserStorage()?.setItem(KEY, JSON.stringify(now)); } catch { /* It still holds until the page closes. */ }
}

/** Whether the joust prints tells: the player's choice, or on for bigger text. `first` is a new house's first joust, which prints them unless the player has said not to. */
export const wordyTells = (first = false): boolean => tellsInWords(settings().tellWords ?? (first || undefined), settings().textSize);

const thump = (): Buzz => buzz ??= new Buzz({ on: () => settings().buzz, calm: isCalm });
/** Is there anything in this device to buzz with? */
export const canBuzz = (): boolean => thump().can;

/** The house's one lot of sound, and what is felt with it. Ask for it early: phones only let it start on a tap. */
export function houseAudio(): KnightsAudio {
  if (!sound) { sound = openKnightsAudio(() => ({ muted: settings().muted, volume: VOLUME })).audio; sound.buzzer = thump(); }
  return sound;
}
