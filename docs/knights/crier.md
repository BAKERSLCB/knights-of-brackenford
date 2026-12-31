# The Brackenford Crier

The week's results as a village news sheet instead of a table: one big story, up to two small ones, what the week
did to the purse, and three small ads. The sporting column sometimes takes the place of one ad. It comes to you at the start of every week.

- Rules: `src/knights/crier/`. Every number is in `tuning.ts`, every headline and ad in `content.ts`.
- The week that prints it: `src/knights/game/crier.ts`. The page: `src/knights/ui/screens/crier.ts`.
- Tests: `tests/knights/crier.test.ts`, and `tests/knights/crierSeason.test.ts` for three seasons of papers from whole games.

## How it picks the front page

It lists everything that really happened, scores each thing, and prints the best three. Two stories never come from the
same event.

| Story | Score |
|---|---|
| **You won the season** | 110, so it leads whatever else happened |
| Somebody [left behind](delve.md#left-behind) did not come back up | 108, and it is the only story in the paper |
| One of your horses died | 100, and it is the only story from that event |
| A rival house [fell](land.md#houses-that-fall) | 95 |
| Somebody is back from under Barrow Hill | 88 |
| Somebody else won the season | 86: under your own knight winning the Grand Tourney (91), over anything else there |
| A knight of yours retired, which is only ever in that same week | 84 |
| Your knight has the gold plume | 82 |
| Somebody was left under Barrow Hill | 80 |
| Somebody came back from Barrow Hill with a [treasure in their one good hand](delve.md#the-hand) | 78 |
| Yours was the best house at a stage | 76 |
| A page became a knight | 75 |
| Your knight, or your house, won | 60, plus up to 25 for the size of the prize |
| Somebody else has the gold plume | 59 |
| Your knight fell off | 58 |
| Your chariot was wrecked, or somebody was knocked out of it | 57 |
| A quest failed | 56 |
| Wages went unpaid | 55 |
| A quest succeeded | 54 |
| A trip down [the hole](delve.md#in-a-real-house) worth printing | 54, or 72 for the deepest yet |
| New land | 53 |
| Two of your own knights rode against each other | 50 |
| You wrecked somebody else's chariot, or knocked them out of it | 52 |
| Came second | 48 |
| Held a bridge for a while (two challengers or more) | 46 |
| Somebody else was the best house at a stage | 45 |
| Knocked somebody off, without winning the competition | 42 |
| Two of yours became friends, which is for good | 41 |
| Your house lost, house against house | 40 |
| A knight left, joined, or went home early | 38, 36, 30 |
| A knight asked for more money, or left the infirmary | 20, 18 |
| Nothing at all | A quiet week gets a story too |

- A story with a headline written for that very competition, or that kind of quest, gets 6 more. That is how the pigs
  make the front page.
- The same kind of story as last week's lead loses 12, so the front page moves about.
- A headline or ad stays away for eight weeks while there is another to use. After that, the one unused longest comes back.
- Nothing is told twice in the same words in one paper. If every line for a small story has gone already, that story is left out.
- If a fall or a quest hurt somebody, the story says for how long.
- **Draft, #376.** The [goose rescue](quests.md#something-took-the-goose) has its own headline for each
  ending. Watch the fight opens this week's rescue or Something in the Woods from the foot of the paper.
  A death below still has the page to itself.

**Draft:** the scores and words for the season, the best house, the plume, the new knight, the land and the friends are first
guesses, and so are the extra lines for the melee and the castle.

At a season's end the page opens with the season, all told. Where you came and who won it are first in the list. If you won it, that
story goes above even the list.

The same week always prints the same paper.

## The last pigeon

**Draft, #401.** On a stage night the windows light up and a pigeon brings the new [season table](season.md)
to the paper. Watch your crest and one neighbour. The two strips change places if one house has passed the other.
Afterwards you can still read both old and new places, the totals and the neighbour’s reply. Tap the picture,
the table or **Skip** to finish. **Back to work** and the other actions work from the first frame.

- The clerk uses the Calendar’s order before and after the completed stage. Points come first, then events won.
  If those match, the clerk favours you. Nobody moves on the first table. An entry worth zero still counts.
- Look for the highest house that passed you, or one you passed. If you held your place on level points,
  hear from the other side of that tie. Otherwise it’s the house just ahead, or the runner-up if you lead.
- The opening four weeks, a week without a stage, a loss of horse, house, villager or knight, a rescue and the
  [Long Table](season.md) get no delivery. With a decision due, the headline comes first and the table is still.
  Reduce Motion shows the final picture at once. All the news is there with sound off.
- The house settles and saves the week before the flight. The picture has no part in paying anyone or
  advancing the village clock. A failed save keeps the usual **Try again**. Leaving the page ends the flight.
  Come back through **Post → The Crier** for the still table below the headline.

### Try week six

The [practice save](../../src/labs/knights/story/results.ts) starts with seed **141**, Briarwood in Lastlight Teal.
Stay home for three weeks. In week four send Pip alone to the joust, **Aim high** on the first pass and leave
the rest to the riders. End week five. The checkpoint is here, with **337 crowns**.

In week six tap **Next week**, then **End the week anyway**. Grubb scores five in the Popinjay and seven
in the lists. House Grubb goes from seventh to third on 13 points. Briarwood drops from fifth to eighth on
one point. Watch it, skip it or reopen the house during the flight. Each time it’s week seven, **312 crowns**
and the same results in the Calendar. End that week and there is no pigeon.

The two rows come from [the clerk](../../src/knights/crier/results.ts) and the replies from
[the neighbours](../../src/knights/crier/pigeonWords.ts). The [game checks](../../tests/knights/results.test.ts)
and [phone walk](../../scripts/e2e-webkit/house/results.mjs) use that same house.

## The sporting press

**Draft, #377.** After a stage the Crier may spend one small ad’s worth of space on sport. It uses the spare
half of a row where possible, or sits beside the remaining ads. The three news places and the books stay as
they were. No column in the first four weeks of a new game, on a quiet week, when a horse or house is lost,
or when a knight is missing below. A subject waits until it has dropped out of the last eight editions.

| Column | What prompted it |
|---|---|
| Wat and Geoffrey’s prediction | The first official table of the season, beside the very words put up on the wall in spring. A season without a forecast gets none in hindsight. |
| Over the fence | A rival who actually met one of yours in the joust has a word about the result. |
| Transfer rumour | The pie queue wonders whether the losing house might buy the winner of the final. Both must be rivals, and neither rider may be in this week’s register of moves. Completed deals still go in Comings and goings. |
| The Crier’s form book | Most events won over the last two completed stages, counting equal records as joint places. It prints a house whose wins and position both improved, with its official place alongside. |
| Team of the week | The two named finalists from the joust, picked to ride together for once. |

Walkovers and masked or passing riders get no quotes. The reporter takes colours from the draw and names from
the houses on the day. The page keeps each portrait, so even a sale at court leaves this morning’s paper alone.
The [postcard](postcards.md) keeps the column’s words. If a knight with [a ladle](delve.md) wins a jousting
competition, the existing win story can mention it. The knight must have ridden and won a bout with it fitted.

The sporting desk reads completed stages, public bouts and moves, and the spring forecast. It never asks about
a bid, a letter or a private grievance. The editor is in `src/knights/crier/sport.ts`, with lines in `words.ts`.
`tests/knights/sporting.test.ts` follows a seeded house through the short year and its first full season.

## The hole

Everything under Barrow Hill is one event, so a week has one story out of it at most: that somebody was left, never a joke about the rest of that trip beside it.

**When nobody went back for somebody,** the paper has that one story, and nothing else: no smaller ones, no small ads, no comings and goings. The week's books are under it as usual, so nothing is lost.
Both of its lines are plain, and should stay so. The face comes from the grave, because they have gone from the house: the story keeps their id.

The paper never says "dead", "dies" or "killed" about anybody, and a test looks. They "did not come back up".

## Adding a headline

Add a row to `HEADLINES` in `content.ts` under its kind of story. `on` keeps it for certain competitions or kinds of quest.
`TOKENS` lists the words in braces each kind may use, and the tests check them. An event with no headline of its own
uses the general ones, so a new competition works without any. The melee and the castle have four of each, because a house can
lose both in a day.

A line that fills in `{note}.` can take a note with or without its own full stop. Count things with `counted()` in
`src/utils/count.ts`, so nobody is ever owed "1 crowns".

## What it reads

- `printed()` calls `printCrier({ house, quests: quests.news, competitions, back, elsewhere, sport })` each new week. The week's lines come from
  `house.lastWeek`, and unpaid wages from `house.owed`.
- **To make a story out of a line in the books**, give it a `what` of its own that is also a story kind, and put any name or
  number its headlines need in `told`. The champions, the plume, the new knight and the rest are done like this.
- **The week's finished competitions** are kept until the week ends, and passed in. The week summary says a knight rode
  two and won one, but not who fell, into what, or who did it.
- The last eight editions are saved, and passed as `back`. An edition is plain data.
- `portrait` is the printed likeness. Older editions use `knightId` to find the knight if they are still here. A `lostBelow` gets its likeness from `delve.graves`.
- Headlines are in sentence case. For capitals use CSS, so screen readers still read words.
- `elsewhere` is "Comings and goings", a line or two about [the rival houses](houses.md#comings-and-goings). It is missing in a week when
  they did nothing worth printing. Those lines arrive already written, and don't compete with the stories.
- `report` is a quest's full account, for a tap. The full accounts of the week are `house.lastWeek.lines`.
