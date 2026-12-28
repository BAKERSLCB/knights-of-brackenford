import { newGame, nextWeek, seasonTable, CHECKS, saveOf, rivalsOf, setOff, nextUp, stageNow } from '../../src/knights/game';
import { squadOf } from '../../src/knights/houses';
let g = newGame({ seed: 5, name: 'Test', colours: 'dragon' }); const t=performance.now();
for (let i=0;i<12+18*5;i++){ g=nextWeek(g); for(const [k,c] of Object.entries(CHECKS)){ const e=(c as any)((g as any)[k]); if(e) throw new Error(k+': '+e+' wk '+i);} 
 if(g.house.week===1) console.log('season',g.house.season-1,g.stages.past.at(-1)!.table.map(r=>r.points).join(' '),'riders',rivalsOf(g).map(h=>h.riders.length).join(''),'squad',rivalsOf(g).map(h=>squadOf(h).toFixed(0)).join(' '),'purse',Object.values(g.houses.books).map(b=>b.purse).join(' '),'tired',Object.values(g.legs.tiredness).filter(n=>n>=55).length); }
console.log((performance.now()-t).toFixed(0),'ms'); console.log(JSON.stringify(saveOf(g)).length); console.log(g.house.lastWeek!.lines.map(l=>l.text).slice(0,12));
