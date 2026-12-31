// Continue the actual training walk. The next profile has no starting slot.
import assert from 'node:assert/strict';
import { exportFile } from './files.mjs';
import { awayFor } from './returning.mjs';

const pip = (g) => g.house.knights.find((k) => k.id === 'pip');
export const quickJoust = async ({ button, tap }) => {
  if (await button(/^Speed 1 times/).isVisible()) {
    await tap(/^Speed 1 times/);
    await tap(/^Speed 1\.5 times/);
  }
};
export async function aimHigh({ page, tap, find, look }, score, photo) {
  await tap(find('[data-call="high"]'));
  const next = find('.jl-after .jl-go:visible');
  await next.waitFor({ timeout: 30000 });
  assert.deepEqual(await page.locator('.jl-score').allTextContents(), score.map(String));
  if (photo) await look(photo);
  await tap(next);
}

export async function carryPip(s) {
  const { tap, find, page, saved, look } = s;
  await quickJoust(s);
  await aimHigh(s, [3, 2]);
  await aimHigh(s, [8, 4], 'revenge');
  await tap(/^To the tent/);
  await tap('Ride out');
  assert.match(await find('.jl-right').innerText(), /Jocelot/);
  await aimHigh(s, [3, 2], 'first-pass');
  await tap('Back to the village');
  await tap(find('.kh-tab:has-text("Settings")'));
  await tap('Save and close');
  await find('.kh-slots').waitFor();
  const pending = await saved();
  assert.equal(pending.house.crowns, 70);
  assert.deepEqual(pending.competitions.running.calls, ['high']);
  assert.deepEqual(pending.rivals.calls, Array(4).fill('high'));
  await tap('House files');
  await look('leaving');
  const file = await exportFile(page, tap);
  assert.deepEqual(JSON.parse(file.buffer.toString()).sections, pending);
  return file;
}

async function end({ tap, find, button }, winter = false) {
  await tap('Next week');
  await find('.kh-undone:visible, .kh-lead:visible, .lt:visible').waitFor();
  if (await button('End the week anyway').isVisible()) await tap('End the week anyway');
  await find(winter ? '.lt[data-toast="houses"]' : '.kh-lead').waitFor();
}

export async function nextSpring(s) {
  const { page, tap, find, look, saved, first, reload, visit } = s;
  const day = first.competitions.running;
  assert.equal(first.house.name, 'Briarwood');
  assert.equal(pip(first).priority, 'defense');
  assert.deepEqual(day.calls, ['high']);
  const rohese = day.entrants.find((k) => k.name === 'Rohese').id;
  assert.equal(day.bouts[0].fallen, rohese);
  const here = await saved();
  for (const id of ['armoury', 'rivals', 'competitions', 'stages']) assert.deepEqual(here[id], first[id]);
  assert.deepEqual(pip(here), pip(first));
  assert.equal(await find('.kh-reminder').count(), 0);
  await tap(find('.kh-board-notice button'));
  await tap(/^Ride.*Jocelot/);
  await find('.jl-calls').waitFor();
  assert.deepEqual(await page.locator('.jl-score').allTextContents(), ['3', '2']);
  await quickJoust(s);
  await aimHigh(s, [4, 5], 'still-on');
  await aimHigh(s, [7, 7]);
  await aimHigh(s, [10, 9], 'extra-pass');
  await find('.kh-result').waitFor();
  await look('prize');
  const paid = await saved();
  assert.equal(paid.house.crowns, 290);
  assert.equal(paid.competitions.running, null);
  assert.deepEqual(paid.rivals.calls, Array(7).fill('high'));
  assert.deepEqual(pip(paid).record, { ridden: 4, won: 2, unhorsings: 1 });
  const final = paid.competitions.ridden.at(-1).bouts.at(-1);
  assert.equal(final.by, 'walkover');
  await tap('Carry on');
  await tap('Home');
  await reload();
  const back = await saved();
  assert.deepEqual(back.competitions.finished, paid.competitions.finished);
  assert.equal(back.house.crowns, 290);
  await end(s);
  const monday = await saved();
  assert.equal(monday.house.crowns, 265);
  assert.equal(monday.house.week, 7);
  assert.match(await find('.kh-lead').innerText(), /Peace breaks out/);
  await find('.kr-post').waitFor();
  assert.equal(await find('.kr-you .kr-rank').innerText(), 'Still 5th');
  assert.equal(await find('.kr-you .kr-points').innerText(), '8');
  assert.match(await find('.kr-quote').innerText(), /Catchpole.*Your clerk picked you/);
  await look('paper');
  await tap('Back to work');
  await awayFor(page);
  assert.match(await find('.kh-reminder').innerText(), /Pip came 2nd[\s\S]*Plan for week 8[\s\S]*Lady Marrowfat/);
  await look('tomorrow');
  await tap('Dismiss reminder');
  await reload();
  await find('.kh-village').waitFor();
  assert.equal(await find('.kh-reminder').count(), 0);
  assert.deepEqual((await saved()).stages.results, monday.stages.results);

  // Stay home after the rematch, including every stage. Never substitute a later fixture.
  for (let turn = 7; turn < 17; turn++) {
    await end(s, turn === 12);
    if (turn === 12) {
      await tap('Skip supper');
      await find('.kh-year').waitFor();
      await look('winter');
    }
    await tap('Village');
    assert.equal((await saved()).house.week, turn < 12 ? turn + 1 : turn - 11);
  }
  await reload();
  const spring = await saved();
  assert.equal(spring.house.season, 2);
  assert.equal(spring.house.crowns, 132);
  assert.equal(spring.stages.past[0].table.find((r) => r.house === spring.house.colours).points, 8);
  assert.deepEqual(pip(spring).record, pip(paid).record);
  assert.equal(pip(spring).priority, 'defense');
  assert.equal(spring.rivals.rivals[rohese].settled, 1);
  assert.equal(spring.rivals.rivals[rohese].met, 2);
  await visit('Season', 'The hole');
  await find('.dv-pack').waitFor();
  await look('barrow');
  await tap(find('.dv-big'));
  await tap(/^Left door/);
  await tap('Pip goes first');
  await tap(find('.dv-dock .is-hold'));
  await tap(find('.dv-dock .pf-go'));
  await find('.dv-end.is-real .pf-go').waitFor();
  await look('out');
  await tap(find('.dv-end.is-real .pf-go'));
  const home = await saved();
  assert.equal(home.house.crowns, 143);
  assert.equal(home.delve.last.crowns, 11);
  assert.equal(home.delve.last.floor, 1);
  assert.ok(home.delve.last.party.includes('pip'));
  assert.deepEqual(home.delve.depths.now.trips.filter((r) => r.house === home.house.colours),
    [{ house: home.house.colours, week: 5, floor: 1, out: 'home' }]);
  assert.deepEqual(home.delve.depths.best, spring.delve.depths.best);
  await reload();
  assert.equal((await saved()).house.crowns, home.house.crowns);
  assert.deepEqual((await saved()).delve, home.delve);
}
