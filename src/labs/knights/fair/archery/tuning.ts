export const TARGETS = ['roundel', 'bell', 'shutter', 'wheel'] as const;
export type Target = typeof TARGETS[number];
// Slow draw, canter, gallop. The wheel closes by the time a slow shot arrives.
export const HIT_CHANCE = {
  roundel: [100, 95, 80],
  bell:    [100, 92, 34],
  shutter: [100, 46, 15],
  wheel:   [42, 86, 74],
} as const;
export const SHOOT = { hit: 4, pace: [0, 1, 2], gust: [0, 8, 16], floor: 8 } as const;
