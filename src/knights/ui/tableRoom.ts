// src/knights/ui/tableRoom.ts — the eight at supper. The cup is the very same one they bring home on the cart.
import { frameCount, keepsakeArt, withPlume, type Figure, type HouseId } from '../../art/knights';
import { gestureAt, gestureFrame, unarmedFrame } from '../../art/knights/gesture';
import { BARN, barnArt, supperArt } from '../../art/knights/longTable';
import { poseAt } from '../../art/knights/pose';
import { withReaction } from '../../art/knights/reaction';
import type { TableNight, TableScene } from '../game';
import { FrameCache, toCanvas } from '../joust/canvas';
import { TABLE_TIME as T } from '../stages';
import { likenessOf, lordLook } from './lordFaces';

const { w, h, seat, board } = BARN;
const place = (i: number): number => seat * i + seat / 2;
const nums = ['010110010010111', '110001010100111', '110001010001110', '101101111001001', '111100110001110', '011100111101111', '111001010010010', '111101111101111'];

/** The herald hangs the numerals on the banners. No lettering on canvas that isn't also read aloud. */
function number(g: CanvasRenderingContext2D, i: number, hot: boolean): void {
  const x = place(i);
  g.fillStyle = '#241625'; g.fillRect(x - 8, 10, 16, 16);
  g.fillStyle = hot ? '#ffe18c' : '#a4968c'; g.fillRect(x - 7, 11, 14, 14);
  g.fillStyle = '#35212c'; g.fillRect(x - 6, 12, 12, 12);
  g.fillStyle = hot ? '#fff6c8' : '#dbccd1';
  Array.from(nums[i]!).forEach((bit, j) => { if (bit === '1') g.fillRect(x - 3 + j % 3 * 2, 13 + Math.floor(j / 3) * 2, 2, 2); });
  if (hot) for (let j = 0; j < 4; j++) g.fillRect(x - 3 + j, 27 + j, 7 - j * 2, 1);
}

interface Seat { house: HouseId; who: Figure }
/** Keep only this room's frames. Close in on one end of the table for the winner and the knight who has stopped clapping. */
export function atSupper(canvas: HTMLCanvasElement, night: TableNight, scene: TableScene, you: HouseId, calm: boolean): (ms: number) => void {
  const own = night.nominees[0]?.knight ?? likenessOf([4021, 'Commander']);
  const seats: Seat[] = night.houses.map(({ house, lord }) => ({ house, who: lord ? lordLook(lord) : own }));
  const award = scene.kind === 'honour', plume = scene.kind === 'plume', solo = scene.kind === 'farewell' || plume, close = award || solo;
  if (close) {
    const house = plume ? scene.winner.house : you, old = seats.findIndex((s) => s.house === house);
    const who = plume ? withPlume(scene.winner.figure ?? seats[old]!.who) : award ? scene.winner.knight : scene.knight;
    // Swap seats for the toast so nobody is in the picture twice.
    seats[old] = seats[3]!;
    seats[3] = { house, who };
    if (award && scene.disappointed) seats[4] = { house: you, who: scene.disappointed };
  }
  const colours = seats.map((s) => s.house), room = toCanvas(barnArt(colours)), table = toCanvas(supperArt(colours));
  const cup = toCanvas(keepsakeArt({ id: 'seasoncup' })), cache = new FrameCache(90);
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  if (close) { g.scale(1.6, 1.6); g.translate(solo ? -56 : -84, -26); }
  let last = -1;
  return (ms) => {
    const rank = scene.kind === 'houses' ? Math.max(0, seats.length - 1 - Math.floor(ms / T.call)) : -1;
    const passing = scene.kind === 'cup', dropped = ms >= T.drop;
    // Twelve drawings a second are plenty for this room. In calm mode cut between stills.
    const frame = calm ? rank + 20 + Number(passing && dropped) : Math.floor(ms / 80);
    if (frame === last) return;
    last = frame;
    const time = calm ? 0 : ms;
    const hand = Math.min(seats.length - 1, Math.max(0, (time - 450) / (T.drop - 950) * (seats.length - 1)));
    const called = close ? 3 : passing ? dropped ? -1 : Math.round(hand) : rank;
    g.drawImage(room, 0, 0);
    seats.forEach(({ house, who }, i) => {
      const lit = i === called, sulking = award && i === 4 && scene.disappointed && (calm || ms > T.slight);
      const state = sulking ? 'defeat' : lit ? 'cheer' : close ? 'clap' : 'idle';
      const f = state === 'defeat' ? gestureAt(ms - T.slight, calm) : state === 'clap' ? Math.floor((time + i * 90) / 95) % 4
        : calm ? lit ? 3 : 0 : Math.floor((time + i * 360) / (lit ? 125 : 265)) % frameCount(state);
      const pic = cache.get(`${i}/${state}/${f}`, () => {
        if (state === 'defeat' && award) return gestureFrame(scene.disappointed!.id, who, house, 'foot', state, f);
        const pose = poseAt(lit ? 'cheer' : 'idle', f, false);
        if (state === 'clap') {
          const swing = [0, 4, 9, 4][f]!;
          pose.near = [swing, 2]; pose.far = [4 - swing, 2]; pose.nod = swing * 0.7;
        } else if (passing && lit) {
          pose.near = [-5, 0]; pose.far = [6, 0];
        } else if (!lit) {
          pose.near = [-4, 7]; pose.far = [6, 7];
        }
        return unarmedFrame(lit ? withReaction(who, 'victory') : who, house, 'foot', pose);
      });
      const x = place(i);
      if (lit) {
        g.fillStyle = '#ffcc591c';
        for (let j = 0; j < 4; j++) g.fillRect(x - 26 + j * 3, 21 + j * 3, 52 - j * 6, board - 21 - j * 3);
      }
      g.save(); g.translate(x, board + (lit ? 13 : close ? 18 : 23));
      if (i >= 4) g.scale(-1, 1);
      g.drawImage(pic, -52, -97); g.restore();
      if (rank >= 0 && i >= rank) number(g, i, lit);
    });
    g.drawImage(table, 0, 0);
    for (let x = seat; x < w; x += 2 * seat) {
      const flicker = Math.floor(time / 165 + x) % 3;
      g.fillStyle = '#ffd15024';
      for (let j = 0; j < 4; j++) g.fillRect(x - 7 + j, 70 + j, 15 - 2 * j, 20 - 2 * j);
      g.fillStyle = '#ff9822'; g.fillRect(x - 1, 78, 3, 5); g.fillRect(x + flicker - 1, 76, 1, 3);
      g.fillStyle = '#fffac7'; g.fillRect(x, 79, 1, 3);
    }
    if (passing) {
      const hop = Math.sin(Math.PI * (hand % 1)), falling = Math.max(0, Math.min(1, (time - T.drop + 500) / 500));
      const bounce = Math.max(0, Math.min(1, (time - T.drop) / 630));
      const x = place(hand) + (calm && dropped ? 7 * seat - 18 : 18 * (1 - 2 * hand / (seats.length - 1)));
      const y = calm && dropped ? 98 : 68 - 29 * hop + 30 * falling ** 2 - Math.abs(Math.sin(2 * Math.PI * bounce)) * 11 * (1 - bounce);
      g.save(); g.translate(Math.round(x), Math.round(y));
      g.rotate(calm ? dropped ? -Math.PI / 2 : 0 : hop * 0.18 - falling * Math.PI / 2 + 0.3 * Math.sin(bounce * 4 * Math.PI) * (1 - bounce));
      g.drawImage(cup, -Math.floor(cup.width / 2), -Math.floor(cup.height / 2)); g.restore();
      if (!calm && bounce > 0 && bounce < 1) {
        g.fillStyle = '#ffe68c';
        for (let j = 0; j < 9; j++) g.fillRect(Math.round(x + (j - 4) * 9 * bounce), Math.round(y - (j % 3 + 1) * 32 * bounce * (1 - bounce)), 2, 2);
      }
    }
  };
}
