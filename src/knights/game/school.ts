// The foal and adult share one page. Every week with an animal is an ordinary house duty.
import { delivery, finishOrder } from './workshop';
import { ARMOURY_TUNING, isHorse, knowsRider, thingIn } from '../armoury';
import { knightIn, note, SEASON, send, spend, turnOf, type HouseState } from '../house';
import { filed, firstLead, founder, guests, SCHOOL, STUD as T, TRACKS, visitors, type Page, type Track } from '../stud';
import { lesson } from '../stud/lesson';
import { tireBy } from '../tourney';
import { readyFood, useBatch } from './farm';
import { legsIn } from './legs';
import { yardOf } from './smith';
import { horseFree, keepEntry, papers, type YardAction } from './stud';
import type { Game } from './systems';

const no = (message: string): YardAction => ({ ok: false, message });

/** Bess may be raising an animal without papers in an older save. */
export function youngster(g: Game): Page | undefined {
  const f = g.brings.foal;
  return f ? f.page ?? { ...founder(`foal-${f.born}`, f.horse), born: f.born } : undefined;
}
export function yardStage(g: Game): 'empty' | 'booked' | 'lead' | 'ground' | 'wean' | 'waiting' {
  const { foal } = g.brings;
  if (!foal) return g.stud.plan ? 'booked' : 'empty';
  if (Math.ceil(foal.born / SEASON.weeks) < g.house.season) return 'waiting';
  return g.house.week >= T.wean ? 'wean' : g.house.week >= T.groundwork ? 'ground' : 'lead';
}

function inYard(g: Game, page: Page, text: string, house = g.house): YardAction {
  const f = g.brings.foal!, { name, habit, foaledAs } = page;
  const horse = { ...f.horse, name, habit, ...(foaledAs ? { foaledAs } : {}) };
  return { ok: true, game: { ...g, house: note(house,{ what: 'news', text }), brings: { ...g.brings, foal: { ...f, page, horse } } } };
}

export function nameFoal(g: Game, raw: string): YardAction {
  const page = youngster(g), name = raw.trim().replace(/\s+/g,' ');
  if (!page || page.foaledAs) return no('This one has a name already');
  if (!/^[\p{L}][\p{L} '’\-]{0,17}$/u.test(name)) return no('Use up to 18 letters, spaces, apostrophes or hyphens');
  const taken = [page.name, ...g.armoury.things.flatMap(t => t.horse?.name ?? []), ...g.armoury.field?.map(f => f.name) ?? [],
    ...g.stud.pages.map(p => p.name), ...[...visitors,...guests].map(p => p.name)];
  if (taken.some(n => n.toLowerCase() === name.toLowerCase())) return no('That name is in the book already');
  return inYard(g, { ...page, foaledAs: page.name, name }, `The foal is to be called ${name}. The goose has been told.`);
}

const duty = (h: HouseState, rider: string, id: string, title: string) =>
  send(h,[rider],{ kind: 'duty', id: 'yard-' + id, title });

function riderBusy(g: Game, rider: string, p: Page): string | null {
  if (legsIn(g,rider) === 'spent') return 'This knight needs a week off';
  const work = duty(g.house,rider,p.id,p.name);
  return work.ok ? null : work.message;
}

export function whyNoHandler(g: Game, rider: string): string | null {
  const p = youngster(g);
  return !p || yardStage(g) !== 'lead' ? 'Handling is in weeks 4–6' :
    p.foster ? `Already led by ${p.foster.name}` : riderBusy(g,rider,p);
}

export function handleFoal(g: Game, rider: string): YardAction {
  const why = whyNoHandler(g,rider);
  if (why) return no(why);
  const page = youngster(g)!, k = knightIn(g.house,rider)!;
  const work = duty(g.house,rider,page.id,`Leading ${page.name}`);
  const {trait,text} = firstLead(page,k);
  return work.ok ? inYard(g,{ ...page, foster: { id:rider, name:k.name, ...(trait?{trait}:{}) } },text, work.house) : work;
}

export function teachGround(g: Game, track: Track): YardAction {
  const p = youngster(g);
  if (!p || yardStage(g) !== 'ground') return no('Groundwork is in weeks 7–9');
  if (p.ground || !TRACKS.includes(track)) return no('Choose just one exercise');
  return inYard(g, { ...p, ground: track }, `${SCHOOL[track].ground} with ${p.name}. A good start in ${SCHOOL[track].name.toLowerCase()}.`);
}

const schoolBusy = (g: Game, turn: number) =>
  !!g.works.fitting || g.brings.foal?.page?.pad?.turn===turn || g.stud.pages.some(p => p.lessons.some(l => l.turn === turn)) || !!g.brings.foal?.page?.lessons.some(l => l.turn===turn);

export const lessonFee = (g: Game): number => yardOf(g).stables ? T.local : T.tuition;
export function whyNoSchool(g: Game, id: string, rider: string, track: Track): string | null {
  const t = thingIn(g.armoury,id), turn = turnOf(g.house);
  if (turn < ARMOURY_TUNING.opens) return `The school opens in week ${ARMOURY_TUNING.opens}`;
  if (!isHorse(t) || !TRACKS.includes(track)) return 'Choose a horse and a lesson';
  const page = papers(g,id)!, word = t.horse.promised;
  if (word && word.until >= turn && word.to !== rider) return 'Promised to another rider';
  const unavailable = horseFree(g,t) ?? riderBusy(g,rider,page);
  if (unavailable) return unavailable;
  if (schoolBusy(g,turn)) return 'The school is busy this week';
  if (page.lessons.length >= T.lessons) return 'Finished school';
  if (page.lessons.filter(l => l.track === track).length >= T.perTrack) return 'Mastered this lesson';
  if (page.lessons.length && !yardOf(g).stables) return 'Build stables for a second and third lesson';
  return keepEntry(g,lessonFee(g));
}

export function schoolHorse(g: Game, id: string, rider: string, track: Track): YardAction {
  const why = whyNoSchool(g,id,rider,track);
  if (why) return no(why);
  const t = thingIn(g.armoury,id), page = papers(g,id)!, turn = turnOf(g.house);
  if (!isHorse(t)) return no('Choose a horse');
  const k = knightIn(g.house,rider)!, title = `${page.name} · ${SCHOOL[track].class}`;
  const work = duty(g.house,rider,page.id,title);
  if (!work.ok) return work;
  const paid = spend(work.house,lessonFee(g),`${k.name} schools ${title}`);
  if (!paid.ok) return paid;
  const {schooled,page:learnt}=lesson(t,page,k,track,turn);
  const armoury = { ...g.armoury, things: g.armoury.things.map(o => o.id === id ? schooled : o) };
  const pages = filed(g.stud.pages,learnt);
  return { ok: true, game: { ...g, house: paid.house, armoury, stud: { ...g.stud, pages } } };
}

export function setHorseFocus(g: Game, id: string, track: Track): YardAction {
  const page = papers(g,id), t = thingIn(g.armoury,id);
  if (!page?.lessons.some(l => l.track === track) || !isHorse(t)) return no('Teach this call first');
  const why = horseFree(g,t);
  if (why) return no(why);
  return { ok: true, game: { ...g, stud: { ...g.stud, pages: filed(g.stud.pages,{ ...page, focus: track }) } } };
}

/** The summer batch can be held for the first saddle. It can never feed an adult or fill the cellar as well. */
export function saveFoalOats(g: Game): YardAction {
  const p=youngster(g);
  if (!p || !p.ground || yardStage(g)!=='ground') return no('Choose groundwork in the yard first');
  if (readyFood(g,'strip')?.kind!=='oats') return no('No oats in the kitchen');
  return useBatch(g,'strip',`Oats kept for ${p.name}’s first saddle in weeks 10–12`,{foalOats:p.id});
}

export function whyNoSaddle(g: Game,rider: string): string | null {
  const p=youngster(g);
  if (!p || !p.ground || p.lessons.length || g.farm.foalOats!==p.id) return 'Reserve summer oats and teach groundwork first';
  if (yardStage(g)!=='wean') return 'Come back in weeks 10–12';
  if (schoolBusy(g,turnOf(g.house))) return 'The school is busy this week';
  return riderBusy(g,rider,p);
}
export function firstSaddle(g: Game,rider: string): YardAction {
  const why=whyNoSaddle(g,rider);
  if (why) return no(why);
  const p=youngster(g)!, k=knightIn(g.house,rider)!, track=p.ground!;
  const work=duty(g.house,rider,p.id,`First saddle for ${p.name}`);
  if (!work.ok) return work;
  const { foalOats:_,...farm }=g.farm;
  const lessons=[{turn:turnOf(g.house),track,rider,name:k.name}];
  return inYard({...g,farm},{ ...p,lessons,focus:track },`${k.name} fits ${p.name}’s first saddle. The oats were a help. ${SCHOOL[track].cue} learnt.`,work.house);
}

/** Spend the whole week with a horse. Only a completed week can go into the bond. */
export function whyNoReins(g:Game,id:string,rider:string):string|null {
  if(delivery(g)?.trade!=='tack') return 'No fitted tack on the bench';
  const t=thingIn(g.armoury,id), turn=turnOf(g.house);
  if(!isHorse(t)) return 'Choose a horse in your stable';
  const p=papers(g,id)!, word=t.horse.promised;
  if(word && word.until>=turn && word.to!==rider) return 'Promised to another rider';
  if(p.reins?.includes(rider)) return 'This pair already had a set of reins';
  if(knowsRider(t,rider)) return 'This horse already trusts the rider';
  if(schoolBusy(g,turn)) return 'The school is busy this week';
  return horseFree(g,t) ?? riderBusy(g,rider,p);
}
export function fitReins(g:Game,id:string,rider:string):YardAction {
  const why=whyNoReins(g,id,rider);
  if(why) return no(why);
  const t=thingIn(g.armoury,id);
  if(!isHorse(t)) return no('Choose a horse');
  const k=knightIn(g.house,rider)!, turn=turnOf(g.house);
  const work=duty(g.house,rider,id,`Schooling reins with ${t.horse.name}`);
  if(!work.ok) return work;
  const away={why:'schooling' as const,until:turn+1};
  const things=g.armoury.things.map(a=>a===t?{...a,used:turn,away,horse:{...t.horse,tired:tireBy(t.horse.tired,T.effort)}}:a);
  return finishOrder({...g,house:work.house,armoury:{...g.armoury,things}},'tack',
    `Schooling reins for ${k.name} and ${t.horse.name} · one week`,{fitting:{horse:id,rider}});
}

/** A wool pad is a second introduction if the first handler is away. The keeper never creates a free lesson. */
export function fitPad(g:Game,rider:string):YardAction {
  const p=youngster(g), b=readyFood(g,'yard'), turn=turnOf(g.house);
  if(!p || yardStage(g)!=='ground' || p.pad || b?.kind!=='sheep') return no('A growing foal and the first fleece are needed in week 9');
  if(schoolBusy(g,turn)) return no('The yard is teaching another pair this week');
  const why=riderBusy(g,rider,p);
  if(why) return no(why);
  const k=knightIn(g.house,rider)!, title=`Fitting a wool pad for ${p.name}`;
  const work=duty(g.house,rider,p.id,title);
  if(!work.ok) return work;
  const cloth=useBatch({...g,house:work.house},'yard',`First fleece for ${p.name}`);
  if(!cloth.ok) return cloth;
  return inYard(cloth.game,{...p,pad:{id:rider,name:k.name,maker:b.maker,turn}},
    `${k.name} fits ${p.name} with a wool pad. One step towards trust when the foal grows up.`);
}
