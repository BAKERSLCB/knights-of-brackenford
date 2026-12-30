// src/ui/contrast.ts — how well a text colour reads on a background, by WCAG (#371). 4.5 or
// more is AA for body text. tests/knights/ui.test.ts checks the house's colours. Pure: no DOM.
type Rgba = [number, number, number, number];

/** '#rrggbb' or 'rgba(r, g, b, a)' as 0–255 channels and alpha. */
export function parseColor(c: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(c.trim());
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff, 1];
  }
  const fn = /^rgba?\(([^)]+)\)$/i.exec(c.trim());
  if (fn) {
    const [r = 0, g = 0, b = 0, a = 1] = fn[1]!.split(',').map((v) => Number(v.trim()));
    return [r, g, b, a];
  }
  throw new Error(`not a colour: ${c}`);
}

/** `top` laid over the opaque `under` (a translucent sheet over what is behind it). */
function over(top: Rgba, under: Rgba): Rgba {
  const a = top[3];
  return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
}

/** WCAG relative luminance. */
function luminance([r, g, b]: Rgba): number {
  const lin = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * The contrast ratio (1–21) of `text` on `background`. A translucent background is
 * judged at its worst: over white and over black, whichever reads less well
 * (a sheet over the bright grass or the dark pitch).
 */
export function contrastRatio(text: string, background: string): number {
  const bg = parseColor(background);
  const backs = bg[3] >= 1 ? [bg] : [over(bg, [255, 255, 255, 1]), over(bg, [0, 0, 0, 1])];
  return Math.min(...backs.map((b) => {
    const fg = over(parseColor(text), b);
    const x = luminance(fg);
    const y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }));
}
