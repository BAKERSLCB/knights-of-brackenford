// The last pigeon stops at a neighbour's window before the clerk hangs up the table.
// Only the front of the wing moves over the neck. The letter drops clear of the beak.
import { mix, PixelBuffer } from '../pixel';
import { gestureAt, gestureFrame, PEAK } from './gesture';
import { livery, type HouseId } from './palette';
import { flipped } from './quests/stage';
import type { Figure } from './roster';
import { SIZES } from './sprite';

export const DELIVERY = { land: 1330, drop: 1570, read: 1810, cross: 580, end: 2590 } as const;
const { land, drop, read, end } = DELIVERY;
const W = 152, H = 90, rail = 74, ink = 0x241d39;
const progress = (ms: number, start: number, stop: number): number => Math.min(1, Math.max(0, (ms - start) / (stop - start)));

const plumage = {
  '#': ink, a: 0x49466d, s: 0x7581a8, c: 0xacbfe0, p: 0xd8e6f2, w: 0xfff7e2,
  b: 0x23455f, t: 0x28878a, g: 0x63d2b8, v: 0x9d69b1, r: 0xce4b44, o: 0xffa83f, y: 0xffdf81,
};
const head = [
  '....#######....',
  '..##pcsssss#...',
  '.#ccssaaaaas#..',
  '#sssaaaaoooaa#.',
  '#saaaabow##ba#.',
  '#aaaabboo##bs##',
  '#abaabbaoooa#yo##',
  '#tbbbbaaaaaa#orr#',
  '#gtgbbbaattb####',
  '#tggttttgtb#...',
  '#vttggggtbv#...',
  '.#svvttvvv#....',
];
const body = [
  '..................######....',
  '..............####pcssaa#...',
  '...........###pppppcsssaa#..',
  '........###pwwppppppccccsa#.',
  '.......#pwwwppppppppcccccsa#',
  '..#######wwppppppppppccccsa#',
  '.#pcaasss#ppppwwppppppccccs#',
  '#pcaaassss#ppppwwwpppppcccs#',
  '.#paasaaaaa#cpppppppppppccs#',
  '..#aassssaaa#ccppppppppcccs#',
  '...######aaaa##ccccccccccs#.',
  '.........####aa###ccccsss#..',
  '.............####assssss#...',
  '.................#######....',
];
const folded = [
  '...........######.',
  '........###wpppcc#',
  '......##sc#cpppcc#',
  '....##pcaa#scppcc#',
  '...#scaa#as#ccpcs#',
  '..#sc#sa#aa#csss#.',
  '.#pcaa#as#assss#..',
  '#ca#sas##aa###....',
  '.##aa######.......',
  '...##.............',
];
const up = [
  '...##.............',
  '..#pc##...........',
  '##cpppc##.........',
  '#pp#ppppc##.......',
  '.#pac#pppcc#......',
  '#cp#aca#cppc#.....',
  '.#ppsa#cppppc#....',
  '.#pc#aca#ppppc#...',
  '..#ppsaa#cpwppc#..',
  '..#ccs#a#pppwpcc#.',
  '...#ccsa#cppppcs#.',
  '....#csssccccccss#',
  '.....#csssssssss#.',
  '......##aaaaaa##..',
  '........######....',
];
const down = [
  '.........######..',
  '.......##pwwwpc#.',
  '.....##cccpppppc#',
  '....#aaascccppcc#',
  '...#cssaa##cccs#.',
  '..#pss#ssaasscs#.',
  '.#pc#as#scsaa##..',
  '#pc#ss#as#ss#....',
  '#p#cs#ps#ss#.....',
  '.#ps#pc#sc#......',
  '..##pc#sc#.......',
  '...#s#ss#........',
  '....####.........',
];
const letter = [
  '.#############.', '#wwyyyyyyyyyyw#', '#ycwwwwwwwwwcy#', '#yyocwwwwwcoyy#', '#yyyooorrroyyy#',
  '#yywrroorrwyyy#', '#ywwwrorryyyyy#', '#ywwwwyyyyyyyo#', '.#############.',
];

function pigeon(b: PixelBuffer, ms: number): void {
  const fly = progress(ms, 290, land), fall = progress(ms, drop, read);
  const x = Math.round(46 - 78 * (1 - fly) ** 1.5);
  const y = rail - 2 - Math.round((1 - fly) * (29 + 24 * Math.sin(Math.PI * fly)) - Math.sin(6 * Math.PI * fly) * 1.5);
  const landed = ms >= land, beat = Math.floor(ms / 72) % 4, nod = Math.round(4 * Math.sin(Math.PI * fall));
  if (fly > .8) b.fillRect(x - 15, rail - 1, 31, 2, ink, .7);
  if (!landed && beat === 0) b.sprite(up, plumage, x - 10, y - 29);
  for (const dx of [-2, 5]) {
    b.fillRect(x + dx, y - 5, 2, 5, ink);
    b.fillRect(x + dx, y - 4, 1, 4, 0xff8452);
    b.fillRect(x + dx - 1, y, 5, 1, 0xffac63);
  }
  b.sprite(body, plumage, x - 18, y - 17);
  b.sprite(head, plumage, x + 1, y - 26 + nod);
  if (ms >= land && ms < land + 110) b.fillRect(x + 8, y - 23, 5, 4, ink);
  if (landed || beat % 2) b.sprite(folded, plumage, x - 10, y - 15);
  else if (beat === 0) b.sprite(up, plumage, x - 13, y - 25);
  else b.sprite(down, plumage, x - 11, y - 12);
  b.sprite(letter, plumage, x + 12 + Math.round(5 * fall), y - 19 + Math.round(13 * fall * fall));
  // A feather works loose on landing and drops much more slowly than the news.
  if (landed) {
    const t = progress(ms, land, end);
    b.sprite(['....pp', '...pwc', '..pwc.', '.pcc..', 'c.....'], plumage, Math.round(32 - 13 * t + 5 * Math.sin(t * Math.PI * 3)), Math.round(45 + t * 24));
  }
}

function dusk(b: PixelBuffer, ms: number, house: HouseId): void {
  const night = progress(ms, 0, 1000), { cloth, trim } = livery(house);
  for (let y = 0; y < rail; y += 4) {
    const t = Math.min(1, y / 58);
    b.fillRect(0, y, W, 4, mix(mix(0x7074ae, 0xffb866, t), mix(0x201f4c, 0x846591, t), night));
  }
  // The crescent and its halo.
  for (let dy = -15; dy <= 15; dy++) for (let dx = -15; dx <= 15; dx++) {
    const d = dx * dx + dy * dy;
    if (d <= 225) b.set(25 + dx, 18 + dy, 0xffebb7, night * (d <= 121 ? .13 : .055));
    if (d < 82 && (dx - 4) ** 2 + (dy + 2) ** 2 > 68) b.set(25 + dx, 18 + dy, 0xffefb5, night);
  }
  for (let i = 1; i <= 24; i++) {
    const x = i * 41 % W, y = 3 + i * 11 % 37;
    if (i % 7 === 0) { b.fillRect(x - 1, y, 3, 1, 0xffe89a, night); b.fillRect(x, y - 1, 1, 3, 0xffe89a, night); }
    b.set(x, y, 0xfff2d2, night);
  }
  for (const [x, y] of [[-5, 34], [45, 26], [68, 20], [126, 41]]) {
    const hue = mix(0xffbb90, 0x645782, night);
    b.fillRect(x, y, 24, 2, hue); b.fillRect(x + 8, y - 2, 10, 2, hue); b.fillRect(x + 26, y + 1, 6, 1, hue);
  }
  for (let x = 0; x < W; x++) {
    const h = Math.round(12 + 13 * Math.sin(x * .14) ** 2 + 6 * Math.cos(x * .21));
    b.fillRect(x, rail - h, 1, h, mix(0xb56569, 0x4b4075, night));
  }
  const lit = mix(0x512e49, 0xffc866, night);
  for (const [x, y, w] of [[5, 50, 10], [26, 61, 13], [42, 56, 9], [58, 63, 10], [75, 51, 12], [90, 65, 11]]) {
    b.fillRect(x - w, y, w * 2, rail - y, 0x38315c);
    for (let i = 0; i <= w; i++) b.fillRect(x - i, y - w + i, 2 * i + 1, 2, 0x282546);
    for (let i = -5; i <= 5; i += 5) b.fillRect(x + i, y + 4, 2, 4, lit);
  }
  // The tower on the far bank and a strip of the neighbour's banner.
  b.fillRect(11, 38, 10, 24, ink); b.fillRect(9, 39, 14, 2, 0x4e395e);
  for (let i = 0; i <= 7; i++) b.fillRect(16 - i, 26 + i * 2, i * 2 + 1, 2, ink);
  b.fillRect(15, 44, 2, 6, lit); b.fillRect(16, 25, 7, 2, 0xcc5249);
  for (let x = 132; x < W; x++) {
    const h = 47 - Math.abs(x - 143);
    b.fillRect(x, 0, 1, h + 1, ink); b.fillRect(x, 0, 1, h, x < 134 ? trim[2] : x < 139 ? cloth[2] : cloth[1]);
    b.fillRect(x, h - 3, 1, 2, trim[2]);
  }
}

/** The lord uses the same head as in the lists and the same gestures as at supper. */
export function pigeonPost(lord: Figure, house: HouseId, pleased: boolean): (ms: number) => PixelBuffer {
  let last = -1, actor: PixelBuffer;
  const b = new PixelBuffer(W, H);
  return (ms) => {
    dusk(b, ms, house);
    const frame = Math.min(PEAK, gestureAt(ms - read, false));
    if (frame !== last) {
      actor = flipped(gestureFrame('lord', lord, house, 'foot', frame ? pleased ? 'victory' : 'defeat' : 'prepare', frame));
      last = frame;
    }
    b.blit(actor, 112 - actor.w + SIZES.foot.x, 90 - SIZES.foot.y);
    b.fillRect(0, rail - 2, W, H - rail + 2, ink);
    b.fillRect(0, rail - 1, W, 5, 0xb15b38); b.fillRect(0, rail - 1, W, 1, 0xf7a85b);
    b.fillRect(0, rail + 5, W, 7, 0x713838);
    for (let i = 0; i < W; i += 7) {
      b.fillRect(i, rail + i % 3, i % 9, 1, 0xd87c3b);
      b.fillRect(i, rail + 6 + i % 5, i % 13, 1, 0x592e36);
    }
    pigeon(b, ms);
    return b;
  };
}
