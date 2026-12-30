// src/brand.ts — the game's name and colours in one place (#363). The tab title and the
// home-screen name (index.html, filled in at build time by vite.config.ts), the PWA manifest,
// the card for a phone held upright and the icons (scripts/gen-icons.mjs) all read from here.
//
// No storage key is ever derived from the brand, so a new name loses nobody's house
// (src/knights/save/keys.ts). No DOM: vite.config.ts and the icon script import this file.
import { COLOR_TOKENS } from './ui/tokens';

export interface Brand {
  /** Tab title, home-screen name, manifest name, the card for a phone held upright. */
  name: string;
  /** The manifest's short_name: what fits under an icon. */
  shortName: string;
  /** The name as the wordmark draws it: its last word is in the accent. */
  titleText: string;
  colors: {
    /** The page behind the game: index.html's background and theme-color. */
    background: string;
    /** The installed app's chrome (manifest theme_color/background_color) and the icon's field. */
    app: string;
  };
}

export const BRAND: Brand = {
  name: 'Knights of Brackenford', // A placeholder (Leon, 30 December 2026): the final name is #35.
  shortName: 'Brackenford',
  titleText: 'KNIGHTS OF BRACKENFORD',
  colors: { background: COLOR_TOKENS.ink, app: COLOR_TOKENS.ink },
};
