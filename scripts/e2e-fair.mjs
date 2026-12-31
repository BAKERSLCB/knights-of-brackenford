// Play opposite finishes on one draw in each of the six trials, using only the buttons.
// node scripts/e2e-fair.mjs or E2E_CHROMIUM_PATH=/usr/bin/chromium node scripts/e2e-fair.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright-core';
import { BASE, IPHONE_UA, OUT_ROOT, startServer, stopServer } from './e2e-webkit/common.mjs';
import { drawOnProcessor, likeAPhone, RUNS } from './e2e-webkit/house/house.mjs';

const events = [
  ['hunt', 9, '1202', '0202'],
  ['melee', 11, '001010', '000'],
  ['race', 11, '011201', '011200'],
  ['archery', 11, '1202', '2222'],
  ['castle', 55, '01210', '01010'],
  ['pig', 11, '00', '120'],
];

async function walk(browser, { w, h, safe, text }) {
  const out = join(OUT_ROOT, 'fair', w + 'x' + h);
  mkdirSync(out, { recursive: true });
  const initial = {
    'brackenford-save-1-a': 'a house which must never be opened',
    'brackenford-settings': JSON.stringify({ textSize: text, muted: true, buzz: false }),
  };
  const localStorage = Object.entries(initial).map(([name, value]) => ({ name, value }));
  const context = await browser.newContext({
    viewport: { width: w, height: h }, isMobile: true, hasTouch: true, userAgent: IPHONE_UA,
    storageState: { cookies: [], origins: [{ origin: new URL(BASE).origin, localStorage }] },
  });
  await context.addInitScript(likeAPhone, { safe });
  if (browser.browserType().name() === 'webkit') await context.addInitScript(drawOnProcessor);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('crash', () => errors.push('Page crashed'));
  page.setDefaultTimeout(15000);
  const tap = async (target) => {
    // Leave the house's double-tap window before tapping a freshly replaced control.
    await page.waitForTimeout(420);
    await (typeof target === 'string' ? page.getByRole('button', { name: target, exact: true }) : target).tap();
  };
  async function fit(step) {
    const faults = await page.evaluate(() => {
      const all = document.querySelectorAll('.fg, .fg-field, .fg-play, .fg-menu, .fg-calls, .fg-play button, .fg-card, .fg header');
      return [...all].filter((n) => n.clientWidth && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1))
        .map((n) => [n.className, n.scrollWidth - n.clientWidth, n.scrollHeight - n.clientHeight]);
    });
    assert.deepEqual(faults, [], step);
  }
  async function picture(step) {
    await page.screenshot({ path: join(out, step + '.png') });
    await fit(step);
  }
  const waitForCall = () => page.locator('.fg-calls button:enabled').first().waitFor();
  async function play(id, sequence, won) {
    for (const [n, index] of [...sequence].entries()) {
      await fit(id + ' call ' + n);
      await tap(page.locator('[data-call="' + index + '"]'));
      await waitForCall();
    }
    const result = page.locator('.fg-read.is-result');
    await result.waitFor();
    assert.equal(await result.evaluate((n) => n.classList.contains('is-won')), won, id);
    const finish = await page.locator('.fg-beat').innerText();
    await picture(id + (won ? '-win' : '-loss'));
    return finish;
  }
  try {
    await page.goto(BASE + '#fairlab');
    await page.locator('.fg-menu').waitFor();
    // The production build serves this CSS in a link, outside likeAPhone's style observer.
    await page.addStyleTag({ content: `.fg { padding: ${safe.t}px ${safe.r}px ${safe.b}px ${safe.l}px }` });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.fg-card').count(), events.length);
    await picture('menu');
    for (const [id, draw, win, loss] of events) {
      await page.emulateMedia({ reducedMotion: w === 844 ? 'no-preference' : 'reduce' });
      await tap(page.locator('[data-event="' + id + '"]'));
      const address = '#fairlab?event=' + id + '&seed=';
      assert.equal(new URL(page.url()).hash, address + draw);
      await picture(id + '-open');
      if (id === 'hunt') await tap('Sound off');
      const first = await play(id, win, true);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await tap('Same draw');
      assert.equal(new URL(page.url()).hash, address + draw);
      const second = await play(id, loss, false);
      await tap('Verdict');
      await tap('Change');
      await page.locator('textarea:not([readonly])').fill('Try ' + id + ' again');
      const record = await page.locator('textarea[readonly]').inputValue();
      for (const line of [first, second, 'Change · Try ' + id + ' again']) assert.ok(record.includes(line), line);
      await tap('‹ Back');
      await tap('New draw');
      assert.equal(new URL(page.url()).hash, address + (draw + 1));
      await tap('‹ All events');
      console.log(w, id, first, '/', second);
    }
    await tap('Play notes');
    const all = await page.locator('textarea[readonly]').inputValue();
    assert.equal(all.split('Draw ').length - 1, 2 * events.length);
    await picture('notes');
    await tap('‹ Back');
    await tap('Wagon & yard');
    await picture('more');
    assert.equal(await page.locator('.fg-places a[target="_blank"]').count(), 8);
    // Draw 14 offers no outright win. A shared address must still reproduce it.
    const ride = BASE + '#fairlab?event=archery&seed=';
    await page.goto(ride + '13');
    await page.getByText('Draw 13', { exact: true }).waitFor();
    for (let i = 0; i < 4; i++) {
      await tap(page.locator('[data-call="1"]'));
      await waitForCall();
    }
    await tap('New draw');
    assert.equal(page.url(), ride + '15');
    await page.goto(ride + '14');
    await page.getByText('Draw 14', { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(window.localStorage))), initial);
    assert.deepEqual(errors, []);
  } catch (error) {
    await page.screenshot({ path: join(out, 'failed.png') }).catch(() => {});
    console.error(errors, await page.locator('body').innerText().catch(() => ''));
    throw error;
  } finally { await context.close(); }
}

const path = process.env.E2E_CHROMIUM_PATH;
try {
  await startServer();
  const browser = path ? await chromium.launch({ executablePath: path, args: ['--no-sandbox'] }) :
    await webkit.launch({ env: { ...process.env, WEBKIT_SKIA_ENABLE_CPU_RENDERING: '1' }, executablePath: process.env.WEBKIT_PATH });
  try { for (const phone of RUNS) await walk(browser, phone); }
  finally { await browser.close(); }
} finally { stopServer(); }
