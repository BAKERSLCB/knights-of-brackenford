# Torra’s season

[Pip’s rematch](rematch.md) · [Play Torra’s eight chapters](https://bakerslcb.github.io/knights-of-brackenford/#storylab) · [Open your houses](https://bakerslcb.github.io/knights-of-brackenford/) · [Season stories, #371](https://github.com/BAKERSLCB/knights-of-brackenford/issues/371)

**Try the joust first.** Ride with Torra, tap **Set shield** on all three passes and watch the supporters after the last pass. Then open **The Crier** and find the rival who wants a rematch. Tomorrow, see what you remember about Torra and where her house finished.

## Practice on a phone

Hold the phone sideways. Every chapter opens a separate moment in Torra’s run. **Pip’s book** takes you to [the two ways to ride a rematch](rematch.md#two-rides) and two guest fights with Gerald. Try a different choice as often as you like. Reopening a chapter restores its starting point. **Settings → Back to chapters** takes you back. On a full-screen page finish the scene or reload. **My houses** returns to the ordinary title screen.

The practice house lives in memory. It reads your text, sound and vibration preferences. Changes in practice disappear on reload. It never opens a save slot or takes a writer lock. The address works in the testing build, including the Pages playtest. A release build opens the title instead.

| Chapter | What to try | What to look for |
|---|---|---|
| The boast | Read Wat and Geoffrey. Pick Bold and swear it. | They predict eighth. A finish of fifth or better keeps the promise. |
| Barrow Hill | Tap the gold. Read the cost and leave it. Come back and take it this time. | Leaving costs nothing. Taking the crown leaves Torra with three health. Go home with 293 crowns in the pile. The crown adds another 500 and 40 renown on exit. |
| The smith | Compare all three fittings, choose the ladle, then open **Knights → New names** and let the name stick. | Torra’s shield hand carries the ladle. The fitting stays with her. |
| The joust | Ride the quarter-final. Tap **Set shield** three times. Let them ride without you for the next two rounds. | Torra wins the first match 6–3. The stand sings “Torra! Soup for all!” She wins the tournament. |
| The Crier | Read the lead, then scroll to **Over the fence**. | “Torra serves up a win”. Beatrix of House Catchpole asks “Best of three? Five? Nine?” |
| The Long Table | Pause at the hat. Continue to the ballot and give Torra the award. | Eighth on 10 points, 706 crowns in the purse. The house missed the Grand. Torra still gets her moment. |
| One last ride | Pick a rival. Ride or skip and go back to supper. | Torra and Aldous are retiring. An exhibition leaves the official record alone. |
| Hall of Legends | Hang Torra’s portrait. Read her two seasons. | Teal, of the Ladle, retired, Knight of the Season in year two. Three jousts won in one event. |

The choices in the table describe the route the later chapters assume. The chapters let you play on beyond each choice. For precise reload checks in disposable slots, use the browser walk below.

## Where those moments came from

[The run](../../src/labs/knights/story/journey.ts) starts **Briarwood**, lastlight teal, seed **7000**. It extends the founding knights’ contracts and gives Torra notice for turn 30. These are the only arrangements. Every result, score, name offer, story and retirement comes through the game.

1. End the short first season in week 12. Skip supper. Return to **Village** from the paper. Swear the bold boast on the first morning of the next season. Stay home through week four.
2. In season two, week five, take the suggested party to Barrow Hill. Pick the left door four times, then the right. Aldous leads once, then Torra leads. Swap to Cael on floors one, two and five. Hold on three and four. Take the crown, go home and accept the ladle and name.
3. From week six, keep the suggested wagon and add any free knights left behind. Leave your healer with the villagers in weeks six and twelve. In week eight choose **Shake your head**. The spare horse costs four crowns in stabling. Pick **An early night** at camp. Sit out everything before the Champions’ Joust in week 14. Enter Torra alone, keep the suggested gear and follow the calls above. Read the paper in week 15.
4. Stay home from week 15 and end week 18 without entering the Grand. The clerk settles the standings once. Give the award before the farewells.

Separate saves keep the other outcomes honest. **30757** with the sensible plan wins the first season 71–70 over House Catchpole. **3** offers the goose in week five. Send Cael, Pip and Torra for a win or Pip alone for a loss. On **7** the test strands Aldous below the Black Door and lets the last rescue date pass. The memorial gets the paper to itself. The [week-three goose](https://bakerslcb.github.io/knights-of-brackenford/#questlab?view=goose&seed=3) and [Ransom Day](ransom.md) remain separate experiments.

## Repeat the checks

Use Node 22 in a checkout with dependencies installed. Run the two browser commands separately. Each uses disposable browser contexts and generates its own house saves. Look for the pictures under `e2e-output/webkit/` and `e2e-output/chromium/webkit/` respectively. The GitHub job keeps the pictures for seven days.

```sh
npx vitest run tests/knights/story.test.ts tests/knights/rematch.test.ts
STORY_OUTPUT=e2e-output/story-saves npx vite-node tests/knights/storySaves.ts
npx playwright-core install --with-deps webkit
npm run e2e:webkit
E2E_CHROMIUM_PATH=/usr/bin/chromium E2E_OUT=e2e-output/chromium npm run e2e:webkit
```

The [phone walk](../../scripts/e2e-webkit/house/story.mjs) checks 844×390 with simulated 47 px side and 21 px bottom insets, and 568×320. The story visits use Larger text, reduced motion, mute and touch input. The first-day sound check runs separately. The small quest lab has its own fixed type sizes. The game uses its normal controls and save slots. The practice and teaser visits must leave the occupied slot and preferences byte for byte unchanged.

The checks interrupt a confirmation, simulate backgrounding, reload both winters and force three write failures. A failed reach leaves the wall alone. A failed call leaves the joust and the knight’s memory alone. A failed vote leaves the ballot empty. After a retry, a replay, two automatic rounds and a farewell, former knights can remember exactly the three shield calls you made in competition. Skip and watch the same quest ending. The sale test moves Torra after the final and checks both the old paper and the new colours. The [Hall tests](../../tests/knights/hall.test.ts) cover her return, a seventh sitter, recruits and gaps in older books.

**A second phone.** [Pip’s walk](rematch.md#one-house-on-two-phones) takes a house from the first fall through training to the next spring. The second profile starts empty and gets only the file downloaded from the first. Compare every saved section at import, the 3–2 score, the prize before and after reload, the newspaper, a simulated day away, winter and the first trip below. The [practice walk](../../scripts/e2e-webkit/house/rematchPractice.mjs) keeps an occupied slot untouched.

**One house from supper to supper.** Set `E2E_SEASON=1` on either browser command to include the [long walk](../../scripts/e2e-webkit/house/season.mjs). Only the first save goes into the slot. From week 12 of year one, play all 18 weeks of year two and hang the portrait in year three. At 14 points along the way, every saved section must match the practice run except for which of the steward’s tips have been heard on screen. Check 421 crowns before the joust, 764 at the paper and 706 at supper. These comparisons caught the spare horse’s stabling fee and [missing calls on the screen](https://github.com/BAKERSLCB/knights-of-brackenford/issues/392).

**Two tabs.** In a disposable browser, fill all three slots. Open one house in a tab and pause supper. In a second tab, play the practice Hall, hang a portrait and change the text size. Return to **My houses**. Both copies of each house and the original preferences should be untouched. The first house should still say it is open in another tab. Close that tab and carry on with supper.

## Compare ten seasons

Use the same Node version and gear rules on both sides. Begin in the newer checkout. Use new temporary directories for the old source and measurements. The two commands that play 24 houses each can take a while.

```sh
new=$PWD
out=$(mktemp -d)
git worktree add --detach "$out/base" 852c4428
cp tests/knights/storyBots.ts "$out/base/tests/knights/"
git show a70aa596:src/knights/armoury/answers.ts > "$out/base/src/knights/armoury/answers.ts"
cd "$out/base"
npm ci
STORY_HOUSES=24 STORY_SAVES="$out/old" npx vite-node tests/knights/storyBots.ts > "$out/before.jsonl"
cd "$new"
STORY_HOUSES=24 npx vite-node tests/knights/storyBots.ts > "$out/after.jsonl"
STORY_BEFORE="$out/before.jsonl" STORY_AFTER="$out/after.jsonl" STORY_READ="$out/old" npx vite-node tests/knights/storyCompare.ts
```

Each process runs seeds `7000 + 7919 × i` for `i = 0…23`, in order. The plan ignores the boast, walks past the wall and casts no vote. Saves include the summary, all sections and the envelope at a fixed revision and time. The size check is on the first morning after season ten. The [measurements](balance.md#season-stories) separate the effect of [horse condition](armoury.md) from the season stories. The wider tour survey uses groups of six.

## Still to try

The [opening notes](first-ten-minutes.md#how-to-tell-if-it-works) separate the scripted route from the two uncoached players we still need. We have no physical phone, real app suspension, listening or vibration results from this run. Track any village-to-stage WebKit crash in [#362](https://github.com/BAKERSLCB/knights-of-brackenford/issues/362) with the build, device, week and last tap.
