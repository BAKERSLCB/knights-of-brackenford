// The stud book belongs to the house, alongside its armoury. An old save opens an empty book.
import { ARMOURY_TUNING, horseLegs, isHorse, thingIn, whyNotUse, type HorseThing } from '../armoury';
import { BRINGS } from '../families';
import { knightIn, note, SEASON, spend, turnOf, WAGES } from '../house';
import { checkBook, cross, filed, firstLead, fitFor, founder, guests, invitations, related, STUD as T, TRACKS, visitors, type Aim, type Page, type Sex, type Track } from '../stud';
import { questDef } from '../quests';
import { bids } from './buyers';
import { helps } from './brings';
import { payOwner, rivalVisits } from './visits';
import { isOut, yardOf } from './smith';
import type { System } from './system';
import type { Game } from './systems';

export type YardAction = { ok: true; game: Game } | { ok: false; message: string };
export const stud: System<Game, 'stud'> = {
  id: 'stud',
  fresh: () => ({ pages: [], plan: null }),
  check: checkBook,
  steps: [{id:'stud-search',when:'quests',run:g=>{
    if (g.stud.search) return g;
    for (const n of g.quests.news) if (n.kind==='returned' && n.success && n.party[0] && questDef(n.questId).kind==='search') {
      const search={turn:turnOf(g.house),title:questDef(n.questId).title,rider:n.party[0].name};
      const stud={...g.stud,search}, invite=invitations(stud)[0];
      return {...g,stud,house:note(g.house,{what:'news',text:`${invite.why} ${invite.horse.name} may now visit your stud.`})};
    }
    return g;
  }}],
  screens: [{ id: 'stud', label: 'Stud book', place: 'inside', at: 'stables',
    when: g => turnOf(g.house) >= ARMOURY_TUNING.opens,
    notice: g => {
      const f = g.brings.foal, w = g.house.week;
      if (f) {
        if (Math.ceil(f.born / SEASON.weeks) < g.house.season) return `A stall for ${f.horse.name}`;
        if (!f.page?.foster && w >= T.leadFrom && w < T.groundwork) return `Lead ${f.horse.name}`;
        if (!f.page?.ground && w >= T.groundwork && w < T.wean) return `Teach ${f.horse.name}`;
        if (g.farm.foalOats && f.page?.id===g.farm.foalOats && w >= T.wean) return `Saddle ${f.horse.name}`;
      }
      const bid=bids(g)[0];
      if (bid) return `An offer for ${bid.name}`;
      if (!f && !g.stud.plan && coveringTime(g) && rivalVisits(g).some(v=>!v.why)) return 'A rival’s horse';
      return !f && !g.stud.plan && coveringTime(g) && (w === T.winter || w === T.blossom) ? 'Book a foal' : null;
    },
    load: () => import('../ui/screens/stud') }],
};

/** Ledger first. The original founders and old saves do not need a migration to ride. */
export function papers(g: Game, id: string): Page | undefined {
  const known = g.stud.pages.find(p => p.id === id) ?? [...visitors,...guests].find(p => p.id === id);
  if (known) return known;
  const t = thingIn(g.armoury, id);
  if (isHorse(t)) return founder(id, t.horse);
  const old = g.armoury.field?.find(f => f.id === id);
  return old ? founder(id, { ...old, since: old.turn }) : rivalVisits(g).find(c=>c.page.id===id)?.page;
}

export const horseFree = (g: Game, t: HorseThing): string | null => {
  if (isOut(g, t.id)) return 'Away at a tournament';
  const turn = turnOf(g.house), why = whyNotUse(t,turn);
  return why ?? (horseLegs(t) === 'tired' ? 'Tired. Give this horse a week off' : null);
};
export const keepEntry = (g: Game, cost: number): string | null =>
  !cost ? null : g.house.owed ? 'Pay the knights first' :
    g.house.crowns < cost + WAGES.leave ? `Need ${cost + WAGES.leave - g.house.crowns} more crowns to keep ${WAGES.leave} for entries` : null;

export interface Candidate {
  page: Page;
  from: 'home' | 'field' | 'visitor' | 'rival';
  fee: number;
  why: string | null;
}
/** The only places you can actually get a horse for a mating. A page by itself grants no ownership. */
export function studList(g: Game, sex: Sex): Candidate[] {
  const turn = turnOf(g.house), list: Candidate[] = [];
  for (const t of g.armoury.things.filter(isHorse)) {
    const page = papers(g,t.id)!, word = t.horse.promised;
    const pledged = word && word.until >= turn ? `Promised to ${knightIn(g.house, word.to)?.name ?? 'another rider'}` : null;
    if (page.sex === sex) list.push({ page, from: 'home', fee: 0, why: horseFree(g,t) ?? pledged });
  }
  for (const f of g.armoury.field ?? []) {
    if (f.died || turn - f.turn > SEASON.weeks * T.atGrass) continue;
    const page = papers(g,f.id)!;
    if (page.sex === sex) list.push({ page, from: 'field', fee: 0, why: null });
  }
  const available=invitations(g.stud).filter(i=>i.open).map(i=>i.horse);
  for (const page of [...visitors,...available]) if (page.sex === sex) {
    list.push({ page, from: 'visitor', fee: sex === 'mare' ? T.dam : T.sire, why: null });
  }
  return [...list,...rivalVisits(g).filter(v=>v.page.sex===sex)];
}

export const keeperFee = (g: Game): number => helps(g,'harrow') ? 0 : yardOf(g).stables ? T.withStables : T.keep;
export function coveringTime(g: Game): boolean {
  const { week } = g.house;
  return turnOf(g.house) >= T.opens && (week >= T.winter || week <= T.blossom);
}
export interface Quote {
  why: string | null;
  due: number;
  fee: number;
  foal?: Page;
}
/** Show every term before taking any money. Even in the off-season, let the player plan the next pairing. */
export function coverQuote(g: Game, dam: string, sire: string): Quote {
  const { house: h } = g;
  const due = (h.season - (h.week <= T.blossom && h.season > 1 ? 1 : 0)) * SEASON.weeks + BRINGS.harrow.week;
  const a = studList(g,'mare').find(m => m.page.id === dam), b = studList(g,'stallion').find(s => s.page.id === sire);
  if (!a || !b) return { due, fee: 0, why: 'Choose a mare and a stallion still here' };
  const fee = keeperFee(g) + a.fee + b.fee;
  if ((a.from==='rival' || b.from==='rival') && ![a,b].some(c=>c.from==='home'||c.from==='field'))
    return { due, fee, why: 'Pair a rival’s horse with one of your own, in the stable or at grass' };
  if (related(g.stud.pages,a.page,b.page)) return { due, fee, why: `${a.page.name} and ${b.page.name} are too closely related. Choose another family` };
  const taken = [...g.armoury.things.flatMap(t => t.horse?.name ?? []), ...g.stud.pages.map(p => p.name), ...[...visitors,...guests].map(p => p.name)];
  const foal = cross(h.seed,due,a.page,b.page,taken);
  const why = g.stud.plan ? 'A foal is already booked' : g.brings.foal ? 'One youngster at a time. Make room in the stable' :
    !coveringTime(g) ? 'Book in weeks 10–12 or the following weeks 1–2' : a.why ?? b.why ?? keepEntry(g,fee);
  return { due, fee, why, foal };
}

export function bookCover(g: Game, dam: string, sire: string, aim?: Aim): YardAction {
  const { why, foal:forecast, fee, due } = coverQuote(g,dam,sire);
  if (why || !forecast) return { ok: false, message: why ?? 'No pairing available' };
  const k=aim && knightIn(g.house,aim.rider);
  if(aim && (!k || !TRACKS.includes(aim.track)))return {ok:false,message:'Choose a house knight and one lesson for the keeper’s note'};
  const foal=aim && k ? {...forecast,aim:{rider:k.id,name:k.name,track:aim.track}} : forecast;
  const guest=rivalVisits(g).find(c=>c.page.id===dam || c.page.id===sire);
  const a = papers(g,dam)!, b = papers(g,sire)!, text = `${a.name} and ${b.name} · foal due at the end of week ${BRINGS.harrow.week}`;
  const paid = spend(g.house,fee,text);
  if (!paid.ok) return paid;
  const things = g.armoury.things.map(t => t.id === dam || t.id === sire
    ? { ...t, away: { why: 'brood' as const, until: (t.id === dam ? due : turnOf(g.house)) + 1 } } : t);
  const pages = filed(filed(g.stud.pages,a),b);
  const settled=guest?payOwner(g,guest,due):g;
  return { ok: true, game: { ...settled, house: fee ? paid.house : note(paid.house,{ what: 'news', text }),
    armoury: { ...g.armoury, things }, stud: { ...g.stud, pages, plan: { due, fee, foal } } } };
}

export interface PairIdea {
  why: string;
  dam: Page;
  sire: Page;
  foal: Page;
  fee: number;
  away: number;
  edge: number;
  trust: number;
}

/** The same forecast as the booking desk. Compare a first lesson before groundwork, mastery and familiarity. */
export function suggestPairs(g:Game,rider:string,track:Track): PairIdea[] {
  const k=knightIn(g.house,rider);
  if (!k || !TRACKS.includes(track) || !coveringTime(g) || g.stud.plan || g.brings.foal) return [];
  const all: PairIdea[]=[], stallions=studList(g,'stallion');
  for (const a of studList(g,'mare')) for (const b of stallions) {
    if (a.why || b.why) continue;
    const {why,foal,fee}=coverQuote(g,a.page.id,b.page.id);
    if (why || !foal) continue;
    const away=Number(a.from==='home')+Number(b.from==='home');
    const {edge}=fitFor(foal,track,k.stats,false);
    all.push({dam:a.page,sire:b.page,foal,fee,away,edge,trust:firstLead(foal,k).steps,why:''});
  }
  const best=(a:PairIdea,b:PairIdea)=>b.edge-a.edge || b.trust-a.trust || a.fee-b.fee || a.away-b.away;
  const choices=new Set<PairIdea>();
  const record=(idea:PairIdea | undefined,why:string)=>{
    if(!idea || choices.has(idea)) return;
    idea.why=why; choices.add(idea);
  };
  record(all.sort(best)[0],'Strongest first lesson');
  record(all.sort((a,b)=>a.fee-b.fee || best(a,b))[0],'Lowest fee');
  record(all.filter(p=>p.away===0).sort(best)[0],'Keep every mount');
  if (choices.size<3) record(all.filter(p=>!choices.has(p) && p.trust>T.handling).sort(best)[0],'Kindred spirit');
  return Array.from(choices);
}

/** Coming from a particular horse's papers, keep that horse selected and try an unrelated partner first. */
export function partnerFor(g:Game,id:string):{dam:string;sire:string}|undefined {
  const p=papers(g,id);
  if(!p || !studList(g,p.sex).some(c=>c.page.id===id)) return;
  const candidates=studList(g,p.sex==='mare'?'stallion':'mare').filter(c=>
    (!(p.invitation || p.sale) || c.from==='home' || c.from==='field') && !related(g.stud.pages,p,c.page));
  const partner=candidates.find(c=>!c.why) ?? candidates[0];
  if (!partner) return;
  return p.sex==='mare'?{dam:id,sire:partner.page.id}:{dam:partner.page.id,sire:id};
}
