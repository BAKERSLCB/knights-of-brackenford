// A few words the people at the rail can agree on. No names from the other side.
export const SONGS = {
  trophy: (name: string, prize: string, again: boolean) => `${name}! ${prize} is ${again ? 'back' : 'ours'}!`,
  grand: (name: string) => `${name}! Grand once, grand always!`,
  plume: (name: string) => `${name}! Gold on your head!`,
  goose: (name: string) => `${name}! The goose remembers!`,
  boots: (name: string) => `${name}! Squeaky Boots!`,
  cup: (name: string) => `${name}! Another cup!`,
  wins: (name: string, n: number) => `${name}! ${n === 1 ? 'One win' : n + ' wins'}! One more!`,
  soup: (name: string) => `${name}! Soup for all!`,
  upset: (name: string) => `${name} beat the Gold Plume!`,
  return: (name: string, weeks: number) => `${name}! ${weeks} weeks out. One win!`,
  comeback: (name: string) => `${name}! From behind to first!`,
  gooseWon: (name: string) => `${name}! Honk! Honk! Honk!`,
  off: (name: string) => `${name}! One empty saddle!`,
  win: (name: string) => `${name}! A win! A pie!`,
} as const;
