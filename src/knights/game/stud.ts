// The stud book belongs to the house, alongside its armoury. An old save opens an empty book.
import { ARMOURY_TUNING, horseLegs, isHorse, thingIn, whyNotUse, type HorseThing } from '../armoury';
import { BRINGS } from '../families';
import { knightIn, note, SEASON, spend, turnOf, WAGES } from '../house';
import { checkBook, cross, filed, founder, related, STUD as T, visitors, type Page, type Sex } from '../stud';
import { helps } from './brings';
import { isOut, yardOf } from './smith';
import type { System } from './system';
import type { Game } from './systems';

export type YardAction = { ok: true; game: Game } | { ok: false; message: string };
export const stud: System<Game, 'stud'> = {
  id: 'stud',
  fresh: () => ({ pages: [], plan: null }),
  check: checkBook,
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
      return !f && !g.stud.plan && coveringTime(g) && (w === T.winter || w === T.blossom) ? 'Book a foal' : null;
    },
    load: () => import('../ui/screens/stud') }],
};

/** Ledger first. The original founders and old saves do not need a migration to ride. */
export function papers(g: Game, id: string): Page | undefined {
  const known = g.stud.pages.find(p => p.id === id) ?? visitors.find(p => p.id === id);
  if (known) return known;
  const t = thingIn(g.armoury, id);
  if (isHorse(t)) return founder(id, t.horse);
  const old = g.armoury.field?.find(f => f.id === id);
  return old && founder(id, { ...old, since: old.turn });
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
  from: 'home' | 'field' | 'visitor';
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
  for (const page of visitors) if (page.sex === sex) {
    list.push({ page, from: 'visitor', fee: sex === 'mare' ? T.dam : T.sire, why: null });
  }
  return list;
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
  if (related(g.stud.pages,a.page,b.page)) return { due, fee, why: 'Too closely related. Choose another family' };
  const taken = [...g.armoury.things.flatMap(t => t.horse?.name ?? []), ...g.stud.pages.map(p => p.name), ...visitors.map(p => p.name)];
  const foal = cross(h.seed,due,a.page,b.page,taken);
  const why = g.stud.plan ? 'A foal is already booked' : g.brings.foal ? 'One youngster at a time. Make room in the stable' :
    !coveringTime(g) ? 'Book in weeks 10–12 or the following weeks 1–2' : a.why ?? b.why ?? keepEntry(g,fee);
  return { due, fee, why, foal };
}

export function bookCover(g: Game, dam: string, sire: string): YardAction {
  const { why, foal, fee, due } = coverQuote(g,dam,sire);
  if (why || !foal) return { ok: false, message: why ?? 'No pairing available' };
  const a = papers(g,dam)!, b = papers(g,sire)!, text = `${a.name} and ${b.name} · foal due at the end of week ${BRINGS.harrow.week}`;
  const paid = spend(g.house,fee,text);
  if (!paid.ok) return paid;
  const things = g.armoury.things.map(t => t.id === dam || t.id === sire
    ? { ...t, away: { why: 'brood' as const, until: (t.id === dam ? due : turnOf(g.house)) + 1 } } : t);
  const pages = filed(filed(g.stud.pages,a),b);
  return { ok: true, game: { ...g, house: fee ? paid.house : note(paid.house,{ what: 'news', text }),
    armoury: { ...g.armoury, things }, stud: { pages, plan: { due, fee, foal } } } };
}
