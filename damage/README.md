# Fight on

The [Bram study](https://0f43cf94.brackenford-playtest.pages.dev/) in [#258](https://github.com/ch-leon/knights-of-brackenford/issues/258) set the timing. [#259](https://github.com/ch-leon/knights-of-brackenford/issues/259) extends it to all eight knights and the game's recruit generator. The duel and [melee](../docs/knights/melee.md) share the articulated body, poses, loose equipment and surviving hand. Only the duel scripts the opponent, second swing and flying helmet.

## Try it

In the combined preview, open `/fight/#bram`. Pause and select another portrait to compare the same instant. Tap a beat, scrub the clock or step in 25 ms intervals. The cut lands at 850 ms and the surviving glove takes the grip at 2150 ms. Reduced motion starts paused. Sound is optional.

Roll a recruit and share the resulting address to keep their identity and kit. Try `/fight/#recruit?seed=29` for Corin. **Play melee** brings the fighter into a practice match, wearing team colours. For Corin, keep the starting positions, sound the horn and let the first two exchanges play without calling orders. Replay to compare. Other draws and tactics can change the result.

## Build and check

With Node 22 and the project dependencies installed, run from the project root.

```sh
node_modules/.bin/tsc --noEmit -p damage
node_modules/.bin/vite-node damage/qa.mjs
node_modules/.bin/vitest run tests/knights/{fightOn,recruitMelee}.test.ts
OPEN_HOUSE=1 VITE_APP_ENV=pages BASE_PATH=/ npm run build
bash damage/build.sh dist/fight
```

Serve `dist` at the site root. The review viewer is built separately and is optional for the game. Its frame checks cover the named cast and distinct build, weapon and shield combinations drawn from 500 seeds. The match tests cover eligibility, recruitment, replays, equipment, falls, recovery and reloads.
