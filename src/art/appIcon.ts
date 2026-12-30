// src/art/appIcon.ts — the app icon's pixels: a shield, red and cream, with a gold chevron.
// A placeholder until the game has its final name and icon (#36). scripts/gen-icons.mjs encodes
// it as PNGs at build time; nothing in the game imports this file. RGBA bytes out, no Node or DOM.
import type { Brand } from '../brand';

/** '#rrggbb' → [r, g, b]. */
export function hexRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`icon colour must be #rrggbb, got ${hex}`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** The icon is drawn this many art pixels across, whatever size it is asked for. */
export const ICON_GRID = 32;
const TOP = 4, FOOT = 27, HALF = 10;
const OUTLINE = '#6b4a2b', RED = '#a8302c', RED_LIT = '#d9483b', CREAM = '#e8d9b8', CREAM_LIT = '#f7f4ec', GOLD = '#e8a93a', GOLD_LIT = '#ffd76a';

/** Half the shield's width on a row, or -1 above and below it. */
function halfWidth(y: number): number {
  if (y < TOP || y > FOOT) return -1;
  return y < 16 ? HALF : Math.round(HALF * Math.sqrt(1 - ((y - 15) / 13) ** 2));
}

/** The colour of one art pixel, or null where the field shows. */
function shieldAt(x: number, y: number): string | null {
  const from = x < ICON_GRID / 2 ? ICON_GRID / 2 - 1 - x : x - ICON_GRID / 2; // 0 beside the middle line
  const half = halfWidth(y);
  if (from > half) return null;
  if (from === half || y === TOP || y === FOOT || from > halfWidth(y + 1)) return OUTLINE;
  const chevron = y - from; // rows below the chevron's point
  if (chevron >= 11 && chevron < 15) return chevron === 11 ? GOLD_LIT : GOLD;
  const left = x < ICON_GRID / 2, lit = y === TOP + 1 || (left && from === half - 1);
  return left ? (lit ? RED_LIT : RED) : lit ? CREAM_LIT : CREAM;
}

/** A size × size RGBA icon: the shield on the brand's field colour. */
export function renderIcon(size: number, brand: Pick<Brand, 'colors'>): Uint8Array {
  const field = hexRgb(brand.colors.app);
  const px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hex = shieldAt(Math.floor((x * ICON_GRID) / size), Math.floor((y * ICON_GRID) / size));
      px.set([...(hex ? hexRgb(hex) : field), 255], (y * size + x) * 4);
    }
  }
  return px;
}
