// src/knights/pairs/screen/sounds.ts — which of the Knights sounds each moment of a pairs fight makes.
import type { KnightsAudio, KnightSound } from '../../sound';
import type { Cue, Film, Noise } from './film';

const SAYS: Readonly<Record<Noise, readonly [sound: KnightSound, gain: number, pitch: number][]>> = {
  miss: [['miss', 0.6, 1.25]], shield: [['crack', 0.4, 1.3], ['clankLow', 0.7, 1]], parry: [['clankHigh', 0.9, 1], ['glance', 0.45, 1.2]], turned: [['clankMid', 1, 0.9], ['glance', 0.5, 0.9]],
  hit: [['clankLow', 0.8, 1.1], ['thud', 0.35, 1.5]], hard: [['crack', 0.75, 0.9], ['clankLow', 0.9, 0.85]], floor: [['unhorse', 0.8, 1], ['ooh', 0.8, 1]],
  thud: [['thud', 0.9, 0.9]], kick: [['thud', 0.6, 1.35], ['ooh', 0.4, 1.15]], drop: [['clankMid', 0.6, 0.9], ['settle', 0.4, 1]], helm: [['helmet', 0.8, 1], ['roll', 0.6, 1]],
  roar: [['ooh', 0.5, 0.6]], heave: [['ooh', 0.18, 0.7]], horn: [], goose: [['hen', 0.7, 0.62]], cheer: [['cheer', 1, 1]], groan: [['ooh', 0.7, 0.8]],
};

export function hear(audio: KnightsAudio | undefined, c: Cue, f: Film, speed: number): void {
  if (!audio) return;
  // Sped up, only what matters.
  if (speed > 3 && !['floor', 'thud', 'cheer', 'hard'].includes(c.noise)) return;
  const lost = c.noise === 'cheer' && f.fight.verdict!.winner === 'right';
  for (const [sound, gain, pitch] of SAYS[c.noise]) audio.playSfx(sound, { gain: lost ? gain * 0.5 : gain, pitch, ...(c.noise === 'cheer' && !lost ? { buzz: 'win' as const } : {}) });
}
