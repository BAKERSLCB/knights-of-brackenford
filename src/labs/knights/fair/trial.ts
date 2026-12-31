// One draw, one set of calls. Only the trial owns its rules, art and words.
import type { KnightSound } from '../../../knights/sound/presets';
export interface Call {
  label: string;       // short, e.g. 'Hold back'
  hint?: string;       // one short line, e.g. '+2 breath'
  blocked?: boolean;   // hint explains why
}
export interface Card {
  status: [string, string];   // e.g. ['Pip · 3 breath', 'Torra · 1 ahead'], ~22 chars per side
  prompt: string;             // the next decision, up to ~64 characters
  calls: Call[];              // 2–4 in play, empty on finishing
  turn?: string;              // use when choosing a captain or horse is outside the turn count
  beat?: string;              // last action, up to ~62 characters, rises under the field
  result?: { title: string; detail: string; won: boolean }; // short headline + one line
}
export interface Frame<S> {
  before: S;         // initial or state immediately before this call
  now: S;            // state after the call
  call: number;      // index, -1 for opening frame
  progress: number;  // 0..1 then holds at 1
  seconds: number;   // seconds since call or start, 0 in calm mode
  calm: boolean;
}
export interface Trial<S> {
  start(seed: number): S;
  play(state: S, call: number): S;
  card(state: S): Card;
  paint(ctx: CanvasRenderingContext2D, frame: Frame<S>): void; // 384 × 96 logical pixels
  sounds?(before: S, now: S, call: number): readonly (readonly [number, KnightSound])[];
  duration?: number; // ms per action, default 1450
}
