// What every house is called: yours by the name you typed, and the rivals by whoever runs them.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOUSE_IDS, HOUSES } from '../../src/art/knights/palette';
import { newGame, placeName, topple, tourOf } from '../../src/knights/game';
import { calledFor, HEIRS, houseName, lordAt, lordOf, LORD_IDS, NEIGHBOUR_IDS, shortHouse } from '../../src/knights/neighbours';
import { SURNAMES } from '../../src/knights/people/names';
import { houseNamed, showNamesOf } from '../../src/knights/ui/houseNames';
import { lordFace } from '../../src/knights/ui/lordFaces';
import { seasonHouses } from '../../src/knights/ui/tourTable';
import { StubNode, stubDocument } from '../ui/stubDom';

vi.mock('../../src/knights/ui/faces', async (real) => ({ ...(await real<object>()), face: () => { const n = new StubNode('span'); n.className = 'kh-face'; return n; } }));
vi.mock('../../src/knights/joust/canvas', async (real) => ({ ...(await real<object>()), toCanvas: () => new StubNode('canvas') }));

const NAME = 'House Longbottle-Smythes', game = newGame({ seed: 7, name: NAME, colours: 'sun-templar' }), rivals = game.neighbours.neighbours.map((n) => n.house), paint = HOUSE_IDS.map((id) => HOUSES[id].name);

describe('what a house is called', () => {
  it('is what you typed, for yours, and the family name of whoever runs it for the rest', () => {
    expect(houseName(game, 'sun-templar')).toBe(NAME);
    expect(rivals.map((h) => houseName(game, h)).sort()).toEqual(['House Blunt', 'House Catchpole', 'House Grubb', 'House Lull', 'House Marrowfat', 'House Oddwick', 'House Strake']);
  });
  it('is what the heir calls it once it has changed hands', () => {
    const house = rivals[0]!, after = topple(game, house);
    expect(houseName(after, house)).toBe(lordAt(after, house)!.house); expect(Object.values(HEIRS).map((h) => h.house as string)).toContain(houseName(after, house));
  });
  it('is never a name that the dice could give you', () => {
    for (const who of NEIGHBOUR_IDS) expect(SURNAMES as readonly string[]).not.toContain(lordOf(who).name.split(' ').pop());
  });
  it('loses its first word where there isn\u2019t room, unless that is all there is or what is left would make no sense', () => {
    expect(['House Marrowfat', 'Plumb Keep', 'House', 'Household Mud', 'House of Pies'].map(shortHouse)).toEqual(['Marrowfat', 'Plumb Keep', 'House', 'Household Mud', 'House of Pies']);
  });
});

describe('whose stage it is', () => {
  it('goes by the lord or lady who holds it, and by the first name of anybody who was knighted', () => {
    expect(LORD_IDS.map((who) => calledFor(lordOf(who)))).toEqual(['Lady Marrowfat', 'Lord Grubb', 'Lady Catchpole', 'Lord Lull', 'Lady Strake', 'Lord Oddwick', 'Lady Blunt', 'Sir Percival', 'Dame Agatha', 'Lord Tether', 'Lady Larke', 'Lord Punt', 'Dame Sybil', 'Lord Fawning']);
    for (const stop of tourOf(game).filter((s) => s.host && s.host !== game.house.colours)) expect(placeName(game, stop)).toBe(`${calledFor(lordAt(game, stop.host!)!)}’s stage`);
  });
});

describe('the season table', () => {
  beforeEach(() => { stubDocument(); showNamesOf(game); });
  afterEach(() => { showNamesOf(null); vi.unstubAllGlobals(); });
  it('has your own name in it, a face for every rival, and nobody called after a paint', () => {
    const table = seasonHouses(game) as unknown as StubNode, rows = table.all().filter((n) => n.tagName === 'LI');
    expect(rows).toHaveLength(8); expect(table.textContent).toContain(NAME);
    for (const h of rivals) { expect(table.textContent).toContain(houseNamed(h)); expect(lordFace(game, h, 32)).not.toBeNull(); }
    for (const p of paint) expect(table.textContent).not.toContain(p);
    expect(rows.every((r) => r.all().some((n) => n.className.includes('kh-face')))).toBe(true);
    expect(lordFace(game, 'sun-templar', 32)).toBeNull();
  });
});
