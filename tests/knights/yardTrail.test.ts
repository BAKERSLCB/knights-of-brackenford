import { describe, expect, it } from 'vitest';
import { defaultPlan, resolveTrip, settle, stopTrip, tracks } from '../../src/labs/knights/yard/trail';
import { TRAIL_WORDS as SAY } from '../../src/labs/knights/yard/trailWords';
import { sell } from '../../src/labs/knights/yard/market';
import { advance, breed, find, rooms, startYard, teach } from '../../src/labs/knights/yard/yard';

describe('a week on the trail', () => {
  const y = startYard(12), party = defaultPlan(y, 'wood'), { companion: _, ...alone } = party;
  const { site } = tracks(y, 'wood');

  it('holds the same quarry for different approaches and compares Biscuit to going alone', () => {
    expect(party).toMatchObject({ rider: 'torra', mount: 'pudding', companion: 'biscuit', gear: 'bait' });
    expect(site).toBe(0);
    const quiet = resolveTrip(y, party, 'watch', site)!;
    expect(quiet).toEqual(resolveTrip(y, party, 'watch', site));
    expect(quiet.result).toMatchObject({ ending: 'found', right: true, extra: 18 });
    expect(resolveTrip(y, party, 'watch', 1)!.result.ending).toBe('escaped');
    expect(resolveTrip(y, alone, 'watch', site)!.result.ending).toBe('escaped');
    expect(resolveTrip(y, alone, 'close', site)!.result.ending).toBe('found');
    const wrongHorse = resolveTrip(y, { ...party, mount: 'loan' }, 'watch', site)!;
    expect(wrongHorse.result.chance).toBeLessThan(quiet.result.chance);
  });

  it('charges a retreat, loses no roster member on an escape and heals a hurt before the next outing', () => {
    const retreat = resolveTrip(y, party, 'retreat', site)!;
    expect(retreat.yard).toMatchObject({ week: 2, crowns: 199, animals: y.animals });
    expect(retreat.result).toMatchObject({ ending: 'retreated', fee: 16, hurt: false });
    expect(resolveTrip(retreat.yard, party, 'retreat', site)).toBeNull();
    const miss = resolveTrip(y, party, 'close', 1)!;
    expect(miss.result).toMatchObject({ ending: 'escaped', hurt: true });
    expect(miss.yard.pending).toBeUndefined();
    expect(defaultPlan(miss.yard, 'wood').rider).toBe('cael');
    expect(stopTrip(miss.yard, { ...party, week: 2 })).toBe(SAY.rest(3));
    expect(defaultPlan(advance(miss.yard), 'wood').rider).toBe('torra');
  });

  it('names one animal and opens one place in the book, or releases without credit', () => {
    const caught = resolveTrip(y, party, 'watch', site)!.yard, id = caught.pending!.id;
    expect(advance(caught)).toBe(caught);
    expect(sell(caught, 'biscuit')).toBe(caught);
    expect(breed(caught, ['bramble', 'pudding'])).toBe(caught);
    expect(settle(caught, 'other', 'Truffle')).toBe(caught);
    for (const bad of [' ', 'Biscuit', '   PUDDING']) expect(settle(caught, id, bad)).toBe(caught);
    const released = settle(caught, id, null);
    expect(released.animals).toEqual(y.animals);
    expect(released.crowns).toBe(caught.crowns);
    expect(settle(released, id, 'Truffle')).toBe(released);
    const kept = settle(caught, id, 'Truffle');
    expect(find(kept, id)).toMatchObject({ name: 'Truffle', species: 'hound' });
    expect(rooms(kept, 'hound').used).toBe(5);
    expect(settle(kept, id, 'Truffle')).toBe(kept);
    expect(defaultPlan(kept, 'wood', id)).toMatchObject({ companion: id });
    const full = { ...caught, pens: 4 };
    expect(settle(full, id, 'Truffle')).toBe(full);
    expect(settle(full, id, null).pending).toBeUndefined();
  });

  it('requires a real party and enough space and supplies', () => {
    expect(stopTrip({ ...y, pens: 4 }, party)).toBe(SAY.room);
    expect(stopTrip({ ...y, crowns: 0 }, party)).toBe(SAY.poor);
    expect(stopTrip(y, { ...party, mount: 'biscuit' })).toBe(SAY.mount);
    expect(stopTrip(y, { ...party, companion: 'bramble' })).toBe(SAY.pet);
    expect(stopTrip(sell(y, 'biscuit'), party)).toBe(SAY.pet);
    const marsh = defaultPlan(y, 'marsh');
    const provisioned = { ...y, provisions: { net: 1, bait: 0 } };
    const spent = resolveTrip(provisioned, marsh, 'retreat', 0)!;
    expect(spent.result.fee).toBe(0);
    expect(spent.yard.provisions.net).toBe(0);
    expect(resolveTrip(y, marsh, 'watch', 1)!.result.fee).toBe(18);
    const young = breed(y, ['biscuit', 'pipkin']), last = young.animals[young.animals.length - 1]!;
    expect(stopTrip(young, { ...party, week: 2, companion: last.id })).toBe(SAY.pet);
    const pupil = teach(young, last.id, 'Flour', 0);
    const fresh = defaultPlan(pupil, 'wood', last.id);
    expect(resolveTrip(pupil, fresh, 'watch', tracks(pupil, 'wood').site)!.result.extra).toBe(22);
  });
});
