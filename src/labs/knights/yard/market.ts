// Visits are a function of the week. Only deals change the stock and the visitor's memory.
import { TRADE, VISITORS } from './marketWords';
import { GEAR } from './trailWords';
import { YARD } from './tuning';
import type { Animal, Deals, Gear, Lesson, Species, Trader, Yard } from './types';
import { FAMILY, WHY } from './words';
import { find, nameProblem, record, rooms, skill, unavailable } from './yard';

const T = YARD.market;
const route: readonly Trader[] = ['beast', 'gear', 'horse'];
export const visitAt = (week: number) => Math.floor((week - 1) / T.stay);
export interface Ticket { visit: number; slot: number }
export interface Stock extends Ticket {
  price: number;
  name: string;
  sold: boolean;
  goods: { animal: Animal } | { gear: Gear; count: number };
}
type Request = { species: Species; skill?: Lesson };

function request(trader: Trader, returning: boolean): Request {
  if (trader === 'horse') return returning ? { species: 'horse', skill: 1 } : { species: 'horse' };
  if (trader === 'beast') return { species: returning ? 'falcon' : 'hound', skill: 0 };
  return { species: returning ? 'hound' : 'falcon', skill: 1 };
}
export function wanted(r: Request): string {
  if (r.skill === undefined) return 'Home-bred horse with a lesson';
  return 'A ' + r.species + ' with ' + FAMILY[r.species].skills[r.skill] + ' ' + T.skill + '+';
}

type Pedigree = Pick<Animal, 'name' | 'species' | 'coat' | 'habit' | 'gifts'>;

function load(y: Yard, deals: Deals, trader: Trader, returning: boolean): Stock[] {
  const stock: Stock[] = [], { visit } = deals;
  const add = (price: number, name: string, goods: Stock['goods']): void => {
    const slot = stock.length;
    stock.push({ visit, slot, name, price, goods, sold: deals.bought.includes(slot) });
  };
  const supply = (gear: Gear, count: number) => add(T[gear] * count, GEAR[gear] + (count === 1 ? '' : ' ×' + count), { gear, count });
  const bring = (price: number, a: Pedigree): void => {
    const id = 'market-' + visit + '-' + stock.length;
    let name = a.name, serial = 2;
    while (nameProblem(y, name, id)) name = a.name + ' ' + serial++;
    add(price, name, { animal: { ...a, id, name, born: 0, restsUntil: 0, worth: Math.floor(price * T.sellsFor) } });
  };
  if (trader === 'gear') {
    supply('net', returning ? 3 : 2);
    supply('bait', returning ? 2 : 3);
  } else if (trader === 'beast') {
    supply(returning ? 'net' : 'bait', 1);
    if (returning) bring(T.hound, { species: 'hound', name: 'Pepper', coat: 'black', habit: 'boots', gifts: [4, 5] });
    else bring(T.falcon, { species: 'falcon', name: 'Moonpie', coat: 'white', habit: 'shiny', gifts: [5, 4] });
  } else {
    const { from, to } = T.horse;
    if (returning) {
      bring(from, { species: 'horse', name: 'Pebble', coat: 'dun', habit: 'puddles', gifts: [3, 4] });
      bring(to, { species: 'horse', name: 'Minnow', coat: 'grey', habit: 'sighs', gifts: [5, 5] });
    } else {
      bring(from, { species: 'horse', name: 'Thunder', coat: 'black', habit: 'goose', gifts: [4, 3] });
      bring((from + to) / 2, { species: 'horse', name: 'Custard', coat: 'palomino', habit: 'gates', gifts: [4, 5] });
    }
  }
  return stock;
}

export function wagon(y: Yard) {
  const visit = visitAt(y.week), trader = route[visit % route.length]!;
  const deals: Deals = y.deals.visit === visit ? y.deals : { visit, bought: [], request: 'open', memory: y.deals.memory };
  const guest = VISITORS[trader], last = (visit + 1) * T.stay, returning = Math.floor(visit / route.length) % 2 === 1;
  const deal = deals.memory[trader], traded = deals.bought.length > 0 || deals.request === 'done';
  return {
    trader, visit, deals, guest, last, stock: load(y, deals, trader, returning),
    hello: traded ? guest.thanks : deal ? guest.return(deal) : guest.hello, quote: returning ? guest.next : guest.wants,
    request: request(trader, returning), next: VISITORS[route[(visit + 1) % route.length]!].name,
  };
}

export function blocked(y: Yard, s: Stock): string | null {
  if (y.pending) return WHY.missing;
  if (s.visit !== visitAt(y.week)) return TRADE.over;
  if (s.sold || (y.deals.visit === s.visit && y.deals.bought.includes(s.slot))) return TRADE.sold;
  if ('animal' in s.goods && rooms(y, s.goods.animal.species).free < 1) return TRADE.room;
  return y.crowns < s.price ? WHY.poor : null;
}

/** Never take a price, an animal or an available quantity from a stale card. */
export function buy(y: Yard, ticket: Ticket): Yard {
  const { visit, deals, trader, stock } = wagon(y), item = stock[ticket.slot];
  if (!item || ticket.visit !== visit || blocked(y, item)) return y;
  const { goods } = item;
  const memory = 'animal' in goods ? item.name : goods.gear === 'bait' ? 'that bait' : 'the nets';
  const next = { ...y, crowns: y.crowns - item.price,
    deals: { ...deals, bought: [...deals.bought, item.slot], memory: { ...deals.memory, [trader]: memory } } };
  if ('animal' in goods) return { ...next, animals: [...y.animals, goods.animal] };
  return { ...next, provisions: { ...y.provisions, [goods.gear]: y.provisions[goods.gear] + goods.count } };
}

export function matches(y: Yard): Animal[] {
  const { request: r, deals } = wagon(y);
  if (deals.request !== 'open') return [];
  return y.animals.filter((a) => a.species === r.species && !unavailable(y, a) &&
    (r.skill === undefined ? a.parents && a.lesson !== undefined : skill(a, r.skill) >= T.skill));
}

function transfer(y: Yard, a: Animal, buyer: string, crowns: number): Yard {
  const sale = { buyer, week: y.week, crowns };
  return { ...record(y, { ...a, sale }), crowns: y.crowns + crowns };
}

/** The standing offer in the book. A visitor pays more, but only for a live request. */
export function sell(y: Yard, id: string): Yard {
  const a = find(y, id);
  if (!a || unavailable(y, a)) return y;
  return transfer(y, a, FAMILY[a.species].buyer, a.worth);
}

export function answer(y: Yard, visit: number, id: string | null): Yard {
  const w = wagon(y), { trader, deals } = w;
  if (y.pending || visit !== w.visit || deals.request !== 'open') return y;
  if (id === null) return { ...y, deals: { ...deals, request: 'declined' } };
  const a = matches(y).find((p) => p.id === id);
  if (!a) return y;
  return { ...transfer(y, a, w.guest.name, a.worth + T.premium),
    deals: { ...deals, request: 'done', memory: { ...deals.memory, [trader]: a.name } } };
}
