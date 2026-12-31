// A real download and a file picker in two different browser profiles. The second profile starts
// without any houses. Carry over a decision already in progress and play one pass there.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { BASE, IPHONE_UA, OUT_ROOT, log } from '../common.mjs';
import { drawOnProcessor, faults, likeAPhone } from './house.mjs';

/** Keep the actual name and bytes from the download, even if the first profile closes. */
export async function exportFile(page, tap) {
  const [download] = await Promise.all([page.waitForEvent('download'), tap('Export')]);
  return { buffer: readFileSync(await download.path()), mimeType: 'application/json', name: download.suggestedFilename() };
}

export async function chooseFile(page, tap, file) {
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), tap('Import')]);
  await picker.setFiles(file);
  await page.locator('.kh-preview').waitFor();
}

export async function carryHouse(browser, { w, h, safe }, save) {
  const label = `house file ${w}×${h}`, dir = join(OUT_ROOT, 'webkit', `files-${w}x${h}`);
  mkdirSync(dir, { recursive: true });
  const errors = [], contexts = [];
  let page;
  const profile = async (from) => {
    const localStorage = [{ name: 'brackenford-settings', value: JSON.stringify({ textSize: 'larger', muted: true, buzz: false }) }];
    if (from) localStorage.push({ name: 'brackenford-save-1-a', value: save });
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2,
      storageState: { cookies: [], origins: [{ origin: new URL(BASE).origin, localStorage }] },
      isMobile: true, hasTouch: true, userAgent: IPHONE_UA, reducedMotion: 'reduce', acceptDownloads: true });
    contexts.push(context);
    await context.addInitScript(likeAPhone, { safe });
    if (browser.browserType().name() === 'webkit') await context.addInitScript(drawOnProcessor);
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('crash', () => errors.push('The page crashed'));
    page.setDefaultTimeout(15000);
    await page.goto(BASE);
    await page.locator('.kh-slots').waitFor();
  };
  const tap = async (target) => {
    await page.waitForTimeout(450);
    await (typeof target === 'string' || target instanceof RegExp ? page.getByRole('button', { name: target, exact: typeof target === 'string' }) : target).first().tap();
  };
  const picture = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(dir, name + '.png') });
    assert.deepEqual(await faults(page, safe), []);
    if (await page.locator('.kh-title-row').count()) {
      const logo = await page.locator('.kh-logo').boundingBox(), files = await page.locator('.kh-title-row button').boundingBox();
      assert.ok(logo.x + logo.width + 7 < files.x, 'House files covers the title');
    }
  };
  const storage = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('brackenford-'))));
  const latest = async () => {
    const all = await storage();
    return ['a', 'b'].map((id) => JSON.parse(all['brackenford-save-1-' + id])).sort((a, b) => b.revision - a.revision)[0].sections;
  };
  try {
    await profile(true);
    const before = await storage();
    await picture('house');
    await tap('House files');
    await page.locator('.kh-files').waitFor();
    await picture('export');
    const file = await exportFile(page, tap);
    assert.ok(file.buffer.toString() === save, 'export must match the saved copy');
    assert.ok(isDeepStrictEqual(before, await storage()), 'export changed the original profile');
    await profile(false);
    const empty = await storage();
    await tap('House files');
    const choose = () => chooseFile(page, tap, file);
    await choose();
    assert.match(await page.locator('.kh-preview').innerText(), /Briarwood/);
    await picture('preview');
    await tap('Cancel');
    assert.deepEqual(await storage(), empty);
    await choose();
    await tap('Import to slot 1');
    await page.locator('.kh-front').waitFor();
    await picture('import');
    const imported = await storage();
    assert.deepEqual(Object.keys(imported).sort(), [...Object.keys(empty), 'brackenford-save-1-a', 'brackenford-save-1-b'].sort());
    assert.equal(imported['brackenford-settings'], empty['brackenford-settings']);
    assert.ok(isDeepStrictEqual(await latest(), JSON.parse(save).sections), 'resuming must keep every section');
    await tap('Carry on');
    await tap(page.locator('.kh-board-notice button'));
    await tap(/^Ride/);
    await tap(page.locator('[data-call="brace"]'));
    await page.locator('.jl-after .jl-go:visible').first().waitFor();
    assert.deepEqual((await latest()).rivals.calls, ['brace']);
    await page.reload();
    await tap('Carry on');
    await page.locator('.kh-village').waitFor();
    assert.deepEqual((await latest()).rivals.calls, ['brace']);
    assert.deepEqual(errors, []);
    log('ok  ' + label);
    return true;
  } catch (e) {
    console.error(label, errors, e);
    await page?.screenshot({ path: join(dir, 'failed.png'), timeout: 4000 }).catch(() => {});
    return false;
  } finally {
    for (const c of contexts) await c.close();
  }
}
