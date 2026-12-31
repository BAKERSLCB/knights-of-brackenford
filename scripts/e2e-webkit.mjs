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
import { execFileSync } from 'node:child_process';
import { chromium, webkit } from 'playwright-core';
import { BASE, log, startServer, stopServer } from './e2e-webkit/common.mjs';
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
  // One comparison on the investigation branch. Remove the invocation after recording the results.
  if (!chromiumPath) execFileSync(process.execPath, ['scripts/e2e-webkit/stage-check.mjs', '--compare'], {
    stdio: 'inherit', env: { ...process.env, E2E_TRIPS: '60', E2E_WORKERS: '3', E2E_URL: BASE, DEBUG: 'pw:browser' },
  });
} catch (err) {
  console.error(err);
  failed++;
} finally {
  stopServer();
}
log(failed ? `\n${failed} failure(s)` : `\nall ${chromiumPath ? 'Chromium fallback' : 'WebKit'} checks passed`);
process.exit(failed ? 1 : 0);
