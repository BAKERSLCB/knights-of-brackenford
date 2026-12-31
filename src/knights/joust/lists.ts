// Side-on joust. Paint the valley, tents, gallery, spectators, track and light once per match.
import { oak, pavilion, standard, supporter, type Prop } from '../../art/knights/iso/dressing';
import { livery } from '../../art/knights/palette';
import { buildingArt } from '../../art/knights/village/buildings';
import { flagArt } from '../../art/knights/village/decor';
import { PixelBuffer } from '../../art/pixel';
import { toCanvas } from './canvas';
import { makeRng } from '../../utils/rng';
import type { Dressing, SideLook } from './fields/types';

type Context = CanvasRenderingContext2D;
type Sheet = (w: number, h: number, paint: (ctx: Context) => void) => HTMLCanvasElement;
const royal = livery('royal-guard'), scarlet = livery('lionheart');
const block = 48, half = block * 13, width = half * 2;

function box(c: Context, colour: string | CanvasGradient, x: number, y: number, w: number, h = 1) {
  c.fillStyle = colour;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function stamp(p: Prop) {
  const art = toCanvas(p.buf);
  return (c: Context, x: number, y: number, s = 1) =>
    c.drawImage(art, Math.round(x - p.x * s), Math.round(y - p.y * s),
      Math.round(art.width * s), Math.round(art.height * s));
}

function glow(c: Context, x: number, y: number, radius: number, colour: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light?.addColorStop(0, colour);
  light?.addColorStop(1, colour.slice(0, 7) + '00');
  box(c, light, x - radius, y - radius, radius * 2, radius * 2);
}

function shade(c: Context, tint: string) {
  c.globalCompositeOperation = 'source-atop';
  box(c, tint, 0, 0, width, 180);
  c.globalCompositeOperation = 'source-over';
}

function valley(c: Context, night: boolean, sheet: Sheet) {
  const rand = makeRng(374), w = width, sun = w / 2 - 131;
  c.translate(0, 21);
  const sky = c.createLinearGradient(0, -19, 0, 83);
  sky?.addColorStop(0, night ? '#11173f' : '#649ccc');
  sky?.addColorStop(.55, night ? '#55457f' : '#ffddac');
  sky?.addColorStop(1, night ? '#ee877a' : '#ffac71');
  box(c, sky, 0, -21, w, 131);
  if (night) for (let i = 0; i < 97; i++) {
    const x = rand.int(0, w), y = rand.int(-21, 54);
    box(c, '#ffe6c8bd', x, y, 1);
    if (!(i % 9)) {
      box(c, '#fff2d672', x - 1, y, 3);
      box(c, '#fff2d672', x, y - 1, 1, 3);
    }
  }
  const radius = night ? 11 : 15;
  for (let j = -radius; j <= radius; j++) {
    const r = Math.round(Math.sqrt(radius * radius - j * j));
    box(c, night ? '#e1edff' : '#fffadd', sun - r, 26 + j, 2 * r);
  }
  glow(c, sun, 26, night ? 42 : 128, night ? '#a9caff65' : '#fff4b595');
  for (let i = 0; i < 52; i++) {
    const x = rand.int(-30, w), y = rand.int(4, 58);
    box(c, night ? '#e1829f29' : '#ffeece59', x, y, rand.int(6, 41), 2);
    box(c, night ? '#ff95a237' : '#fff5db8c', x - 7, y + 2, rand.int(18, 60));
  }
  for (let x = 0; x < w; x += 2) {
    box(c, night ? '#594371' : '#c39691', x, 52 + Math.sin(x / 22) * 7 + rand.int(-2, 2), 2, 60);
    box(c, night ? '#362f5b' : '#946f84', x, 65 + Math.cos(x / 19) * 6 + rand.int(-1, 1), 2, 55);
  }
  const keep = buildingArt('keep', scarlet), flag = stamp(flagArt(scarlet, 1));
  const x = w / 2 + 44, y = 4, scale = .59;
  const castle = sheet(200, 130, b => {
    b.drawImage(toCanvas(keep.buf), 0, 0, Math.round(keep.buf.w * scale), Math.round(keep.buf.h * scale));
    for (const m of keep.moving) if (m.kind === 'flag') flag(b, m.x * scale, m.y * scale, scale);
    shade(b, night ? '#292453c9' : '#b177866a');
  });
  c.drawImage(castle, x, y);
  glow(c, sun + 7, 46, 85, night ? '#c9b8ff1f' : '#ffcf907f');
}

function fair(c: Context, night: boolean, { houses: { left, right } }: Dressing) {
  const rand = makeRng(71), trees = [1, 3, 4].map(i => stamp(oak(i)));
  const tents = [left, royal, right, livery('silverwind')].map(h => stamp(pavilion(h)));
  for (let x = 0; x < width + 38; x += rand.int(16, 27)) {
    rand.pick(trees)(c, x, 107, rand.int(35, 51) / 100);
  }
  for (let x = 12; x < width + 20; x += rand.int(58, 83)) {
    rand.pick(tents)(c, x, 111, rand.int(48, 68) / 100);
  }
  shade(c, night ? '#302751c3' : '#ad706b69');
}

// Crimson and gold canopy, with an ermine-coloured valance and a raised seat in the middle.
function gallery(c: Context, night: boolean) {
  const gold = '#f6b645', cream = '#fff1a2', dark = '#49233b';
  c.save(); c.translate(half, 0);
  box(c, '#4f233c', -49, 55, 98, 59);
  for (let i = -4; i <= 4; i++) {
    box(c, '#72203e', i * 10 - 4, 58, 7, 35);
    box(c, '#9e3750', i * 10 - 3, 60, 2, 35);
  }
  for (const side of [-1, 1]) {
    const x = 48 * side;
    box(c, dark, x - 4, 57, 9, 53);
    box(c, '#b06732', x - 3, 57, 6, 51);
    box(c, gold, x - 2, 57, 2, 48);
    for (const y of [65, 70, 91]) box(c, gold, x - 5, y, 11, 2);
  }
  const court = new PixelBuffer(96, 39);
  for (let i = -2; i <= 2; i++) {
    supporter(court, i * 16 + 48, i === 0 ? 31 : 35, i === 0 ? scarlet : royal,
      [i === 0 ? .13 : .52 + i * .07, 0, 0], false, 'bench');
  }
  c.drawImage(toCanvas(court), -48, 59);
  function crown(y: number) {
    box(c, '#9a451e', -6, y + 3, 13, 5);
    box(c, gold, -6, y + 3, 13, 4);
    for (const x of [-5, 0, 5]) {
      box(c, gold, x - 1, y, 3, 5);
      box(c, cream, x - 1, y, 2, 2);
    }
    box(c, cream, -5, y + 5, 11);
    box(c, '#be2443', -1, y + 4, 3, 2);
  }
  crown(65);
  for (let i = 0; i < 24; i++) {
    const w = 14 + i * 2;
    box(c, dark, -w - 2, 29 + i, w * 2 + 4);
    for (let j = 0; j < 8; j++) {
      const from = Math.floor(w * (j - 4) / 4), to = Math.floor(w * (j - 3) / 4);
      const colours = j < 4 ? ['#d93246', '#ffba55'] : ['#952143', '#d98237'];
      box(c, colours[j % 2], from, 29 + i, to - from);
    }
  }
  for (let j = -5; j < 5; j++) {
    const x = j * 12;
    box(c, dark, x, 53, 12, 6);
    for (let i = 0; i < 6; i++) {
      box(c, gold, x + i, 59 + i, 12 - i * 2);
      box(c, j % 2 ? '#a92041' : '#ffe9a2', x + i, 57 + i, 12 - i * 2);
    }
  }
  box(c, gold, -61, 53, 122, 3);
  box(c, cream, -61, 53, 122);
  box(c, gold, -16, 27, 32, 3);
  crown(20);
  box(c, dark, -54, 90, 108, 26);
  box(c, gold, -54, 89, 108, 3);
  box(c, cream, -54, 89, 108);
  for (let i = -4; i <= 4; i++) {
    box(c, '#af344c', i * 11 - 4, 94, 9, 15);
    box(c, '#ec9946', i * 11 - 1, 95, 3, 7);
  }
  c.restore();
  shade(c, night ? '#26173e69' : '#68374435');
}

function timber(c: Context, y: number, spacing: number, night: boolean) {
  const rand = makeRng(83), w = width;
  box(c, '#381f32', 0, y, w, 14);
  for (const d of [0, 6]) {
    box(c, '#96503c', 0, y + d, w, 5);
    box(c, '#d58349', 0, y + d, w);
    for (let n = 0; n < w / 6; n++) {
      box(c, '#491b353f', rand.int(0, w), y + d + rand.int(1, 4), rand.int(3, 19));
    }
  }
  for (let x = half % spacing; x < w; x += spacing) {
    box(c, '#421e31', x - 4, y - 3, 8, 16);
    box(c, '#85402f', x - 3, y - 2, 5, 14);
    box(c, '#cb7540', x - 3, y - 2, 2, 14);
    box(c, '#ffbf65', x - 4, y - 3, 7, 2);
    for (const j of [1, 7]) box(c, '#ffce82', x - 1, y + j, 2, 2);
  }
  shade(c, night ? '#2e204e85' : '#57264244');
}

// Each block owns whole, uncut villagers. All three poses use the same cast.
export function applause(cheer: number, x: number): 0 | 1 | 2 {
  const elapsed = cheer - Math.min(360, Math.abs(x) * 1.55);
  if (elapsed < 0 || elapsed >= 1320) return 0;
  return elapsed < 135 || elapsed >= 960 ? 1 : 2;
}

function audience(c: Context, dress: Dressing, look: SideLook, beat: number) {
  const rng = makeRng(455), stands = look.crowd === 'stands';
  if (stands) box(c, '#63323b', 0, 90, width, 48);
  for (const y of stands ? [95, 110, 125] : [109, 125]) {
    const row = new PixelBuffer(width, 38);
    for (let start = 0; start < width; start += block) {
      const house = start < half ? dress.houses.left : dress.houses.right;
      for (const dx of stands ? [10, 24, 38] : [11, 35]) {
        const x = start + dx + rng.int(-1, 1);
        if (Math.abs(x - half) < (stands ? 53 : 31) && (y < 120 || !stands)) continue;
        const face = rng.next(), seat = rng.next(), up = seat < [0, .38, .86][beat]!;
        supporter(row, x, 35 + rng.int(-1, 1), rng.next() < .6 ? house : null, [face, 0, 0], up, stands ? 'bench' : 'rail');
      }
    }
    c.drawImage(toCanvas(row), 0, y - 35);
  }
  shade(c, look.night ? '#21193dc0' : '#58344980');
}

const colour = (n: number) => '#' + n.toString(16).padStart(6, '0');

// The rail is low enough for the horse on the far side to show its stride.
function rail(c: Context, { houses }: Dressing, length: number, night: boolean) {
  box(c, '#49243655', 0, 10, length, 3);
  box(c, '#472039', 0, 2, length, 5);
  box(c, '#ad5035', 0, 3, length, 3);
  box(c, '#ffcc79', 0, 2, length);
  for (let x = 4; x < length; x += 52) {
    box(c, '#3b2030', x - 3, 0, 7, 11);
    box(c, '#a35737', x - 2, 1, 4, 10);
    box(c, '#eda54d', x - 2, 1, 1, 9);
    box(c, '#ffdf8b', x - 3, 0, 6, 2);
    box(c, '#ffc976', x, 4, 2, 2);
    for (const d of [-11, 7]) {
      const cloth = x + d < length / 2 ? houses.left : houses.right;
      box(c, colour(cloth.cloth[2]), x + d, 2, 5, 4);
      box(c, colour(cloth.trim[3]), x + d + 2, 2, 2, 4);
    }
  }
  if (night) shade(c, '#31204a60');
}

function lightTrack(c: Context, look: SideLook, w: number) {
  const rng = makeRng(598);
  const wash = c.createLinearGradient(0, 8, 0, 84);
  for (const [y, day, night] of [
    [0, '#49233b96', '#241d48c4'], [.2, '#ffaf454b', '#ffaa6621'], [.33, '#88272453', '#28163265'],
    [.47, '#ffb53952', '#ff9b5341'], [.8, '#6d313944', '#291f4584'], [1, '#53264853', '#251e439c'],
  ] as const) wash?.addColorStop(y, look.night ? night : day);
  box(c, wash, 0, 8, w, 252);
  for (const y of [24, 41]) {
    for (let x = 0; x < w; x += rng.int(46, 121)) {
      const len = rng.int(12, 90), top = y + rng.int(-2, 2);
      box(c, '#62203629', x, top, len, 2);
      box(c, '#ffe29f40', x - 2, top + 2, len);
    }
  }
}

// A light source at the bakery and each of the four standard lamp posts.
const lampsAt = [-320, -160, 0, 160, 320] as const;
function lights(c: Context) {
  for (const x of lampsAt) {
    c.save(); c.translate(half + x, 39); c.scale(1, .36);
    glow(c, 0, 0, 108, '#ffab4ead');
    c.restore();
  }
}

function lamp(c: Context, flicker: number) {
  box(c, '#401f31', 32, 30, 9, 12);
  box(c, '#d98b38', 33, 32, 7, 9);
  box(c, '#512539', 31, 30, 11, 2);
  box(c, '#834232', 34, 28, 5, 2);
  glow(c, 36, 36, 30 + flicker, '#ff6c24b5');
  glow(c, 36, 36, 12, '#ffdf69b9');
  box(c, '#fffbd7', 35, 33, 3, 7);
}

export function lists(dress: Dressing, look: SideLook, ground: HTMLCanvasElement, sheet: Sheet, barrier: number) {
  const night = !!look.night, sky = sheet(width, 131, c => valley(c, night, sheet));
  const tents = sheet(width, 118, c => fair(c, night, dress));
  const court = look.crowd === 'stands' ? sheet(width, 120, c => gallery(c, night)) : null;
  const crowd = [0, 1, 2].map(beat => sheet(width, 132, c => audience(c, dress, look, beat)));
  const front = ([0, 1] as const).map(beat => sheet(width, 154, c => {
    if (look.crowd === 'stands') timber(c, 124, 48, night);
    else {
      const [dark, mid, light] = look.crowd;
      box(c, colour(dark), 0, 122, width, 17); box(c, colour(mid), 0, 124, width, 13); box(c, colour(light), 0, 124, width, 2);
      for (let x = 0; x < width; x += 28) box(c, colour(dark), x, 124, 2, 14);
    }
    for (const { prop, x, up = 0 } of look.props(beat)) stamp(prop)(c, half + x, 142 - up);
    shade(c, night ? '#271c4b67' : '#5120402b');
  }));
  lightTrack(ground.getContext('2d')!, look, ground.width);
  const tilt = sheet(barrier * 2, 13, c => rail(c, dress, barrier * 2, night));
  const flags = [-1, 0, 2, 3, 2, 0].map(drift => ({
    left: stamp(standard(dress.houses.left, dress.emblems.left, drift)),
    right: stamp(standard(dress.houses.right, dress.emblems.right, drift)),
  }));
  const pools = night ? sheet(width, 78, lights) : null;
  const lamps = night ? [0, 2, 3, 1].map(f => sheet(72, 72, c => lamp(c, f))) : [];
  // Lower contrast just behind the shafts and flying wood, keeping the track in sunlight.
  const veil = sheet(width, 148, c => {
    const wash = c.createLinearGradient(0, 0, 0, 148);
    wash?.addColorStop(0, '#26163f08');
    wash?.addColorStop(.58, night ? '#21163333' : '#2116338a');
    wash?.addColorStop(.84, '#27112e60');
    wash?.addColorStop(1, '#26152b00');
    box(c, wash, 0, 0, width, 148);
  });
  return {
    behind(c: Context, w: number, h: number, ox: number, foot: number, camera: number, beat: 0 | 1, cheer: number, ms: number, followers?: HTMLCanvasElement | null) {
      const center = ox + Math.round(camera * .24), top = foot - 169, wind = (Math.floor(ms / 120) % 12 + 12) % 12;
      box(c, night ? '#11173f' : '#649ccc', 0, 0, w, h);
      c.drawImage(sky, ox - half + Math.round(camera * .91), top);
      c.drawImage(tents, ox - half + Math.round(camera * .65), top + 18);
      c.drawImage(ground, ox - ground.width / 2, foot - 40);
      if (pools) c.drawImage(pools, center - half, foot - 48);
      if (court) c.drawImage(court, center - half, top);
      for (let x = -half; x < half; x += block) {
        if (center + x < -block || center + x > w) continue;
        const pose = applause(cheer, x + block / 2);
        c.drawImage(crowd[pose]!, x + half, 0, block, 132, center + x, top, block, 132);
      }
      for (let i = -4; i < 4; i++) {
        const x = center + 80 + i * 160;
        if (x < -40 || x > w + 40) continue;
        const phase = wind + i + 6;
        flags[phase % flags.length]![i < 0 ? 'left' : 'right'](c, x, top + 129);
      }
      c.drawImage(front[beat]!, center - half, top);
      // The house regulars stand on the same ground as the gallery and move with it.
      if (followers) c.drawImage(followers, center - 64, top + 144 - 90);
      c.drawImage(veil, center - half, top);
      if (night) lampsAt.forEach((x, i) => {
        const art = lamps[(wind + i) % lamps.length]!;
        if (x) c.drawImage(art, center + x - 36, top + 52);
        else for (const post of [-34, 34]) c.drawImage(art, center + post - 36, top + 58);
      });
    },
    tilt(c: Context, ox: number, foot: number) { c.drawImage(tilt, ox - barrier, foot - 10); },
  };
}
