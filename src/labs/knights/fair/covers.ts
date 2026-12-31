// The cards are much squarer than the playing field. Stage a close-up of each sport.
import { arrowArt, ARROW_RADIUS } from '../../../art/knights/archer';
import { BEAST_SIZE, BEAST_STILL, beastArt } from '../../../art/knights/beasts';
import { bowRider } from '../../../art/knights/fair/bow';
import { catcher, runaway } from '../../../art/knights/fair/catch';
import { crossing, fort } from '../../../art/knights/fair/forts';
import { wood } from '../../../art/knights/fair/land';
import { lists } from '../../../art/knights/fair/lists';
import { neighbours, pen } from '../../../art/knights/fair/pigpen';
import { rider } from '../../../art/knights/fair/riding';
import { fence } from '../../../art/knights/fair/steeple';
import { roundel } from '../../../art/knights/fair/targets';
import { flag, gear } from './castle';
import { ribbon } from './hunt';
import { actor, frames, shade, sparks, stamp, type Ctx } from './players';
import { downs, splash } from './track';
import type { EventId } from './words';

const posters: Record<EventId, (c: Ctx) => void> = {
  hunt(c) {
    c.drawImage(frames.get('hunt-land', wood), 0, 0);
    shade(c, 129, 66, 15); shade(c, 166, 83, 22); shade(c, 239, 84, 36);
    actor(c, 'torra', 'lastlight-ruby', 129, 66, .74, 'walk', 7);
    actor(c, 'pip', 'lastlight-teal', 165, 83, 1.02, 'walk', 3, false, true);
    const boar = frames.get('chase-cover', () => beastArt('boar', { ...BEAST_STILL, nod: 14, jaw: .8, amp: 1, gait: .5 }));
    stamp(c, boar, BEAST_SIZE, 240, 83, 1.12, true);
    ribbon(c, 247, 32);
  },
  melee(c) {
    c.drawImage(frames.get('fair-lists', lists), 0, 0);
    actor(c, 'iri', 'lastlight-ruby', 119, 47, .5, 'slash', 3);
    actor(c, 'cael', 'emerald', 268, 47, .55, 'walk', 4, true);
    shade(c, 156, 84, 24); shade(c, 226, 84, 24);
    actor(c, 'pip', 'lastlight-teal', 156, 84, 1.12, 'slash', 4);
    actor(c, 'bram', 'lastlight-ruby', 226, 84, 1.02, 'slash', 4, true);
    sparks(c, 191, 47, .61);
  },
  race(c) {
    downs(c, 'morning', 210);
    const bar = frames.get('railtrue', () => fence(true)), feet = { x: 44, y: 110 };
    shade(c, 139, 62, 24); shade(c, 212, 84, 27);
    stamp(c, frames.get('bram-jump', () => rider('bram', 'emerald', 'black', 'gallop', 3)), feet, 139, 63, .56);
    c.drawImage(bar, 194, 63, 46, 28);
    stamp(c, frames.get('pip-jump', () => rider('pip', 'lastlight-azure', 'grey', 'gallop', 1)), feet, 209, 67, .67);
    splash(c, 171, 82, .43);
  },
  archery(c) {
    downs(c, 'sunset', 121);
    shade(c, 145, 85, 30); shade(c, 246, 79, 16);
    c.drawImage(frames.get('roundel', roundel), 208, 19, 76, 64);
    const shot = frames.get('archer-cover', () => bowRider('pip', 'lastlight-azure', 'dun', 2, -1));
    stamp(c, shot, { x: 44, y: 110 }, 145, 84, .84);
    stamp(c, frames.get('shaft0', () => arrowArt(0)), { x: ARROW_RADIUS, y: ARROW_RADIUS }, 213, 45, 1.35);
  },
  castle(c) {
    c.drawImage(frames.get('crossing', crossing), 0, 0);
    for (const red of [false, true]) {
      stamp(c, frames.get(`keep-${red}`, () => fort(red)), { x: 0, y: 0 }, red ? 310 : 74, 0, 1, red);
      flag(c, red, red ? 275 : 109, 7, .4);
    }
    actor(c, 'bram', 'lastlight-ruby', 215, 60, .54, 'walk', 5, true);
    gear(c, 'ladder', 217, 49, -1, .16);
    actor(c, 'torra', 'lastlight-teal', 162, 86, .67, 'walk', 4);
    gear(c, 'ram', 168, 72, 1, 0);
  },
  pig(c) {
    downs(c, 'fair', 0, pen);
    c.drawImage(frames.get('crowdtrue', () => neighbours(true)), 0, 0, 384, 40);
    c.save(); c.translate(146, 51); c.rotate(.97);
    c.drawImage(frames.get('catchpipfly2', () => catcher(true, 'fly', 2)), -46, -64);
    c.restore();
    shade(c, 216, 78, 26);
    c.drawImage(frames.get('pig-cover', () => runaway('hop', 1, false, undefined, false)), 167, 9, 98, 77);
    splash(c, 147, 77, .52);
  },
};

export function cover(id: EventId): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(2, 2); ctx.translate(-64, 0);
  posters[id](ctx);
  return c;
}
