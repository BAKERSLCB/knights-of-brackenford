// src/knights/stages/sumsWords.ts — how the steward says the title sums (sums.ts). One line at a time, and every word of it has to be true.
import type { CompetitionId } from '../tourney';

/** An event as you would say it: "win the castle". */
const THE: Readonly<Partial<Record<CompetitionId, string>>> = {
  lists: 'the joust', grand: 'the joust', melee: 'the melee', castle: 'the castle', popinjay: 'the popinjay', pies: 'the pie-off', dragons: 'the dragon dash', poetry: 'the poetry slam', hats: 'the hat shoot',
  chariots: 'the chariots', foot: 'the one against one', pairs: 'the pairs', beasts: 'the beast pen',
};
const NTH = ['', 'first', 'second', 'third'] as const;

export const SUMS_WORDS = {
  the: (id: CompetitionId): string => THE[id] ?? 'the next one', secret: 'the secret one',
  win: (what: string) => `win ${what}`, winAll: 'win all three', final: (what: string) => `reach the final of ${what}`, semi: (what: string) => `reach the semi-final of ${what}`,
  second: (what: string) => `finish second or better in ${what}`, third: (what: string) => `finish in the first three of ${what}`,
  season: 'the season is yours', top: 'you go top', stay: 'you stay top',
  safe: { season: 'The season is yours. Nobody can catch you, so please nobody touch anything.', top: 'You stay top, whatever happens at this one. Try to look worried.' },
  ahead: (them: string, what: string, knockout: boolean) => (knockout ? `go further than ${them} in ${what}` : `finish ahead of ${them} in ${what}`),
  keep: { final: (them: string) => `keep ${them} out of the final`, semi: (them: string) => `have ${them} out in the first round`, points: (them: string, n: number) => (n > 0 ? `hold ${them} to ${n === 1 ? '1 point' : `${n} points`}` : `see that ${them} gets nothing`) },
  hope: (them: string) => `hope that ${them} fall over something`, others: (n: number) => `${['', '', '', 'three', 'four', 'five', 'six', 'seven'][n] ?? n} others`,
  odder: 'I have seen odder.', draws: 'Cheer for whoever draws them.',
  later: (behind: number, left: number) => `You can’t go top at this one. You are ${behind} behind, with ${left} still to win.`,
  out: { champion: (them: string) => `Nobody can catch ${them} now.`, plain: 'You can’t win the season now.', cheer: (them: string) => `You can’t win the season, but ${them} can. Cheer for them.` },
  place: {
    yours: (nth: number, crowns: number) => `${cap(NTH[nth]!)} is yours whatever happens, and pays ${crowns} crowns.`, hold: (nth: number, crowns: number) => `Hold on to ${NTH[nth]!}: it pays ${crowns} crowns.`,
    take: (nth: number, crowns: number, them: string) => `${cap(NTH[nth]!)} pays ${crowns} crowns, and ${them} is sitting in it.`,
  },
  plume: (name: string) => `${name} can still win the gold plume.`, pass: (them: string) => `You can still finish above ${them}.`, stay_: (them: string) => `Finish above ${them}, at least.`, lunch: 'There is still lunch.',
  struck: 'can’t win the season',
  moved: (by: number) => `${by > 0 ? 'up' : 'down'} ${Math.abs(by)} since the last stage`,
} as const;
/** A sentence starts with a capital, whatever it starts with. */
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
