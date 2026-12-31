// src/knights/stages/boastWords.ts — Geoffrey keeps the chalk. Wat has very strong views on hats.
import { counted } from '../../utils/count';
import { ordinal } from '../../utils/ordinal';
import type { BoastResult, Pledge } from './boast';

const estimates = [
  'First. The cup’s yours. Mind the dent.',
  'Second. Just short of a speech.',
  'Third. Keep the good tablecloth out.',
  'Fourth. Just in front of the cutlery.',
  'Fifth. A strong year for the other four.',
  'Sixth. Nice hats. No spine.',
  'Seventh. The eighth lot have a bad wheel.',
  'Eighth. Nobody’s catching you from behind.',
];
const vow = (p: Pledge): string => p.kind === 'rival' ? `Finish above ${p.name}` : p.place === 1 ? 'Win the season' : `Finish ${ordinal(p.place)} or better`;
const rewarded = (n: number): string => `+${n} renown`;
const proof = ({ place, points, rival, pledge }: BoastResult): string => {
  const ours = `You came ${ordinal(place)} with ${counted(points, 'point')}`;
  if (pledge.kind !== 'rival' || !rival) return `${ours}. You swore to ${vow(pledge).toLowerCase()}.`;
  const name = pledge.name === rival.name ? rival.name : `${pledge.name}, now ${rival.name}`;
  return `You swore to beat ${name}. ${ours}. They came ${ordinal(rival.place)} with ${rival.points}.`;
};

export const BOAST_WORDS = {
  title: 'The Boast',
  men: 'Wat & Geoffrey',
  first: (place: number) => `Wat says ${ordinal(place)}. Make a boast?`,
  forecast: (place: number) => estimates[place - 1]!,
  how: 'Last year’s table and the best four riders at each house. Geoffrey did the sums.',
  stakes: 'Keep it and Wat eats his hat. Miss and you eat yours.',
  quiet: 'Say nothing',
  silence: 'Geoffrey has written down exactly what you said.',
  past: 'Nobody made a boast this spring.',
  oath: 'Swear it',
  choose: 'Pick a boast',
  pick: { safe: 'Safe', bold: 'Bold', rival: 'A rival' },
  change: 'Change rival',
  done: 'To the village',
  vow, rewarded, proof,
  week: 'This week only',
  theWall: 'Chalked in the square',
  read: (name: string) => `“${name}”`,
  scratched: (p: Pledge) => `${vow(p)} · ${rewarded(p.renown)}`,
  table: (year: number) => `Your boast · Season ${year}`,
  calendar: 'Calendar',
  season: (year: number) => `Season ${year}`,
  now: (place: number, points: number) => `You’re ${ordinal(place)} with ${counted(points, 'point')}.`,
  tie: 'Tied on points? Count events won. If that ties too, the clerk puts you first.',
  before: 'Geoffrey’s waiting for the first points.',
  tableHead: 'The final table',
  earns: 'Kept your boast',
  hat: (r: BoastResult) => r.kept ? `Wat eats his hat · ${rewarded(r.pledge.renown)}` : 'You eat your hat. Bon appétit.',
  changed: (then: string, now: string) => `${then} is now ${now}. Same colours, same promise.`,
  wrote: (p: Pledge, changed: boolean) => changed && p.kind === 'rival' ? `“Above ${p.name}, you said. We have their colours now. Still feeling brave?”`
    : `“${vow(p)}, you said. Geoffrey’s got it in writing.”`,
};
