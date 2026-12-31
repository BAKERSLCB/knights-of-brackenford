// Reproduce #362 with the same save and controls in every fresh context.
// DEBUG=pw:browser node scripts/e2e-webkit/stage-check.mjs --compare
// E2E_TRIPS=40 E2E_WORKERS=2 node scripts/e2e-webkit/stage-check.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright-core';
import { OUT_ROOT, startServer, stopServer } from './common.mjs';
import { toStage } from './house/toStage.mjs';

const trips = Number(process.env.E2E_TRIPS ?? 40), workers = Number(process.env.E2E_WORKERS ?? 2);
const compare = process.argv.includes('--compare'), quick = process.argv.includes('--quick');
const chromiumPath = process.env.E2E_CHROMIUM_PATH;

async function run(cpu, save) {
  const env = { ...process.env };
  if (cpu) env.WEBKIT_SKIA_ENABLE_CPU_RENDERING = '1';
  else delete env.WEBKIT_SKIA_ENABLE_CPU_RENDERING;
  const browser = chromiumPath ? await chromium.launch({ executablePath: chromiumPath })
    : await webkit.launch({ env, ...(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) });
  try {
    console.log(browser.browserType().name(), browser.version(), process.platform);
    const result = await toStage(browser, save, { count: trips, workers, cpu, quick });
    if (result.passed !== trips) process.exitCode = 1;
  } finally { await browser.close(); }
}

try {
  if (![trips, workers].every((v) => Number.isInteger(v) && v > 0) || workers > 4) throw new Error('Choose a positive trip count and 1–4 workers');
  if (chromiumPath && compare) throw new Error('Compare the renderers in WebKit');
  await startServer();
  const output = join(OUT_ROOT, 'stage-saves');
  if (!process.env.E2E_STAGE_SAVE) execFileSync(process.execPath, [createRequire(import.meta.url).resolve('vite-node/cli'), 'tests/knights/storySaves.ts'],
    { stdio: 'inherit', env: { ...process.env, STORY_OUTPUT: output } });
  const save = readFileSync(process.env.E2E_STAGE_SAVE ?? join(output, 'stage.json'), 'utf8');
  if (compare) await run(false, save);
  await run(!chromiumPath, save);
} finally { stopServer(); }
