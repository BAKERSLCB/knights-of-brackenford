// The ordinary opening in a fresh browser context. Count the files this build actually asked for.
// As in bundle-size.mjs, gzip each script and stylesheet separately. Pictures and fonts are already compressed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { BASE, OUT_ROOT, log } from '../common.mjs';

export function firstDay(page, dist = process.env.E2E_FIRST_DAY_DIST ?? (process.env.E2E_URL ? null : join(OUT_ROOT, 'dist-webkit'))) {
  if (!dist) return; // Someone else's server. No matching files to measure.
  const base = new URL(BASE), seen = new Set(), measured = new Map();
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
    const path = url.pathname.slice(base.pathname.length);
    if (/\.(?:js|css|woff2?|ttf|otf|png|webp|jpe?g|svg|gif|avif|mp3|ogg|wav|m4a)$/.test(path)) seen.add(path);
  });
  return async (where) => {
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    await page.waitForLoadState('networkidle');
    let code = 0, other = 0, files = 0;
    for (const path of seen) {
      const script = /\.(js|css)$/.test(path);
      if (!measured.has(path)) {
        const bytes = readFileSync(join(dist, path));
        if (script) {
          // Real styles from each optional screen. A selector is stable across changes to Vite's file names.
          for (const marker of ['.ks-book', '.ml-stage', '.pj-stage', '.oc-stage', '.sg-jobs', '.cr-stage', '.pf-stage']) {
            assert.ok(!bytes.includes(marker), where + ' loaded ' + marker + ' in ' + path);
          }
        }
        measured.set(path, script ? gzipSync(bytes).length : bytes.length);
      }
      if (script) { code += measured.get(path); files++; }
      else other += measured.get(path);
    }
    assert.ok(files > 0, 'Could not measure the opening at ' + BASE);
    log('Cold ' + page.viewportSize().width + ' ' + where + ' · ' + code + ' bytes JS/CSS gzip (' + files + ' files) + ' +
      other + ' bytes pictures, fonts and sound (' + (seen.size - files) + ' files) = ' + (code + other));
    return { code, other, files, count: seen.size };
  };
}
