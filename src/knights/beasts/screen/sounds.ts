// src/knights/beasts/screen/sounds.ts — which of the Knights sounds each moment of a beast fight makes.
import type { KnightsAudio, KnightSound } from '../../sound';
import type { BeastKind } from '../types';
import type { BeastCue, BeastFilm, BeastNoise } from './film';

type Says = readonly (readonly [sound: KnightSound, gain: number, pitch: number])[];
const SAYS: Readonly<Record<Exclude<BeastNoise, 'charge'>, Says>> = {
  bell: [['bell', 0.8, 1]],
  horn: [['horn', 0.7, 1]], gate: [['roll', 0.8, 0.6], ['clankLow', 0.6, 0.7]], miss: [['miss', 0.6, 0.9]], shield: [['crack', 0.5, 1.1], ['clankLow', 0.7, 1]], turned: [['clankMid', 1, 0.8], ['glance', 0.4, 0.8]],
  bite: [['thud', 0.5, 1.4], ['growl', 0.4, 1.3]], maul: [['crack', 0.7, 0.8], ['ooh', 0.6, 1]], floor: [['unhorse', 0.8, 0.95], ['ooh', 0.9, 0.9]], thud: [['thud', 0.9, 0.8]], helm: [['helmet', 0.8, 1], ['roll', 0.6, 1]], drop: [['clankMid', 0.6, 0.9], ['settle', 0.4, 1]],
  swing: [['miss', 0.6, 1.2]], cut: [['thud', 0.45, 1.7]], deep: [['crack', 0.6, 1.2], ['thud', 0.5, 1.2]], kill: [['crack', 0.9, 0.8], ['cheer', 0.4, 1.1]],
  net: [['whip', 0.6, 0.7]], meat: [['thud', 0.45, 1.9]], flee: [['yelp', 0.8, 1]], cheer: [['cheer', 1, 1]], groan: [['ooh', 0.7, 0.8]],
};
/** What each of them sounds like running at somebody, and being hurt. */
const VOICE: Readonly<Record<BeastKind, { charge: Says; hurt: Says }>> = {
  boar: { charge: [['growl', 0.8, 1.35], ['hoof', 0.7, 0.9]], hurt: [['squeal', 0.8, 1]] },
  wolves: { charge: [['growl', 0.7, 1.7]], hurt: [['yelp', 0.8, 1]] },
  bear: { charge: [['roar', 1, 1]], hurt: [['roar', 0.6, 1.3]] },
};

export function hearBeast(audio: KnightsAudio | undefined, c: BeastCue, f: BeastFilm, speed: number): void {
  if (!audio) return;
  // Sped up, only what matters.
  if (speed > 3 && !['bell', 'maul', 'floor', 'deep', 'kill', 'thud', 'cheer', 'groan'].includes(c.noise)) return;
  const { kind } = f.fight.beast, play = (all: Says): void => { for (const [sound, gain, pitch] of all) audio.playSfx(sound, { gain, pitch, ...(c.noise === 'cheer' ? { buzz: 'win' as const } : {}) }); };
  play(c.noise === 'charge' ? VOICE[kind].charge : SAYS[c.noise]);
  if (c.noise === 'gate' && kind === 'wolves') play([['howl', 0.8, 1]]);
  if (c.noise === 'deep' || c.noise === 'kill') play(VOICE[kind].hurt);
}
