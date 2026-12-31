// Real game saves. Torra's career is seed 7000. Each scene gets a fresh slot, so a failure in the
// hole can't hide a problem at supper. Reopening that slot must keep whatever a tap committed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { BASE, IPHONE_UA, OUT_ROOT, log } from '../common.mjs';
import { drawOnProcessor, faults, likeAPhone, RUNS } from './house.mjs';
import { firstDay } from './firstDay.mjs';
import { scenes } from './storySteps.mjs';
import { carryHouse, chooseFile } from './files.mjs';
import { carryPip, nextSpring } from './rematch.mjs';
import { pipBook } from './rematchPractice.mjs';
import { season } from './season.mjs';
import { toStage } from './toStage.mjs';

export async function runStory(browser) {
  const saves = join(OUT_ROOT, 'story-saves');
  const cli = createRequire(import.meta.url).resolve('vite-node/cli');
  execFileSync(process.execPath, [cli, 'tests/knights/storySaves.ts'], { stdio: 'inherit', env: { ...process.env, STORY_OUTPUT: saves } });
  const read = (key) => readFileSync(join(saves, key + '.json'), 'utf8');
  const stage = await toStage(browser, read('stage'), { cpu: browser.browserType().name() === 'webkit' });
  let failed = stage.failed + stage.crashed;
  for (const phone of RUNS) {
    if (!await carryHouse(browser, phone, read('transfer'))) failed++;
    for (const [key, play] of Object.entries(scenes)) {
      if (key === 'training') {
        // The file made by the first walk is the only way to reach the second phone.
        let file;
        if (!await walk(browser, phone, key, read(key), async (s) => { await play(s); file = await carryPip(s); })) failed++;
        else if (!await walk(browser, phone, 'rematch', file, nextSpring)) failed++;
      } else if (!await walk(browser, phone, key, read(key), play)) failed++;
    }
    if (!await walk(browser, phone, 'pip', read('training'), pipBook)) failed++;
    if (process.env.E2E_SEASON === '1' && !await walk(browser, phone, 'season', read('last'), (s) => season(s, read))) failed++;
  }
  return failed;
}

export async function walk(browser, { w, h, safe }, key, save, play) {
  const tag = `story ${w}×${h} ${key}`, dir = join(OUT_ROOT, 'webkit', `story-${w}x${h}`);
  mkdirSync(dir, { recursive: true });
  // Seed the origin once. A reload must never put back a key the game dropped or changed.
  const picking = typeof save !== 'string';
  const initial = { ...(!picking && { 'brackenford-save-1-a': save }), 'brackenford-settings': JSON.stringify({ textSize: 'larger', muted: true, buzz: false }) };
  const keys = Object.entries(initial).map(([name, value]) => ({ name, value }));
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2,
    storageState: { cookies: [], origins: [{ origin: new URL(BASE).origin, localStorage: keys }] },
    isMobile: true, hasTouch: true, userAgent: IPHONE_UA, reducedMotion: 'reduce' });
  await context.addInitScript(likeAPhone, { safe });
  if (browser.browserType().name() === 'webkit') await context.addInitScript(drawOnProcessor);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('crash', () => errors.push('The page crashed'));
  page.setDefaultTimeout(15000);
  const find = (selector) => page.locator(selector).first();
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
  const tap = async (target) => {
    await page.waitForTimeout(450); // Outside the double tap window.
    await (typeof target === 'string' || target instanceof RegExp ? button(target) : target).tap();
  };
  const look = async (name) => {
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(dir, key + '-' + name + '.png') });
    for (const fault of await faults(page, safe)) errors.push(name + ' ' + fault);
  };
  const saved = () => page.evaluate(() => ['a', 'b'].map((id) => JSON.parse(localStorage.getItem('brackenford-save-1-' + id)))
    .filter(Boolean).sort((a, b) => b.revision - a.revision)[0].sections);
  const reload = async () => { await page.reload(); await tap('Carry on'); };
  const visit = async (tab, place) => { await tap(find('.kh-tab:has-text("' + tab + '")')); await tap(find('.kh-place:has-text("' + place + '")')); };
  try {
    const lab = { practice: '#storylab', pip: '#storylab?story=pip', teaser: '#questlab?view=goose&seed=3' }[key];
    const trace = key === 'opening' ? firstDay(page) : undefined;
    await page.goto(BASE + (lab ?? ''));
    if (trace) { await find('.kh-slots').waitFor(); await trace('title'); }
    const first = JSON.parse(picking ? save.buffer.toString() : save).sections;
    if (picking) {
      await tap('House files');
      await chooseFile(page, tap, save);
      assert.match(await find('.kh-preview').innerText(), /Briarwood/);
      await look('on-the-new-phone');
      await tap('Import to slot 1');
      await find('.kh-front').waitFor();
      const imported = await saved();
      assert.deepEqual(Object.keys(imported).sort(), Object.keys(first).sort());
      for (const id of Object.keys(first)) assert.deepEqual(imported[id], first[id], 'carried ' + id);
    }
    if (!lab) await tap('Carry on');
    if (trace) { await find('.kh-village').waitFor(); await trace('village'); }
    const untouched = async () => assert.deepEqual(await page.evaluate(() =>
      Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('brackenford-')))), initial);
    await play({ page, trace, find, button, tap, visit, look, saved, reload, untouched, safe, first });
    if (lab) await untouched();
    assert.deepEqual(errors, []);
    log('ok  ' + tag);
    return true;
  } catch (e) {
    console.error(tag, errors, e);
    await page.screenshot({ path: join(dir, key + '-failed.png'), timeout: 4000 }).catch(() => {});
    console.error(await find('body').innerText({ timeout: 1000 }).catch(() => 'Page closed'));
    return false;
  } finally {
    await context.close();
  }
}
