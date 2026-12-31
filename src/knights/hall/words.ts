/** Keep the actual event or quest title from the year the knight took part. */
export const HALL_WORDS = {
  won: (name: string) => `Won ${name}`,
  completed: (title: string) => `Completed “${title}”`,
  away: { retired: 'Retired', sold: 'Sold', left: 'Left the house', lost: 'In memory' },
} as const;
