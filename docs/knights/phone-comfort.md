# Phone comfort rules

Every house screen should be readable on a bus and playable with two thumbs. The shared parts in
`src/knights/ui/` already follow these rules, so a screen built from them mostly gets them free.
The labs keep their own styles.

**Status:** built, and waiting for its first screen (step A6 of the [cut-over plan](cutover-plan.md)).

| Rule | How |
|---|---|
| **Text is 12px or more, and follows Text size** | Use the `--kn-text-…` steps, never a px size. The pixel face starts at 20px, because it draws small |
| **Every good or bad thing has a symbol** | `toned('bad', 'Heavy Sleeper')` or `change(-2, 'Speed')`. A tick is good, a warning triangle is bad, a two-way arrow is both |
| **Buttons are at least 48px each way,** and the main one 56px | `button` and `iconButton`, 8px or more apart |
| **Buttons sit in the bottom corners** | `screen({ left, right })`. The ways round go left; the main button goes last on the right. Over the village or a joust, use `thumbs(left, right, true)` |
| **A double tap is one tap** | `oneTapAtATime(root)` in `oneTap.ts`, already on for the title and the whole house. The second tap never presses a button the first one brought up |
| **One gold button a screen** | `kind: 'main'` |
| **A choice in a long list shows the top of its card** | Add `is-apart` to a `kh-split`: the list and the card scroll on their own. Set the card's `scrollTop` to 0 on each choice |
| **A button you can't press says why** | `hire.block('Needs 40 more crowns')`. It gets a padlock and stays readable |
| **Every shake and flash has a calm version** | `shake` and `flash` for part of a page, `shakeAt` and `flashAt` for a canvas. Calm follows the phone's Reduce motion setting: a gold edge replaces a shake, a faint tint replaces a flash |
| **Never more than three flashes a second,** calm or not | `flash` sees to it. On a canvas, ask the same `pageGate(performance.now())` from `ui/motion.ts` first |
| **A buzz is never the only sign of anything** | It comes [with a sound](sound.md#the-buzz-draft), from the same cue, and has its own switch in Settings. Plenty of phones can't do it |
| **Words read at 4.5:1 or better** | Use the `--kn-…` colours. Add `kn-paper` to a card for parchment, and the same names change to suit |

## From the village to a stage

[Issue #362](https://github.com/BAKERSLCB/knights-of-brackenford/issues/362) covers an intermittent page crash in Playwright WebKit on a busy Linux machine. The usual WebKit walk follows a season two house on seed 7000 at 844×390. Start with **Carry on**. Go through **Season** and **This week**, choose the wagon and take everyone free. Leave the healer, carry on to the stage and take an early night. The test expects the actual entry button and checks the road decision in the save. A page crash, a timeout on a tap and an incorrect result are recorded separately.

To run it repeatedly from the repository root, with Playwright WebKit installed, use the following commands.

```bash
E2E_TRIPS=40 E2E_WORKERS=2 node scripts/e2e-webkit/stage-check.mjs
DEBUG=pw:browser node scripts/e2e-webkit/stage-check.mjs --compare
```

Each trip gets a fresh context with the same house, viewport, safe areas and touch controls. The comparison first uses Linux WebKit’s default drawing path, then the [two CPU settings used by CI](https://github.com/BAKERSLCB/knights-of-brackenford/pull/345). A failed trip fails the command. Use `E2E_CHROMIUM_PATH=/usr/bin/chromium` without `--compare` to check just the taps in Chromium. No run here establishes how a physical iPhone behaves.

### What the repeats showed

Both runs used Playwright WebKit 26.0 on Linux and a new browser context per trip. They used 844×390 with 47-pixel side insets and a 21-pixel home bar. The first four taps of the second run went through as soon as each target appeared.

| Production build | Parallel trips | Linux default | Both CPU settings |
| --- | ---: | ---: | ---: |
| [ecffda1d · ordinary taps](https://github.com/BAKERSLCB/knights-of-brackenford/actions/runs/53038840861/job/164233020821) | 3 | 60 of 60 | 60 of 60 |
| [1edf08ab · #361 with quick taps](https://github.com/BAKERSLCB/knights-of-brackenford/actions/runs/53042117152/job/164243802226) | 4 | 60 of 60 | 60 of 60 |

All 240 trips passed. The original five crashes in 76 attempts remain unexplained. Both jobs used GitHub’s Linux runners. The driver and load on the reporting machine are unknown. Failed graphics driver probes in the logs did not coincide with any page crash. A different report of a crash while placing a building had a stack trace in Skia (#345). There is no such trace here. No physical iPhone has been checked.

Use `E2E_TRIPS=60 E2E_WORKERS=4 DEBUG=pw:browser node scripts/e2e-webkit/stage-check.mjs --compare --quick` for the faster taps. To try an old build, copy `tests/knights/stageSave.ts` into that checkout, run `npx vite-node tests/knights/stageSave.ts /tmp/early-stage.json` there, then build and serve that checkout. Run the check from the newer one with `E2E_URL` pointing to the old server and `E2E_STAGE_SAVE=/tmp/early-stage.json`. Preserve the last named tap, renderer, browser log and system crash trace if the page dies.

## Checking a joust hit

Both lance tips share one 400 ms flash gate with the rest of the page. Pausing and changing view
keep the same light level. Stepping backwards asks the gate again before lighting the same hit.
For a repeatable look at the glow, allow 400 ms between attempts. The poses and score still show
when the light is suppressed.

With Reduce motion on, the view stays wide and the contact light becomes a faint 700 ms tint.
There is no shake, hit-stop, slow motion or airborne debris. Check the [double strike at 2×](joust-screen.md)
with the phone setting on before opening the screen.

## Checking a whole week of animation

For [the combined pass](https://github.com/ch-leon/knights-of-brackenford/issues/220), record the
build, phone, OS, browser and landscape size. Use the house controls as well as the labs. Compare
the same riders, field, seed and call at normal speed, then with Larger text and reduced motion.
Keep scoreboards and controls in the recordings. Record physical phone results separately from
844 × 390 desktop browser runs.

- Time a cold ride and 20 replays without recording video or taking screenshots. Record the median,
  95th percentile and worst frame gap, plus the number and size of pictures still cached.
- Mounted poses use a generous drawing area for a raised lance. The isometric view keeps the painted
  rectangle of each pose and its daylight shadow, each relative to the original hoof position.
  Count both sets of canvases. Width × height × 4 estimates RGBA bytes only.
- Compare separate fixed-time frames at the approach, rider exchange, contact, fall and landing.
  A one-pixel shift in the hooves or the lance tip is a failure even if the memory estimate drops.

## Starting a screen

```ts
import { button, change, ensureHouseStyles, screen } from '../ui';

ensureHouseStyles();
const ride = button('Ride', enter, { kind: 'main', note: 'Costs 10 crowns' });
root.append(screen({ title: 'The Pig Fair Tilt', body: [change(3, 'Strength')], right: [ride.node] }));
```

- **A phone held upright** gets a card with a rider standing on the wall of it (`src/ui/orientation.ts`; the picture is `sideways.ts`). The words are
  **Draft**. With Reduce motion on, the picture stays as it is instead of turning.
- **Text size:** the setting itself is `src/ui/textSize.ts`. The house needs to save the choice and
  call `applyTextSize` when it loads.
- **Your own CSS:** test it with `expect(comfortProblems(MY_CSS)).toEqual([])` from
  `src/knights/ui/rules.ts`. It finds small text, fixed sizes, and animations with no calm version.
- **At Larger text,** let the body scroll. Don't shrink words to fit.

## Hiring a knight

The [practice green](recruits.md#at-the-practice-green) lives inside the selected
card. The list and card scroll separately. Choosing a recruit brings their portrait
back to the top and keeps the list in place. Scroll down the card to read terms,
promises and warnings. The signing buttons stay at the foot, separate from the preview.
If the usual fee is unaffordable, the reason stays on the button and the card shows
the current fee and wage.

`src/knights/ui/hiringPreview.ts` reuses one canvas. A new selection or switching
between mounted and foot cancels the last performance. Changing the term leaves the
picture alone. The last pose holds until another choice or replay. Closing the
screen cancels playback. Reduce Motion shows a labelled still in either view,
with no Replay button.
