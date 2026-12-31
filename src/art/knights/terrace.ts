// The three by the rail always stand in the same order. They made the banner
// themselves. The sitter would have preferred another sausage.
import { fromGrid, PixelBuffer } from '../pixel';
import { CREAM, GOLD, livery, WOOD, type HouseId, type Livery } from './palette';
import { trophyArt, type TrophyArt } from './village/trophies';
import { villagerArt, type Looks, type VillagerAct } from './village/villagers';

const INK = 0x191629;
const FUR = { k: INK, b: 0x543134, t: 0xc07737, h: 0xf3b75e, s: CREAM[2], w: CREAM[4], p: 0xf26972 };
/** The patch over one eye and the tongue are sewn on the banner too. */
const FACE = [
  '....kkkkkkk....',
  '..kkhhwwwttkk..',
  '.kbbthwwhttbbk.',
  'kbbkhhwwhtttkbk',
  'kbbkwwwwwtttkbk',
  'kbkwwkkwwkkwtkk',
  'kkkwwkkwwkkwwk.',
  '..kwswwwwwwwsk.',
  '..kswwwwkkkwwk.',
  '...ksswwkkkwsk.',
  '....kssskppkk..',
  '.....kkkpppk...',
  '........kkk....',
];
const PATCH = fromGrid(FACE, FUR);

function terrier(b: PixelBuffer, x: number, y: number, c: Livery, wag: boolean, mood: Mood): void {
  const low = mood === 'wince', up = mood === 'cheer';
  const body = fromGrid([
    '....kkkkkkkk.....',
    '...khhhwwwwwk....',
    '..khhhtswwwwk....',
    '..khhtswwwwwckk..',
    '.khhtsswccccctk..',
    '.khttsswwggwsk...',
    '.kttssswsggwsk...',
    '.kssskswwkswsk...',
    '.kswwkkwwkkwwk...',
    '..kkkkkkkkkkkk...',
  ], { ...FUR, c: c.cloth[2], g: c.trim[2] });
  const tail = low ? 1 : wag ? 8 : 5;
  for (const n of [-1, 0, 1]) b.line(x - 7, y - 5 + n, x - 12, y - 4 - tail + n, n === 0 ? FUR.h : INK);
  b.blit(body, x - 8, y - body.h);
  const faceY = y - 18 + (low ? 4 : up ? -1 : 0);
  b.blit(PATCH, x - 4, faceY);
  if (low) {
    b.fillRect(x + 1, faceY + 5, 2, 1, FUR.w); b.fillRect(x + 5, faceY + 5, 2, 1, FUR.t);
    b.fillRect(x + 4, faceY + 10, 4, 3, FUR.s); b.fillRect(x + 4, faceY + 11, 3, 1, INK);
  }
}

/** A crossbar with a fringe. At first there's only enough cloth for a little pennon. */
function standard(b: PixelBuffer, x: number, y: number, c: Livery, full: boolean, star: boolean, wind: boolean): void {
  const top = y - (full ? 55 : 40);
  b.fillRect(x - 1, top - 3, 3, y - top + 3, INK);
  b.fillRect(x, top, 1, y - top - 1, WOOD[3]);
  b.fillRect(x - 1, top - 4, 3, 3, GOLD[2]); b.set(x - 1, top - 4, GOLD[4]);
  if (!full) {
    for (let i = 0; i < 15; i++) {
      const h = 12 - Math.floor(i * .65), edge = top + Math.round((12 - h) / 2) + (i > 7 && wind ? -1 : 0);
      b.fillRect(x - i - 2, edge, 1, h, INK);
      b.fillRect(x - i - 2, edge + 1, 1, h - 2, i < 3 || i === 6 ? c.trim[2] : c.cloth[2]);
    }
    return;
  }
  b.fillRect(x - 14, top, 29, 3, INK); b.fillRect(x - 13, top + 1, 27, 1, WOOD[3]);
  for (let i = -11; i <= 11; i++) {
    const h = 26 - Math.floor(Math.abs(i) * .5), dx = wind ? -1 : 0;
    b.fillRect(x + i, top + 3, 1, h, INK);
    b.fillRect(x + i, top + 3, 1, h - 1, Math.abs(i) === 11 ? INK : Math.abs(i) >= 9 ? c.trim[2] : c.cloth[i < -6 ? 3 : 2]);
    b.set(x + i, top + h, c.trim[3]);
    if (i % 3 === 0) b.fillRect(x + i + dx, top + h + 3, 1, 2, c.trim[2]);
  }
  b.blit(PATCH, x - 7, top + 7);
  if (star) {
    b.line(x - 2, top + 5, x + 2, top + 5, GOLD[3]); b.fillRect(x, top + 3, 1, 5, GOLD[4]);
    for (const side of [-1, 1]) b.set(x + side * 5, top + 5, GOLD[4]);
  }
}

type Mood = 'idle' | 'cheer' | 'wince';
type Neighbour = Omit<Looks, 'gown' | 'hatColour'>;
const FOUNDERS: readonly Neighbour[] = [
  { hat: 'hood', skin: 'brown', long: true }, { hat: 'cap', beard: true, skin: 'rosy', hair: 0xc45b24, wide: 1.15 },
  { hat: 'kerchief', kid: true, skin: 'olive' },
];
const REST: readonly Neighbour[] = [
  { hat: 'straw', apron: true }, { hat: 'hood', skin: 'deep' }, { hat: 'cap', skin: 'tan', hair: 0xcfbda3, long: true },
  { hat: 'wimple', skin: 'umber' }, { hat: 'kerchief', skin: 'pale' }, { hat: 'kettle', beard: true, hair: 0xb98d44 },
];
const SPOTS = [
  // The first three and their dog stay within a few steps of the flag.
  [-23, 0], [-8, 0], [7, 0], [-37, 0], [24, 0], [38, 0],
  [-30, 1], [-16, 1], [-2, 1], [12, 1], [26, 1], [-44, 1], [40, 1], [-50, 0],
] as const;

interface Group { house: HouseId; seats: number; away: boolean; greeting: string | null; trophy?: TrophyArt }

/** Cache each person's poses for this joust. The two views share the same people. */
export class Terrace {
  private readonly people = new Map<string, PixelBuffer>();
  private readonly colours: Livery;
  constructor(private readonly group: Group) { this.colours = livery(group.house); }

  private person(i: number, act: VillagerAct): PixelBuffer {
    const key = i + act;
    let pic = this.people.get(key);
    if (!pic) {
      const c = this.colours, look = FOUNDERS[i] ?? REST[(i - FOUNDERS.length) % REST.length]!;
      const gown = i % 4 === 2 ? c.trim[2] : c.cloth[2];
      pic = villagerArt({ ...look, pack: this.group.away && i % 3 === 0, gown, hatColour: gown === c.cloth[2] ? c.trim[2] : c.cloth[2] }, act, act === 'idle' ? 0 : 2);
      this.people.set(key, pic);
    }
    return pic;
  }

  /** The middle of the rail sits at (64, 90). At the side the second row stands on a step. */
  paint(iso: boolean, mood: Mood, wave: number, beat: number): PixelBuffer {
    const c = this.colours, b = new PixelBuffer(128, 128), { seats, greeting, trophy } = this.group;
    const feet = (x: number, row: number): number => 90 + (iso ? Math.floor(x / 2) + row * 11 : row * -13);
    const posts = SPOTS.slice(0, seats).map(([x, row], i) => ({ x: x + 64, y: feet(x, row), i })).sort((a, z) => a.y - z.y);
    for (const { x, y } of posts) b.fillRect(x - 6, y - 1, 13, 3, INK, .24);
    const back = !iso && seats > 6 ? 1 : 0;
    standard(b, 47, feet(-17, back), c, seats > 3 || !!greeting, !!greeting, !!beat);
    if (trophy) {
      const art = trophyArt(trophy), y = feet(22, back);
      b.fillRect(85, y - 38, 3, 37, INK); b.fillRect(86, y - 38, 1, 37, WOOD[3]);
      b.blit(art, 86 - Math.floor(art.w / 2), y - 29 - art.h);
    }
    for (const { x, y, i } of posts) {
      const act = i % 3 < wave ? mood : 'idle';
      const pic = this.person(i, act);
      b.blit(pic, x - 22, y - 38 - (act === 'cheer' && i % 2 === beat ? 2 : 0));
    }
    const y = feet(18, iso ? 1 : 0) + (iso ? 1 : 4);
    b.fillRect(71, y - 7, 23, 8, INK);
    b.fillRect(72, y - 6, 21, 6, WOOD[1]); b.fillRect(72, y - 6, 21, 2, WOOD[3]);
    for (const x of [73, 89]) b.fillRect(x, y - 6, 3, 6, WOOD[2]);
    terrier(b, 82, y - 7 - (mood === 'cheer' ? beat * 2 : 0), c, !!beat, mood);
    return b;
  }
}
