// #362. Start each trip in its own fresh house. Touch the menu the same way each time.
// Keep a dead page separate from a failed assertion and name the last control reached.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, IPHONE_UA, OUT_ROOT, log } from '../common.mjs';
import { drawOnProcessor, faults, likeAPhone, RUNS } from './house.mjs';

async function trip(browser, save, cpu, id, quick) {
  const { w, h, safe } = RUNS[0];
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IPHONE_UA,
    storageState: { cookies: [], origins: [{ origin: new URL(BASE).origin, localStorage: [{ name: 'brackenford-save-1-a', value: save }] }] },
  });
  let at = 'setup', crashed = false, page;
  const errors = [];
  try {
    await ctx.addInitScript(likeAPhone, { safe });
    if (cpu) await ctx.addInitScript(drawOnProcessor);
    page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('crash', () => { crashed = true; });
    const find = (selector) => page.locator(selector).first();
    async function tap(name, target) {
      at = name;
      // Also try the first four controls as soon as they appear, during the steward’s entrance.
      // Subsequent controls can overlap, so keep them outside the game's double-tap window.
      if (!quick || !['Carry on', 'Season', 'This week', 'Who goes?'].includes(name)) await page.waitForTimeout(450);
      await (target ?? page.getByRole('button', { name, exact: typeof name === 'string' }).first()).tap();
    }
    at = 'load';
    await page.goto(BASE);
    await tap('Carry on');
    await tap('Season', find('.kh-tab:has-text("Season")'));
    await tap('This week', find('.kh-place:has-text("This week")'));
    await tap('Who goes?');
    await find('.kh-pick').waitFor();
    const free = page.locator('.kh-pick[aria-pressed=false]:not([aria-disabled=true])');
    for (let n = await free.count(); n; n--) await tap('add a knight', free.first());
    await tap('Set off');
    await tap('Healer', find('.kh-road-way:has-text("Leave your healer")'));
    await tap('Leave your healer with them');
    await tap('Carry on to the stage');
    await tap(/^An early night/);
    at = 'stage';
    await page.getByRole('button', { name: /^Choose who goes/ }).first().waitFor();
    const state = await page.evaluate(() => ['a', 'b'].map((id) => JSON.parse(localStorage.getItem('brackenford-save-1-' + id)))
      .filter(Boolean).sort((a, b) => b.revision - a.revision)[0].sections);
    assert.equal(state.house.season, 2);
    assert.equal(state.house.week, 6);
    assert.equal(state.stages.trip.road.done.way, 'healer');
    assert.deepEqual(errors, []);
    if (id === 1) {
      const dir = join(OUT_ROOT, 'webkit', 'to-stage');
      mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: join(dir, (cpu ? 'cpu' : 'default') + '.png') });
      assert.deepEqual(await faults(page, safe), []);
    }
    return 'passed';
  } catch (e) {
    const kind = crashed ? 'crashed' : 'failed';
    console.error(`Trip ${id} ${kind} at ${at}`, errors, String(e).slice(0, 480));
    if (!crashed && page) console.error((await page.locator('body').innerText({ timeout: 1500 }).catch(() => '')).slice(-800));
    return kind;
  } finally { await ctx.close(); }
}

/** Repeat the real tap path without reusing a page or its saves. */
export async function toStage(browser, save, { count = 1, workers = 1, cpu = true, quick = false } = {}) {
  const results = { passed: 0, crashed: 0, failed: 0 };
  const what = `${browser.browserType().name()} · 844×390 · village to stage · ${cpu ? 'CPU' : 'default'}`;
  log(what, { count, workers, quick });
  let next = 1;
  async function run() {
    while (next <= count) {
      const id = next++;
      const result = await trip(browser, save, cpu, id, quick);
      results[result]++;
      if (results.failed >= 3) throw new Error('Stopped after three incomplete walks');
      if (id % 10 === 0) log(what, results);
    }
  }
  await Promise.all(Array.from({ length: workers }, run));
  log(what, 'final', results);
  return results;
}
