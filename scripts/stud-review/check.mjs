// Build first with scripts/stud-review/build.mjs. Run from the checkout, e.g.
// node scripts/stud-review/check.mjs webkit e2e-output/stud-book/Knights-of-Brackenford.html 844 390
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright-core';

const [engine = 'webkit', file = 'e2e-output/stud-book/Knights-of-Brackenford.html', w = '844', h = '390'] = process.argv.slice(2);
const browserType = { chromium, webkit }[engine];
assert(browserType, 'Choose webkit or chromium');
const url = pathToFileURL(resolve(file)).href;
const viewport = { width: Number(w), height: Number(h) };
const options = { viewport, hasTouch: true, isMobile: viewport.width < 940, reducedMotion: 'reduce' };
const errors = [];
const browser = await browserType.launch({ headless: true });

async function open(blocked = false) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(12_000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  await page.route(/^https?:/i, route => {
    errors.push(route.request().url().slice(0, 200));
    return route.abort('internetdisconnected');
  });
  if (engine === 'chromium') await page.context().setOffline(true);
  if (blocked) await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new Error('Storage disabled in test'); },
  }));
  await page.goto(url);
  await page.locator('.deck').waitFor();
  return page;
}

async function checkWidth(page) {
  await page.evaluate(() => document.fonts.ready);
  const outside = await page.locator('.start,.bar,.kn-thumbs,.kn-body,.sb-card,.kh-over .kn-screen').evaluateAll(nodes =>
    nodes.filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 2)
      .map(e => [e.className, e.scrollWidth, e.clientWidth]));
  assert.deepEqual(outside, [], 'The primary controls must fit within the screen');
}

async function play(page, index, persistent) {
  const story = page.locator('.start').nth(index);
  const title = await story.locator('b').innerText();
  await story.tap();
  if (title === 'A new house') {
    await page.getByLabel('House name').fill('House of the Lantern');
    await page.getByRole('button', { name: 'Begin' }).tap();
  } else {
    await page.locator('.kh-over .kn-body').first().waitFor();
  }
  await page.locator('.bar').waitFor();
  await checkWidth(page);
  if (title === 'What Pickle learnt') {
    const initial = await page.evaluate(() => JSON.stringify(localStorage));
    const film = page.locator('.sb-cinema');
    await page.locator('.kh-over').getByRole('button', { name: /^With and without Pace/ }).tap();
    await film.locator('.sb-score').filter({ hasText: '5–1' }).waitFor();
    assert.match(await film.innerText(), /Glance/);
    await film.getByRole('button', { name: 'Without Pace' }).tap();
    await film.locator('.sb-score').filter({ hasText: '5–2' }).waitFor();
    assert.match(await film.innerText(), /Broken lance/);
    await checkWidth(page);
    await film.getByRole('button', { name: 'Back to results' }).tap();
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), initial, 'Replay altered the save');
  }
  await page.getByRole('button', { name: 'Stories', exact: true }).tap();
  await page.locator('.deck').waitFor();
  if (persistent) await page.reload();
  await story.waitFor();
  assert.match(await story.innerText(), /Resume/, title);
  console.log('PASS', title);
}

try {
  const page = await open();
  const total = await page.locator('.start').count();
  assert.equal(total, 17);
  await checkWidth(page);
  // An unrelated normal house key on the same origin must survive all the review saves.
  await page.evaluate(() => localStorage.setItem('brackenford-save-1-a', 'untouched'));
  for (let i = 0; i < total; i++) await play(page, i, true);
  assert.equal(await page.evaluate(() => localStorage.getItem('brackenford-save-1-a')), 'untouched');
  await page.close();
  const temporary = await open(true);
  assert.match(await temporary.locator('.fine').innerText(), /Session only/);
  await play(temporary, 0, false);
  await temporary.reload();
  assert.doesNotMatch(await temporary.locator('.start').first().innerText(), /Resume/);
  assert.deepEqual(errors, []);
  console.log(`PASS · ${engine} ${w}×${h} · ${total} stories, replay, isolated saves and session fallback. No network requests.`);
} finally {
  await browser.close();
}
