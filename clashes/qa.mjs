// The mobile viewer must keep the same person in motion and in the lab.
// Run with node_modules/.bin/vite-node clashes/qa.mjs.
import assert from 'node:assert/strict';
import { Brush } from '../src/art/knights/brush';
import { combatAnchors } from '../src/art/knights/combatArt';
import { bareheaded } from '../src/art/knights/helmet';
import { drawSidearm } from '../src/art/knights/injury';
import { KNIGHT_IDS } from '../src/art/knights/roster';
import { boutFromHash, entrant } from '../src/labs/knights/melee/state';
import { castFor, castFromHash, meleeHash } from './cast';
import { cx, cy, duel, RELEASE, sprite } from './film';
import { BLOCK, BASH, DUCK, HELM, PARRY, STEP } from './timing';

const roster = [...KNIGHT_IDS.map(id=>castFor(id)), ...[0,7,29,186,4294967295,
  ...Array.from({length:32},(_,i)=>i+100)].map(n=>castFromHash('#recruit?seed='+n))];
for (const cast of roster) {
  const b = boutFromHash(meleeHash(cast), 1);
  assert.deepEqual(entrant(b.team[0],b.recruit),cast.figure);
  const {locate,helm,contact} = duel(cast);
  const bare = bareheaded(cast.figure);
  assert.equal(!!helm,bare!==cast.figure);
  assert.equal(locate('bram',RELEASE+STEP).figure,bare);
  if (helm) assert.equal(helm(RELEASE).y,locate('bram',RELEASE).head[1]);
  for (const at of [BLOCK,PARRY,BASH,HELM]) {
    const [x,y] = contact(at);
    for (const who of ['bram','torra']) {
      const k = locate(who,at), art = sprite(k);
      const u = cx+k.dir*(x-k.x), v = cy+y-k.y;
      let painted = false;
      for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++)
        if (art.get(Math.floor(u)+i,Math.floor(v)+j).alpha) painted = true;
      assert.ok(painted,cast.name+' misses '+who+' at '+at);
    }
  }
  for (let t=DUCK-100; t<=DUCK+200; t+=STEP) {
    const a = locate('bram',t), d = locate('torra',t);
    const other = sprite(d), blade = new Brush(other.w,other.h,cx,cy);
    const {hand} = combatAnchors(a.figure,a.pose);
    blade.at(...hand,a.pose.aim,()=>drawSidearm(blade,a.figure,a.house));
    for(let i=3;i<blade.out.data.length;i+=4) if (blade.out.data[i]) {
      const x = 2*cx+d.x-a.x-1-(i>>2)%other.w, y = Math.floor((i>>2)/other.w)+a.y-d.y;
      if(x>=0 && x<other.w) assert(!other.get(x,y).alpha,cast.name+' clips the duck at '+t);
    }
  }
}
console.log(roster.length+' duel and melee pairings passed');
