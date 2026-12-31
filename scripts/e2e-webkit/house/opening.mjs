// The opening on a copy of a house from before the season stories. The week-three
// experiment lives in a different context and must never put a quest in the village.
import assert from 'node:assert/strict';

export async function opening({ trace, tap, find, look, saved, first, reload, visit, button }) {
  for (const key of ['boast', 'longTable', 'hall']) assert.equal(first[key], undefined);
  const roll = async (week, crowns) => {
    await tap('Next week');
    await find('.kh-undone:visible, .kh-lead:visible').waitFor();
    if (await button('End the week anyway').isVisible()) await tap('End the week anyway');
    await find('.kh-lead').waitFor();
    const g = await saved();
    assert.equal(g.house.week, week + 1);
    assert.equal(g.house.crowns, crowns);
    assert.deepEqual(g.boast.years, []);
    await tap('Back to work');
  };
  await tap('Build');
  await tap('Place');
  await tap(find('.kh-board-notice button'));
  if (trace) { await find('.kh-picks').waitFor(); await trace('entries'); }
  await tap('Ride');
  if (trace) { await find('.jl-call:visible').waitFor(); await trace('first joust'); }
  for (let i = 0; i < 3; i++) {
    await tap(find('.jl-call:visible'));
    const next = find('.jl-after .jl-go:visible'), last = (await next.innerText()).includes('Carry on');
    await tap(next);
    if (last) break;
  }
  await tap('Home');
  await roll(1, 319);
  await visit('Season', 'Calendar');
  await find('.kh-week:nth-child(4)').scrollIntoViewIfNeeded();
  await look('calendar');
  await tap(find('.kh-offer:has-text("Pig Fair") button:has-text("Look closer")'));
  await tap('Ride');
  await tap('Let them ride without me');
  await tap('Home');
  await roll(2, 283);
  await visit('Knights', 'Your knights');
  await tap('Village');
  await tap(find('.kh-tab:has-text("Season")'));
  assert.match(await find('.kh-place:has-text("Quests")').innerText(), /Week 5/);
  await tap('Village');
  await tap(find('.kh-board-notice button'));
  await find('.kh-over .kn-screen').waitFor();
  await tap('Village');
  await roll(3, 258);
  await tap(find('.kh-board-notice button'));
  await find('.kh-events').waitFor();
  await look('stage');
  // The steward's first line can take two rows. All the kit and Edit load must be
  // above the scroll fade even before a tap dismisses the line.
  const clearance = await find('.kh-slip').evaluate((slip) =>
    slip.closest('.kn-body').getBoundingClientRect().bottom - slip.getBoundingClientRect().bottom);
  assert.ok(clearance >= 8, 'Wagon slip in the scroll fade or behind the footer (' + clearance + 'px clear)');
  for (const action of ['Who goes?', 'Set off', /^Choose who goes/, 'Get ready', /^Ride/, 'Let them ride without me', 'Carry on', 'Home']) await tap(action);
  await roll(4, 345);
  await reload();
  const g = await saved();
  assert.equal(g.house.week, 5);
  assert.equal(g.house.crowns, 345);
  await look('back');
}

export async function teaser({ page, tap, find, button, look, safe, untouched }) {
  await find('.ql-knight').waitFor();
  for (const id of ['cael', 'pip', 'torra']) await tap(find('[data-knight="' + id + '"]'));
  const send = find('.ql-foot .ql-go');
  const rect = await send.boundingBox();
  assert.ok(rect && rect.y + rect.height <= page.viewportSize().height - safe.b + 1);
  assert.ok(await page.locator('.ql-knight').evaluateAll((buttons) => buttons.length === 8 && buttons.every((b) =>
    b.getBoundingClientRect().width >= 43.9 && b.getBoundingClientRect().height >= 43.9)));
  await look('trio');
  await tap(send);
  await tap('Next week');
  await tap('Next week');
  await find('.ql-tale').waitFor();
  if (await button('Next').isVisible()) await tap('Next');
  await tap('Watch the fight');
  for (let i = 0; i < 3; i++) await tap(find('.qf-ways button:has-text("Next")'));
  await tap('Result');
  await find('.ql-tale').waitFor();
  await look('return');
  await untouched();
}
