import { paddock } from '../../../art/knights/yard';
import { provision, visitor } from '../../../art/knights/yard/visitors';
import { toCanvas } from '../canvas';
import { help } from './field';
import { answer, blocked, buy, matches, wagon, wanted, type Stock } from './market';
import { TRADE } from './marketWords';
import { act, animalPic, giftLine, list, p, pick, row, type Page } from './parts';
import { trail } from './trailPages';
import { GEAR } from './trailWords';
import { YARD as T } from './tuning';
import type { Animal, Yard } from './types';
import { FAMILY, HABIT, kind } from './words';
import { find, rooms } from './yard';

const preview = (a: Animal) => ({
  art: paddock(a), caption: kind(a) + ' · ' + giftLine(a, true), note: HABIT[a.habit],
});

export const market: Page = ({ y, open, next }) => {
  const w = wagon(y), { guest, deals, hello, last } = w, count = matches(y).length;
  const ask = deals.request === 'open', end = last === y.week;
  const state = ask ? 'Wanted · ' + wanted(w.request) : deals.request === 'done' ? TRADE.done : TRADE.declined;
  const label = !count ? 'View request' : 'View request · ' + count + (count === 1 ? ' match' : ' matches');
  const dates = end ? 'Last day' : 'Just arrived · Last day in week ' + last;
  return {
    title: guest.name, art: visitor(w.trader), caption: guest.shop, note: hello,
    body: [
      p(dates + ' · ' + w.next + ' next', end ? 'yd-warn' : ''),
      row(...w.stock.map((s) => pick(s.name, s.sold ? TRADE.sold : s.price + ' crowns', () => open(inspectStock(s)), {
        disabled: s.sold, picture: 'animal' in s.goods ? animalPic(s.goods.animal) : toCanvas(provision(s.goods.gear)),
      }))),
      p(state, ask ? 'yd-bright' : 'yd-good'),
    ],
    tools: [act('Next week', next)],
    actions: ask ? [act(label, () => open(request), true)] : [],
  };
};

function about(y: Yard, goods: Stock['goods']): string {
  if ('animal' in goods) {
    const { species } = goods.animal, { used, limit } = rooms(y, species);
    const info = species === 'horse' ? 'Ready to ride or breed.' : 'Ready to scout or breed.';
    return info + ' ' + used + ' of ' + limit + ' ' + FAMILY[species].shelter + ' in use.';
  }
  const { gear, count } = goods, info = gear === 'bait' ? 'Best in the wood.' : 'Best in the marsh.';
  return info + ' Covers ' + (count === 1 ? 'one trip' : count + ' trips') + '. You have ' + y.provisions[gear] + ' in store.';
}

function inspectStock(s: Stock): Page {
  return ({ y, open, change }) => {
    const { goods, name, price } = s, w = wagon(y), why = blocked(y, s);
    const subject = 'animal' in goods ? preview(goods.animal) : {
      art: visitor(w.trader), caption: w.guest.name + ' · ' + w.guest.shop, note: w.hello,
    };
    const detail = about(y, goods);
    const confirm = () => {
      const next = buy(y, s);
      if (next !== y) change(next, bought(s));
    };
    return {
      ...subject, title: 'Buy ' + name + '?',
      body: [p(detail), p(price + ' crowns · ' + y.crowns + ' in your purse', 'yd-bright'),
        why ? p(why, 'yd-warn') : p('After the trade you’ll have ' + (y.crowns - price) + ' crowns.', 'yd-good')],
      actions: [act('Back', () => open(market)), act('Buy • ' + price, confirm, true, !!why)],
    };
  };
}

function bought(s: Stock): Page {
  return ({ y, open, visit, inspect }) => {
    const { goods } = s, w = wagon(y), a = 'animal' in goods ? find(y, goods.animal.id) : undefined;
    const stock = 'gear' in goods ? GEAR[goods.gear] + ' in store · ' + y.provisions[goods.gear] : s.name + ' is home.';
    const place = 'gear' in goods && goods.gear === 'net' ? 'marsh' : 'wood';
    return {
      title: 'A fair trade', art: visitor(w.trader), caption: w.guest.name, note: w.hello,
      body: [p(stock, 'yd-good'), p('Spent ' + s.price + ' crowns. You have ' + y.crowns + ' left.')],
      actions: [act('Market stall', () => open(market)), a ? act('Meet ' + a.name, () => inspect(a), true) :
        act('Take on trail', () => visit('trail', trail(undefined, place)), true)],
    };
  };
}

const request: Page = ({ y, open, change }) => {
  const w = wagon(y), offered = matches(y), premium = T.market.premium;
  return {
    title: wanted(w.request), art: visitor(w.trader), caption: w.guest.name, note: w.quote,
    body: [
      p('For one animal only · ' + premium + ' crowns above the usual offer.'),
      offered.length ? list(...offered.map((a) => pick(a.name, (a.worth + premium) + ' crowns', () => open(bid(a)), { picture: animalPic(a) }))) :
        p(TRADE.empty, 'yd-warn'),
    ],
    actions: [act('Back', () => open(market)), act('Decline request', () => change(answer(y, w.visit, null)))],
  };
};

function bid(a: Animal): Page {
  return ({ y, open, change }) => {
    const w = wagon(y), offer = a.worth + T.market.premium;
    const loss = a.species === 'horse' ? 'No more rides or foals.' :
      a.species === 'hound' ? 'Lose +' + help(a, 'wood', 'bait') + ' with bait in the wood.' :
        'Lose +' + help(a, 'marsh', 'net') + ' with nets on the marsh.';
    const sell = () => {
      const next = answer(y, w.visit, a.id);
      if (next !== y) change(next, sold(a.id));
    };
    return {
      ...preview(a), title: 'Part with ' + a.name + '?',
      body: [p(w.guest.name + ' offers ' + offer + ' crowns.', 'yd-bright'),
        p('Leaves your yard for good. ' + loss, 'yd-warn'), p('Your purse · ' + y.crowns + ' → ' + (y.crowns + offer) + ' crowns')],
      actions: [act('Keep', () => open(request)), act('Sell • ' + offer, sell, true)],
    };
  };
}
function sold(id: string): Page {
  return ({ y, open, inspect }) => {
    const a = find(y, id)!, sale = a.sale!;
    return {
      title: 'Off to a new home', art: visitor(wagon(y).trader), caption: sale.buyer, note: a.name + ' stays in the family book.',
      body: [p('Sold ' + a.name + ' for ' + sale.crowns + ' crowns.', 'yd-good'), p(y.crowns + ' crowns in your purse.')],
      actions: [act('Family', () => inspect(a)), act('Market stall', () => open(market), true)],
    };
  };
}
