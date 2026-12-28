import { describe, expect, it } from 'vitest';
import { KNIGHTS } from '../../src/art/knights';
import { musterCall, musterCalls, placingCall, WAIT } from '../../src/knights/melee';
import { makeRecruit } from '../../src/knights/people';
import { boutFromHash, figuresFor, hashFor, HOUSE, musterFor, nextSeed, suggested, type Bout } from '../../src/labs/knights/melee/state';

describe('a recruit from the fight viewer', () => {
  it.each([0, 186, 4294967295])('brings the exact recruit from seed %i into Pip’s slot and back from a bookmark', seed => {
    const recruit = makeRecruit(seed);
    const bout = boutFromHash(`#meleelab?seed=854&recruit=${seed}`, 1);
    const m = musterFor(bout), figures = figuresFor(bout);
    expect(m.seed).toBe(854);
    expect(m.yours[2]).toEqual({
      id: recruit.id, name: recruit.name, order: recruit.order, stats: recruit.stats, house: HOUSE.left,
    });
    expect(figures[recruit.id]).toEqual(recruit);
    expect(figures.pip).toBeUndefined();
    expect([...m.yours, ...m.theirs].map(f => f.id).sort()).toEqual(Object.keys(figures).sort());
    expect(hashFor(bout)).toContain('team=torra,cael,recruit,osric');
    expect(boutFromHash(hashFor(bout), 12)).toEqual(bout);
  });

  it('keeps the recruit on the other side after a team change, a new fight and a replay', () => {
    const original = boutFromHash('#meleelab?seed=854&recruit=123', 1);
    const team = ['torra', 'cael', 'iri', 'osric'] as const;
    const changed: Bout = { ...original, team, placing: suggested(team, original.recruit), seed: nextSeed(original.seed) };
    const restored = boutFromHash(hashFor(changed), 99);
    const ready = musterFor(restored);
    expect(restored).toEqual(changed);
    expect(ready.theirs).toContainEqual(expect.objectContaining({ id: makeRecruit(123).id, house: HOUSE.right }));
    let fight = musterCall(ready, placingCall(restored.placing));
    while (!fight.melee!.verdict) fight = musterCall(fight, WAIT);
    const replay = musterCalls(fight).reduce((m, call) => musterCall(m, call), musterFor(changed));
    expect(replay).toEqual(fight);
  });

  it('leaves ordinary teams alone when no valid recruit seed is given', () => {
    const ordinary = boutFromHash('#meleelab?team=bram,cael,pip,osric&seed=854', 1);
    expect(figuresFor(ordinary)).toEqual(KNIGHTS);
    expect(musterFor(ordinary).yours.map(f => f.id)).toEqual(['bram', 'cael', 'pip', 'osric']);
    expect(hashFor(ordinary)).not.toContain('recruit');
    for (const invalid of ['', '-1', '12.5', '4294967296', 'bogus']) {
      expect(boutFromHash(hashFor(ordinary) + '&recruit=' + invalid, 1)).toEqual(ordinary);
    }
  });
});
