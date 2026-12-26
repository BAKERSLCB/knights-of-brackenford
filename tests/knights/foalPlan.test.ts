import { describe, expect, it } from 'vitest';
import { newStart,goTo,latest } from '../../src/labs/knights/stud-review/scenarios';
import * as G from '../../src/knights/game';
import { isPage, cross } from '../../src/knights/stud';
import { beforeBirth, yardPreference, firstAim } from '../../src/knights/ui/stud/plan';

function stored(g:G.Game) {
  const save=JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for(const [id,check] of Object.entries(G.CHECKS))expect(check?.(save[id]),id).toBeNull();
  return G.gameFrom(save)!;
}
const must=(a:G.YardAction)=>{if(!a.ok)throw Error(a.message);return a.game};
const initial=()=>newStart('tour');
const parents=(g:G.Game)=>['visitor-willow',G.studList(g,'stallion')[0]!.page.id] as const;
const aim={rider:'aldous',track:'nerve'} as const;
const booked=(g=initial())=>must(G.bookCover(g,...parents(g),aim));
const lead=()=>goTo(must(G.sowCrop(goTo(booked(),13),'oats')),16);
const link='pair?dam=visitor-willow&sire=thing-1&rider=aldous&track=nerve';

describe('a note to the keeper survives until the knight takes the reins',()=>{
  it('offers the chosen pair and call without spending anything, taking lessons or disturbing a later visit',()=>{
    const g=initial(), original=structuredClone(g);
    expect(beforeBirth(g,link)).toEqual({dam:'visitor-willow',sire:'thing-1',rider:'aldous',track:'nerve',aim});
    expect(g).toEqual(original);
    for(const bad of ['pair','line|thing-1',link.replace('thing-1','missing'),link.replace('aldous','ghost'),
      link.replace('nerve','money'),link.replace('thing-1','thing-2'),link.replace('nerve','constructor')])
      expect(beforeBirth(g,bad)).toBeUndefined();
    expect(beforeBirth(booked(g),link)).toBeUndefined();
    expect(beforeBirth(lead(),link)).toBeUndefined();
    expect(G.bookCover(g,...parents(g),{...aim,rider:'ghost'}).ok).toBe(false);
    expect(G.bookCover(g,...parents(g),{...aim,track:'unknown' as 'nerve'}).ok).toBe(false);
    expect(g).toEqual(original);
  });
  it('leaves inheritance, price, duties, names, trust and ability untouched',()=>{
    const g=initial(), withNote=stored(booked(g)), plain=must(G.bookCover(g,...parents(g)));
    const {aim:note,...same}=withNote.stud.plan!.foal;
    expect(note).toEqual({...aim,name:'Aldous'});
    expect(same).toEqual(plain.stud.plan!.foal);
    expect(withNote.house).toEqual(plain.house);
    expect(withNote.armoury).toEqual(plain.armoury);
    expect(isPage({...same,aim:{...note,name:''}})).toBe(false);
    expect(isPage({...same,aim:{...note,track:'power'}})).toBe(false);
    expect(isPage({...G.papers(g,'thing-1')!,aim:note})).toBe(false);
    const grown=stored(goTo(withNote,25)), horse=latest(grown)!;
    expect(horse.lessons).toEqual([]);
    expect(horse.foster).toBeUndefined();
    expect(horse.aim).toEqual(note);
    expect(grown.armoury).toEqual(goTo(plain,25).armoury);
    expect(cross(51,39,horse,G.papers(g,'thing-1')!,[]).aim).toBeUndefined();
  });
  it('keeps the choice after naming, departure or a change of mind. Later care follows the real handler',()=>{
    const f=stored(must(G.nameFoal(lead(),'Pommel')));
    expect(yardPreference(f)).toEqual({rider:'aldous',track:'nerve'});
    const left={...f,house:{...f.house,knights:f.house.knights.filter(k=>k.id!=='aldous')}};
    expect(yardPreference(left).rider).not.toBe('aldous');
    expect(yardPreference(left).track).toBe('nerve');
    const actual=must(G.handleFoal(f,'cael'));
    const school=stored(goTo(actual,19));
    expect(yardPreference(school)).toEqual({rider:'cael',track:'nerve'});
    const oats=must(G.saveFoalOats(must(G.teachGround(school,'pace'))));
    const ready=stored(goTo(oats,22));
    expect(yardPreference(ready)).toEqual({rider:'cael',track:'pace'});
    const grown=stored(goTo(must(G.firstSaddle(ready,'cael')),25));
    const horse=latest(grown)!;
    expect(horse).toMatchObject({name:'Pommel',aim:{...aim,name:'Aldous'},ground:'pace',focus:'pace',foster:{id:'cael'}});
    expect(firstAim(horse)).toContain('Aldous');
    expect(firstAim(horse)).toContain('Aim high');
    expect(yardPreference(grown)).toEqual({});
  });
  it('credits a first cup to the original knight only by identity',()=>{
    const page=latest(goTo(booked(),25))!;
    const win={title:'The Grand',rider:'Aldous',knight:'aldous',turn:36};
    expect(firstAim({...page,best:win,cups:1})).toContain('first cup together');
    expect(firstAim({...page,best:{...win,knight:'a-namesake'},cups:1})).not.toContain('first cup together');
    const {aim:_,...without}=page;
    expect(firstAim(without)).toBeUndefined();
  });
});
