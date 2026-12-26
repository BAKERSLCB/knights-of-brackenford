import { describe, expect, it } from 'vitest';
import { newGame, CHECKS } from '../../src/knights/game';
import { isHorse } from '../../src/knights/armoury';

const fresh = (seed = 27) => newGame({ seed, name: 'Rook', colours: 'lastlight-teal' });

describe('the stud book', () => {
  it('has its own checked section, empty until the house does something with a horse', () => {
    const game = fresh();
    expect(game).toHaveProperty('stud');
    expect(CHECKS.stud?.(game.stud)).toBeNull();
    expect(CHECKS.stud?.({ pages: [], plan: 'invalid' })).toBeTruthy();
    expect(game.armoury.things.filter(isHorse).map(t => t.horse.name)).toEqual(['Bramble', 'Pudding']);
  });
});

import * as Stud from '../../src/knights/stud';
import { habitOf } from '../../src/knights/armoury';

describe('inheritance', () => {
  const stable = fresh().armoury.things.filter(isHorse);
  it('keeps existing names, coats, and habits and offers a compatible pair from day one', () => {
    const [b, p] = stable.map(t => Stud.founder(t.id, t.horse));
    expect(b).toMatchObject({ name: 'Bramble', sex: 'stallion', coat: 'bay', habit: habitOf(stable[0]!.horse) });
    expect(p).toMatchObject({ name: 'Pudding', sex: 'mare', coat: 'dun', habit: habitOf(stable[1]!.horse) });
    expect(Stud.visitors.filter(p => p.sex === 'stallion').length).toBeGreaterThanOrEqual(3);
    expect(Stud.visitors.some(p => p.sex === 'mare')).toBe(true);
  });

  it('makes repeatable forecasts with no inherited upgrades or lessons, and a trait from each side', () => {
    const [b,p] = stable.map(t => Stud.founder(t.id,t.horse));
    const colours = new Set<string>(), gifts = new Set<string>();
    for (let seed = 0; seed < 96; seed++) {
      const f = Stud.cross(seed, 15, p!, b!, []);
      const schooled = { ...p!, focus: 'pace' as const, lessons: [{ turn: 1, track: 'pace' as const, rider: 'pip', name: 'Pip' }], cups: 1, starts: 1 };
      expect(Stud.cross(seed, 15, schooled, b!, [])).toEqual(f);
      expect(f.parents).toEqual([p!.id,b!.id]);
      expect(f.lessons).toEqual([]);
      expect(f.starts).toBe(0);
      expect(f.habit).toBe(f.gift === b!.gift ? p!.habit : b!.habit);
      expect([p!.coat,b!.coat]).toContain(f.coat);
      expect(Stud.checkBook({ pages: [p!,b!], plan: { foal: f, due: 15, fee: 100 } })).toBeNull();
      for (const n of Object.values(f.ability)) expect(n >= 1 && n <= 5).toBe(true);
      expect(Object.values(f.ability).reduce((a,b)=>a+b,0)).toBeLessThanOrEqual(12);
      colours.add(f.coat); gifts.add(f.gift);
    }
    expect(colours.size).toBe(2);
    expect(gifts.size).toBe(2);
  });

  it('refuses parents, descendants, half-siblings and cousins even under new names', () => {
    const [sire, dam] = stable.map(t => Stud.founder(t.id, t.horse));
    const book = [sire!, dam!, ...Stud.visitors];
    const child = (id:string, a: Stud.Page, b: Stud.Page) => {
      const v = { ...Stud.cross(27, 15, a, b, []), id, name: 'A different name' };
      book.push(v);
      return v;
    };
    const other = Stud.visitors.find(p => p.sex === 'mare')!, uncle = Stud.visitors.find(p => p.sex === 'stallion')!;
    const a = child('a', dam!, sire!), b = child('b', other, sire!);
    const c = child('c', a, uncle), d = child('d', b, Stud.visitors.filter(p=>p.sex==='stallion')[1]!);
    expect(Stud.related(book, dam!, a)).toBe(true);
    expect(Stud.related(book, c, d)).toBe(true);
    expect(Stud.related(book, a, b)).toBe(true);
    expect(Stud.related(book, sire!, child('e', c, uncle))).toBe(true);
    expect(Stud.related(book, dam!, uncle)).toBe(false);
  });

  it('rejects cycles, dangling parents, forged grades, missing training and duplicate pages', () => {
    const t = stable[0]!, e = Stud.founder(t.id,t.horse);
    for(const pages of [[e,e],[{ ...e,parents:[e.id,e.id] }],[{ ...e,parents:['a','b'] }],[{ ...e,ability:{...e.ability,pace:99} }],[{...e,focus:'balance'}]]){
      expect(CHECKS.stud!({pages,plan:null})).toBeTruthy();
    }
  });
});

import * as G from '../../src/knights/game';
import { add, COAT_KIND, toGrass, whyNotUse, thingIn } from '../../src/knights/armoury';
import { turnOf, whereabouts } from '../../src/knights/house';
import { signedForGood } from './forGood';

const advance = (game: G.Game, weeks: number) => {
  let g = game;
  for (let n = 0; n < weeks; n++) g = G.nextWeek(g);
  return g;
};
const winter = (seed = 27): G.Game => {
  const g = advance(signedForGood(fresh(seed)),9);
  return { ...g, house: { ...g.house, crowns: 3000, owed: 0 } };
};
const success = (r: { ok: true; game: G.Game } | { ok: false; message: string }) => {
  if (!r.ok) throw new Error(r.message);
  return r.game;
};
const reload = (g: G.Game) => {
  const copy = JSON.parse(JSON.stringify(G.saveOf(g).sections));
  for (const [k,test] of Object.entries(CHECKS)) expect(test?.(copy[k]), k).toBeNull();
  const back = G.gameFrom(copy);
  expect(back).toBeTruthy();
  return back!;
};
const pair = (g: G.Game) => {
  const [s,d] = g.armoury.things.filter(isHorse);
  return [d!.id, s!.id] as const;
};
const booked = (g = winter()) => success(G.bookCover(g, ...pair(g)));

describe('one booking, one crop', () => {
  it('quotes the actual cost, dates, and withdrawal weeks. Cannot spend the entry reserve or book twice', () => {
    const g = winter(), ids = pair(g);
    expect(G.bookCover(fresh(),...ids).ok).toBe(false);
    expect(G.bookCover(g,ids[1],ids[0]).ok).toBe(false);
    expect(G.bookCover(g,ids[0],'sold').ok).toBe(false);
    expect(G.bookCover({ ...g,house:{...g.house,crowns:100} },...ids).ok).toBe(false);
    expect(G.bookCover({ ...g,house:{...g.house,owed:1} },...ids).ok).toBe(false);
    const q = G.coverQuote(g,...ids);
    expect(q).toMatchObject({ why: null, fee: 76, due: 15 });
    const b = reload(booked(g));
    expect(b.stud.plan?.foal).toEqual(q.foal);
    expect(g.house.crowns - b.house.crowns).toBe(q.fee);
    expect(G.bookCover(b,'visitor-willow','visitor-oak').ok).toBe(false);
    const [d,s] = ids.map(id=>thingIn(b.armoury,id)!);
    expect(d!.away).toMatchObject({ why:'brood', until:16 });
    expect(s!.away?.until).toBe(11);
    expect(whyNotUse(d!,10)).toContain('foal');
    expect(G.whyNotSell(b,d!)).toBeTruthy();
    const next = G.nextWeek(b);
    expect(whyNotUse(thingIn(next.armoury,s!.id)!,11)).toBeNull();
    expect(whyNotUse(thingIn(next.armoury,d!.id)!,11)).toBeTruthy();
  });

  it('delivers the forecast in week 3 without a resident keeper and puts a real plain horse in its own stall at year end', () => {
    const b = booked(), plan = b.stud.plan!, g = advance(b,5);
    expect(turnOf(g.house)).toBe(15);
    expect(g.brings.foal).toBeNull();
    const spring = reload(G.nextWeek(g));
    expect(spring.stud.plan).toBeNull();
    expect(spring.brings.foal?.page).toEqual(plan.foal);
    expect(thingIn(spring.armoury,plan.foal.parents![0])!.away).toBeUndefined();
    expect(G.bookCover(advance(spring,6),'visitor-willow','visitor-oak').ok).toBe(false);
    const grown = reload(advance(spring,9)), young = grown.armoury.things.filter(isHorse).slice(-1)[0]!;
    expect(grown.brings.foal).toBeNull();
    expect(young).toMatchObject({ step: 0, paid: 0, kind: COAT_KIND[plan.foal.coat], horse: { name: plan.foal.name, habit: plan.foal.habit, since: 25 } });
    expect(G.papers(grown, young.id)).toEqual({ ...plan.foal,id: young.id });
    const opposite: readonly [string, string] = plan.foal.sex === 'mare' ? [young.id,plan.foal.parents![1]] as const : [plan.foal.parents![0],young.id] as const;
    expect(G.coverQuote(grown,...opposite).why).toMatch(/related|family/);
    expect(G.bookCover(grown,...opposite).ok).toBe(false);
    expect(G.coverQuote(grown,'visitor-willow','visitor-finch')).toMatchObject({ why: null, due: 27, fee: 118 });
  });

  it('will wait for room across the new year, with no lost or duplicate foal', () => {
    const g = booked(), extra = add(g.armoury,{ slot:'horse',kind:'fast',horse:{name:'Too Many',coat:'bay',since:10} });
    const start = reload(advance({ ...g,armoury: extra.armoury },15));
    expect(start.brings.foal).toBeTruthy();
    expect(G.bookCover(start,'visitor-willow','visitor-oak').ok).toBe(false);
    const next = G.nextWeek({ ...start,armoury: toGrass(start.armoury,extra.thing.id,25) });
    expect(next.brings.foal).toBeNull();
    expect(advance(next,3).armoury.things.filter(isHorse)).toHaveLength(3);
  });

  it('allows living retirees briefly, and never the dead, the lame, a promised horse or a horse already out', () => {
    const g = winter(), [d,s] = pair(g);
    const field = toGrass(g.armoury,s,10);
    expect(G.bookCover({...g,armoury:field},d,s).ok).toBe(true);
    expect(G.bookCover({...g,armoury:{...field,field:field.field!.map(f=>({...f,died:true}))}},d,s).ok).toBe(false);
    expect(G.bookCover({...g,armoury:field,house:{...g.house,season:4}},d,s).ok).toBe(false);
    const mare = thingIn(g.armoury,d)!;
    for(const mod of [{away:{why:'lame' as const,until:11}},{used:10},{horse:{...mare.horse!,promised:{to:'john',until:14}}}]) {
      const a = { ...g.armoury,things:g.armoury.things.map(t=>t.id===d?{...t,...mod}:t) };
      expect(G.bookCover({...g,armoury:a},d,s).ok).toBe(false);
    }
  });
});


describe('a winter in the yard', () => {
  it('lets a knight handle the foal once, then awards a head start towards its rider bond at graduation', () => {
    let g = advance(booked(),6);
    const who = 'cael'; // ordinary first lead, no matching trait
    expect(G.teachGround(g,'nerve').ok).toBe(false);
    expect(G.nameFoal(g,'Bramble').ok).toBe(false);
    expect(G.nameFoal(g,'<!/a>').ok).toBe(false);
    expect(G.nameFoal(g,'  ').ok).toBe(false);
    const stock = G.youngster(g)!;
    g = success(G.nameFoal(g,"  Bracken's   Bell  "));
    expect(G.youngster(g)!.name).toBe("Bracken's Bell");
    expect(G.youngster(g)!.ability).toEqual(stock.ability);
    expect(G.nameFoal(g,'Changed').ok).toBe(false);
    expect(G.handleFoal({...g,house:{...g.house,hurt:{[who]:20}}},who).ok).toBe(false);
    g = reload(success(G.handleFoal(g,who)));
    expect(whereabouts(g.house,who).at).toBe('busy');
    expect(G.handleFoal(g,g.house.knights[1]!.id).ok).toBe(false);
    g = advance(g,3);
    expect(whereabouts(g.house,who).at).toBe('home');
    expect(G.handleFoal(g,who).ok).toBe(false);
    g = success(G.teachGround(g,'nerve'));
    expect(G.teachGround(g,'pace').ok).toBe(false);
    g = reload(advance(g,6));
    const t = g.armoury.things.filter(isHorse).find(t=>t.horse.name==="Bracken's Bell")!;
    expect(t.horse.together?.[who]).toBe(2);
    expect(G.papers(g,t.id)).toMatchObject({ ground:'nerve', foster:{id:who}, parents:stock.parents, habit:stock.habit, lessons:[] });
    expect(G.papers(g,t.id)!.ability).toEqual(stock.ability);
  });

  it('shares the nursery with Bess, who still gives a free foal or tends the booked one at no charge', () => {
    const g = winter(), here = { ...g,families:{...g.families,here:[...g.families.here,{id:'harrow' as const,plot:G.freePlots(g)[0]!,since:8,settled:9}]} };
    expect(G.helps(here,'harrow')).toBe(true);
    expect(G.coverQuote(here,...pair(here)).fee).toBe(0);
    const free = advance(here,6);
    expect(G.youngster(free)).toBeTruthy();
    expect(G.youngster(free)!.parents).toBeUndefined();
    const owned = advance(booked(here),6);
    expect(G.youngster(owned)!.parents).toBeTruthy();
    for(const f of [free,owned]) {
      const named = reload(success(G.nameFoal(f,'Starlight')));
      const after = G.nextWeek({ ...named,families:{...named.families,here:named.families.here.filter(p=>p.id!=='harrow')} });
      expect(!!G.youngster(after)).toBe(f===owned);
    }
  });
});

describe('adult riding school', () => {
  it('costs a week of both lives, blocks sale and duplicate tuition, builds a bond, and follows the same tired horse home', () => {
    const g = winter(), [d,s] = pair(g), k = g.house.knights[0]!.id;
    const before = thingIn(g.armoury,d)!.horse!;
    expect(G.schoolHorse(fresh(),d,k,'balance').ok).toBe(false);
    expect(G.schoolHorse(g,d,'stranger','pace').ok).toBe(false);
    expect(G.schoolHorse(g,d,k,'anything' as Stud.Track).ok).toBe(false);
    const lesson = reload(success(G.schoolHorse(g,d,k,'balance'))), t = thingIn(lesson.armoury,d)!;
    expect(t.horse!.tired).toBeGreaterThan(0);
    expect(t.horse!.together?.[k]).toBe((before.together?.[k] ?? 0)+1);
    expect(whereabouts(lesson.house,k).at).toBe('busy');
    expect(whyNotUse(t,10)).toMatch(/school/);
    expect(G.whyNotSell(lesson,t)).toBeTruthy();
    expect(G.schoolHorse(lesson,d,k,'balance').ok).toBe(false);
    expect(G.schoolHorse(lesson,s,g.house.knights[1]!.id,'pace').ok).toBe(false);
    expect(G.bookCover(lesson,d,s).ok).toBe(false);
    expect(g.house.crowns - lesson.house.crowns).toBeGreaterThan(0);
    const back = G.nextWeek(lesson), home = thingIn(back.armoury,d)!;
    expect(home.horse!.tired).toBe(t.horse!.tired);
    expect(whyNotUse(home,11)).toBeNull();
    expect(whereabouts(back.house,k).at).toBe('home');
    expect(G.papers(back,d)).toMatchObject({focus:'balance',lessons:[{turn:10,track:'balance',rider:k}]});
    expect(G.schoolHorse(back,d,k,'balance')).toMatchObject({ok:false,message:expect.stringMatching(/stables/)});
    expect(G.setHorseFocus(back,d,'pace').ok).toBe(false);
  });

  it('teaches up to three lessons, two per track, and allows free changes of practised call between events', () => {
    const g = winter(), [d] = pair(g), k = g.house.knights[0]!.id;
    const home = { ...g,village:{...g.village,buildings:[...g.village.buildings,{...g.village.buildings[0]!,id:'stables' as const}]} };
    let next = G.nextWeek(success(G.schoolHorse(home,d,k,'pace')));
    next = G.nextWeek(success(G.schoolHorse(next,d,k,'pace')));
    expect(G.schoolHorse(next,d,k,'pace').ok).toBe(false);
    next = advance(success(G.schoolHorse(next,d,k,'nerve')),2);
    expect(G.schoolHorse(next,d,k,'balance').ok).toBe(false);
    expect(G.papers(next,d)?.focus).toBe('nerve');
    const other = success(G.setHorseFocus(next,d,'pace'));
    expect(G.papers(other,d)?.focus).toBe('pace');
    expect(other.house.crowns).toBe(next.house.crowns);
    expect(G.papers(next,d)?.ability).toEqual(G.papers(g,d)?.ability);
  });
});


import { asJouster } from '../../src/knights/tourney/sports';
import { kitOn } from '../../src/knights/tourney/tent';
import { currentJoust, nextJoust } from '../../src/knights/tourney';
import { BEATS, effectsOn, ridePass, startJoust } from '../../src/match/joust';
import { geared } from '../../src/knights/game/armoury';

function withLessons() {
  const g = winter(), [d,s] = pair(g);
  const one = success(G.schoolHorse(g,s,'torra','pace'));
  const two = success(G.schoolHorse(G.nextWeek(one),d,'torra','balance'));
  return { ...fresh(),stud:two.stud };
}
describe('the living horse in the lists', () => {
  it('shows a bounded advantage for the right rider. No training means no call bonus', () => {
    const g = withLessons(), [d,s] = pair(g), t = thingIn(g.armoury,s)!, k = g.house.knights.find(k=>k.id==='torra')!;
    const p = G.papers(g,s)!;
    const slow = Stud.fitFor(p,'pace',{ ...k.stats, speed:5 },false);
    const quick = Stud.fitFor(p,'pace',{ ...k.stats,speed:95 },true);
    const started = Stud.fitFor({ ...p, ground:'pace' },'pace',{ ...k.stats,speed:95 },true);
    expect(quick.edge).toBeGreaterThan(slow.edge);
    expect(started.edge).toBeGreaterThan(quick.edge);
    expect(started.edge).toBeLessThanOrEqual(35);
    expect(G.rideCard(fresh(),s,k)).toBeUndefined();
    expect(G.rideCard(g,d,k)).toMatchObject({ track:'balance',name:'Pudding' });
    const text = G.notesOn(g,t,k.id).map(n=>n.text).join(' ');
    expect(text).toContain('Spur on');
    expect(G.horseWarnings(g,G.onThisWeek(g)[0]!,[k.id]).map(n=>n.text).join(' ')).toContain('Spur on');
  });

  it('freezes the chosen horse and spare for entry and picks up the actual one after a tent swap', () => {
    const g = withLessons(), [d,s] = pair(g), k = g.house.knights.find(k=>k.id==='torra')!;
    const offer = g.competitions.calendar.find(o => G.wantsGear(o) && G.packsSpares(o))!;
    const [r] = geared(g,offer,[{ ...k,house:g.house.colours }],{ torra:{horse:s,spare:{slot:'horse',id:d}} });
    expect(r!.trained?.map(t=>t.name)).toEqual(['Bramble','Pudding']);
    const bag = kitOn({ entrants:[r!],bouts:[],tent:{knight:k.id,job:'swap'} },k.id);
    expect(bag?.horse?.id).toBe(d);
    const school = (kit = r!.kit!) => asJouster({ ...r!, kit }).effects?.filter(e=>e.id.startsWith('school-'));
    expect(school()).toMatchObject([{when:{calls:['spur']}}]);
    expect(school(bag)).toMatchObject([{when:{calls:['brace']}}]);
    expect(school({ ...r!.kit, horse:{kind:'steady'} }) ?? []).toEqual([]);
  });

  it('changes the odds only for its own coaching call and never adds a die', () => {
    const game = withLessons(), [d,s] = pair(game), k = game.house.knights[0]!;
    for (const id of [s,d]) {
      const page = G.papers(game,id)!, call = Stud.SCHOOL[page.focus!].call;
      const offer = G.onThisWeek(game)[0]!;
      const r = geared(game,offer,[{ ...k,house:game.house.colours }],{ [k.id]:{horse:id} })[0]!;
      const { trained, ...plain } = r;
      expect(trained).toHaveLength(1);
      const left = asJouster(r), right = { ...asJouster(plain),id:'test' };
      const m = startJoust({seed:5,left,right}), base = startJoust({seed:5,left:asJouster(plain),right});
      expect(effectsOn(m,'left',call).some(e=>e.id.startsWith('school-'))).toBe(true);
      expect(effectsOn(m,'left',BEATS[call]).some(e=>e.id.startsWith('school-'))).toBe(false);
      const rival = 'high';
      const hit = ridePass(m,{left:call,right:rival}).passes[0]!.strikes.left;
      const was = ridePass(base,{left:call,right:rival}).passes[0]!.strikes.left;
      expect(hit.roll).toEqual(was.roll);
      expect(hit.odds).not.toEqual(was.odds);
    }
  });

  it('keeps the same tactic across save and resume and writes the result only on the horse ridden', () => {
    const g = withLessons(), [d,s] = pair(g), [o] = G.onThisWeek(g);
    const start = G.toMine(success(G.enterCompetition(g,o!.id,['torra'])));
    const c = start.competitions.running!, m = currentJoust(c)!;
    expect([m.riders.left,m.riders.right].find(r=>r.id==='torra')!.effects?.some(e=>e.name.includes('Bramble'))).toBe(true);
    expect(G.setHorseFocus(start,s,'pace').ok).toBe(false);
    const end = (resume:boolean) => {
      let game = start;
      while(!G.isOver(game.competitions.running!)) {
        if(resume) game = reload(game);
        game = G.rideCall(game,'spur').game;
        if (!nextJoust(game.competitions.running!)?.yours) game = G.toMine(game);
      }
      return G.finish(game);
    };
    const run = end(true);
    expect(run.result).toEqual(end(false).result);
    const done = reload(run.game);
    expect(G.papers(done,s)!.starts).toBe(1);
    expect(G.papers(done,s)!.cups).toBe(run.result.finishes.some(f=>f.knightId==='torra' && f.place===1) ? 1 : 0);
    expect(G.papers(done,d)!.starts).toBe(0);
  });
});


describe('finding the yard', () => {
  it('waits for the Armoury, surfaces the winter window and only asks to handle a foal that is still waiting', () => {
    const s = G.SCREENS.find(s=>s.id==='stud')!;
    expect(s).toBeTruthy();
    expect(s.when?.(fresh())).toBe(false);
    expect(s.when?.(advance(signedForGood(fresh()),3))).toBe(true);
    expect(s.notice?.(winter())).toMatch(/foal|stud/i);
    const f = advance(booked(),6);
    expect(s.notice?.(f)).toContain(f.brings.foal!.horse.name);
    const done = success(G.handleFoal(f,'torra'));
    expect(s.notice?.(done)).toBeNull();
    expect(s.notice?.(advance(done,3))).toContain(f.brings.foal!.horse.name);
  });
});

import { comfortProblems } from '../../src/knights/ui/rules';
import { STUD_CSS } from '../../src/knights/ui/stud/style';
import { simulateJoust } from '../../src/match/joust';

describe('the stable connects to the tournament', () => {
  it('uses the house comfort settings and minimum tap sizes', () => {
    expect(comfortProblems(STUD_CSS)).toEqual([]);
  });
  it('finds a legal single entry carrying the actual combination, with no fee or spending until entered', () => {
    const g = advance(signedForGood(withLessons()),3), [d] = pair(g);
    const before = JSON.stringify(g), chosen = G.entryFromYard(g,d,'torra');
    expect(chosen?.rider).toBe('torra');
    expect(JSON.stringify(g)).toBe(before);
    expect(chosen?.asked.torra?.horse).toBe(d);
    const outing = success(G.enterCompetition(g,chosen!.offer.id,['torra'],chosen!.asked));
    expect(outing.competitions.running!.entrants.find(e=>e.id==='torra')!.kit?.horse?.id).toBe(d);
    expect(G.entryFromYard(outing,d,'torra')).toBeNull();
    expect(G.entryFromYard(g,'visitor-oak','torra')).toBeNull();
  });
  it('previews the coaching call in a repeatable friendly ride, even before paying for a lesson', () => {
    const g = winter(), [d] = pair(g);
    const before = JSON.stringify(g), trial = G.practiceRide(g,d,'torra','balance')!;
    expect(trial.left.kit?.horse?.id).toBe(d);
    expect(trial.left.effects?.some(e=>e.id==='school-balance')).toBe(true);
    expect(trial.right.id).not.toBe('torra');
    const race = simulateJoust(trial);
    expect(simulateJoust(G.practiceRide(g,d,'torra','balance')!)).toEqual(race);
    expect(JSON.stringify(g)).toBe(before);
    expect(G.practiceRide(g,'visitor-oak','torra','balance')).toBeNull();
  });
});

import { TRAITS } from '../../src/knights/people';
import { HABITS } from '../../src/knights/armoury';

describe('the first lead belongs to one horse and one knight',()=>{
  it('can find a kindred knight for every habit, using only real traits. Two matches still give one extra step',()=>{
    for (const habit of Object.keys(HABITS) as (keyof typeof HABITS)[]) {
      const horse={name:'Beacon',habit};
      const all=Stud.firstLead(horse,{name:'Kit',traits:TRAITS.map(t=>t.id)});
      expect(all.steps).toBe(3);
      expect(all.text).toContain('Beacon');
      expect(all.text).toContain('Kit');
      expect(TRAITS.some(t=>t.id===all.trait)).toBe(true);
      const plain=Stud.firstLead(horse,{name:'Kit',traits:[]});
      expect(plain.steps).toBe(2);
      expect(plain.trait).toBeUndefined();
    }
  });
  it('gives Torra and a foal with a goose a story. Keeps its record for life even if the rider changes',()=>{
    const yard=advance(booked(),6), foal=G.youngster(yard)!;
    expect(foal.habit).toBe('goose');
    const ordinary=reload(success(G.handleFoal(yard,'cael')));
    const handled=reload(success(G.handleFoal(yard,'torra')));
    const match=G.youngster(handled)!.foster!;
    expect(match).toMatchObject({trait:'geese',id:'torra'});
    expect(Stud.leadStory(G.youngster(handled)!)).toMatch(/goose/i);
    const a=advance(ordinary,9), b=advance(handled,9), grown=b.armoury.things.filter(isHorse)[2]!;
    expect(a.armoury.things.filter(isHorse)[2]!.horse.together).toEqual({cael:2});
    expect(grown.horse.together).toEqual({torra:3});
    expect(G.papers(reload(b),grown.id)).toMatchObject({foster:match,ability:foal.ability});
    const forbidden={...foal,foster:{id:'torra',name:'Torra',trait:'eagle-eye'}};
    expect(Stud.isPage(forbidden)).toBe(false);
  });
});
