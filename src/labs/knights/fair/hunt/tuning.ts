// Strides bought on the chase and the reach of each attempt at the ribbon.
export const HUNT = {
  legs: 3, track: 2, prepare: 1, block: 1, slow: 2, cut: 4, chance: [25, 50, 75],
  pace: [1, 2, 2, 3, 3, 3], rivalReach: [1, 2, 2, 3], ribbon: 9, desperate: 1, outOf: 4,
  reach: { bolt: [4, 0, 2], charge: [0, 2, 5], swerve: [1, 4, 2] },
} as const;
