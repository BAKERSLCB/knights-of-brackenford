// scripts/e2e-webkit.mjs — plays the first day and Torra's career in Safari's engine, on the
// phone sizes people hold (scripts/e2e-webkit/house/house.mjs). CI's `webkit` job runs it on
// every pull request.
//
//   npm run e2e:webkit
//   E2E_SEASON=1 npm run e2e:webkit    also play the whole second season in one slot
//
// It builds the game and serves it itself. Playwright's WebKit must be installed
// (`npx playwright-core install --with-deps webkit`), or name one with WEBKIT_PATH.
// E2E_CHROMIUM_PATH=/opt/pw-browsers/chromium walks the same pages in Chromium where there is
// no WebKit, which proves the pages but not Safari. E2E_URL walks a site that is already up.
// Pictures of each page go to e2e-output/webkit/.
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { chromium, webkit } from 'playwright-core';
import { log, startServer, stopServer } from './e2e-webkit/common.mjs';
import { runHouse } from './e2e-webkit/house/house.mjs';
import { runStory } from './e2e-webkit/house/story.mjs';

// WebKit on Linux draws with Skia, and now and then its graphics-card code (Ganesh) aborts and takes the page
// down with it. Apple's Safari has no Skia, so keep the walk out of that code. It takes two halves: this one
// for the page, and `drawOnProcessor` in house.mjs for its canvases. Either half alone still runs Ganesh.
const env = { ...process.env, WEBKIT_SKIA_ENABLE_CPU_RENDERING: '1' };

const chromiumPath = process.env.E2E_CHROMIUM_PATH;
let failed = 0;
try {
  await startServer();
  const browser = chromiumPath
    ? await chromium.launch({ executablePath: chromiumPath, args: ['--no-sandbox'] })
    : await webkit.launch({ env, ...(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) });
  try {
    failed = await runHouse(browser);
    failed += await runStory(browser);
  } finally { await browser.close(); }
  // Temporary comparison on #407 only. Build the precise commit where the issue was reported,
  // with this checkout's identical package-lock. The next commit removes this whole block.
  if (process.env.GITHUB_ACTIONS && !chromiumPath) {
    const head = '1edf08ab83c82d1de14bc9acaf11aee8d96314f2', dir = resolve('e2e-output/issue-361');
    console.log('Repeating #362 on #361', head);
    execFileSync('git', ['fetch', '--depth=1', '--no-tags', 'origin', head]);
    execFileSync('git', ['diff', '--exit-code', head, 'HEAD', '--', 'package-lock.json']);
    mkdirSync(dir, { recursive: true });
    const archive = execFileSync('git', ['archive', head, 'src', 'public', 'index.html', 'package.json', 'vite.config.ts', 'tsconfig.json'], { maxBuffer: 64 * 1024 * 1024 });
    execFileSync('tar', ['-x', '-C', dir], { input: archive });
    symlinkSync(resolve('node_modules'), dir + '/node_modules', 'dir');
    mkdirSync(dir + '/tests/knights', { recursive: true });
    copyFileSync('tests/knights/stageSave.ts', dir + '/tests/knights/stageSave.ts');
    const stage = dir + '/stage.json';
    execFileSync(process.execPath, [createRequire(import.meta.url).resolve('vite-node/cli'), dir + '/tests/knights/stageSave.ts', stage], { stdio: 'inherit' });
    const { build, preview } = await import('vite');
    await build({ root: dir, logLevel: 'warn' });
    const old = await preview({ root: dir, preview: { host: '127.0.0.1', port: 4199, strictPort: true } });
    try {
      await new Promise((resolve, reject) => {
        const trial = spawn(process.execPath, ['scripts/e2e-webkit/stage-check.mjs', '--compare', '--quick'], {
          stdio: 'inherit', env: { ...process.env, E2E_TRIPS: '60', E2E_WORKERS: '4', E2E_STAGE_SAVE: stage, E2E_URL: 'http://127.0.0.1:4199/', DEBUG: 'pw:browser' },
        });
        trial.on('error', reject);
        trial.on('exit', (code) => code === 0 ? resolve() : reject(new Error('Stage check exited with ' + code)));
      });
    } finally { await old.close(); }
  }
} catch (err) {
  console.error(err);
  failed++;
} finally {
  stopServer();
}
log(failed ? `\n${failed} failure(s)` : `\nall ${chromiumPath ? 'Chromium fallback' : 'WebKit'} checks passed`);
process.exit(failed ? 1 : 0);
