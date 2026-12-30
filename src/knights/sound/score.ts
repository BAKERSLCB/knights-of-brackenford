// src/knights/sound/score.ts — a soundtrack written from a table: each noise a film makes, and which sounds that is.
import type { CrowdCue, Cue, Soundtrack } from './joust';
import type { KnightSound } from './presets';

export type Says = readonly (readonly [sound: KnightSound, gain: number, pitch: number])[];

export class Score<Noise extends string> {
  private readonly cues: Cue[] = [];
  private readonly crowd: CrowdCue[] = [];
  constructor(private readonly table: Readonly<Record<Noise, Says>>) {}

  add(at: number, noise: Noise, pan = 0): void { for (const [sound, gain, pitch] of this.table[noise]) this.cues.push({ at: Math.max(0, at), sound, gain, pitch, pan }); }
  /** The murmur moves to `level`, taking `over` milliseconds. */
  din(at: number, level: number, over: number): void { this.crowd.push({ at, level, over }); }
  done(): Soundtrack { const by = (a: { at: number }, b: { at: number }): number => a.at - b.at; return { cues: this.cues.sort(by), crowd: this.crowd.sort(by) }; }
}
