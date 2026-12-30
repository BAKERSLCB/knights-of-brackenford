# A tourney of your own

**On [tour](season.md), yours is one of the eight stages.** It has a week of its own, whether you plan it or not. You choose the two events before the
joust from whatever you have somewhere to hold, and everything below but the event and the day. It counts for the table like any other,
you need no wagon, and the prize you put up is for the joust. If you send no invitations, it is held plainly, with no gate: the first two of the
popinjay, the melee and the castle that you have a site for, then the odd ones. The rest of this page is
as it was before, and still true for a season that began then.

From its second season, your house can hold its own tourney once a season. You pick the event, the twist, the prize, the price of getting in
and something to look at. Tap the keep in the village, then **Host a tourney**. Every name, line and number here is a
**draft** that Leon has not agreed yet.

- Rules: `src/knights/hosting/`. Numbers: `tuning.ts` there. Words: `content.ts`.
- In the house game: `src/knights/game/hosting.ts`. Screen: `src/knights/ui/screens/hosting.ts`.
- The picture: `src/art/knights/village/showground.ts`.
- Tests: `tests/knights/hosting.test.ts`. The survey below: `HOSTING_SURVEY=60 npx vite-node tests/knights/hostingBots.ts`.

At your own stage the best house to beat you takes its [silly trophy](trophies.md) back, if you have it. At any other, only the host can.

## The showground

Somewhere to hold it, built a piece at a time from the second season. Invitations need a field and lists, and each event needs its site, all up by the
day. Pies, poetry and the dragons only need a barn. Every number is a **draft**.

| Site | Crowns | For | Half price with |
|---|---|---|---|
| Camping field | 30 | Seven houses to sleep on. Takes a grazing plot of yours with nobody on it | |
| Lists | 80 | The joust | A tiltyard |
| Melee ring | 60 | The melee | A sparring ring |
| Butts | 40 | The popinjay and the hat shoot | Archery butts |
| Mock castle | 120 | The castle. 30 crowns to put it back up after each storming | |
| Track | 180 | Chariots. Takes a second grazing plot. Not offered until chariots can be played | |
| Stands, then bigger stands | 120, then 240 | Room for 600, then 1,200. On the grass there is room for 300 | |
| Stables and kitchens | 100 | One more star, and a proper supper | |

- **Each takes a week,** as many at once as you can pay for, and costs nothing to keep.
- **No family or old knight can be given a plot with a field or track on it.** One already living there keeps it, and the page says who. Giving away
  the only plot a field could go on says so first, at court and in the village.
- **The field can be moved** for nothing to another empty grazing plot, except in the week of your own stage. If you lose the plot the field goes
  with it, and everything else waits in the barn for the next one.
- **You see it** on the plot in the village. Tap it for the page.
- **A house from before this,** once hosting is open to it, has lists, whatever its last two events are held on, and a field if a grazing plot is empty.

Rules, prices and words: `src/knights/grounds/`. In the game: `src/knights/game/grounds.ts`. Screen: `src/knights/ui/screens/grounds.ts`. Drawings:
`src/art/knights/village/grounds.ts`. **To ask about it:** `canHold(game, event)`, `stillNeeds(game)` and `whyNotBuild(game, site)`; `plotsTaken(game.grounds)` for the
land it is on. What an event is held on is `SITE_FOR` in `content.ts`. Tests: `tests/knights/grounds.test.ts`.

**Why:** late seasons leave a house with money and nothing to do with it. The biggest prizes cost far more than the
gate brings in, and pay in renown.

## How it goes

1. **Send the invitations.** The house needs 20 renown and the whole cost up front. The day is next week, or the week
   after if next week has a main event (4, 8 or 12).
2. **It goes on the calendar** beside that week's other competitions. One of your own knights can enter, free.
3. **Count the takings.** The crowd pays, the attraction goes well or badly, and the day gets one to five stars. If you
   sent nobody, it is held without you when the week ends.

## The choices

| Choice | What it does |
|---|---|
| Event | A knockout, all ride all, hold the bridge, pies, dragons, poetry, hats or the parrot. Each borrows a competition's rules |
| Ground, on tour | Firm for nothing, soft or fast for 20 crowns. [What each does](season.md#the-ground) is the same for all eight houses |
| Twist | Seven a host could be behind, for the three jousts only. Nobody can order fog |
| Prize | 100, 300, 700 or 1,500 crowns. A better one draws better riders, a bigger crowd and more renown |
| Getting in | Free (most people, one more star), 1 crown, or 2 crowns (fewer people, one less star) |
| To look at | Nothing, pie stall, minstrels, a judging bear or a real dragon. The chance of it going wrong is shown first |

On tour there is also **supper**: bread and cheese for nothing, or a proper supper for 30 crowns (a third less with the Mossops) and 6 sacks out of the
winter's grain. It needs the kitchens. The page says what it leaves for the winter, and asks again if families would go short.

- **Every star is listed** before you send anything: the prize (1 to 4), getting in, something to look at, one for the kitchens and one for a proper supper,
  less one if a quarter of the crowd or more is turned away. Never more than five, or fewer than one.
- **The crowd stops at the room there is,** and the page says how many go home. They pay nothing and are worth no renown. Stands that go up after the
  invitations went still count on the day.
- **The page and the day agree** on everything but the weather and whether the attraction goes wrong. `forecast` and `countUp` in `hosting.ts` are held to it by a test.
- **Your tourney has a name of its own,** from 0 to 5. After each one it moves one step towards that day's stars. A
  better name brings a bigger crowd. 700 crowns needs a name of 1, and 1,500 needs 3, or nobody believes you'll pay.
- **What your own knight wins stays in the house,** so a good knight makes a cheap tourney.
- **It doesn't count elsewhere:** no points in the race to the Grand Tourney, no earned names, and no keep rooms. You
  could otherwise buy them all.

## What a show leads to

By its stars, for a stage of the tour. A stage held plainly, with no invitations sent, leads to nothing.

| The show | Stars | What follows |
|---|---|---|
| Good | 4 or 5 | Next season you choose your week, two of the first strangers at the gate are a class better, and one more family than usual may ask to stay. Every house likes you a little more |
| Ordinary | 2 or 3 | Only its name moves |
| Bad | 1 | 10 renown and a quarter of the gate lost, and the two houses who like you least like you less |

- **Choosing your week** is on the season's first morning only, on the hosting page: any stage week but the first. The last before the Grand Tourney draws a
  quarter more people, whoever put you there. Everybody else keeps their order.
- **Two bad shows running** and last season's best house has your stage next season, or the second best if that was you. It is yours again the year after.
- **With no field or no lists,** or no keep, as the week before your stage ends, it goes the same way, and anything you had paid comes back. Next week warns you in the last two weeks, if there is anything you can do about it.
- **When it is elsewhere** you go to it like any other. They hold what they like, on their own ground, so one house has two stages that season.
- **Whoever copies you** still copies what you last held.

The rules: `gradeOf` and `lostStage` in `src/knights/hosting/hosting.ts`, numbers in `HOSTING.after`. In the game: `mayChoose`, `chooseWeek`, `goesElsewhere` and `nowhereYet` in
`src/knights/game/hosting.ts`, and `lastTime`, `wentWell` and `standsIn` in `shows.ts` beside it. **`yourStage(game)` can be null in any season,** so ask before you use it.
Tests: `tests/knights/afterTheShow.test.ts`.

## Tilting it your way

A host is expected to help their own a little. One row on the page, for the joust at your own stage, and you may choose more than one:

| Tilt | What it does | How far | Worth |
|---|---|---|---|
| All fair | Nothing | 0 | |
| A kind draw | Your champion meets the worst jouster first | 1 | 1.4 to 3.3 |
| Their end is wet | Whoever meets your champion is hit 6 times in a hundred more often | 1 | 1.1 to 1.7 |
| A word with the judge | A pass that would be level goes to yours, by a point | 2 | 1.6 to 2.2 |

"Worth" is in wins of the whole joust out of a hundred, for a house that wins 6 in a hundred of them up to one that wins 21. All three together are worth 4 to 7. Over
12,000 stages for each: `TILT_DAYS=600 npx vite-node tests/knights/tiltBots.ts`.

- **How far it goes adds up.** 1 is good manners and nobody ever notices. At 2 there is a 25% chance that somebody does, and at 3 or more 55%. The page says so first.
- **Being noticed is a scandal:** two stars off whatever the day was worth, 12 renown, and all seven houses like you less. Each remembers it for good (`scandal` in
  [the long memory](memory.md)), the Rivals page says so, and the Crier prints it above nearly everything. If that leaves one star it is a bad show as well.
- **The herald watches your next show,** whichever season that is, and it has to be all fair.
- **With none of yours in the joust** nothing is tilted, and there is nothing to notice.
- **It only touches jousts with one of yours in,** and the odds before you enter count it.
- **The spec had the wet end as soft ground for everybody's first joust.** Soft ground only troubles fast horses, so that was worth 0.2, and it is its own effect instead.

What each does: `src/knights/tourney/tilt.ts`, kept on the offer as `hosted.tilts`. How far, who notices and what it costs: `HOSTING.tilt`. Whether anybody notices is rolled from the
offer's seed in `countUp`. Tests: `tests/knights/tilts.test.ts`.

## Does it use up the money?

Sixty of each, with the house's best knight riding in it. Crowns after everything, own winnings included, then renown, then stars:

| House | 100 crowns, 1 to get in, pies | 300, 1 to get in, minstrels | 700, 1 to get in, nothing | 1,500, 1 to get in, nothing | 1,500, free, dragon |
|---|---|---|---|---|---|
| New: 40 renown, name 0, room for 300 | +6, −5, 1.0 | −82, 16, 2.8 | not yet | not yet | not yet |
| Settled: 150 renown, name 1, room for 300 | +65, −4, 1.0 | −13, 18, 2.8 | −337, 21, 2.6 | not yet | not yet |
| Known: 350 renown, name 3, room for 600, a proper supper | +250, 9, 2.8 | +270, 25, 4.8 | −37, 28, 5.0 | −802, 37, 5.0 | −1,582, 38, 5.0 |
| Famous: 600 renown, name 5, room for 1,200, a proper supper | +436, 12, 2.8 | +579, 31, 4.8 | +400, 36, 5.0 | −101, 51, 5.0 | −1,432, 53, 5.0 |

- **A new house about breaks even,** and a known one makes 250 or so, so the first pieces of the showground come back in two or three seasons.
- **The cheapest show is a bad one** until there are kitchens. It makes a few crowns, and loses renown and next season's goodwill.
- **The biggest ones still use money up,** by as much as about 1,600 crowns.
- **A famous house with everything built can make up to about 750 a season.** Getting there costs 790 crowns in building, and years of good shows.
- **Nobody has to hold one.** What never hosting costs is in [the balance notes](balance.md#hosting-properly).

## Adding to it

- **An event:** add a row to `EVENTS` in `content.ts`, named after the competition whose rules it borrows. One the game
  has no screen for isn't offered.
- **A twist:** add its id to `ARRANGED` in `content.ts`.
- **An attraction:** add its words to `EXTRA_TEXT`, its numbers to `EXTRAS` in `tuning.ts`, and draw it in `showground.ts`.
- **Reading an offer:** a tourney of your own is an `Offer` with `hosted` set. Take its prizes, fee and entry rules from
  `numbersOf(offer)`, and its name from `textOf(offer)`, both in `src/knights/tourney/offer.ts`. The tables in
  `tuning.ts` and `content.ts` describe the competition it borrows from, so they are wrong for it.

## Open, for Leon

- Is the second season the right time for it? It takes week 13 in the game's one new thing a week.
- A famous house with everything built makes money from its stage, up to about 750 crowns a season. Is that too kind?
- Is one knight of your own the right limit? With three, a famous house made about 500 crowns a time.
- Should winning your own tourney count towards the Grand Tourney after all?
