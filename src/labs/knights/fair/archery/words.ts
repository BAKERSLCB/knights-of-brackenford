import type { Card } from '../trial';
import { chance, gap, score, type Archer, type Run } from './rules';
import { SHOOT } from './tuning';

const moves = ['Hold steady', 'Canter', 'Gallop'];
const rival = ['slows down', 'canters', 'gallops'];
const targets = { roundel: 'Open target', bell: 'Swinging bell', shutter: 'Shutters opening', wheel: 'Closing wheel' };
const total = (r: Archer) => r.pace + ' + ' + r.hits + '×' + SHOOT.hit + ' = ' + score(r);
const margin = (n: number) => Math.abs(n) + (Math.abs(n) === 1 ? ' length' : ' lengths');
const ahead = (n: number) => !n ? 'Neck and neck!' : (n > 0 ? 'You lead by ' : 'Iri leads by ') + margin(n) + '.';

export function card(s: Run): Card {
  const { shot, course, you, iri } = s;
  const diff = gap(s), mark = course[shot];
  const status: Card['status'] = [
    (shot ? you.hit ? 'You hit' : 'You miss' : 'You') + ' · ' + margin(score(you)),
    (shot ? iri.hit ? 'Iri hits' : 'Iri misses' : 'Iri') + ' · ' + margin(score(iri)),
  ];
  if (!mark) {
    const won = diff > 0;
    const title = diff === 0 ? 'Dead heat!' : (won ? 'You win by ' : 'Iri wins by ') + margin(diff) + '!';
    return { status, prompt: '', calls: [], result: { title, detail: 'You ' + total(you) + '   ·   Iri ' + total(iri), won } };
  }
  return {
    status,
    beat: !shot ? 'Most lengths win. Add ' + SHOOT.hit + ' per hit to your pace.' :
      ahead(diff) + ' Each hit adds ' + SHOOT.hit + ' lengths.',
    prompt: (shot + 1) + '/' + course.length + ' · ' + targets[mark.target] + (mark.gust ? ' in a gust.' : '.') + ' Iri ' + rival[mark.rival] + '.',
    calls: SHOOT.pace.map(n => ({ label: moves[n], hint: '+' + n + ' pace · ' + chance(mark, n) + '% hit' })),
  };
}

export const lane = (you: boolean, n: number) => (you ? 'You  ' : 'Iri  ') + n;
export const impact = (hit: boolean) => hit ? 'HIT +' + SHOOT.hit : 'MISS';
