// Advance just the phone's clock between the same two events the shell gets when
// the player puts it away. No timer ticks, calls into the game or edits to the save.
import assert from 'node:assert/strict';

export async function awayFor(page, hours = 24) {
  await page.evaluate((hours) => {
    const now = Date.now;
    try {
      for (const hidden of [true, false]) {
        if (!hidden) Date.now = () => now() + hours * 60 * 60 * 1000;
        Object.defineProperty(document, 'visibilityState', { configurable: true, value: hidden ? 'hidden' : 'visible' });
        Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
        document.dispatchEvent(new Event('visibilitychange'));
      }
    } finally {
      Date.now = now;
      delete document.visibilityState;
      delete document.hidden;
    }
  }, hours);
}

/** Pip has really been out on his own for the goose. The saved game is a day old. */
export async function returning({ page, first, find, saved, tap, look, reload }) {
  const note = find('.kh-reminder');
  await note.waitFor();
  const words = await note.innerText();
  assert.match(words, /Pip came back without the goose/);
  assert.match(words, /Pip is hurt. Fit in week 10/);
  assert.match(words, /Plan for week 8/);
  assert.ok(await note.evaluate((e) => {
    const board = document.querySelector('.kh-board-notice').getBoundingClientRect();
    const r = e.getBoundingClientRect(), lines = e.querySelector('.kh-return-brief');
    return lines.clientHeight >= lines.scrollHeight - 1 && e.clientHeight >= e.scrollHeight - 1 && e.clientWidth >= e.scrollWidth - 1 && r.right < board.left
      && [...e.querySelectorAll('button')].every((b) => b.offsetHeight >= 48 && b.offsetWidth >= 48);
  }), 'Both buttons and all three lines must fit clear of the village notice');
  await look('ordinary');
  const before = await saved();
  assert.deepEqual(before, first);
  await tap('Dismiss reminder');
  await note.waitFor({ state: 'hidden' });
  assert.deepEqual(await saved(), before);
  await reload();
  await find('.kh-village').waitFor();
  assert.equal(await note.count(), 0);
  await look('reload');

  // Read it again only after a fresh absence, even with the phone out of signal.
  await page.context().setOffline(true);
  await awayFor(page, 1);
  assert.equal(await note.count(), 0);
  await awayFor(page);
  assert.equal(await note.innerText(), words);
  assert.deepEqual(await saved(), before);
  await page.context().setOffline(false);
  await tap(find('.kh-reminder button'));
  await find('.kn-screen[aria-label="A week at home"]').waitFor();
  assert.equal(await note.count(), 0);
  await awayFor(page);
  assert.equal(await note.count(), 0);
  await tap('Village');
  assert.equal(await note.count(), 0);
  assert.deepEqual((await saved()).house, first.house);

  // A tap elsewhere still works. An open menu stays open, and the plan we have
  // already looked at is available from the note even if we lose signal again.
  await awayFor(page);
  await note.waitFor();
  await tap(find('.kh-tab:has-text("Season")'));
  await awayFor(page);
  assert.ok(await find('.kh-menu-list').isVisible());
  assert.equal(await note.count(), 0);
  await tap('Village');
  await page.context().setOffline(true);
  await awayFor(page);
  await tap(find('.kh-reminder button'));
  await find('.kn-screen[aria-label="A week at home"]').waitFor();
  await page.context().setOffline(false);
  assert.deepEqual((await saved()).house, first.house);
}

export async function rescue({ page, first, find, saved, tap, look }) {
  const decision = find('.kh-board-notice button');
  assert.match(await decision.innerText(), /Aldous is still down the hole/);
  await awayFor(page);
  assert.equal(await find('.kh-reminder').count(), 0);
  await look('waiting');
  await tap(decision);
  await find('.dv').waitFor();
  assert.match(await find('.dv').innerText(), /Go and get Aldous/);
  await look('party');
  const g = await saved();
  assert.deepEqual(g.delve, first.delve);
  assert.deepEqual(g.house, first.house);
}
