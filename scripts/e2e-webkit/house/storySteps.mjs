// These are the same tap paths for WebKit and Chromium. No calls into the running game.
import assert from 'node:assert/strict';
import { depthScenes } from './depths.mjs';
import { opening, teaser } from './opening.mjs';
import { results, resultsSkip } from './results.mjs';
import { training } from './training.mjs';
import { rescue, returning } from './returning.mjs';

const torra = (g) => g.house.knights.find((k) => k.id === 'torra');
const press = (visit) => visit('Post', 'The Crier');
const hole = (visit) => visit('Season', 'The hole');
const waitFor = (target) => target.waitFor({ state: 'visible' });

/** Dispatch the two visibility events a phone sends, without relying on a window manager. */
async function background(page) {
  await page.evaluate(() => {
    for (const hidden of [true, false]) {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: hidden ? 'hidden' : 'visible' });
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
      document.dispatchEvent(new Event('visibilitychange'));
    }
    delete document.visibilityState;
    delete document.hidden;
  });
}

/** Keep both storage slots intact for the failed tap. The player can retry when there is space. */
async function failWrite({ page, tap, find }, action) {
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.restoreWrites = () => { Storage.prototype.setItem = write; };
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('brackenford-save-')) throw new DOMException('Full', 'QuotaExceededError');
      write.call(this, key, value);
    };
  });
  await tap(action);
  await waitFor(find('.kh-trouble'));
  await page.evaluate(() => window.restoreWrites());
  await tap('Try again');
  await find('.kh-trouble').waitFor({ state: 'hidden' });
}

async function spring({ tap, look, find, saved, first, reload, visit }) {
  await tap(/Wat says/);
  await tap(/^Bold/);
  await look('promise');
  assert.deepEqual((await saved()).boast, first.boast);
  await tap('Swear it');
  await waitFor(find('.kb-ledger'));
  await reload();
  await visit('Season', 'Calendar');
  await tap(/Chalked in/);
  assert.match(await find('.kb-ledger').innerText(), /5th or better/);
  assert.equal((await saved()).boast.years[0].said.kind, 'bold');
}

/** Inspect the question as it opens, before a slow test runner can outlast the half-second guard. */
async function inspectWall({ page, find }, twice = false) {
  const glint = find('.dv-wall button'), tip = find('.kh-steward'), price = find('.dv-reach');
  await waitFor(glint);
  const box = await glint.boundingBox();
  assert.ok(await tip.isVisible(), 'The steward greets the returning party');
  const first = await tip.evaluateHandle((line) => {
    const seen = {}, layer = document.querySelector('.dv-leaving');
    const watch = new MutationObserver(() => {
      if (!layer.querySelector('.dv-trade')) return;
      watch.disconnect();
      seen.locked = layer.querySelectorAll('.dv-trade button:disabled').length;
      // The tip must have no box over the choice, even if its timer has already faded the text.
      seen.tip = line.getClientRects().length > 0;
    });
    watch.observe(layer, { childList: true });
    return seen;
  });
  await glint.tap();
  // A second tap in the same place must never accept the bargain.
  if (twice) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await waitFor(price);
  assert.deepEqual(await first.jsonValue(), { locked: 2, tip: false });
  await first.dispose();
  assert.ok((await price.boundingBox()).x >= box.x + box.width);
  await waitFor(find('.dv-reach:enabled'));
  assert.ok(await tip.isHidden(), 'The steward covers the question when the answers unlock');
  return price;
}

async function wall(scene) {
  const { tap, look, find, saved, visit, page, first, reload } = scene;
  await hole(visit);
  const price = await inspectWall(scene, true);
  await look('confirm');
  await failWrite(scene, price);
  assert.deepEqual((await saved()).delve, first.delve);
  assert.equal(await find('.dv-worth').count(), 0);
  await tap(price);
  await waitFor(find('.dv-worth button'));
  const trip = (await saved()).delve.trip.now;
  assert.equal(trip.wall.taken, true);
  assert.equal(trip.party.find((k) => k.who.id === 'torra').health, 3);
  await look('treasure');
  await tap(find('.dv-worth button'));
  await background(page);
  await reload();
  await hole(visit);
  await tap(find('.dv-dock .pf-go'));
  await tap(find('.dv-end.is-real .pf-go'));
  await waitFor(find('.kh-fit'));
  const home = await saved();
  assert.equal(home.delve.hand.choose, 'torra');
  await reload();
  await hole(visit);
  await tap(page.locator('.kh-fit').nth(2));
  await look('ladle');
  await tap(find('.kh-fit-confirm button'));
  await find('.kh-smith').waitFor({ state: 'hidden' });
  await reload();
  const done = await saved();
  assert.equal(torra(done).look.fitted, 'ladle');
  assert.equal(done.delve.hand.choose, undefined);
  assert.deepEqual(done.delve.hand.taken, ['crown']);
  assert.equal(done.house.crowns, home.house.crowns);
  await visit('Knights', 'New names');
  const offer = find('.nm-slip:has-text("Torra of the Ladle")');
  await waitFor(offer);
  await look('byname');
  await tap(offer.getByRole('button', { name: 'Let it stick' }));
  await reload();
  assert.equal(torra(await saved()).byname, 'of the Ladle');
}

async function lists(scene) {
  const { tap, find, saved, reload } = scene;
  await tap(find('.kh-board-notice button'));
  await ride(scene, true);
  await reload();
  assert.deepEqual((await saved()).rivals.calls, ['brace', 'brace', 'brace']);
}

/** The player makes three calls. Two automatic jousts, a replay and a failed write must add none. */
export async function ride(scene, interrupt = false) {
  const { tap, look, find, saved, page } = scene;
  await tap(/^Ride/);
  await waitFor(find('.jl-calls'));
  assert.match(await find('.jl-left').innerText(), /Torra/);
  await look('riders');
  const brace = find('[data-call="brace"]');
  assert.match(await brace.innerText(), /Set shield/);
  if (interrupt) {
    const before = await saved();
    await failWrite(scene, brace);
    const back = await saved();
    assert.deepEqual(back.rivals, before.rivals);
    assert.deepEqual(back.competitions, before.competitions);
  }
  for (let i = 0; i < 3; i++) {
    await tap(brace);
    const next = find('.jl-after .jl-go:visible');
    await waitFor(next);
    assert.deepEqual((await saved()).rivals.calls, Array(i + 1).fill('brace'));
    if (interrupt && i === 0) {
      await tap('Replay');
      await page.waitForTimeout(450);
      await waitFor(next);
      assert.deepEqual((await saved()).rivals.calls, ['brace']);
    }
    if (i === 2) {
      assert.deepEqual(await page.locator('.jl-score').allTextContents(), ['6', '3']);
      const chant = find('.jl-song');
      assert.equal(await chant.innerText(), 'Torra! Soup for all!');
      assert.ok(await chant.evaluate((song) => {
        const text = document.createRange();
        text.selectNodeContents(song);
        const words = text.getBoundingClientRect(), sign = song.getBoundingClientRect();
        return words.left - sign.left >= 10 && sign.right - words.right >= 5;
      }), 'The chant needs room for its note and last word');
      await look('song');
    }
    await tap(next);
  }
  await tap('Let them ride without me');
  await tap('Let them ride without me');
  await waitFor(find('.kh-result.is-won'));
  await look('result');
  await background(page);
  const g = await saved();
  assert.equal(g.hall.book.torra.years.at(-1).won, 3);
  assert.deepEqual(g.rivals.calls, ['brace', 'brace', 'brace']);
  assert.equal(torra(g).look.fitted, 'ladle');
}

async function paper({ visit, find, look, first, reload }) {
  await press(visit);
  const item = first.crier.back.at(-1);
  assert.equal(await find('.kh-lead h2').innerText(), 'Torra serves up a win');
  await look('win');
  await find('.kh-column').scrollIntoViewIfNeeded();
  assert.ok((await find('.kh-column').innerText()).includes(item.sport.text));
  await look('column');
  await reload();
  await press(visit);
  assert.equal(await find('.kh-lead h2').innerText(), item.lead.headline);
}

async function supper(scene) {
  const { tap, look, find, saved, reload, page, first } = scene;
  await tap(find('.lt button:has-text("Pause")'));
  const caption = await find('.lt-caption').innerText();
  assert.match(caption, /eat your hat/);
  assert.match(caption, /8th with 10 points/);
  await look('boast');
  await background(page);
  await reload();
  await waitFor(find('.lt[data-toast="boast"]'));
  await tap('Next');
  await tap('Next');
  await tap(find('.lt-pick:has-text("Torra")'));
  await failWrite(scene, 'Give the award');
  assert.deepEqual((await saved()).longTable.honours, []);
  await tap('Give the award');
  await waitFor(find('.lt[data-toast="honour"]'));
  await look('honour');
  await reload();
  await waitFor(find('.lt[data-toast="honour"]'));
  await tap('Next');
  await tap('Ride once more');
  await tap(find('.hl-choices button'));
  await waitFor(find('.jl-call'));
  await look('farewell');
  await tap(find('[data-call="brace"]'));
  await waitFor(find('.jl-after .jl-go:visible'));
  await tap('Skip');
  await waitFor(find('.lt[data-toast="farewell"]'));
  await tap('Skip supper');
  await waitFor(find('.kh-year'));
  const after = await saved();
  assert.deepEqual(after.longTable.honours, [{ id: 'torra', name: 'Torra', season: 2 }]);
  for (const key of ['hall', 'competitions', 'house', 'village', 'rivals']) assert.deepEqual(after[key], first[key], key + ' changed at supper');
}

async function portrait({ tap, visit, find, saved, look, reload }) {
  async function open() {
    await visit('Knights', 'Your knights');
    await tap('Hall of Legends');
    await tap(find('.hl-list [data-person="torra"]'));
  }
  await open();
  const sheet = await find('.hl-sheet').innerText();
  for (const word of ['Torra', 'of the Ladle', 'Retired', 'Knight of the Season', '3/3']) assert.ok(sheet.includes(word), word);
  await look('record');
  await tap('Hang portrait');
  await waitFor(find('.hl-hook'));
  await look('portrait');
  await reload();
  await open();
  await waitFor(find('.hl-sheet'));
  const { hall } = await saved();
  assert.deepEqual(hall.wall, ['torra']);
  assert.equal(hall.book.torra.departed.figure.look.fitted, 'ladle');
}

async function goose({ tap, visit, find, saved, first, look, page }) {
  await press(visit);
  await tap('Watch the fight');
  await tap('Skip');
  const story = await find('.qs-tale').innerText();
  await tap('Watch the fight');
  for (let i = 0; i < 3; i++) await tap('Next');
  await waitFor(find('.qf-result'));
  await look('ending');
  await tap('Result');
  assert.equal(await find('.qs-tale').innerText(), story);
  await background(page);
  const g = await saved();
  assert.deepEqual(g.quests, first.quests);
  assert.equal(g.house.renown, first.house.renown);
  assert.deepEqual(g.house.hurt, first.house.hurt);
}

async function grave({ tap, find, look, saved }) {
  await waitFor(find('.kh-goodbye'));
  await look('goodbye');
  await tap(find('.kh-goodbye button'));
  assert.equal(await find('.kh-lead h2').innerText(), 'Aldous, of Briarwood');
  assert.equal(await find('.kh-column, .kh-story').count(), 0);
  assert.equal((await saved()).hall.book.aldous.departed.how, 'lost');
  await look('paper');
}

async function refusal({ tap, visit, saved, find, first, reload, look }) {
  await hole(visit);
  await tap(find('.dv-wall button'));
  await tap('Leave it');
  await find('.dv-wall button').waitFor({ state: 'hidden' });
  await reload();
  await hole(visit);
  await waitFor(find('.dv-dock .pf-go'));
  const g = await saved();
  assert.deepEqual(g.delve.trip.now.party, first.delve.trip.now.party);
  assert.equal(g.delve.trip.now.wall, undefined);
  await tap(find('.dv-dock .pf-go'));
  await waitFor(find('.dv-end.is-real'));
  await look('home');
  await tap(find('.dv-end.is-real .pf-go'));
  const home = await saved();
  assert.deepEqual(torra(home).look, torra(first).look);
  assert.equal(home.delve.hand.choose, undefined);
  assert.deepEqual(home.delve.hand.taken, []);
}

async function winter({ tap, saved, button, find, first, reload, look }) {
  await tap('Next week');
  if (await button('End the week anyway').isVisible()) await tap('End the week anyway');
  await waitFor(find('.lt[data-toast="houses"]'));
  await reload();
  await waitFor(find('.lt[data-toast="houses"]'));
  await tap('Skip supper');
  await waitFor(find('.kh-year'));
  await look('accounts');
  const g = await saved();
  assert.equal(g.house.week, 1);
  assert.equal(g.house.season, first.house.season + 1);
  assert.deepEqual(g.longTable.honours, []);
  assert.equal(g.house.crowns, first.house.season === 2 ? 706 : 145);
  await reload();
  const again = await saved();
  for (const key of ['house', 'boast', 'longTable', 'hall']) assert.deepEqual(again[key], g[key]);
}

async function champion({ tap, saved, find, first, look }) {
  await waitFor(find('.lt[data-toast="houses"]'));
  await tap('Next');
  await waitFor(find('.lt[data-toast="cup"]'));
  await tap(find('.lt button:has-text("Pause")'));
  assert.match(await find('.lt-caption').innerText(), /champions’ cup/);
  await look('cup');
  await tap('Skip supper');
  await waitFor(find('.kh-year .kh-lead'));
  assert.equal(await find('.kh-year .kh-lead h2').innerText(), 'Briarwood wins the whole season');
  assert.match(await find('section.kh-year').innerText(), /Champions\s+Briarwood/);
  await look('paper');
  const g = await saved();
  assert.deepEqual(g.house, first.house);
  assert.deepEqual(g.longTable.honours, []);
}

/** Start with an occupied slot. Go back to the same choice, change a preference and leave. */
async function practice({ tap, page, find, look, untouched }) {
  await waitFor(find('.ks-book nav button'));
  await untouched();
  await look('chapters');
  const chapters = page.locator('.ks-book nav button');
  assert.equal(await chapters.count(), 8);
  assert.match(await chapters.nth(3).innerText(), /Set shield × 3/);
  const settings = async () => tap(find('.kh-tab:has-text("Settings")'));
  for (const [i, selector] of ['.kb-wall', '.dv-wall button', '.kh-fit', '.kh-board', '.kh-lead', '.lt', '.hl-choices', '.hl-sheet'].entries()) {
    await tap(chapters.nth(i));
    await waitFor(find(selector));
    if (i === 1) {
      await inspectWall({ page, find });
      await tap('Leave it');
      await find('.dv-wall button').waitFor({ state: 'hidden' });
      await untouched();
      await page.reload();
      await tap(chapters.nth(i));
      await waitFor(find('.dv-wall button'));
      // The cave and supper take the entire screen until Home and Skip supper.
      await tap(find('.dv-dock .pf-go'));
      await tap(find('.dv-end.is-real .pf-go'));
    }
    if (i === 5) await tap('Skip supper');
    await settings();
    if (i === 7) {
      assert.equal(await page.locator('html').getAttribute('data-text-size'), 'larger');
      await tap('Normal');
      assert.equal(await page.locator('html').getAttribute('data-text-size'), null);
    }
    await tap('Back to chapters');
    await waitFor(find('.ks-book'));
  }
  await untouched();
  await tap('My houses');
  await waitFor(find('.kh-slots'));
  assert.equal(await page.locator('html').getAttribute('data-text-size'), 'larger');
}

export const scenes = { opening, teaser, returning, rescue, last: winter, spring, wall, refusal, lists, results, resultsSkip, press: paper, winter, bill: supper, hall: portrait, champion, goose, loss: goose, grave, practice, training: (scene) => training(scene, failWrite), ...depthScenes };
