// Optional long walk. Start one slot in week 12 of the first year and keep playing it.
// The chapter saves are expectations only. No loading the next one to get past a sticky week.
import assert from 'node:assert/strict';
import { ride } from './storySteps.mjs';

export async function season(scene, read) {
  const { page, tap, find, look, visit, saved, button, reload } = scene;
  const wait = (selector) => find(selector).waitFor();
  async function check(name) {
    const actual = await saved(), expected = JSON.parse(read(name)).sections;
    // The rules runner never opens a screen, so it never hears the steward's tips.
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), name);
    for (const key of Object.keys(expected)) {
      if (key !== 'steward') assert.deepEqual(actual[key], expected[key], name + ' / ' + key);
    }
    console.log('    ' + page.viewportSize().width + ' ' + name + ' · ' + actual.house.crowns + ' crowns');
  }
  async function end(winter = false) {
    await tap('Next week');
    await wait('.kh-undone:visible, .kh-lead:visible, .lt:visible');
    if (await button('End the week anyway').isVisible()) await tap('End the week anyway');
    await wait(winter ? '.lt[data-toast="houses"]' : '.kh-lead');
  }
  async function homeTo(week) {
    const start = (await saved()).house.week;
    for (let i = start; i < week; i++) {
      await end();
      assert.equal((await saved()).house.week, i + 1);
      await tap('Village');
    }
    assert.equal((await saved()).house.week, week);
  }

  await end(true);
  await tap('Skip supper');
  await wait('.kh-year');
  await tap('Village');
  await check('spring');
  await tap(/Wat says/);
  await tap(/^Bold/);
  await tap('Swear it');
  await wait('.kb-ledger');
  await check('boast');
  await tap('Village');

  await homeTo(5);
  await visit('Season', 'The hole');
  await tap(find('.dv-big'));
  for (let floor = 1; floor <= 5; floor++) {
    if (floor > 1) await tap(find('.dv-deeper'));
    await tap(floor === 5 ? /^Right door/ : /^Left door/);
    await tap(floor === 1 ? 'Aldous goes first' : 'Torra goes first');
    await tap(find(floor === 3 || floor === 4 ? '.dv-dock .is-hold' : '.dv-dock .is-swap:has-text("Cael")'));
  }
  await wait('.dv-wall button');
  await check('wall');
  await tap(find('.dv-wall button'));
  await tap(find('.dv-reach'));
  await wait('.dv-worth button');
  await check('taken');
  await tap(find('.dv-worth button'));
  await tap(find('.dv-dock .pf-go'));
  await tap(find('.dv-end.is-real .pf-go'));
  await wait('.kh-fit');
  await check('home');
  await tap(page.locator('.kh-fit').nth(2));
  await tap(find('.kh-fit-confirm button'));
  await find('.kh-smith').waitFor({ state: 'hidden' });
  await check('smith');
  await visit('Knights', 'New names');
  await tap(find('.nm-slip:has-text("Torra of the Ladle") button:has-text("Let it stick")'));
  await tap('Village');

  for (const week of [6, 8, 10, 12, 14]) {
    await homeTo(week);
    await tap(find('.kh-board-notice button'));
    await tap('Who goes?');
    await wait('.kh-pick');
    const free = page.locator('.kh-pick[aria-pressed=false]:not([aria-disabled=true])');
    for (let n = await free.count(); n; n--) await tap(free.first());
    await tap('Set off');
    if (week === 6 || week === 12) {
      await tap(find('.kh-road-way:has-text("Leave your healer")'));
      await tap('Leave your healer with them');
      await tap('Carry on to the stage');
    }
    if (week === 8) {
      await tap('Shake your head');
      await tap('Carry on to the stage');
    }
    await tap(/^An early night/);
    for (let n = week === 14 ? 2 : 3; n; n--) await tap('Sit this one out');
    if (week < 14) await tap('Home');
  }

  await tap(/^Choose who goes/);
  const torra = find('.kh-pick:has-text("Torra")');
  await torra.waitFor();
  if (await torra.getAttribute('aria-pressed') !== 'true') await tap(torra);
  const others = page.locator('.kh-pick[aria-pressed=true]:not(:has-text("Torra"))');
  for (let n = await others.count(); n; n--) await tap(others.first());
  await tap('Get ready');
  await tap('Ride');
  await wait('.kh-board');
  await check('lists');
  await ride(scene);
  await tap('Carry on');
  await tap('Home');
  await end();
  await check('press');
  await look('paper');
  await tap('Village');

  await homeTo(18);
  await check('winter');
  await end(true);
  await tap(find('.lt button:has-text("Pause")'));
  await check('supper');
  await tap('Next');
  await tap('Next');
  await wait('.lt[data-toast="boast"]');
  await check('bill');
  await tap('Next');
  await tap('Next');
  await tap(find('.lt-pick:has-text("Torra")'));
  await tap('Give the award');
  await wait('.lt[data-toast="honour"]');
  await check('honour');
  await tap('Next');
  await wait('.lt[data-toast="farewell"]');
  await check('farewell');
  await tap('Ride once more');
  await tap(find('.hl-choices button'));
  await wait('.jl-call');
  await tap('Skip');
  await tap('Skip supper');
  await wait('.kh-year');
  await check('hall');
  await visit('Knights', 'Your knights');
  await tap('Hall of Legends');
  await tap(find('.hl-list [data-person="torra"]'));
  await tap('Hang portrait');
  await wait('.hl-hook');
  await reload();
  await visit('Knights', 'Your knights');
  await tap('Hall of Legends');
  await tap(find('.hl-list [data-person="torra"]'));
  await wait('.hl-sheet');
  await look('portrait');
  assert.deepEqual((await saved()).hall.wall, ['torra']);
}
