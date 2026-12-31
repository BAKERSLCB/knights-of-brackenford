// Guard is the number of clean hits a knight can take. Wind pays for the big replies.
export const RING = {
  guard: 2, pip: 2, wind: 3, start: 2, recover: 2, brace: 1, charge: 2,
  cost: [0, 1, 2, 0], hit: { rush: 2, hook: 1, rest: 0 },
  plans: ['rush', 'hook', 'rest', 'rush', 'hook'],
  lastBell: 8,
} as const;
