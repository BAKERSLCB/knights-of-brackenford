// COACH_SURVEY=12000 npx vite-node tests/knights/coachBots.ts
// Keep the eight riders, kit, opponents, seeds and squire identical. Change only one lesson and the calls.
import { SCHOOL, STUD, TRACKS, type Track } from '../../src/knights/stud';
import { currentJoust, isOver, makeCall, rideOut, settle, skipToMine, type Competition } from '../../src/knights/tourney';
import { counterTo, tellOf } from '../../src/match/joust';
import { evenQuarterDay } from './studBots';

type Mode = 'auto' | 'read' | 'repeat';
function trial(mode: Mode, track?: Track, edge = 0) {
  return { mode, track, edge, cups: 0, finals: 0, calls: 0, starred: 0 };
}

function place(entry: Competition, row: ReturnType<typeof trial>): number {
  const { mode, track, edge } = row;
  const entrants = !edge || !track ? entry.entrants : entry.entrants.map(r => r.id === 'test'
    ? { ...r, trained: [{ name: 'Folly', horse: r.kit!.horse!.id!, track, edge }] } : r);
  let c: Competition = { ...entry, entrants };
  if (mode === 'auto') c = rideOut(c);
  else {
    c = skipToMine(c);
    while (!isOver(c)) {
      const bout = currentJoust(c)!;
      if (bout.riders.left.id !== 'test') throw Error('The comparison rider has changed');
      // The tell can be a bluff. The coach never sees the opposing call before choosing.
      const call = mode === 'repeat' ? SCHOOL[track!].call : counterTo(tellOf(bout, 'right')!.suggests);
      if (track && call === SCHOOL[track].call) row.starred++;
      row.calls++;
      c = skipToMine(makeCall(c, call).competition);
    }
  }
  return settle(c).finishes.find(f => f.knightId === 'test')!.place;
}

export function coachingSurvey(n: number) {
  const field = evenQuarterDay(), max = STUD.touch.max;
  const rows = [trial('auto'), trial('read'), ...TRACKS.flatMap(t => [
    trial('auto', t, max), trial('read', t, 20), trial('read', t, max), trial('repeat', t), trial('repeat', t, max),
  ])];
  for (let seed = 1; seed <= n; seed++) {
    const entry = { ...field, offer: { ...field.offer, seed } };
    for (const row of rows) {
      const result = place(entry, row);
      row.cups += Number(result === 1);
      row.finals += Number(result <= 2);
    }
  }
  return { seeds: n, rows };
}
const n = Number(process.env['COACH_SURVEY'] ?? 0);
if (n > 0) console.log(JSON.stringify(coachingSurvey(n), null, 2));
