import { animal, companionPortrait, type Companion } from './companions';
import { gearArt } from '../armoury';
import { COATS, drawHorse } from '../horse';
import { CREAM, livery } from '../palette';
import { place } from '../quests/cast';
import { heart } from '../quests/props';
import type { Stage } from '../quests/stage';
import { KNIGHTS, type Coat } from '../roster';
import { figureFrame, SIZES } from '../sprite';
import { inFront, pasture, pennant, type Painting } from './pasture';
export type { Painting } from './pasture';

interface Subject { coat: Coat; species: 'horse' | Companion['species']; young?: true }

export function portrait(a: Subject) {
  return a.species === 'horse' ? gearArt('horse', a.coat, 0, livery('lastlight-teal')) : companionPortrait({ ...a, species: a.species });
}
function subject(s: Stage, a: Subject, x: number, y: number, left: boolean, frame: number) {
  if (a.species !== 'horse') animal(s, { ...a, species: a.species }, x, y, left, frame);
  else if (a.young) foal(s, a.coat, frame);
  else horse(s, a.coat, x, y, left, frame);
}

function horse(s: Stage, coat: Coat, x: number, y: number, left: boolean, frame: number): void {
  s.shadow(x, y, 27);
  s.put(x, y, left, (b) => drawHorse(b, coat, 'idle', frame % 8));
}

function foal(s: Stage, coat: Coat, frame: number): void {
  const { hide, mane } = COATS[coat];
  s.shadow(150, 131, 20);
  s.put(150, 131, true, (b) => {
    b.limb(mane, [-14, -22], [-22, -10 - frame % 4], 3, 1.5);
    for (const x of [-11, -6, 7, 12]) {
      const foot = x + (x % 2 ? 1 : -1);
      b.limb(hide, [x, -19], [foot, -1], 2.3, 1.3);
      b.limb(CREAM, [foot, -7], [foot, -1], 1.7);
      b.limb(mane, [foot, -1], [foot + 2, -1], 1.1);
      b.stamp();
    }
    b.limb(hide, [-9, -20], [9, -20], 8, 7);
    b.limb(hide, [8, -20], [15, -34], 6, 4);
    b.stamp();
    for (let i = 0; i < 5; i++) b.limb(mane, [6 + i * 1.7, -24 - i * 3], [2 + i * 1.6, -23 - i * 3], 2.5, 1);
    b.stamp();
    b.at(16, -35, frame < 4 ? 4 : 0, () => {
      b.limb(hide, [-3, -4], [-7, -13], 2.6, .7); b.limb(hide, [1, -4], [-1, -13], 2, .7);
      b.ball(hide, 0, 0, 8, 8); b.limb(hide, [2, -1], [12, 5], 6, 4); b.stamp();
      b.line(CREAM[4], 5, -6, 6, 1, 11, 6);
      b.limb(mane, [-4, -8], [6, -5], 3, 1); b.stamp(null);
      b.grid(frame === 6 ? ['.....', '.....', 'kkkkk'] : ['.kkk.', 'kkwwk', 'kkkwk', 'kkkkk', '.kkk.'],
        { k: 0x211721, w: 0xffffff }, 2, 0);
      b.line(0x251823, 13, 4, 14, 4); b.line(0x251823, 10, 7, 13, 7); b.stamp(null);
    });
  });
  heart(s, 115, 78 - frame % 4);
}

export function paddock(a?: Subject, b?: Subject): Painting {
  const base = pasture();
  if (!a) return () => base.out;
  return inFront(base, (s, frame) => {
    if (b) {
      subject(s, a, 87, 130, false, frame);
      subject(s, b, 185, 132, true, (frame + 3) % 8);
      if (a.species === b.species) heart(s, 134, 61 - Math.round(Math.sin(frame * Math.PI / 4) * 2));
    } else {
      place(s, KNIGHTS.torra, 'lastlight-teal', { x: 82, y: 130, pose: a.young ? 'bow' : 'point' });
      subject(s, a, 165, 130, true, frame);
    }
  });
}

/** Torra at the practice post. The white line is how far the same horse had got
 * before the lesson when the trained one crossed the line. */
export function ride(coat: Coat, before: number, after: number, bends: boolean): Painting {
  const s = pasture(true);
  pennant(s, 202, 85, 0xbf3741);
  for (let y = 104; y < 150; y++) {
    s.out.fillRect(200, y, 4, 1, y % 6 < 3 ? 0xffefa5 : 0x432d32);
    s.out.fillRect(204, y, 4, 1, y % 6 < 3 ? 0x432d32 : 0xffefa5);
  }
  if (bends) for (let i = 0; i < 4; i++) {
    const x = 62 + 38 * i, y = i % 2 ? 141 : 114;
    s.shadow(x, y, 6);
    for (let j = 0; j < 24; j++) s.out.fillRect(x, y - j, 3, 1, j % 8 < 4 ? 0xe54b3d : 0xffefd1);
  }
  return inFront(s, (now, frame) => {
    const t = Math.min(frame / 24, 1), x = 42 + Math.round(160 * t);
    const y = 131 + (bends ? Math.round(8 * Math.sin(t * Math.PI * 4)) : 0);
    const f = figureFrame({ ...KNIGHTS.torra, look: { ...KNIGHTS.torra.look, unarmed: true }, mount: { coat } },
      { house: 'lastlight-teal', mode: 'mounted', state: t === 1 ? 'idle' : 'lanceCharge', frame: t === 1 ? 0 : 2 + (frame % 8) });
    now.shadow(x, y, 28);
    now.out.blit(f, x - SIZES.mounted.x, y - SIZES.mounted.y);
    now.out.fillRect(42, 144, 162, 4, 0x15233a);
    now.out.fillRect(43, 145, 160 * t, 2, 0xffd66d);
    now.out.fillRect(42 + 160 * t * after / before, 142, 2, 8, 0xfff8d1);
  });
}
