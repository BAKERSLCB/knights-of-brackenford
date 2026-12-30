// src/ui/tokens.ts — the colours of the page around the game: the brand (src/brand.ts) and,
// through it, index.html, the manifest and the icons; and the card for a phone held upright.
// The house's own colours are src/knights/ui/tokens.ts. No DOM: vite.config.ts imports this.
export const COLOR_TOKENS = {
  /** The darkest field: the page before anything is drawn, and the installed app's bars. */
  ink: '#05070d',
  /** The card for a phone held upright, in the house's own colours (NIGHT in src/knights/ui/tokens.ts). */
  field: '#141a2c',
  line: '#435378',
  text: '#f5ecd7',
  text2: '#b9c2d8',
  accent: '#f4c653',
} as const;
