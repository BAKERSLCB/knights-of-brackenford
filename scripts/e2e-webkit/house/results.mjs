// The same Monday reached by watching and skipping. Check the *visible* places, not DOM order
// (the two rows trade places) or the spoken text, which tells the result from the start.
import assert from 'node:assert/strict';

const rows = (find) => find('.kr-table ol').evaluate((ol) => [...ol.children]
  .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
  .map((li) => ['b', '.kr-rank', '.kr-points'].map((s) => li.querySelector(s).textContent)));
const settled = ({ house, stages, crier, competitions }) => ({ house, stages, crier, competitions });

async function receive({ page, find, button, tap, saved, first, look }, skip) {
  assert.equal(first.house.week, 6);
  assert.equal(first.house.crowns, 337);
  await tap('Next week');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await tap('End the week anyway');
  await find('.kr-skip').waitFor();
  assert.deepEqual(await rows(find), [['Briarwood', '5th', '1'], ['House Grubb', '7th', '1']]);
  const inFlight = settled(await saved());
  assert.equal(inFlight.house.week, 7);
  assert.equal(inFlight.house.crowns, 312);
  assert.equal(inFlight.crier.back.length, first.crier.back.length + 1);
  assert.equal(inFlight.stages.results.length, first.stages.results.length + 1);
  assert.ok(inFlight.stages.results.at(-1).done);
  assert.ok(await button('Back to work').isVisible());
  if (skip) {
    await tap('Skip');
    assert.equal(await find('.kr-skip').count(), 0);
  } else {
    await look('flight');
    await find('.kr-skip').waitFor({ state: 'hidden' });
  }
  assert.deepEqual(await rows(find), [['House Grubb', '7th3rd', '13'], ['Briarwood', '5th8th', '1']]);
  assert.equal(await find('.kr-quote').innerText(), 'Lord Grubb “Past you. Mind the hedge.”');
  assert.equal(await find('.kr-table header small').innerText(), 'You sat out');
  await look('settled');
  assert.deepEqual(settled(await saved()), inFlight);
  return inFlight;
}

export async function results(s) {
  const { page, tap, find, saved, reload, visit, look } = s;
  const monday = await receive(s, false);
  await reload();
  await visit('Post', 'The Crier');
  await find('.kr-post').waitFor();
  assert.equal(await find('.kr-skip').count(), 0);
  assert.deepEqual(await rows(find), [['House Grubb', '7th3rd', '13'], ['Briarwood', '5th8th', '1']]);
  assert.deepEqual(settled(await saved()), monday);
  await look('reopened');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tap('Back to work');
  await tap('Next week');
  await find('.kh-lead').waitFor();
  assert.equal(await find('.kr-post').count(), 0);
  assert.equal((await saved()).house.week, 8);
}

export async function resultsSkip(s) {
  await receive(s, true);
  await s.tap('Back to work');
  assert.ok(await s.button('Next week').isVisible());
}
