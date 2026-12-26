import {describe,it,expect} from 'vitest';
import * as G from '../../src/knights/game';
import {newStart,guide,goTo,latest} from '../../src/labs/knights/stud-review/scenarios';
function must(r:G.YardAction) {
  if(!r.ok) throw Error(r.message);
  return r.game;
}
function settle(choice:'young'|'reserve'|'road') {
  const monday=newStart('snow');
  expect(guide('snow',monday).screen).toBe('farm');
  expect(G.roadMeal(monday,'heir')?.amount).toBe(10);
  const g=choice==='road'?must(G.replyWithFood(monday,'heir')):must(G.reply(must(choice==='reserve'?G.keepFood(monday,'yard'):G.keepYoung(monday)),'heir','safe'));
  const frost=G.nextWeek(g), v=G.waitingAtCourt(frost).find(v=>v.matter==='askShelter')!;
  expect(v.who).toBe('cole');
  expect(guide('snow',frost).screen).toBe('court');
  const copy=structuredClone(frost);
  const view=G.shelterForecast(frost,v.who)!;
  expect(frost).toEqual(copy);
  const take=must(G.answerAtCourt(frost,v,G.sceneAt(frost,v).answers.length-2));
  expect(G.shelterForecast(take,v.who)).toBeUndefined();
  expect(guide('snow',take).screen).toBe('farm');
  expect(G.larder(take).short).toBe(view.short);
  expect(take.house.crowns).toBe(frost.house.crowns);
  return {frost,v,view,take};
}
describe('five more bowls',()=>{
  it('invites the real family and quotes what it costs to feed them before answering. A late decision costs more',()=>{
    const {view,take,frost,v}=settle('reserve');
    expect(view).toMatchObject({mouths:5,extra:15,short:6,price:24,hungry:12});
    expect(G.larder(frost).short).toBe(0);
    expect(G.shelterForecast(frost,'hobb')).toBeUndefined();
    expect(G.shelterForecast(frost,'absent')).toBeUndefined();
    expect(G.answerAtCourt(take,v,0).ok).toBe(false);
    const later=G.nextWeek(take);
    expect(G.foodForecast(later)[0]?.price).toBe(36);
    expect(G.foodForecast(later)[0]?.short).toBe(6);
    const safe=must(G.buyGrain(take,view.short));
    expect(safe.house.crowns).toBe(take.house.crowns-24);
    expect(guide('snow',safe).warning).toBeUndefined();
    expect(goTo(safe,25).estate.short).not.toBe(2);
    expect(goTo(take,25).estate.short).toBe(2);
  });
  it('cannot get a calf, cheese for a party and winter meals out of one animal',()=>{
    const calf=settle('young'),trip=settle('road');
    expect(calf.view.price).toBe(32);
    expect(calf.take.farm.retained).toBe('cattle');
    expect(trip.take.farm.retained).toBeUndefined();
    expect(trip.view.price).toBe(32);
    expect(G.nextWeek(trip.take).house.crowns-G.nextWeek(calf.take).house.crowns).toBe(10);
    expect(G.yardCost(goTo(calf.take,25),'cattle')).toBe(0);
    const declined=must(G.answerAtCourt(calf.frost,calf.v,G.sceneAt(calf.frost,calf.v).answers.length-1));
    expect(G.larder(declined).short).toBe(0);
    expect(G.shelterForecast(declined,'cole')).toBeUndefined();
  });
  it('can take a shortcut to the same bale, lamb and wool pad without adding a second crop',()=>{
    const meadow=newStart('lamb');
    expect(G.readyFood(meadow,'strip')?.kind).toBe('hay');
    expect(guide('lamb',meadow).next).toBe(21);
    const autumn=goTo(must(G.keepFood(meadow,'strip')),21);
    expect(guide('lamb',autumn).warning).toContain('mutton');
    const done=must(G.fitPad(must(G.hayFor(autumn,'young')),'cael'));
    expect(guide('lamb',done).warning).toBeUndefined();
    const grown=goTo(done,25);
    expect(G.yardCost(grown,'sheep')).toBe(0);
    expect(latest(grown)?.pad?.name).toBe('Cael');
    expect(guide('lamb',grown).about).toBe('lines');
  });
});
