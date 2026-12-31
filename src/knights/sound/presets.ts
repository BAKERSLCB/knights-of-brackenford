// src/knights/sound/presets.ts — every Knights sound as a table of tones and noise. No audio files.
//
// A phone's speaker plays almost nothing below about 300 Hz, so no sound may rely on its low thump:
// each has a middle or a top that carries it on its own.
//
// `buzz` is how hard it is felt in the hand, wherever it is played: light, medium or heavy. Most have none, so that a hit
// means something. A scrape has none on purpose.
import type { SfxNoise, SfxPreset, SfxTone } from '../../fx/mixer';

/** Struck metal: partials that don't line up into a note, the high ones dying first. */
function metal(partials: readonly number[], gain: number, ring: number, start = 0): SfxTone[] {
  return partials.map((freq, i) => ({ type: 'sine', freq, start, duration: ring / (1 + i * 0.45), gain: gain / (1 + i * 0.4), attack: 0.001 }));
}
const knock = (freq: number, Q: number, start: number, duration: number, gain: number): SfxNoise =>
  ({ filter: 'bandpass', freqStart: freq, Q, start, duration, gain, attack: 0.001 });
/** Bits of lance coming down. */
const splinters = (from: number, gain: number): SfxNoise[] =>
  [0, 0.05, 0.12, 0.2, 0.33].map((at, i) => knock([3100, 2300, 3700, 2700, 3300][i]!, 5, from + at, 0.035, gain * (1 - i * 0.16)));
/** A few people making the same noise, none of them in tune. */
const voices = (from: readonly number[], bend: number, duration: number, gain: number, attack: number): SfxTone[] =>
  from.map((freq, i) => ({ type: 'triangle', freq, freqEnd: freq * bend, start: i * 0.03, duration: duration - i * 0.05, gain, attack }));

export const KNIGHT_SOUNDS = {
  hoof: {
    tones: [
      { type: 'sine', freq: 110, freqEnd: 55, start: 0, duration: 0.09, gain: 0.4, attack: 0.002 },
      { type: 'triangle', freq: 420, freqEnd: 190, start: 0, duration: 0.045, gain: 0.22, attack: 0.001 },
    ],
    noises: [knock(850, 0.9, 0, 0.05, 0.4)],
  },
  // The lances, worst to best: a miss, a scrape, a lance gone, a shield gone, a knight gone.
  miss: {
    tones: [],
    noises: [{ filter: 'bandpass', freqStart: 600, freqEnd: 2600, Q: 1.2, start: 0, duration: 0.32, gain: 0.45, attack: 0.1 }],
  },
  glance: {
    tones: metal([1870, 2790, 4120], 0.13, 0.35),
    noises: [{ filter: 'bandpass', freqStart: 3600, freqEnd: 1700, Q: 3, start: 0, duration: 0.24, gain: 0.6, attack: 0.004 }],
  },
  shatter: {
    buzz: 'light',
    tones: [{ type: 'triangle', freq: 330, freqEnd: 120, start: 0, duration: 0.13, gain: 0.5, attack: 0.001 }],
    noises: [knock(2100, 0.6, 0, 0.09, 1), ...splinters(0.07, 0.5)],
  },
  crack: {
    buzz: 'medium',
    tones: [{ type: 'triangle', freq: 260, freqEnd: 90, start: 0, duration: 0.2, gain: 0.65, attack: 0.001 }],
    noises: [knock(1500, 0.6, 0, 0.12, 1), knock(1050, 0.8, 0.07, 0.14, 0.8), ...splinters(0.13, 0.5)],
  },
  unhorse: {
    buzz: 'medium',
    tones: [
      { type: 'sine', freq: 95, freqEnd: 42, start: 0, duration: 0.35, gain: 0.7, attack: 0.001 },
      { type: 'triangle', freq: 290, freqEnd: 80, start: 0, duration: 0.24, gain: 0.7, attack: 0.001 },
      ...metal([437, 1130, 1960, 2870], 0.22, 0.7),
    ],
    noises: [knock(1700, 0.5, 0, 0.13, 1), knock(900, 0.7, 0.05, 0.18, 0.9), ...splinters(0.12, 0.5)],
  },
  // The fall: a body in armour, then the armour, then the one bit that won't stop.
  thud: {
    buzz: 'heavy',
    tones: [
      { type: 'sine', freq: 90, freqEnd: 40, start: 0, duration: 0.26, gain: 0.6, attack: 0.002 },
      { type: 'triangle', freq: 240, freqEnd: 90, start: 0, duration: 0.12, gain: 0.45, attack: 0.001 },
      ...metal([610, 1410], 0.14, 0.25),
    ],
    noises: [knock(620, 0.7, 0, 0.16, 0.8)],
  },
  // A big rubber stamp, a table, and everything on the table.
  stamp: {
    tones: [
      { type: 'sine', freq: 130, freqEnd: 55, start: 0, duration: 0.22, gain: 0.55, attack: 0.002 },
      { type: 'triangle', freq: 310, freqEnd: 150, start: 0, duration: 0.09, gain: 0.45, attack: 0.001 },
      ...metal([1720, 2950], 0.16, 0.08),
    ],
    noises: [knock(900, 0.8, 0, 0.09, 0.75), knock(2600, 1.4, 0.05, 0.05, 0.18)],
  },
  // Gerald’s little brass bell. The second, quieter strike is the clapper swinging back.
  bell: { tones: [...metal([784, 1573, 2091, 3180], 0.15, 0.86), ...metal([785, 1571, 2096], 0.07, 0.57, 0.14)], noises: [knock(1600, 2, 0, 0.02, 0.1)] },
  clankLow: { tones: metal([530, 1290, 2210], 0.2, 0.26), noises: [knock(1500, 1, 0, 0.03, 0.4)] },
  clankMid: { tones: metal([880, 1970, 3240], 0.17, 0.2), noises: [knock(2400, 1, 0, 0.025, 0.4)] },
  clankHigh: { tones: metal([1420, 3110, 4700], 0.14, 0.16), noises: [knock(3600, 1, 0, 0.02, 0.35)] },
  // Hollow, so it stands out from the rest of the armour.
  helmet: { tones: metal([690, 1010, 1730, 2540], 0.28, 0.34), noises: [knock(1900, 1.2, 0, 0.03, 0.5)] },
  roll: { tones: metal([1180, 2660], 0.15, 0.07), noises: [knock(2900, 2, 0, 0.015, 0.25)] },
  settle: { tones: metal([1340, 2930, 4380], 0.16, 0.6), noises: [] },
  // The crowd's one-shots. The murmur under them is the engine's.
  ooh: {
    tones: voices([330, 275, 415, 370], 0.76, 0.75, 0.07, 0.12),
    noises: [{ filter: 'bandpass', freqStart: 750, freqEnd: 480, Q: 1.4, start: 0, duration: 0.7, gain: 0.25, attack: 0.12 }],
  },
  cheer: {
    tones: voices([310, 365, 262, 440, 405], 1.35, 1.1, 0.06, 0.16),
    noises: [{ filter: 'bandpass', freqStart: 700, freqEnd: 1700, Q: 0.9, start: 0, duration: 1.4, gain: 0.4, attack: 0.22 }],
  },
  chant: {
    tones: voices([283, 335, 421, 378], 1.07, .32, .08, .036),
    noises: [{ filter: 'bandpass', freqStart: 950, freqEnd: 1350, Q: 1.4, start: 0, duration: .29, gain: .14, attack: .048 }],
  },
  yip: {
    tones: [430, 875, 1290].map((freq, i): SfxTone => ({
      type: 'triangle', freq, freqEnd: freq * .58, start: i * .006, duration: .14, gain: .12 / (i + 1), attack: .018,
    })),
    noises: [knock(950, 1.8, 0, .12, .18)],
  },
  quack: {
    tones: [0.065, 0.075, 0.1, 0.05, 0.033].map((gain, i): SfxTone => ({
      type: 'triangle', freq: 326 * (i + 1), freqEnd: 180 * (i + 1), start: 0, duration: 0.244, gain, attack: 0.036,
    })),
    noises: [{ filter: 'bandpass', freqStart: 1280, freqEnd: 650, Q: 2, start: 0, duration: 0.26, gain: 0.17, attack: 0.032 }],
  },
  // The chariots.
  horn: {
    tones: [[294, 0, 0.22], [294, 0.26, 0.12], [440, 0.42, 0.7]].flatMap(([freq, start, duration]): SfxTone[] => [
      { type: 'sawtooth', freq: freq!, start: start!, duration: duration!, gain: 0.13, attack: 0.02 }, { type: 'triangle', freq: freq! * 2, start: start!, duration: duration!, gain: 0.1, attack: 0.02 }]),
    noises: [],
  },
  whip: { tones: [], noises: [{ filter: 'bandpass', freqStart: 900, freqEnd: 4200, Q: 1.5, start: 0, duration: 0.09, gain: 0.25, attack: 0.05 }, knock(3800, 0.8, 0.09, 0.04, 0.7)] },
  // She is not upset. She would just like it noted.
  moo: {
    tones: [
      { type: 'sawtooth', freq: 165, freqEnd: 196, start: 0, duration: 0.35, gain: 0.13, attack: 0.08 }, { type: 'sawtooth', freq: 196, freqEnd: 131, start: 0.32, duration: 0.85, gain: 0.15, attack: 0.05 },
      { type: 'triangle', freq: 392, freqEnd: 262, start: 0.3, duration: 0.8, gain: 0.16, attack: 0.08 },
    ],
    noises: [{ filter: 'bandpass', freqStart: 520, freqEnd: 380, Q: 2, start: 0.05, duration: 1, gain: 0.12, attack: 0.1 }],
  },
  honk: { tones: [{ type: 'square', freq: 520, freqEnd: 410, start: 0, duration: 0.13, gain: 0.12, attack: 0.008 }, { type: 'square', freq: 540, freqEnd: 400, start: 0.2, duration: 0.18, gain: 0.13, attack: 0.008 }], noises: [knock(1200, 1.4, 0, 0.1, 0.15)] },
  // The beasts.
  growl: {
    tones: [[92, 0], [97, 0.02], [184, 0.01]].map(([freq, start]): SfxTone => ({ type: 'sawtooth', freq: freq!, freqEnd: freq! * 0.8, start: start!, duration: 0.6, gain: 0.13, attack: 0.1 })),
    noises: [0, 0.09, 0.18, 0.27, 0.36].map((at): SfxNoise => ({ filter: 'bandpass', freqStart: 640, freqEnd: 420, Q: 2.2, start: at, duration: 0.1, gain: 0.4, attack: 0.02 })),
  },
  roar: {
    tones: [[150, 118], [158, 96], [304, 210]].map(([freq, freqEnd]): SfxTone => ({ type: 'sawtooth', freq: freq!, freqEnd: freqEnd!, start: 0, duration: 1, gain: 0.17, attack: 0.09 })),
    noises: [{ filter: 'bandpass', freqStart: 900, freqEnd: 480, Q: 0.9, start: 0, duration: 1.05, gain: 0.75, attack: 0.1 }],
  },
  howl: {
    tones: [{ type: 'triangle', freq: 330, freqEnd: 560, start: 0, duration: 0.4, gain: 0.14, attack: 0.1 }, { type: 'triangle', freq: 560, freqEnd: 420, start: 0.36, duration: 0.95, gain: 0.16, attack: 0.05 }, { type: 'triangle', freq: 415, freqEnd: 640, start: 0.5, duration: 0.8, gain: 0.08, attack: 0.2 }],
    noises: [],
  },
  yelp: { tones: [{ type: 'triangle', freq: 1150, freqEnd: 620, start: 0, duration: 0.13, gain: 0.26, attack: 0.004 }, { type: 'triangle', freq: 900, freqEnd: 540, start: 0.16, duration: 0.12, gain: 0.16, attack: 0.006 }], noises: [] },
  squeal: { tones: [{ type: 'sawtooth', freq: 880, freqEnd: 1320, start: 0, duration: 0.16, gain: 0.1, attack: 0.01 }, { type: 'sawtooth', freq: 1320, freqEnd: 640, start: 0.14, duration: 0.4, gain: 0.11, attack: 0.01 }], noises: [{ filter: 'bandpass', freqStart: 2100, freqEnd: 1200, Q: 2, start: 0, duration: 0.45, gain: 0.2, attack: 0.02 }] },
  // The melee, the castle, the parrot and the pies.
  drum: { tones: [{ type: 'sine', freq: 130, freqEnd: 70, start: 0, duration: 0.42, gain: 0.6, attack: 0.002 }, { type: 'triangle', freq: 340, freqEnd: 210, start: 0, duration: 0.2, gain: 0.4, attack: 0.001 }], noises: [knock(560, 0.8, 0, 0.12, 0.7)] },
  ram: {
    tones: [{ type: 'sine', freq: 84, freqEnd: 38, start: 0, duration: 0.42, gain: 0.7, attack: 0.002 }, { type: 'triangle', freq: 330, freqEnd: 95, start: 0, duration: 0.24, gain: 0.6, attack: 0.001 }],
    noises: [knock(700, 0.6, 0, 0.2, 1), knock(1450, 1.2, 0.03, 0.08, 0.6), ...splinters(0.1, 0.3)],
  },
  bowstring: { tones: [{ type: 'triangle', freq: 540, freqEnd: 400, start: 0, duration: 0.2, gain: 0.3, attack: 0.001 }, { type: 'triangle', freq: 1090, freqEnd: 800, start: 0, duration: 0.1, gain: 0.14, attack: 0.001 }], noises: [knock(2600, 1, 0, 0.03, 0.4)] },
  splat: {
    tones: [{ type: 'triangle', freq: 360, freqEnd: 120, start: 0, duration: 0.1, gain: 0.3, attack: 0.002 }],
    noises: [{ filter: 'bandpass', freqStart: 1500, freqEnd: 420, Q: 0.7, start: 0, duration: 0.2, gain: 1, attack: 0.003 }, knock(980, 4, 0.2, 0.05, 0.4), knock(720, 4, 0.31, 0.06, 0.3)],
  },
  munch: { tones: [], noises: [0, 0.13, 0.25].flatMap((at, i): SfxNoise[] => [knock([2500, 2100, 2700][i]!, 1.6, at, 0.05, 0.5), knock(1050, 1.4, at + 0.02, 0.06, 0.35)]) },
  // From the bottom of the pie.
  burp: {
    tones: [[104, 78, 0.16], [208, 150, 0.14], [330, 236, 0.1]].map(([freq, freqEnd, gain]): SfxTone => ({ type: 'sawtooth', freq: freq!, freqEnd: freqEnd!, start: 0, duration: 0.55, gain: gain!, attack: 0.05 })),
    noises: [0, 0.07, 0.14, 0.22, 0.31, 0.41].map((at): SfxNoise => ({ filter: 'bandpass', freqStart: 760, freqEnd: 470, Q: 2.4, start: at, duration: 0.08, gain: 0.35, attack: 0.012 })),
  },
  // It is a hollow sort of vegetable.
  turnip: { tones: [{ type: 'sine', freq: 520, freqEnd: 310, start: 0, duration: 0.11, gain: 0.5, attack: 0.001 }, { type: 'triangle', freq: 250, freqEnd: 130, start: 0.24, duration: 0.09, gain: 0.3, attack: 0.001 }], noises: [knock(1250, 1.6, 0, 0.05, 0.7), knock(640, 1, 0.24, 0.07, 0.4)] },
  // One person, on their own, who has misjudged the mood.
  whoop: {
    tones: [[430, 820, 0, 0.32, 0.2], [820, 560, 0.3, 0.42, 0.18], [860, 1640, 0, 0.32, 0.06], [1640, 1120, 0.3, 0.4, 0.05]].map(([freq, freqEnd, start, duration, gain]): SfxTone => ({ type: 'triangle', freq: freq!, freqEnd: freqEnd!, start: start!, duration: duration!, gain: gain!, attack: 0.05 })),
    noises: [0.95, 1.2, 1.45].map((at) => knock(1500, 0.9, at, 0.05, 0.55)),
  },
  // The village.
  smithy: {
    tones: [...metal([2140, 3370, 5230], 0.2, 0.55), ...metal([2140, 3370], 0.07, 0.3, 0.19)],
    noises: [knock(3200, 1, 0, 0.02, 0.4)],
  },
  hen: {
    tones: [
      { type: 'square', freq: 620, freqEnd: 470, start: 0, duration: 0.06, gain: 0.12, attack: 0.006 },
      { type: 'square', freq: 640, freqEnd: 480, start: 0.15, duration: 0.06, gain: 0.12, attack: 0.006 },
      { type: 'square', freq: 660, freqEnd: 960, start: 0.32, duration: 0.2, gain: 0.13, attack: 0.02 },
    ],
    noises: [],
  },
  coins: {
    tones: [...metal([2310, 4890], 0.14, 0.12), ...metal([2890, 6100], 0.12, 0.12, 0.06), ...metal([2590, 5400], 0.14, 0.3, 0.13)],
    noises: [],
  },
} satisfies Record<string, SfxPreset>;

export type KnightSound = keyof typeof KNIGHT_SOUNDS;
