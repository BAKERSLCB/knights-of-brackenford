import { ordinal } from '../../../../utils/ordinal';
import type { Card } from '../trial';
import { lead, place, tactics, type Race } from './rules';
import { COURSE as C, FORM, MOUNTS, type Mount } from './tuning';

export const horses = { fast: 'Mist', steady: 'Pudding', heavy: 'Bramble' };
export const names = ['You', 'Torra', 'Bram'];
const strengths = { fast: 'Fast on flats', steady: 'Clears rails', heavy: 'Loves mud' };
const going = {
  fence: ['Low fence', 'High fence'], ford: ['Shallow ford', 'Deep mud'],
  bend: ['Open bend', 'Slippery bend'], sprint: ['Home straight'],
};
const safe = { fence: 'Jump', ford: 'Wade', bend: 'Take the bend', sprint: 'Hold pace' };
const bold = { fence: 'Fly it', ford: 'Leap', bend: 'Cut inside', sprint: 'Sprint' };
const slip = {
  fence: 'clips the rail', ford: 'finds a bog', bend: 'skids wide', sprint: 'runs out of puff',
};
const lengths = (n: number): string => n === 1 ? '1 length' : n + ' lengths';
const breath = (m: Mount, n: number): string => `${horses[m]} · ${n}/${FORM[m].breath} breath`;

function gap(s: Race): string {
  const [you, torra, bram] = s.riders;
  const distance = you.lengths - Math.max(torra.lengths, bram.lengths);
  if (!distance) return 'Neck and neck';
  return ordinal(place(s)) + ' · ' + Math.abs(distance) + (distance > 0 ? 'L clear' : 'L back');
}

function news(s: Race): string {
  const [you, torra, bram] = s.riders;
  if (!s.leg) return (you.lengths === 2 ? 'First away!' : you.lengths ? 'Off in the middle.' : 'Last out of the gate.') + ' Keep 2 breath for the sprint.';
  const horse = horses[you.mount];
  if (you.stumbled) return horse + ' ' + slip[s.course[s.leg - 1].kind] + '! No gain.';
  const moved = s.riders.slice(1).findIndex(r => r.lengths < you.lengths && r.lengths - r.gained > you.lengths - you.gained);
  const extra = moved >= 0 ? ' You pass ' + names[moved + 1] + '!' :
    torra.stumbled ? ' Torra stumbles!' : bram.stumbled ? ' Bram stumbles!' : '';
  return horse + ' gains ' + lengths(you.gained) + '.' + extra;
}

export function card(s: Race): Card {
  const [you] = s.riders, left = (s.course.length - s.leg) * C.yards;
  if (!you) {
    const double = s.course.filter(l => l.kind === 'ford').length === 2;
    return {
      status: ['Pip · ' + left + ' yd', 'Torra & Bram'],
      prompt: (double ? 'Two fords, a fence' : 'Two fences, a ford') + ' and a bend. Choose Pip’s horse.',
      calls: MOUNTS.map(m => ({ label: horses[m], hint: strengths[m] + ' · ' + FORM[m].breath + ' breath' })),
    };
  }
  const status: Card['status'] = [breath(you.mount, you.breath), gap(s)];
  const leg = s.course[s.leg], beat = news(s);
  if (!leg) {
    const winners = s.riders.map((r, i) => r.lengths === lead(s) ? names[i] : '').filter(Boolean);
    const won = place(s) === 1;
    const title = winners.length > 1 ? won ? 'You share first!' : 'Torra and Bram tie!' :
      won ? horses[you.mount] + ' wins!' : winners[0] + ' wins!';
    const order = [0, 1, 2].sort((a, b) => s.riders[b].lengths - s.riders[a].lengths);
    const detail = (you.stumbled ? 'Out of puff! ' : '') + order.map(i => names[i] + ' ' + s.riders[i].lengths).join(' · ') + ' lengths';
    return { status, beat, prompt: '', calls: [], result: { won, title, detail } };
  }
  const advice = you.pace === 2 ? 'Riskier to push twice in a row.' :
    leg.kind === 'sprint' ? s.riders[2].breath >= C.push ? 'Bram goes for 7 lengths!' : 'Bram is too tired to sprint.' :
    s.course[s.leg + 1].kind === 'sprint' ? 'Save 2 breath for the sprint.' :
    !s.leg ? 'A stumble gains nothing.' :
    leg.kind === 'ford' ? 'Bram’s horse loves mud.' : 'Torra wants the lead early.';
  return {
    status, beat, prompt: left + ' yd · ' + going[leg.kind][Number(leg.tricky)] + '. ' + advice,
    calls: tactics(you, leg).map(({ pace, gain, cost, chance }) => ({
      label: pace === 0 ? 'Ease up' : pace === 1 ? safe[leg.kind] : bold[leg.kind] + ' · ' + chance + '%',
      hint: lengths(gain) + (cost === 0 ? '' : ' · ' + (cost < 0 ? '+' : '−') + Math.abs(cost) + ' breath'),
    })),
  };
}
