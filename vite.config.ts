import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { claudeDirIgnored } from './src/utils/devWatch';
import { PWA_MANIFEST, brandIndexHtml } from './src/brandBuild';
import { platformFromEnv } from './src/platform';

// GitHub Pages serves the site from /<repo>/ (GitHub #76): CI sets BASE_PATH
// for that build only, so `npm run dev`, tests and the root build stay at '/'.
//
// The native Android wrap (#89, capacitor.config.ts) builds with NRL_NATIVE=1. That
// build is served from inside the APK, so base is always '/' (never the Pages
// sub-path), and no source maps are emitted (docs/android-test-build.md).
// The iPhone app is the same native build with NRL_PLATFORM=ios (docs/ios-test-build.md);
// src/platform.ts reads which one it is from __NRL_PLATFORM__.
const native = process.env.NRL_NATIVE === '1';
// NRL_PLATFORM without NRL_NATIVE=1 throws, by design: a web build can't be labelled an app.
const platform = platformFromEnv(process.env);
const base = native ? '/' : (process.env.BASE_PATH ?? '/');

/** A chunk that exists only for the iOS app: the plugins' code, or the module that loads them. */
function capacitorChunk(chunk: { name: string; moduleIds: readonly string[] }): boolean {
  return chunk.name === 'capacitorFiles' || chunk.moduleIds.some((id) => /[\\/]node_modules[\\/]@capacitor[\\/]/.test(id));
}

export default defineConfig({
  base,
  // No source maps in any build (the APK must not ship them, #89); this is Vite's
  // default, set here so the native build can never regress it.
  build: {
    sourcemap: false,
    // The village asks for all six stats at the title and all six tabs on entry. Keep these small icons
    // and the starting faces under Vite's ordinary size limit. Other pictures get their own URL,
    // even the little ones, so we don't have to fetch them all just to read the asset list.
    assetsInlineLimit(id) {
      const picture = /\/art\/knights\/assets\/(.*\.png)$/.exec(id.replaceAll('\\', '/'))?.[1];
      if (picture && !/^(?:icons\/(?:stat-\w+|menu-\w+|gear-(?:lance|helm|key))|expressions\/ready-\w+)\.png$/.test(picture)) return false;
      return undefined;
    },
    // Vite 5's default browsers. Vite 7 raised its own to Safari 16 and Chrome 107, which
    // would stop the game opening on older phones, so the list is kept here.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    // The Capacitor plugins' chunks get a `capacitor-` name, so they are easy to tell in dist/.
    rollupOptions: { output: { chunkFileNames: (chunk) => capacitorChunk(chunk) ? 'assets/capacitor-[name]-[hash].js' : 'assets/[name]-[hash].js' } },
  },
  // web, android or ios (src/platform.ts).
  define: { __NRL_PLATFORM__: JSON.stringify(platform) },
  plugins: [
    // The brand (#363): index.html's %BRAND_*% placeholders, for the dev server and the build.
    {
      name: 'nrl-brand-html',
      transformIndexHtml: { order: 'pre', handler: (html) => brandIndexHtml(html) },
    },
    // The manifest, so a phone can put the game on its home screen. The game itself has never registered
    // a service worker, but the rugby game it replaced did, and a browser that met it would go on being
    // served that game from its cache. selfDestroying writes an sw.js that takes the old one off and
    // reloads the page. Keep it while anyone may still have the old one.
    VitePWA({ disable: native, selfDestroying: true, injectRegister: false, manifest: PWA_MANIFEST, devOptions: { enabled: false } }),
  ],
  // Claude sessions keep their worktrees in .claude/worktrees/; Vite full-reloads the page for
  // any tsconfig.json it sees change there, which restarted the game on the dev
  // server (tests/qa/devServerWatch.test.ts). Only this checkout's own .claude/: a checkout
  // that is itself one of those worktrees still watches its own files.
  server: { watch: { ignored: [claudeDirIgnored(fileURLToPath(new URL('.', import.meta.url)))] } },
  // Since Vitest 3 a test that never yields (whole seasons simulated in one go) is timed too;
  // before, only one that waited could hit the 5 s default. Three minutes covers the long ones on a busy runner.
  test: { globals: true, environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 180_000, hookTimeout: 180_000 },
});
