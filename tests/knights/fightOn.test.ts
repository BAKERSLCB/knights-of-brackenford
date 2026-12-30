import { describe, expect, it } from 'vitest';
import { KNIGHTS, KNIGHT_IDS } from '../../src/art/knights/roster';
import { fighterPose, oneHanded } from '../../src/art/knights/fightOn';
import { drawFighter } from '../../src/art/knights/injury';
import { CUT, GRIP, release, stagger } from '../../src/art/knights/looseKit';
import { Brush } from '../../src/art/knights/brush';
import { fallFrame } from '../../src/art/knights/fall';
import { makeRecruit } from '../../src/knights/people/recruit';
import { fightBeat, musterCall, placingCall, type Melee, type Blow } from '../../src/knights/melee';
import { fightFilm, injuryIn, woundFor } from '../../src/knights/melee/screen/wound';
import { manAt } from '../../src/knights/melee/screen/film';
import { boutFromHash, figuresFor, musterFor } from '../../src/labs/knights/melee/state';

function start(seed: number) {
  const b = boutFromHash('', seed);
  return musterCall(musterFor(b), placingCall(b.placing)).melee!;
}

describe('one-armed combat', () => {
  it('releases the actual kit and catches the haft at the opposite glove for every build', () => {
    const cast = [...KNIGHT_IDS.map(id=>KNIGHTS[id]), ...Array.from({length:32},(_,i)=>makeRecruit(i+170))];
    for (const person of cast) {
      const {house} = person, drop = release(person,house);
      const before = drawFighter(new Brush(168,124,84,108),person,house,fighterPose(person,CUT),'whole');
      expect(drop.armAt(CUT).ox).toBeCloseTo(before.shoulder[0]);
      expect(drop.armAt(CUT).oy).toBeCloseTo(before.shoulder[1]);
      expect(drop.weaponAt(CUT)).toMatchObject({x:before.hand[0],y:before.hand[1]});
      expect(!!drop.parts(CUT).shield).toBe(!!person.look.shield);
      const recovered = drawFighter(new Brush(168,124,84,108),person,house,fighterPose(person,GRIP),'rearmed');
      expect(drop.weaponAt(GRIP-1).x).toBeCloseTo(recovered.far[0]+stagger(GRIP));
      expect(drop.weaponAt(GRIP-1).y).toBeCloseTo(recovered.far[1]);
      expect(drop.parts(GRIP).weapon).toBeUndefined();
      expect(oneHanded(person,'slash',4).held).toBe('weapon');
      const flat = fallFrame(person,house,6,true);
      const ordinary = fallFrame(person,house,6).data;
      expect(flat.data.some((value,i)=>value!==ordinary[i])).toBe(true);
    }
  });

  it('rejects a miss, arrow, knockdown, blunt weapon, small hit and final beat', () => {
    const after = fightBeat(start(854),{left:null});
    const beat = after.beats[0];
    const blade: Blow = {by:'bram',on:'pip',landed:true,hurt:12,kind:'blow',floored:false};
    const trial = (change: Partial<Blow>): Melee => ({...after,beats:[{...beat,blows:[{...blade,...change}]}]});
    expect(injuryIn(trial({}),KNIGHTS)?.id).toBe('pip');
    for (const change of [{landed:false},{kind:'arrow'},{floored:true},{by:'osric'},{hurt:.25}] as const) {
      expect(injuryIn(trial(change),KNIGHTS)).toBeNull();
    }
    expect(injuryIn({...trial({}),verdict:{winner:'left',by:'judges',text:''}},KNIGHTS)).toBeNull();
  });

  it('keeps the same wound and detached gear through a fall, a rescue, replay and a reload', () => {
    const seen = new Set<string>();
    let fallen = 0, risen = 0, ranged = 0;
    for (let seed=1;seed<=500;seed++) {
      let m = start(seed), first: string | undefined, floor = false, turf;
      expect(injuryIn(m,KNIGHTS)).toBeNull();
      while (!m.verdict) {
        const next = fightBeat(m,{left:null});
        const {film,wound} = fightFilm(m,next,KNIGHTS,false);
        if (wound) {
          const i = next.men.findIndex(k=>k.who.id===wound.id);
          if (!first) {
            first=wound.id; turf=wound.from; seen.add(first);
            expect(wound.active(wound.at-1)).toBe(false);
            const k = manAt(film,i,wound.at);
            expect(wound.from).toMatchObject({x:k.x,y:k.y});
            expect(wound.stance(k,wound.at).state).toBe('lost');
            const pickup = wound.at + 1040;
            expect(wound.stance(k,pickup).state).toBe('rearmed');
            expect(wound.place(k,pickup).x).toBeCloseTo(k.x + wound.dir*stagger(GRIP));
            const calm = fightFilm(m,next,KNIGHTS,true).wound!;
            expect(calm.stance(k,calm.at).state).toBe('rearmed');
          }
          expect(wound.id).toBe(first);
          expect(wound.from).toEqual(turf);
          const reload = woundFor(next,KNIGHTS,null,false)!;
          expect(reload.from).toEqual(turf);
          expect(reload.active(0)).toBe(true);
          const end = manAt(film,i,film.length);
          if (end.down) { if (!floor) fallen++; floor=true; }
          else if (floor) { risen++; floor=false; }
          for (const h of film.hits) if (h.blow.by===first && h.blow.kind==='arrow' && wound.active(h.start)) {
            const shooter = manAt(film,i,h.start);
            expect(wound.stance(shooter,h.start).state).toBe('lost');
            expect(wound.dart(shooter,h.start).every(Number.isFinite)).toBe(true);
            ranged++;
          }
        } else expect(first).toBeUndefined();
        m=next;
      }
    }
    expect(seen).toEqual(new Set(KNIGHT_IDS));
    expect(fallen).toBeGreaterThan(0); expect(risen).toBeGreaterThan(0); expect(ranged).toBeGreaterThan(0);
  });

  it('uses generated recruits in a real bout without changing the recorded exchanges', () => {
    const b = boutFromHash('#meleelab?seed=21&recruit=29', 1);
    const cast = figuresFor(b);
    const before = musterCall(musterFor(b), placingCall(b.placing)).melee!;
    const next = fightBeat(before, {left:null});
    const log=JSON.stringify(next);
    const {wound}=fightFilm(before,next,cast,false);
    expect(wound?.id).toBe(b.recruit!.id);
    const reply = fightBeat(next, {left:null}).beats[1];
    expect(reply.blows.some(hit => hit.by===wound?.id && hit.on==='bram' && hit.landed)).toBe(true);
    expect(JSON.stringify(next)).toBe(log);
    expect(fightFilm(before,next,cast,false).wound?.id).toBe(wound?.id);
  });
});
