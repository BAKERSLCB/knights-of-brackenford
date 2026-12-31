// Gains are lengths on the field. Each call covers another stretch for everyone.
export const COURSE = {
  yards: 100, easy: 2, steady: 3, hard: 6, spent: 2,
  recovery: 1, cost: 1, push: 2, tricky: 18, shortOfBreath: 32, backToBack: 24,
  minimumChance: 12, last: 1, fastBonus: 1,
} as const;

export const MOUNTS = ['fast', 'steady', 'heavy'] as const;
export type Mount = typeof MOUNTS[number];
export const FORM = {
  fast:   { breath: 4, fence: 76, ford: 66, bend: 96, sprint: 96 },
  steady: { breath: 6, fence: 92, ford: 73, bend: 72, sprint: 91 },
  heavy:  { breath: 5, fence: 65, ford: 96, bend: 73, sprint: 90 },
} as const;
