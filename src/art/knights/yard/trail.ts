// The same clearing from the first tracks until the party leaves.
import { noise2 } from '../../pixel';
import { livery, WOOD, type Ramp } from '../palette';
import { place } from '../quests/cast';
import { signpost } from '../quests/props';
import { Stage, flipped } from '../quests/stage';
import { VALE } from '../quests/valley';
import { KNIGHTS, type Coat } from '../roster';
import { figureFrame, SIZES } from '../sprite';
import { animal } from './companions';
import { inFront, tree, type Painting } from './pasture';

const PINE: Ramp = [0x1e3340, 0x25574c, 0x407c60, 0x70a158, 0xa8c866];
const RUSH: Ramp = [0x243b3d, 0x49684a, 0x8a984c, 0xbabe6c, 0xfede8e];

function clearing(wood: boolean): Stage {
  const s = new Stage(), { out, b } = s;
  s.sky(wood ? [0x285e81, 0x56a9b3, 0xf5d572, 0xffefb6] : [0x423970, 0x8d658d, 0xe59381, 0xffd17d], 0, 90);
  s.oval(0xffebae, 176, 40, 17, 17, 1);
  s.hill(wood ? 0x629d74 : 0xa77681, 75, 15, 16); s.hill(wood ? 0x317765 : 0x734d70, 84, 8, 6);
  s.ground(wood ? VALE : RUSH, () => 92, 214);
  if (wood) {
    for (let i = 0; i < 24; i++) {
      const x = Math.floor(noise2(i, 31, 5) * 260);
      if (x < 198 && x > 134) continue;
      out.fillRect(x, 0, 4, 102, 0x205043);
      out.line(x, 62, x + 19, 24, 0x205043);
      out.line(x, 45, x - 18, 18, 0x205043);
    }
    for (const x of [9, 55, 92, 128, 241, 218]) tree(s, x, 86 + x % 12, x, PINE);
    s.mist(0xdbe58a, 79, 12, .25); s.mist(0xbecf5d, 88, 7, .19);
    const stone: Ramp = [0x3f4953, 0x546264, 0x748284, 0x9ca090, 0xc3c0a6];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 8 - i; j++) {
        const x = 257 - j * 13 - (i % 2) * 6, y = 110 - i * 8;
        b.poly(stone, (_, py) => py < y - 4 ? 3 : 2, x - 12, y - 7, x, y - 7, x, y, x - 12, y); b.stamp();
      }
    }
    signpost(s, 18, 111, -6);
    s.scatter([0xfeec84, 0xfdfad4, 0xcbdf73], 66, 8, 30, 102);
  } else {
    s.water(0x3e5a76, 0xe39896, 84, 116);
    s.mist(0xffdbac, 82, 9, .27);
    for (const x of [195, 222, 249]) b.limb(WOOD, [x, 111], [x, 73], 2.7);
    b.stamp(); b.line(0x4e343e, 195, 80, 209, 85, 222, 80, 236, 85, 249, 80); b.stamp(null);
    for (let i = 0; i < 100; i++) {
      const x = Math.round(noise2(i, 75, 25) * 148), y = Math.round(80 + noise2(i, 38, 12) * 18);
      out.line(x, 117, x - 3, y, RUSH[i % 3]!);
      if (i % 3 === 0) out.fillRect(x - 4, y - 8, 3, 9, 0x6e3a33);
    }
    for (let x = 130; x < 256; x += 9) s.oval(0x547853, x, 112 - x % 12, 6, 2, .8);
  }
  for (let x = 0; x < 256; x += 3) {
    out.line(x, 160, x - 4, 154 - x % 10, PINE[1]);
    out.line(x, 160, x + 3, 156 - x % 7, PINE[2]);
  }
  return s;
}

export interface Party {
  rider: 'torra' | 'cael';
  coat: Coat;
  friend?: { species: 'hound' | 'falcon'; coat: Coat };
}
export type Moment = 'route' | 'tracks' | 'close' | 'found' | 'escaped' | 'retreated';
export function expedition(wood: boolean, party: Party, moment: Moment): Painting {
  const s = clearing(wood), home = moment === 'found' || moment === 'retreated', onFoot = moment === 'close';
  const target = wood ? { species: 'hound', coat: 'chestnut' } as const : { species: 'falcon', coat: 'black' } as const;
  const { cloth } = livery('lastlight-teal');
  if (moment === 'tracks' || moment === 'close') {
    if (wood) {
      for (let i = 0; i < 4; i++) {
        const x = 155 + i * 20, y = 139 - i * 5 + (i % 2 ? 3 : -3);
        s.oval(0x58432e, x, y, 3, 2, 1);
        for (let j = 0; j < 3; j++) s.out.fillRect(x + 3 + j, y - 5 + j * 3, 2, 2, 0x58432e);
      }
    } else for (const x of [161, 188, 210]) {
      s.b.ball(cloth, x, 133 - x % 12, 10, 3.6, -27); s.b.stamp();
      s.b.line(0xfff4da, x - 12, 139 - x % 12, x + 8, 129 - x % 12); s.b.stamp(null);
    }
  }
  return inFront(s, (f, frame) => {
    if (onFoot) place(f, KNIGHTS[party.rider], 'lastlight-teal', { x: 80, y: 134, pose: 'bow' });
    else {
      const mounted = figureFrame({ ...KNIGHTS[party.rider], mount: { coat: party.coat } },
        { mode: 'mounted', state: 'idle', house: 'lastlight-teal', frame });
      const x = home ? 89 : 63;
      f.shadow(x, 132, 28);
      f.out.blit(home ? flipped(mounted) : mounted, x - (home ? mounted.w - SIZES.mounted.x : SIZES.mounted.x), 132 - SIZES.mounted.y);
    }
    if (party.friend) animal(f, party.friend, home ? 143 : 120, 145, home, frame);
    if (moment === 'found' || moment === 'route') animal(f, target, 203, 131, true, frame);
    if (moment === 'escaped') {
      const x = 214 + frame;
      if (wood) {
        animal(f, target, x, 125 - Math.round(3 * Math.sin(frame * Math.PI / 4)), false, frame);
        for (let j = 0; j < 4; j++) f.oval(0xffe4a2, x - 25 - j * 6, 125 - j * 2, 3, 2, .7);
      }
      else {
        const y = 42 + (frame % 4);
        f.out.line(0x271f30, x - 19, y - 7, x - 12, y);
        f.out.line(0x271f30, x - 12, y, x - 4, y - 5);
      }
    }
  });
}
