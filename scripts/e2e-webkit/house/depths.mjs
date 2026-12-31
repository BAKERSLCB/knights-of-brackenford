// A few weeks of the real seed 7000 career. No calls into the game to make a mark or pick a winner.
import assert from 'node:assert/strict';

const leader = (find) => find('.kh-depth-list .is-first');
const mine = (find) => find('.kh-depth-list .is-mine');

async function pack({ tap, look, visit, page, find, first, saved }) {
  await visit('Season', 'The hole');
  const net = find('.dv-shed [data-at="net"]');
  const before = await net.getAttribute('aria-pressed');
  await tap(net);
  await tap('Barrow Hill depth table');
  assert.equal(await page.locator('.kh-depth-list li').count(), 8);
  assert.equal(await page.locator('.kh-depth-list .is-first').count(), 2);
  assert.match(await find('.kh-depth-list h3').innerText(), /Tied on floor 3/);
  assert.match(await leader(find).innerText(), /Floor 3/);
  assert.match(await mine(find).innerText(), /No trip yet/);
  assert.match(await find('.kh-depths').innerText(), /All down · Floor 5/);
  await look('joint');
  await tap('Back to packing');
  assert.notEqual(await net.getAttribute('aria-pressed'), before);
  assert.deepEqual((await saved()).delve, first.delve);
  await look('bag');
}

async function shovel({ tap, look, visit, find, reload, saved }) {
  await visit('Season', 'The hole');
  await tap(find('.dv-dock .pf-go'));
  const card = find('.dv-end.is-real');
  await card.waitFor();
  assert.ok(await find('.kh-steward').isHidden());
  assert.match(await card.innerText(), /Floor 5 · New hill record!/);
  await look('home');
  await tap('Golden shovel');
  assert.match(await leader(find).innerText(), /Briarwood/);
  assert.match(await mine(find).innerText(), /Floor 5/);
  await look('record');
  await tap('Back to the party');
  await tap(find('.dv-end.is-real .pf-go'));
  const { delve } = await saved();
  await reload();
  await visit('Season', 'The hole');
  await tap('Golden shovel');
  assert.match(await leader(find).innerText(), /Briarwood/);
  assert.deepEqual((await saved()).delve.depths, delve.depths);
  await look('shut');
}

async function depths({ tap, look, visit, find, page, reload, first, saved }) {
  await reload();
  await visit('Season', 'Rivals');
  await tap('Golden shovel');
  assert.match(await find('.kh-shovel').innerText(), /House Oddwick holds it · floor 6/);
  assert.equal(await page.locator('.kh-depth-list li').count(), 16);
  assert.match(await mine(find).innerText(), /No trip yet/);
  await look('spring');
  const winter = find('.kh-depth-list + .kh-depth-list');
  await winter.evaluate((section) => section.scrollIntoView({ block: 'start' }));
  assert.match(await winter.innerText(), /1st\s+House Oddwick\s+Week 5\s+Floor 6\s+2nd\s+Briarwood/);
  assert.deepEqual((await saved()).delve.depths, first.delve.depths);
  await look('winter');
}

export const depthScenes = { pack, shovel, depths };
