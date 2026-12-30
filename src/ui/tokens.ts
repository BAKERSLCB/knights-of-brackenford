// src/ui/tokens.ts — the colours of the page around the game: the brand (src/brand.ts) and,
// through it, index.html, the manifest and the icons; and the card for a phone held upright.
// The house's own colours are src/knights/ui/tokens.ts. No DOM: vite.config.ts imports this.
export const COLOR_TOKENS = {
  /** The darkest field: the page before anything is drawn, and the installed app's bars. */
  ink: '#05070d',
  line: '#222c45',
  text: '#ffffff',
  text2: '#c8cdd8',
  accent: '#ff6b1a',
} as const;
