// node_modules/.bin/vite-node damage/qa.mjs
import assert from 'node:assert/strict';
import { duel, baseline, CUT, END, GRIP, ground, HELM, HIT, origin, STEP } from './film';
import { KNIGHT_IDS } from '../src/art/knights/roster';
import { castFor } from './cast';

const near = (a,b) => assert.ok(Math.abs(a-b)<0.001, a+' != '+b);
const check = (buf,t) => {
  let count=0, bottom=0;
  for(let i=3;i<buf.data.length;i+=4) if (buf.data[i]) {
    const x=(i>>2)%buf.w, y=Math.floor((i>>2)/buf.w);
    if (!x || !y || x===buf.w-1 || y===buf.h-1) assert.fail('Clipping at '+t+' ms, '+x+','+y);
    count++; bottom=y;
  }
  assert.ok(count>75);return bottom;
};
let frames=0;
const random = new Map();
for(let seed=1;seed<=500;seed++){
  const cast = castFor('recruit',seed), l=cast.figure.look;
  random.set([l.build,l.weapon,l.fur,l.shield].join('/'),cast);
}
const recruits=[...random.values()];
console.log('Sample',recruits.length,'build, weapon and shield combinations from 500 recruit seeds');
for(const cast of [...KNIGHT_IDS.map(id=>castFor(id)),...recruits]){
  const { actors, loose, helmAt, crown, drop }=duel(cast);
  const grip = actors(GRIP), start = actors(CUT);
  near(drop.weaponAt(CUT).x,start.a.hand[0]);
  near(drop.weaponAt(CUT).y,start.a.hand[1]);
  near(drop.weaponAt(GRIP-1).x+origin,grip.bx+grip.a.far[0]);
  near(drop.weaponAt(GRIP-1).y,grip.a.far[1]);
  near(drop.weaponAt(GRIP-1).angle,grip.bp.aim);
  near(drop.armAt(CUT).ox,start.a.shoulder[0]);
  near(drop.armAt(CUT).oy,start.a.shoulder[1]);
  near(helmAt(HELM).x,crown[0]); near(helmAt(HELM).y,crown[1]);
  for(let t=0;t<=END;t+=STEP) {
    const {left,right,mode,bx,tx} = actors(t), parts=loose(t);
    assert.equal(mode,t<CUT?'whole':t<GRIP?'lost':'rearmed');
    assert.equal(Boolean(parts.arm), t>=CUT);
    assert.equal(Boolean(parts.weapon), t>=CUT && t<GRIP);
    assert.equal(Boolean(parts.shield), t>=CUT && !!cast.figure.look.shield);
    assert.equal(Boolean(parts.helmet), t>=HELM);
    assert.ok(tx-bx>=45);
    for(const sprite of [left,right]) {
      const dy=check(sprite,t)-baseline;
      assert.ok(dy>=-6&&dy<=6,'Floor delta '+dy+' at '+t+' '+cast.name);
    }
    for(const item of Object.values(parts)) if(item) check(item.art,t);
    frames++;
  }
  for(const t of [0,CUT,GRIP,HIT,HELM,END]) {
    const {left,right}=actors(t);
    const restart=actors(t);
    assert.deepEqual(left.data,restart.left.data);
    assert.deepEqual(right.data,restart.right.data);
  }
}
console.log(frames+' frames passed. Grip transfers, drops, helmet launch, margins, floor and repeated drawing checked.');
