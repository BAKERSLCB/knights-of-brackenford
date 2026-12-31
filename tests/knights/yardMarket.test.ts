import { describe, expect, it } from 'vitest';
import { visitor } from '../../src/art/knights/yard/visitors';
import { ARMOURY_TUNING } from '../../src/knights/armoury/tuning';
import { answer, blocked, buy, matches, sell, wagon } from '../../src/labs/knights/yard/market';
import { TRADE } from '../../src/labs/knights/yard/marketWords';
import { defaultPlan, resolveTrip, settle } from '../../src/labs/knights/yard/trail';
import { YARD as T } from '../../src/labs/knights/yard/tuning';
import { WHY } from '../../src/labs/knights/yard/words';
import { advance, breed, find, rooms, startYard, teach } from '../../src/labs/knights/yard/yard';

describe('travelling stalls in one practice yard', () => {
  const y = startYard(12), first = wagon(y), bait = first.stock[0]!, bird = first.stock[1]!;

  it('visits for two weeks, changes the load on return and remembers a deal', () => {
    const seen = new Set<number>();
    for (const [i, trader] of (['beast', 'gear', 'horse'] as const).entries()) {
      const here = advance(y, i * 2), current = wagon(here), back = wagon(advance(here, 6));
      expect(current).toMatchObject({ trader, visit: i, last: here.week + 1 });
      expect(wagon(advance(here))).toEqual(current);
      expect(back.trader).toBe(trader);
      expect(back.stock.map((s) => s.name)).not.toEqual(current.stock.map((s) => s.name));
      expect(back.request).not.toEqual(current.request);
      expect(back.hello).toBe(current.hello);
      const frame = visitor(trader)(0);
      seen.add(frame.data.reduce((n, c) => (Math.imul(n, 31) + c) >>> 0, 0));
    }
    expect(seen.size).toBe(3);
    const sold = answer(y, first.visit, 'biscuit');
    const later = buy(advance(sold, 2), wagon(advance(sold, 2)).stock[0]!);
    expect(wagon(advance(later, 4)).hello).toContain('Biscuit');
  });

  it('pays for bait once, uses it to find a hound, then makes a single trade on the last day', () => {
    const ready = buy(y, bait);
    expect(ready.crowns).toBe(203);
    expect(ready.provisions.bait).toBe(1);
    expect(buy(ready, bait)).toBe(ready);
    expect(blocked(ready, bait)).toBe(TRADE.sold);
    const caught = resolveTrip(ready, defaultPlan(ready, 'wood'), 'watch', 0)!.yard;
    expect(caught).toMatchObject({ week: 2, crowns: 203, provisions: { bait: 0 } });
    expect(buy(caught, bird)).toBe(caught);
    expect(answer(caught, first.visit, 'biscuit')).toBe(caught);
    const owned = settle(caught, caught.pending!.id, 'Truffle');
    expect(buy(owned, bait)).toBe(owned);
    expect(matches(owned).map((a) => a.name)).toEqual(['Biscuit', 'Truffle']);
    const sold = answer(owned, first.visit, caught.pending!.id);
    expect(sold.crowns).toBe(239);
    expect(matches(sold)).toEqual([]);
    expect(answer(sold, first.visit, 'biscuit')).toBe(sold);
    expect(answer(sold, first.visit, caught.pending!.id)).toBe(sold);
    expect(sell(sold, caught.pending!.id)).toBe(sold);
    expect(find(sold, caught.pending!.id)!.sale).toEqual({ buyer: first.guest.name, week: 2, crowns: 36 });
    expect(rooms(sold, 'hound')).toEqual(rooms(y, 'hound'));
    // A refresh starts with the original purse, animals and unsold stock.
    expect(startYard(12)).toEqual(y);
    expect(wagon(startYard(12))).toEqual(first);
    expect(y.crowns).toBe(215);
  });

  it('rejects unavailable animals, wrong skills, old prices, repeat orders and trade after expiry', () => {
    for (const id of ['unknown', 'pipkin', 'dart', 'bramble', 'loan']) expect(answer(y, 0, id)).toBe(y);
    const resting = breed(y, ['biscuit', 'pipkin']);
    expect(answer(resting, 0, 'biscuit')).toBe(resting);
    const sold = sell(y, 'biscuit');
    expect(answer(sold, 0, 'biscuit')).toBe(sold);
    expect(buy(y, { visit: 0, slot: 77 })).toBe(y);
    const changed = { ...bait, price: -100, goods: bird.goods };
    expect(buy(y, changed)).toEqual(buy(y, bait));
    for (const after of [2, 6, 12]) {
      const away = advance(y, after);
      expect(blocked(away, bird)).toBe(TRADE.over);
      expect(buy(away, bird)).toBe(away);
      expect(answer(away, 0, 'biscuit')).toBe(away);
      expect(answer(away, 0, null)).toBe(away);
    }
    const refused = answer(y, 0, null);
    expect(answer(refused, 0, 'biscuit')).toBe(refused);
    expect(refused.crowns).toBe(y.crowns);
    expect(refused.animals).toBe(y.animals);
    expect(wagon(advance(refused)).deals.request).toBe('declined');
    expect(wagon(advance(refused, 2)).deals.request).toBe('open');
  });

  it('shares stall and purse limits, keeps unique names and retains relatives after a sale', () => {
    const full = { ...y, pens: 4 }, poor = { ...y, crowns: bird.price - 1 };
    expect(blocked(full, bird)).toBe(TRADE.room);
    expect(buy(full, bird)).toBe(full);
    expect(blocked(poor, bird)).toBe(WHY.poor);
    expect(buy(poor, bird)).toBe(poor);
    const aunt = advance(y, 4), noStall = { ...aunt, stalls: 3 };
    expect(buy(noStall, wagon(aunt).stock[0]!)).toBe(noStall);
    expect(matches(aunt)).toEqual([]);
    const born = breed(y, ['bramble', 'pudding']), child = born.animals[born.animals.length - 1]!;
    const grown = advance(teach(born, child.id, 'Thunder', 0), 2);
    const horse = wagon(grown).stock[0]!;
    expect(horse.name).toBe('Thunder 2');
    expect(matches(grown).map((a) => a.id)).toEqual([child.id]);
    const sold = answer(grown, horse.visit, child.id);
    expect(find(sold, child.id)!.parents).toEqual(child.parents);
    const bought = buy(sold, horse);
    expect(bought.crowns).toBe(grown.crowns + child.worth + T.market.premium - horse.price);
    expect(rooms(bought, 'horse')).toEqual(rooms(grown, 'horse'));
    expect(buy(bought, horse)).toBe(bought);
  });

  it('never pays the purchase price on resale, even with a request premium', () => {
    let animals = 0, supplies = 0;
    for (let i = 0; i < 6; i++) {
      const visit = advance({ ...y, crowns: ARMOURY_TUNING.horse.to }, 2 * i);
      for (const stock of wagon(visit).stock) {
        const bought = buy(visit, stock), { goods, price } = stock;
        expect(bought.crowns).toBe(visit.crowns - price);
        if ('animal' in goods) {
          animals++;
          const a = goods.animal;
          if (a.species === 'horse') {
            expect(price).toBeGreaterThanOrEqual(ARMOURY_TUNING.horse.from);
            expect(price).toBeLessThanOrEqual(ARMOURY_TUNING.horse.to);
          }
          expect(a.worth).toBe(Math.floor(price * ARMOURY_TUNING.sellsFor));
          expect(sell(bought, a.id).crowns + T.market.premium).toBeLessThan(visit.crowns);
        } else {
          supplies++;
          expect(bought.provisions[goods.gear]).toBe(goods.count);
          expect(price).toBeLessThan(T.trail.cost[goods.gear] * goods.count);
        }
      }
    }
    expect([animals, supplies]).toEqual([6, 6]);
    const purchased = advance(buy(y, bird), 2);
    expect(answer(purchased, 1, 'market-0-1').crowns).toBe(215 - 84 + 42 + 12);
  });
});
