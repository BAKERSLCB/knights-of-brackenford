import { afterEach, describe, it, expect, vi } from 'vitest';
import { BRAND, type Brand } from '../src/brand';
import { renderIcon } from '../src/art/appIcon';
import { PWA_MANIFEST, brandIndexHtml } from '../src/brandBuild';
import { rotateCard } from '../src/ui/orientation';
import { COLOR_TOKENS } from '../src/ui/tokens';
import { wordmarkParts } from '../src/ui/wordmark';
import config from '../capacitor.config';
import { stubDocument } from './ui/stubDom';

// #363: the game's name, short name and page colours live in src/brand.ts, and every place a
// player sees them reads from there, or is held to it here (the native apps' own files).

afterEach(() => { vi.unstubAllGlobals(); });

// Files come in as text through Vite's ?raw glob.
const raw = (files: Record<string, unknown>): string => Object.values(files)[0] as string;
const INDEX_HTML = raw(import.meta.glob('../index.html', { query: '?raw', import: 'default', eager: true }));
const IOS_LAUNCH_COLOR = raw(import.meta.glob('../ios/App/App/Assets.xcassets/LaunchBackground.colorset/Contents.json', { query: '?raw', import: 'default', eager: true }));
const IOS_INFO_PLIST = raw(import.meta.glob('../ios/App/App/Info.plist', { query: '?raw', import: 'default', eager: true }));
const ANDROID_STRINGS = raw(import.meta.glob('../android/app/src/main/res/values/strings.xml', { query: '?raw', import: 'default', eager: true }));
const ANDROID_TEST_STRINGS = raw(import.meta.glob('../android/app/src/debug/res/values/strings.xml', { query: '?raw', import: 'default', eager: true }));

const withBrand = (over: Partial<Brand>): Brand => ({ ...BRAND, ...over });

describe('the brand', () => {
  it('is the placeholder name, everywhere', () => {
    expect([BRAND.name, BRAND.shortName, BRAND.titleText]).toEqual(['Knights of Brackenford', 'Brackenford', 'KNIGHTS OF BRACKENFORD']);
  });

  it('opens on ink, with no flash of another colour', () => {
    expect([BRAND.colors.background, BRAND.colors.app]).toEqual([COLOR_TOKENS.ink, COLOR_TOKENS.ink]);
  });
});

describe('each consumer reads it', () => {
  it('the wordmark puts the last word in the accent', () => {
    expect(wordmarkParts(BRAND.titleText)).toEqual(['KNIGHTS OF ', 'BRACKENFORD']);
    expect(wordmarkParts('JOUST')).toEqual(['', 'JOUST']);
  });

  it('the card for a phone held upright names the game', () => {
    stubDocument();
    expect(rotateCard(withBrand({ titleText: 'OTHER GAME' })).textContent).toMatch(/OTHER GAME$/);
  });

  it('the manifest (what a phone puts on its home screen)', () => {
    expect(PWA_MANIFEST).toMatchObject({ name: BRAND.name, short_name: BRAND.shortName, theme_color: BRAND.colors.app, background_color: BRAND.colors.app, orientation: 'landscape' });
  });

  it('the Android app: its name, its test build and its first colour', () => {
    expect(config.appName).toBe(BRAND.name);
    expect(config.backgroundColor).toBe(BRAND.colors.app);
    for (const key of ['app_name', 'title_activity_main']) {
      expect(ANDROID_STRINGS).toContain(`<string name="${key}">${BRAND.name}</string>`);
      expect(ANDROID_TEST_STRINGS).toContain(`<string name="${key}">${BRAND.name} (Test)</string>`);
    }
  });

  it('the iPhone app: its name and its launch screen', () => {
    const { red, green, blue } = JSON.parse(IOS_LAUNCH_COLOR).colors[0].color.components as Record<string, string>;
    const hex = `#${[red, green, blue].map((c) => parseInt(c, 16).toString(16).padStart(2, '0')).join('')}`;
    expect(hex).toBe(BRAND.colors.app);
    expect(IOS_INFO_PLIST).toMatch(new RegExp(`<key>CFBundleDisplayName</key>\\s*<string>${BRAND.name}</string>`));
  });

  it('index.html has placeholders, and the build fills in the brand', () => {
    const html = brandIndexHtml(INDEX_HTML);
    expect(html).not.toContain('%BRAND_');
    expect(html).toContain(`<title>${BRAND.name}</title>`);
    expect(html).toContain(`<meta name="apple-mobile-web-app-title" content="${BRAND.name}" />`);
    expect(html).toContain(`<meta name="theme-color" content="${BRAND.colors.background}" />`);
    // A name with markup in it is escaped, and an unknown placeholder fails the build.
    expect(brandIndexHtml('<title>%BRAND_NAME%</title>', withBrand({ name: 'A & B <C>' }))).toBe('<title>A &amp; B &lt;C></title>');
    expect(() => brandIndexHtml('%BRAND_NOPE%')).toThrow(/BRAND_NOPE/);
  });
});

describe('the icon', () => {
  const at = (px: Uint8Array, size: number, x: number, y: number): number[] => [...px.subarray((y * size + x) * 4, (y * size + x) * 4 + 3)];

  it('is a shield on the app colour, the same shape at every size', () => {
    const small = renderIcon(192, BRAND), big = renderIcon(512, BRAND);
    expect(at(small, 192, 0, 0)).toEqual([0x05, 0x07, 0x0d]);
    expect(at(small, 192, 96, 96)).not.toEqual(at(small, 192, 0, 0));
    for (const [x, y] of [[0.1, 0.1], [0.35, 0.3], [0.65, 0.3], [0.5, 0.9]] as const) {
      expect(at(big, 512, Math.floor(x * 512), Math.floor(y * 512))).toEqual(at(small, 192, Math.floor(x * 192), Math.floor(y * 192)));
    }
  });

  it('follows the brand’s colour', () => {
    expect(at(renderIcon(192, withBrand({ colors: { ...BRAND.colors, app: '#102030' } })), 192, 0, 0)).toEqual([0x10, 0x20, 0x30]);
  });
});
