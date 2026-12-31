# The Greased Pig

**Draft for [#422](https://github.com/BAKERSLCB/knights-of-brackenford/issues/422).** Try `#fairlab?event=pig&seed=11`. Two or three calls decide this contest at the trial grounds. The [Pig Fair Tilt](joust-screen.md), the season opening, calendar and rewards are unchanged.

At the Tilt you choose where to aim your lance against another rider. The pigs watch. Here one of them gets the run of the place. Pip and Bram are on foot. You call for Pip. She looks towards the hay on the left or the pies on the right. Still ears mean she follows her snout. A flick means she will double back. The words under the ring tell you the same thing. Take as long as you like.

1. **Cut her off** to earn first dive. Read it wrong and Bram gets there first.
2. **Dive** on the side you think she will run to. The first correct dive wins. If both miss, the pig wins.
3. **Block Bram** instead when he is closer or straw hides her ears. You get first dive on one last run in the open. Bram still dives, so watch the ears.

## Try all three endings

On draw 11, cut left and dive left. Both read the second run correctly. Try **Same draw**, cut right and dive left. This time Bram has the better angle. Cut right again, block Bram and dive left. Watch who gets the pie. One more try with that last dive to the right gets you the pig.

Did the miss make you want one more go? Could you tell how to outsmart her on the next run? Would this earn a place beside the [Pig Fair Tilt](competitions.md)?

## What the bots found

The bot reading the ears and blocking when it sees straw catches her every time. This makes the trial a short puzzle. There is no roll after a call. Over 5,000 draws, following her snout won 36.6% and guessing left or right won 36.7%. When both knights guessed, the pig got away in 24.5% of runs. Try `PIG_SURVEY=5000 npx vite-node tests/knights/fairPigBots.ts`.

See `src/labs/knights/fair/pig/` for the contest, `src/art/knights/fair/` for the ring and `tests/knights/fairPig.test.ts` for the three endings.
