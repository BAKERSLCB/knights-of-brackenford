# Mounted Archery

**Draft for [#420](https://github.com/BAKERSLCB/knights-of-brackenford/issues/420).** Ride against Iri at `#fairlab?event=archery&seed=11`. This trial leaves [the Popinjay](archery.md), the [chariot study](chariots.md) and the campaign alone.

You each get four arrows. A steady shot adds no pace, a canter adds one length and a gallop adds two. Each hit adds four lengths. Most lengths win. A dead heat stands. Iri rides the upper lane and shoots first. Her next pace is announced beside the target. Pick your own pace when ready. The button shows your chance with the wind taken into account. There is no need to time a tap.

- **Bell** swings. Ride at a canter for a good look at it.
- **Wheel** closes before a slow arrow arrives. Let fly early.
- **Shutters** take a moment to open. Slowing down buys a clear shot.
- **Open target** gives you room to gallop. Watch for a gust.

## Try the reversal

On draw 11, gallop through all four targets. You miss the bell and the shutters. Iri wins 18 to 16. Tap **Same draw**. Canter at the bell. Iri leads by a length. Gallop at the wheel to draw level, hold steady for the shutters, then gallop home. The slower run wins 21 to 18. Iri takes the same shots both times. Your roll on each target stays the same too, so a higher chance can turn a miss into a hit.

Did Iri make you rush a shot you would have taken carefully? Which target, if any, made you look up from the buttons?

## What the bots found

Across 5,000 draws, the bot picking the best average gain from the visible chances won 53.2% outright and drew another 15.1%. Always cantering won 34.6%, always galloping 28.2% and always holding steady 13.9%. An unlucky draw can still give Iri an unbeatable ride. These numbers are for the prototype.

Run `BOW_SURVEY=5000 npx vite-node tests/knights/fairArcheryBots.ts`. See `src/labs/knights/fair/archery/` for the contest, `src/art/knights/fair/` for the riders and targets and `tests/knights/fairArchery.test.ts` for replays and scoring.
