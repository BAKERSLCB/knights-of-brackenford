# Seven silly trophies

**Draft**, 31 December 2026. One terrible trophy between you and each rival house. Built from [the ranked ideas](ideas.md#seven-silly-trophies). The first three
trophies are from there. The other four, the rules for the awkward cases and every line are Claude's proposals, and Leon hasn't agreed any of it yet.

- Rules, words and numbers: `src/knights/trophies/`. Pure, and no dice.
- In the house game: `src/knights/game/trophies.ts`. `settleUp` in `stages.ts` beside it calls `settleTrophies` as each stage ends.
- Screens: `src/knights/ui/trophies.ts` (the line on a stage's page, the news and the shelf) and `src/knights/ui/screens/trophies.ts` (all seven).
- Drawings: `src/art/knights/village/trophies.ts`.
- Tests: `tests/knights/trophies.test.ts`.

## The seven

| Trophy | Whose | What it is |
|---|---|---|
| The Ladle | Lady Marrowfat | On a stand, and still dripping |
| The Hedge | Lord Grubb | A twig in a glass case |
| The Cowbell | Lady Catchpole | A cowbell with the first winner painted on it. The first winner was a cow |
| The Pillow | Lord Lull | Dribbled on by champions |
| The Receipt | Lady Strake | For one trophy, never delivered |
| The Moon | Lord Oddwick | Chained up, in case |
| The Brick | Lady Blunt | It's a brick, on a velvet cushion |

Each belongs to the seat, so when a house [changes hands](land.md#houses-that-fall) the new lord gets it, whatever they think of it.

## The rules

All seven start with their own houses. A trophy is only ever with its own house or with you.

| Where | What happens |
|---|---|
| At a rival's stage, you finish above them | A win on its record. If it was theirs, it comes home with you |
| At a rival's stage, you finish below them | A loss on its record. If you had it, they have it back |
| At your own stage | The best placed rival takes its own trophy back, if it finished above you and you have it. That is a loss on its record too |
| The Grand Tourney | Nothing. It belongs to nobody |

So one you hold is safe until its own house beats you, at their stage or at yours. **Draft**, decided for Leon on 31 December 2026: at first a trophy could only be lost at your own
stage, and [half of the bots' careers had all seven](#what-the-bots-found).

**The awkward cases:**

- **Level on points:** whoever [the stage's own table](season.md#points) puts first, so the trophy never disagrees with the page it is on.
- **You skipped it, or got no further than the road:** nothing changes, so staying at home keeps one you have. You have to be in at least one event to win it or lose it.
- **They are in nothing at their own stage:** nothing changes.
- **Your own stage, and you enter nothing:** they can still take one. Staying in bed doesn't save it.
- **The best rival's trophy is with them already:** nobody else's goes in its place. One at most is lost at each stage.
- **One house holds two stages** (when [yours goes elsewhere](hosting.md#what-a-show-leads-to)): both count, one after the other, so you can win it at the first and lose it at the second. With no stage of your own, theirs is the only place to lose one that year.
- **Beating them at your own stage** isn't a win on the record. You had nothing to win.
- **The winter** changes nothing.

Its state goes by how many times it has changed hands: Spotless, Scuffed (1), Dented (3), Mostly glue (6), Best not to ask (10).

## What you see

- **A stage's page, before you decide:** its picture, and "The Hedge is theirs". If you have it, "Going risks the Hedge", with a gold edge. At your own stage it is a row of whatever you could lose. Tap it for all seven.
  To pay for the words, "Best house on the day takes the trophy" is gone from that page, and so is the line about doing two events where there is only one.
- **How it ended:** its picture and who has it now, only when one has changed hands: "The Hedge is yours!" or "Lord Grubb has the Hedge back."
- **The ride home:** it comes up the road on the cart. If something else was won that day too, this is the one you see. Nothing rides home for one you lost.
- **The village:** a shelf against the wall of the keep, from the first stage on. It has six places. Tap it for all seven.
- **All seven,** under Season: each with its picture, who has it, and "Won 4, lost 6. Dented."
- **When you have all seven:** they come home in a tower on the cart, with the crowd and the confetti of a season's title. In the village the shelf has collapsed and the
  tower stands on what is left of it, swaying, with two of the village holding it up. Lose one and the shelf is back. With Reduce motion on, nothing sways.

It opens with the first stage, in week 4, and nobody stops you to say so: no steward's line, no dot and no notice.

## The save

A section called `trophies`: the record of each you have fought over, the turn of the last stage settled, what changed hands at it, and the first turn you had all seven.

- **Each stage counts once.** Nothing from the last settled turn or before is settled again, whether you were there or the week went by without you.
- **A save from before there were any** opens with all seven at home, and the next stage to end is the first that counts. The save's version didn't need raising.
- **A section that makes no sense** is refused like any other, and the save before it opens ([save.md](save.md)).

## What the bots found

- **Nothing else changes.** Seven whole careers (26 seasons) came out the same with and without this, to the last crown: everything in the save but the trophies matched.
- **All seven is rare now.** The same careers of a sensible house, five seasons each, with and without a house taking its trophy back at its own stage:

| | Only lost at yours | Lost at theirs too |
|---|---|---|
| Had all seven at some point, first six careers | 3 of 6 | 0 of 6 |
| The same, 24 more careers | 7 of 24 | 1 of 24 |
| Held on average as each season ends, first six | 2.3, 4.5, 4.7, 5.2, 5.0 | 2.3, 3.3, 2.3, 3.8, 2.8 |
| Taken back in a career, first six | 3.0 | 7.3 |

So about 1 career in 30 instead of 1 in 3, and the one that did it needed until its fifth season. The most a career ever held at once was usually 4 to 6. The bots pay the trophies no
attention: somebody who stays at home to keep one safe could do better than they do.

## Open, for Leon

1. **The four new ones:** the Cowbell, the Receipt, the Moon and the Brick.
