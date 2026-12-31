// src/knights/delve/screen/sounds.ts — which of the Knights sounds each moment under Barrow Hill makes. No new ones.
import type { KnightsAudio, KnightSound } from '../../sound';
import type { Foe } from '../types';
import type { DelveCue, DelveNoise } from './film';

type Says = readonly (readonly [sound: KnightSound, gain: number, pitch: number])[];
const SAYS: Readonly<Record<Exclude<DelveNoise, 'enter' | 'comes'>, Says>> = {
  alarm: [['clankMid', 0.75, 1.65], ['clankLow', 0.45, 1.3]],
  miss: [['miss', 0.6, 0.9]], shield: [['crack', 0.5, 1.1], ['clankLow', 0.7, 1]], bite: [['thud', 0.55, 1.4]], maul: [['crack', 0.7, 0.8], ['thud', 0.6, 0.9]], floor: [['unhorse', 0.9, 0.9], ['ooh', 0.5, 0.7]], thud: [['thud', 1, 0.75]],
  helm: [['helmet', 0.8, 1], ['roll', 0.6, 1]], drop: [['clankMid', 0.6, 0.9], ['settle', 0.4, 1]], swing: [['miss', 0.6, 1.2]], clang: [['clankMid', 0.9, 0.9], ['clankLow', 0.7, 1.2]], scrape: [['clankMid', 0.35, 1.6]], shoved: [['thud', 0.7, 1]], face: [['thud', 0.9, 0.9]], glance: [['clankMid', 0.5, 1.5]],
  crash: [['unhorse', 0.9, 0.8], ['roll', 0.8, 1.1], ['clankLow', 0.6, 0.7], ['ooh', 0.4, 0.9]], rush: [['crack', 1, 0.6], ['unhorse', 1, 0.7], ['ooh', 0.6, 0.8]], roar: [['horn', 0.4, 0.8]], cut: [['thud', 0.45, 1.7]], deep: [['crack', 0.6, 1.2], ['thud', 0.5, 1.2]], kill: [['crack', 0.9, 0.8], ['thud', 0.6, 0.8]],
  topple: [['unhorse', 1, 0.5], ['thud', 1, 0.45]], net: [['whip', 0.6, 0.7]], meat: [['thud', 0.45, 1.9]], bread: [['settle', 0.6, 1.4]], torch: [['smithy', 0.4, 1.4], ['whip', 0.3, 0.5]], swap: [['hoof', 0.5, 1.5]], flee: [['miss', 0.4, 0.7]], clap: [], loot: [['coins', 1, 1]], lift: [['settle', 0.6, 0.8]],
};
/** What each of them says when the door opens, when it comes, and when it's hurt. */
const VOICE: Readonly<Record<Foe, { enter: Says; comes: Says; hurt: Says }>> = {
  boar: { enter: [['growl', 0.8, 1.1]], comes: [['growl', 0.6, 1.35], ['hoof', 0.7, 0.9]], hurt: [['squeal', 0.8, 1]] },
  wolves: { enter: [['howl', 0.9, 1]], comes: [['growl', 0.6, 1.7]], hurt: [['yelp', 0.7, 1]] },
  bear: { enter: [['growl', 0.9, 0.6]], comes: [['roar', 0.9, 1]], hurt: [['roar', 0.5, 1.3]] },
  skeletons: { enter: [['settle', 0.9, 1.6], ['settle', 0.7, 2]], comes: [['settle', 0.6, 1.8]], hurt: [['settle', 0.9, 1.5]] },
  troll: { enter: [['moo', 0.7, 0.5]], comes: [['roar', 0.7, 0.6]], hurt: [['moo', 0.5, 0.7]] },
  dragon: { enter: [['growl', 0.6, 2]], comes: [['roar', 0.8, 1.9]], hurt: [['squeal', 0.6, 1.4]] },
  basilisk: { enter: [['hen', 0.9, 0.6]], comes: [['hen', 0.8, 0.8]], hurt: [['hen', 0.8, 1.2]] },
  ghost: { enter: [['howl', 0.5, 0.6]], comes: [['howl', 0.4, 1.4]], hurt: [['howl', 0.5, 1.8]] },
  goose: { enter: [['honk', 1, 1]], comes: [['honk', 0.9, 1.15]], hurt: [['honk', 1, 0.85]] },
};

export function hearDelve(audio: KnightsAudio | undefined, c: DelveCue, foe: Foe, speed: number): void {
  if (!audio) return;
  if (speed > 3 && !['maul', 'floor', 'deep', 'kill', 'crash', 'rush', 'topple', 'loot'].includes(c.noise)) return;
  const play = (all: Says): void => { for (const [sound, gain, pitch] of all) audio.playSfx(sound, { gain, pitch }); };
  play(c.noise === 'enter' || c.noise === 'comes' ? VOICE[foe][c.noise] : SAYS[c.noise]);
  if (c.noise === 'roar') play(VOICE[foe].comes);
  if (c.noise === 'deep' || c.noise === 'kill' || c.noise === 'clang' || (c.noise === 'flee' && foe !== 'ghost')) play(VOICE[foe].hurt);
}
/** Bone on bone, politely. Behind the Black Door there is only one of them, and they are doing their best. */
export function hearClap(audio: KnightsAudio | undefined, beat: number, alone: boolean): void {
  if (!audio || (alone && beat % 4)) return;
  audio.playSfx('settle', { gain: alone ? 0.35 : 0.3 + (beat % 3) * 0.06, pitch: 2.1 + (beat % 5) * 0.09 });
}
export function hearDoor(audio: KnightsAudio | undefined, black: boolean): void {
  audio?.playSfx('roll', { gain: 0.8, pitch: black ? 0.35 : 0.55 }); audio?.playSfx('clankLow', { gain: 0.7, pitch: black ? 0.45 : 0.7 });
}
