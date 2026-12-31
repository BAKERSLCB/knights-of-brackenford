// src/knights/crier/words.ts — the sporting column. The second line is what the clerk actually saw.
import { counted } from '../../utils/count';
import { ordinal } from '../../utils/ordinal';

function quip(ours: string, won: boolean, fall: 'early' | 'late' | null): string {
  if (fall === 'early') return won ? `“Will ${ours} stay for the second pass next time?”` : '“I only came for one pass.”';
  if (fall) return won ? '“Do they always dismount that side?”' : '“I got to the ground first.”';
  return won ? `“${ours} had me worried. Until we started.”` : '“Best of three? Five? Nine?”';
}

const place = (n: number, tied: boolean): string => tied ? `joint ${ordinal(n)}` : ordinal(n);

export const SPORT = {
  forecast: (house: string, chalk: string, now: number, predicted: number) => ({
    title: 'Wat and Geoffrey’s prediction',
    text: `“${chalk}”`,
    source: `${house} are ${ordinal(now)} after one stage. ${now === predicted ? 'Both men claim the credit.' : now < predicted ? 'Wat wants a damp cloth.' : 'Geoffrey says to give it time.'}`,
  }),
  form: (house: string, from: number, wasTied: boolean, to: number, tied: boolean, wins: number, stages: number, official: number) => ({
    title: 'The Crier’s form book',
    text: `${house} climb from ${place(from, wasTied)} to ${place(to, tied)}.`,
    source: `${counted(wins, 'event win')} in the last ${stages} stages. Officially ${ordinal(official)}.`,
  }),
  team: (winner: string, next: string) => ({
    title: 'Team of the week',
    text: `${winner} and ${next}.`,
    source: 'The two joust finalists. We’ve put them on the same side for once.',
  }),
  barb: (rival: string, ours: string, won: boolean, fall: 'early' | 'late' | null) => ({
    title: 'Over the fence',
    text: quip(ours, won, fall),
    source: `${rival}, after ${won ? 'beating' : 'losing to'} ${ours} in the joust.`,
  }),
  rumour: (house: string, who: string, here: string, beaten: string) => ({
    title: 'Transfer rumour',
    text: `“Might ${house} buy ${who}?”`,
    source: `The pie queue wonders. ${who} of ${here} beat ${beaten} in the joust final.`,
  }),
};
