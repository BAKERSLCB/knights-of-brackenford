// src/knights/ui/boastPicture.ts — the same two faces on the wall and at the Long Table.
import type { Figure, HouseId } from '../../art/knights';
import { GEOFFREY, WAT, capArt, morningArt, slateArt } from '../../art/knights/boast';
import { FRAMES, torsoAt } from '../../art/knights/body';
import { unarmedFrame } from '../../art/knights/gesture';
import { BARN, barnArt, supperArt } from '../../art/knights/longTable';
import { poseAt } from '../../art/knights/pose';
import { withReaction } from '../../art/knights/reaction';
import { SIZES } from '../../art/knights/sprite';
import type { BoastResult, TableNight } from '../game';
import { FrameCache, toCanvas } from '../joust/canvas';
import { TABLE_TIME as T } from '../stages';
import { likenessOf } from './lordFaces';
import { VILLAGER_LOOKS } from './villagers';

const wat = (bare: boolean): Figure => {
  const { look, mount } = VILLAGER_LOOKS.wat;
  return { look: { ...look, face: { ...look.face!, hairColour: 'grey', lined: true, headgear: bare ? 'none' : 'cap' } }, mount };
};
const geoffrey: Figure = {
  look: { ...VILLAGER_LOOKS.hobb.look, build: 'balanced', face: { ...VILLAGER_LOOKS.hobb.look.face!, skin: 'rosy', hairColour: 'white', beard: 'long', headgear: 'hood' } },
  mount: VILLAGER_LOOKS.hobb.mount,
};
const foot = SIZES.foot;
function sit(g: CanvasRenderingContext2D, pic: HTMLCanvasElement, x: number, y: number, flip = false): void {
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
  g.drawImage(pic, -foot.x, -foot.y); g.restore();
}

/** They take turns to point at the slate. In calm mode use a single frame. */
export function morning(canvas: HTMLCanvasElement, mark: number | HouseId, pledged: boolean, bare: boolean, calm: boolean): () => void {
  const wall = toCanvas(morningArt()), slate = toCanvas(slateArt(mark, pledged)), cache = new FrameCache(24);
  canvas.width = wall.width; canvas.height = wall.height;
  const g = canvas.getContext('2d')!, men = [wat(bare), geoffrey];
  g.imageSmoothingEnabled = false;
  let last = -1, frame = 0;
  const draw = (ms: number): void => {
    if (!calm) frame = requestAnimationFrame(draw);
    const tick = Math.floor(ms / 175);
    if (tick === last) return;
    last = tick; g.drawImage(wall, 0, 0);
    men.forEach((who, i) => {
      const phase = (tick + 6 * i) % 12, wave = [0, 0, 4, 9, 7, 9, 4, 0][phase] ?? 0;
      const pic = cache.get(i + '/' + phase, () => {
        const pose = poseAt('idle', phase, false);
        pose.near = [6, 8]; pose.far = [5 + wave, 8 - wave]; pose.nod = 6 - wave;
        pose.shout = wave > 6; pose.nearFoot.x = 0; pose.farFoot.x = 11;
        return unarmedFrame(who, i ? GEOFFREY : WAT, 'foot', pose);
      });
      sit(g, pic, i ? 142 : 62, 77, i === 1);
    });
    g.drawImage(slate, 84, 32, 36, 35);
  };
  draw(4 * 175);
  return () => cancelAnimationFrame(frame);
}

/** The loser sits in the middle. A cheap wool cap goes from the board to their mouth, in three bites.
 * The house is represented by its steward. Nobody's jousting hat, borrowed or otherwise, is involved. */
export function hatSupper(canvas: HTMLCanvasElement, night: TableNight, answer: BoastResult, you: HouseId, calm: boolean): (ms: number) => void {
  const colours = night.houses.map((h) => h.house), room = toCanvas(barnArt(colours)), table = toCanvas(supperArt(colours, false));
  const steward = likenessOf([4021, 'Commander']), yours = { ...steward, look: { ...steward.look, face: { ...steward.look.face!, headgear: 'none' as const } } };
  const loser = answer.kept ? WAT : you, winner = answer.kept ? you : WAT;
  const diners = [answer.kept ? yours : wat(false), answer.kept ? wat(true) : yours, geoffrey];
  const cloth: HouseId[] = [winner, loser, GEOFFREY], hats = [0, 1, 2, 3].map((i) => toCanvas(capArt(loser, i))), cache = new FrameCache(48);
  const { w, h } = BARN;
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false; g.scale(2, 2); g.translate(-w / 4, -46);
  let last = -1;
  return (ms) => {
    const tick = calm ? 25 : Math.floor(ms / 90);
    if (tick === last) return;
    last = tick;
    const time = calm ? T.bite + 220 : ms, since = time - T.bite, bites = Math.min(3, Math.max(0, Math.floor(since / 1300) + 1));
    const near = Math.min(2, Math.max(0, Math.round(since / 1300))), delta = since - near * 1300;
    const lift = Math.max(0, 1 - Math.abs(delta) / (since < 0 ? 1350 : 1150));
    const high = Math.round(lift * 10);
    g.drawImage(room, 0, 0);
    let top = 0;
    diners.forEach((who, i) => {
      const chewing = i === 1, clapping = !chewing && bites > 0;
      const phase = (tick + i * 2) % 4, pose = poseAt('idle', phase, false);
      if (chewing) {
        pose.near = [7, 12 - 2 * high]; pose.far = [5, 12 - 2 * high]; pose.lean = high; pose.nod = 2 * high;
        pose.shout = high >= 9;
        const { head } = torsoAt(FRAMES[who.look.build], pose);
        top = Math.round(110 + head[1] + 6);
      } else if (clapping) {
        const swing = [1, 5, 9, 5][phase]!;
        pose.near = [swing, 1]; pose.far = [4 - swing, 2]; pose.nod = swing;
      } else { pose.near = [-4, 7]; pose.far = [6, 7]; }
      const pic = cache.get(i + '/' + (chewing ? high : phase) + '/' + clapping, () =>
        unarmedFrame(withReaction(who, chewing ? 'defeat' : clapping ? 'victory' : undefined), cloth[i]!, 'foot', pose));
      sit(g, pic, w / 2 + (i - 1) * 56, 110, i === 2);
    });
    g.drawImage(table, 0, 0);
    const x = w / 2 + 5, y = Math.round(103 - (103 - top) * lift);
    g.drawImage(hats[bites]!, x - 10, y - 7);
    if (!calm && since >= 0 && since < 3100 && delta >= 0 && delta < 480) {
      const t = delta / 480;
      g.fillStyle = '#ffd05b';
      for (let j = -4; j <= 4; j++) g.fillRect(Math.round(x + j * 7 * t), Math.round(top - (15 + (j % 3) * 5) * Math.sin(Math.PI * t) + 25 * t * t), 2, 2);
    }
  };
}
