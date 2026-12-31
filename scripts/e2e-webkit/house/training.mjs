// Start before Pip's first pass. Everything else happens by tap in one real save.
import assert from 'node:assert/strict';

const pip = (g) => g.house.knights.find((k) => k.id === 'pip');

export async function training(scene, failWrite) {
  const { tap, find, button, look, visit, saved, reload } = scene;
  async function end() {
    await tap('Next week');
    await find('.kh-undone:visible, .kh-lead:visible').waitFor();
    if (await button('End the week anyway').isVisible()) await tap('End the week anyway');
    await find('.kh-lead').waitFor();
    await tap('Village');
  }
  const card = find('.kh-pick:has-text("Pip")');
  async function choices() {
    await visit('Knights', 'Your knights');
    await tap(card);
    await look(pip(await saved()).priority ? 'priority' : 'pip');
    await tap(find('.kh-training button'));
  }
  assert.equal(scene.first.house.week, 4);
  await tap(find('.kh-board-notice button'));
  await find('.kh-board').waitFor();
  await tap(/^Ride.*Rohese/);
  assert.match(await find('.jl-left').innerText(), /Pip/);
  assert.match(await find('.jl-right').innerText(), /Rohese/);
  await tap(find('[data-call="high"]'));
  const done = find('.jl-after .jl-go:visible');
  await done.waitFor();
  assert.match(await find('body').innerText(), /Rohese wins by unhorsing/);
  await look('grass');
  await tap(done);
  await find('.kh-result').waitFor();
  await look('loss');
  await tap('Carry on');
  await tap('Home');
  await end();

  const home = await saved();
  assert.equal(home.house.week, 5);
  assert.equal(pip(home).stats.defense, 25);
  await choices();
  await look('choose');
  await tap(find('.kh-pick:has-text("Archery")'));
  await look('missing');
  assert.match(await find('.kh-lesson-preview').innerText(), /Build the archery butts/);
  await tap(find('.kh-pick:has-text("Defense")'));
  await look('preview');
  const preview = find('.kh-lesson-preview');
  assert.match(await preview.innerText(), /Speed lessons for Defense/);
  assert.ok(await preview.evaluate((e) => e.scrollHeight <= e.clientHeight + 1), 'The whole trade fits at Larger text');
  assert.equal(pip(await saved()).priority, undefined);
  await failWrite(scene, 'Set & watch');
  assert.equal(pip(await saved()).priority, undefined);
  await tap('Set & watch');
  await find('.kh-watching').waitFor();
  await look('paused');
  assert.match(await find('.kh-watching').innerText(), /Pip[\s\S]*Paused/);
  await reload();
  assert.equal(pip(await saved()).priority, 'defense');
  await choices();
  await tap('Watch Pip');
  // If saving a gain fails, the village pauses just short of the point. The retry saves
  // that moment, so pressing play once more must award exactly the one point.
  await failWrite(scene, '3×');
  const waiting = await saved();
  assert.equal(pip(waiting).stats.defense, 25);
  assert.equal(pip(waiting).lesson, undefined);
  const here = waiting.village.residents.find((r) => r.id === 'pip').doing;
  assert.equal(here.kind, 'use');
  assert.equal(waiting.village.buildings.find((b) => b.uid === here.at).id, 'tiltyard');
  const watch = find('.kh-watching');
  await watch.getByText('At the tiltyard', { exact: true }).waitFor();
  await look('at-work');
  await tap('3×');
  await watch.getByText('+1 at the tiltyard').waitFor();
  await tap('Pause');
  await look('learnt');
  const before = await saved();
  assert.equal(pip(before).stats.defense, 26);
  assert.deepEqual(pip(before).lesson, { stat: 'defense', turn: 5, points: 1 });
  await reload();
  const after = await saved();
  assert.deepEqual(pip(after), pip(before));
  assert.deepEqual(after.house.taught, before.house.taught);
  await end();

  const g = await saved();
  assert.equal(g.house.week, 6);
  assert.equal(g.house.crowns, 70);
  assert.equal(pip(g).stats.defense, 27);
  assert.equal(pip(g).stats.speed, 50);
  assert.deepEqual(pip(g).lesson, { stat: 'defense', turn: 5, points: 2 });
  await tap(find('.kh-board-notice button'));
  await tap('Send one jouster');
  // The solo shortcut now opens the rider list directly.
  await find('.kn-head h1:has-text("Which one goes?")').waitFor();
  await look('solo');
  await tap(card);
  assert.equal(await card.getAttribute('aria-pressed'), 'true');
  assert.match(await card.innerText(), /Rohese/);
  assert.match(await card.innerText(), /Defense \+2 last week/);
  await card.scrollIntoViewIfNeeded();
  await look('send-pip');
  await tap('Set off');
  await tap(/^Choose who goes/);
  await card.scrollIntoViewIfNeeded();
  assert.match(await card.innerText(), /Defense \+2 last week/);
  await look('entry');
  await tap('Get ready');
  await tap('Ride');
  await find('.kh-board').waitFor();
  await tap(/^Ride.*Rohese/);
  assert.match(await find('.jl-left').innerText(), /Pip/);
  assert.match(await find('.jl-right').innerText(), /Rohese/);
  await look('rematch');
}
