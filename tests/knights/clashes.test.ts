import { describe, expect, it } from 'vitest';
import { fightBeat, musterCall, placingCall, type Melee } from '../../src/knights/melee';
import { connects } from '../../src/knights/melee/screen/clashes';
import { manAt } from '../../src/knights/melee/screen/film';
import { fightFilm } from '../../src/knights/melee/screen/wound';
import { boutFromHash, figuresFor, musterFor } from '../../src/labs/knights/melee/state';

describe('paired melee animation', () => {
  it('matches real kit and the recorded result, including recruits, arrows and second winds', () => {
    const moves = new Set<string>(), recruits = new Set<string>();
    let total = 0, count = 0;
    for (let seed=1; seed<=48; seed++) {
      const b = boutFromHash(seed % 2 ? '' : '#meleelab?recruit='+seed, seed);
      const figures = figuresFor(b);
      let m: Melee = musterCall(musterFor(b),placingCall(b.placing)).melee!;
      while (!m.verdict) {
        const next = fightBeat(m,{left:null});
        const {film:f,wound} = fightFilm(m,next,figures,false);
        const calm = fightFilm(m,next,figures,true).film;
        expect(calm.hits).toEqual(f.hits);
        const person = (id:string, t:number) => manAt(f,f.mid.findIndex(k=>k.who.id===id),t);
        for (const h of f.hits) {
          const {by,on,kind,landed,floored} = h.blow;
          const a = person(by,h.at), d = person(on,h.at);
          if (h.late) expect(connects(h)).toBe(false);
          if (kind==='arrow') expect(person(by,h.at-380).bow?.action).toBe('loose');
          if (!h.clash) continue;
          const {move,reach} = h.clash;
          moves.add(move);
          if (b.recruit && [by,on].includes(b.recruit.id)) recruits.add(b.recruit.id);
          expect(landed).toBe(move==='bash'||move==='strike');
          expect(connects(h)).toBe(move!=='duck');
          if (move==='block') expect(figures[on].look.shield).toBeTruthy();
          if (move==='bash') expect(figures[by].look.shield).toBeTruthy();
          expect(a.clash).toEqual({move,attacking:true,ms:0});
          expect(person(on,h.at-1).clash).toEqual({move,attacking:false,ms:0});
          expect(!!d.down).toBe(floored);
          expect((d.x-a.x)*a.dir).toBeCloseTo(reach);
          expect(d.y).toBeCloseTo(a.y);
          if (wound?.active(h.at)) expect([by,on]).not.toContain(wound.id);
        }
        total += f.length; count++;
        expect(f.length).toBeLessThan(5000);
        m = next;
      }
    }
    expect(moves).toEqual(new Set(['strike','bash','block','parry','duck']));
    expect(recruits.size).toBeGreaterThan(12);
    expect(total/count).toBeLessThan(2600);
  });
});
