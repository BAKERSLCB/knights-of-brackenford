// Practice never owns a save slot. The same original house must still be on the title.
import assert from 'node:assert/strict';
import { aimHigh, quickJoust } from './rematch.mjs';

async function automatic(s) {
  const { tap, find, look } = s;
  await tap(/^Ride.*Rohese/);
  await quickJoust(s);
  await aimHigh(s, [3, 2]);
  await aimHigh(s, [8, 4]);
  await tap(/^To the tent/);
  await tap('Ride out');
  await aimHigh(s, [3, 2]);
  await aimHigh(s, [4, 7], 'automatic');
  await find('.kh-result').waitFor();
  assert.match(await find('.kh-result').innerText(), /130 crowns/);
  await tap('Carry on');
  await tap('Home');
  await tap('Next week');
  assert.match(await find('.kh-lead').innerText(), /Pip dismounts early/);
  assert.equal(await find('.kr-you .kr-points').innerText(), '5');
  assert.match(await find('.kr-you .kr-rank').innerText(), /7th/);
  await look('seventh');
}

async function pen(s, again) {
  const { tap, find, look } = s;
  const year = again ? 'third' : 'second';
  await tap(/^Choose who goes/);
  await find('.kh-picks').waitFor();
  if (again) {
    const words = await find('.kh-behind').innerText();
    assert.match(words, /Torra’s net held/);
    assert.match(words, /60 times in 100, down from 95/);
  }
  await look(year + '-pen');
  await tap(find('.kh-picks button:has-text("' + (again ? 'Cael' : 'Torra') + '")'));
  await tap('Get ready');
  await tap('March out');
  await tap(find('[data-told="at"]'));
  await tap(find(again ? '[data-told="meat"]' : '[data-told="net"]'));
  await look(year + '-gate');
  await tap(/^Open the gate/);
  // The Pen keeps the speed the player chose for the previous bout in this tab.
  await find('.bf').waitFor();
  if (await s.button(/^Speed 1 times/).isVisible()) await tap(/^Speed 1 times/);
  if (await s.button(/^Speed 2 times/).isVisible()) await tap(/^Speed 2 times/);
  await find('.pf-dock:not([hidden])').waitFor({ timeout: 30000 });
  await look(year + '-fight');
  await tap('Carry on');
  assert.match(await find('.bell-news').innerText(), again ? /Cael beat Gerald and won the Pen/ : /Nobody beat Gerald/);
  await look(year + '-bell');
  if (again) {
    await tap(/^Make him a bed/);
    await tap('Carry on');
    await tap('Village');
    await look('bed');
  }
}

export async function pipBook(s) {
  const { page, find, tap, untouched, look } = s;
  const chapters = page.locator('.ks-book nav button');
  const check = async () => {
    await chapters.nth(7).waitFor();
    assert.equal(await chapters.count(), 8);
    assert.ok(await find('.ks-book').evaluate((e) => e.scrollHeight <= e.clientHeight + 1), 'All of the book is in reach');
    await untouched();
  };
  const back = async () => {
    await tap(find('.kh-tab:has-text("Settings")'));
    await tap('Back to chapters');
    await check();
  };
  await check();
  await look('chapters');
  await tap(/^Automatic/);
  await automatic(s);
  await back();
  await tap(/^Defense/);
  await find('.kh-board').waitFor();
  await page.reload();
  await check();
  await tap(/^The Crier/);
  assert.equal(await find('.kr-you .kr-points').innerText(), '8');
  await back();
  await tap(/^Barrow Hill/);
  await find('.dv-pack').waitFor();
  await tap('Back to the village');
  await back();
  await tap(/^Meet Gerald/);
  await pen(s, false);
  await back();
  await tap(/^He remembers/);
  await pen(s, true);
  await back();
  await tap('Torra’s book');
  await page.getByRole('heading', { name: 'Torra’s season' }).waitFor();
  await check();
  await tap('My houses');
  await find('.kh-slots').waitFor();
}
