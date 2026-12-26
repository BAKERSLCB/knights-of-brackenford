// STUD_SURVEY=4000 npx vite-node tests/knights/studBots.ts
// Matched seeds. An eight-rider Quarter-Day with everybody equal, the only change a school card on one horse.
// Run the actual tournament twice per comparison (including the tent), not a calculation from an edge percentage.
import { kitOf, EMPTY } from '../../src/knights/armoury';
import { STUD, TRACKS, type RideCard } from '../../src/knights/stud';
import { rideOut, settle, type Competition, type Entrant } from '../../src/knights/tourney';
import { flat, open } from './tourneyBots';

/** One controlled field for both the automatic and coached comparisons. */
export function evenQuarterDay(): Competition {
  const entry = open('quarterday',1,[flat('test',50)]);
  const entrants: Entrant[] = entry.entrants.map(e => ({ ...flat(e.id,50), house:e.house, kit:{ ...kitOf(EMPTY),horse:{ id:'horse-' + e.id, kind:'steady' } } }));
  return { ...entry, entrants };
}

export function schoolSurvey(n: number) {
  const rows = TRACKS.flatMap(track => [20,STUD.touch.max].map(edge => ({ track,edge,first:0,final:0,changed:0,better:0,worse:0 })));
  const entry = evenQuarterDay();
  const play = (c: Competition, card?: RideCard) => {
    const field = card ? { ...c,entrants:c.entrants.map(e => e.id === 'test' ? { ...e, trained:[card] } : e) } : c;
    const after = rideOut(field);
    return settle(after).finishes.find(f => f.knightId === 'test')!.place;
  };
  let baseFirst = 0, baseFinal = 0;
  for(let i = 0;i < n;i++) {
    const c = { ...entry,offer:{ ...entry.offer, seed: i + 1 } }, plain = play(c);
    baseFirst += Number(plain===1);
    baseFinal += Number(plain<=2);
    for(const row of rows) {
      const place = play(c,{ name:'Folly', horse:'horse-test', track:row.track, edge:row.edge });
      row.first += Number(place===1);
      row.final += Number(place<=2);
      row.better += Number(place<plain);
      row.worse += Number(place>plain);
      row.changed += Number(plain!==place);
    }
  }
  return { pairedDraws:n,baseFirst,baseFinal,rows };
}
const n = Number(process.env['STUD_SURVEY'] ?? 0);
if(n > 0) console.log(JSON.stringify(schoolSurvey(n),null,2));
