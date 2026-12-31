# The Brackenford Crier

The week's results as a village news sheet instead of a table: one big story, up to two small ones, what the week
did to the purse, and three small ads. It comes to you at the start of every week.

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

- `printed()` calls `printCrier({ house, quests: quests.news, competitions, back })` each new week. The week's lines come from
  `house.lastWeek`, and unpaid wages from `house.owed`.
- **To make a story out of a line in the books**, give it a `what` of its own that is also a story kind, and put any name or
  number its headlines need in `told`. The champions, the plume, the new knight and the rest are done like this.
- **The week's finished competitions** are kept until the week ends, and passed in. The week summary says a knight rode
  two and won one, but not who fell, into what, or who did it.
- The last eight editions are saved, and passed as `back`. An edition is plain data.
- `knightId` on a story is whose portrait to draw. It is null when there is nobody to draw. For a `lostBelow` they are in `delve.graves`, and not in the house.
- Headlines are in sentence case. For capitals use CSS, so screen readers still read words.
- `elsewhere` is "Comings and goings", a line or two about [the rival houses](houses.md#comings-and-goings). It is missing in a week when
  they did nothing worth printing. Those lines arrive already written, and don't compete with the stories.
- `report` is a quest's full account, for a tap. The full accounts of the week are `house.lastWeek.lines`.
