# The house game: how the pieces join

Step A6 of the [cut-over plan](cutover-plan.md). Code: `src/knights/game/` (rules, no drawing) and
`src/knights/ui/` (screens).

A game is one plain object: the house, plus one field for each system that has joined.
[`systems.ts`](../../src/knights/game/systems.ts) is the only list of them.

## Adding a system

1. Write `src/knights/game/yours.ts` with a `System` in it. `crier.ts` is the shortest example.
2. Add its field to `Game` and its name to `SYSTEMS`, both in `systems.ts`. That is the only shared file you edit.

| Part of a `System` | What it is for |
|---|---|
| `id` | Its field on the game, and its section in the save |
| `fresh(house)` | A new house, and any house saved before your system existed |
| `check(value)` | What is wrong with a saved section, or `null`. Runs on every load and save |
| `steps` | Its share of the week, placed by `WEEK_ORDER` in `src/knights/house/week.ts` |
| `morning(game)` | Once the new week has begun. The last system in the list goes first |
| `screens` | Its screens. Each has a place in [the menu](#the-menu). Each file loads when first opened |

Everything but a screen is pure: take a game, give back a new one. Add new fields so that an older save can miss
them, or raise `SAVE_VERSION` ([save.md](save.md)).

Anybody with something to ask the player comes to the [morning court](court.md), and needs no screen.
Anything a knight or a house should still hold against you next season goes in the [long memory](memory.md).

## Adding a screen

A screen is a file in `src/knights/ui/screens/` that exports `open(desk, about?)` and gives back `{ node, changed?, close? }`.
`settings.ts` is the smallest, `knights.ts` is a list with details. List it under your system's `screens`.

- **Give it a place in [the menu](#the-menu),** in `src/knights/game/menu.ts`: a row in one of the four groups, or a step if you only get to it
  from another page. `when` says whether there is anything to open yet. A test fails for a screen that was left out.
- **Pick it a week** in `opening.ts`, and give it a `hello` ([one new thing a week](#one-new-thing-a-week)).
- **`at: 'keep'`** gives it a button when that building is tapped, as well as its row in the menu.
- **`post(game)`** instead gives an `inside` screen a row at the top of the Post page, for anyone who writes to you.
  `waiting(game)` puts a dot on its place in the menu.
- **`notice(game)`** puts a button on the village's notice while something there is waiting for an answer. The
  [lodgers](lodgers.md) use it. [What goes where on it](#the-notice) is worked out for you.
- **Build it from `screen()`, `button()` and `picker()`** in `src/knights/ui/`. One gold button at most, in the bottom right.
- **The desk** is everything round it. `desk.set(game)` saves by itself. Call `desk.saveNow()` before showing the outcome of
  a choice, and take the choice back if it says no. `desk.tell('line')` is the steward, once per house. `desk.keep(game)` changes it without
  saving: the village uses it as the week goes by, because watching the week and skipping it come to the same.
- **After sending knights off, or after a competition, just go `home()`.** The village sees it and plays the ride out or home ([homecoming.md](homecoming.md)).
  An event at a stage goes straight to the contest: they are there already.
- **The village is always underneath,** and stops while another screen is up.

## The menu

Six buttons down the left (`src/knights/ui/rail.ts`), on every page and always in the same order: Village, Season, Knights, Keep, Post and Settings.
The middle four open a list. **Nothing in it comes or goes:**

- **Not yet:** the row has a padlock and the week it opens. Tapping it says so.
- **Empty:** the row says why, such as "Nobody hurt".
- **A dot** means something there wants an answer, or has never been looked at. Its group has one too.
- **The way back to the village is the Village button,** so a page only has a Back of its own when it goes back a step somewhere else.
- **A contest being fought has the whole screen.** The menu goes while one is up, and is back on the pages between.
  `gameStyle.ts` knows a contest by its outer class (`jl`, `oc` or `pj`), so a new sport's screen needs one of those or a line there.
- **Pages are narrower than the phone** by the menu's width, so a page's styles ask `@container kn-page (max-width: …)`, never `@media`.

## The Rivals page

`src/knights/ui/screens/rivals.ts` is the one page about the seven rival houses: riders, records, feuds and how
each house rides. It opens from the menu, the calendar and the keep once you have met a rival. The menu also opens it from the second spring for anyone who has yet to meet one. `rivalBook(game)` holds the facts, and it opens at
the rival a Matter of Honour would be with, or the house you have met most. `desk.go('rivals', id)` opens it at a
house or a rider.

Anything else about rivals joins it as a `RivalPart` in `src/knights/ui/rivalParts.ts`, so nobody needs a second page:
how they look today, a line under a rider or a house, a page of its own beside the houses, or a button to another screen.
So far: hats won and lost (`rivalHats.ts`), moods (`rivalMoods.ts`), the race to the Grand Tourney (`rivalRace.ts`, not there on the tour, opened by
`desk.go('rivals', 'race')`), [the golden shovel](delve.md#the-golden-shovel) from the second spring (`depthTable.ts`, opened by `desk.go('rivals', 'depths')`), and a button to the Masked Stranger's case once you have met them (`rivalStranger.ts`).

Everywhere else, `riderIn(game, competition, id)` gives back anyone at a competition ready to draw: in the hat they won,
and wearing their mood. The joust, the board, the dare and the other sports all draw what it returns. The entry screen lists who else is going with
`othersAt(game, offer, ids)`, which is always who really turns up. Every knight you send takes one of their places.

## Playing it

Open the game. The plain address and `#house` both lead here. Three slots, each with its own save. The file for each screen loads when it is first opened.

- **The first day unfolds:** Build comes first, on a sparring ring already in its best place. The notice and Next week
  come after it, or after 20 seconds. After that, [one new thing a week](#one-new-thing-a-week).
- **A minute in the village at 1× is one week.** At the end of it everyone waits for you to press Next week.
- **Closing the game anywhere is safe,** in the middle of a joust or any other contest included: each call is saved
  before it is shown.
- **If the phone won't save, the house stays open** and says why, and what would make room. Try again, or close without saving and go
  back to the last good save.
  The message has a strip along the foot, and every page and contest ends above it, so it never covers Settings or Back.
  On the shortest phones the contests drop a line or two to fit: whose turn it is in the Popinjay, and each move's hint in the odd ones.
- **After an update, a tab that was already open can't find pages it hasn't opened yet.** The house is saved, and a strip along the foot offers
  **Reload**. With no signal it says to try again instead. It asks the site which of the two it is, and not only the phone.
- **On an iPhone:** `npm run e2e:webkit -- --house-only` plays the first day in Safari's engine: finger sizes, the notch,
  sound on the first tap, three reloads in the middle of a joust, and Back. A pull request that only changes Knights code
  doesn't run it, so run it yourself after changing `boot.ts`, `shell.ts` or the styles.
- **Quests:** at most three knights can be out at once, so there is always a choice of riders. The
  Crier has a button to the ending when somebody comes home, or to a letter that wants an answer.
- **Postcards** of a win, a quest or the front page are made by a button on that page ([Postcards](postcards.md)).
- **Hiring** is reached from the barracks' panel or from Your knights ([Knights for hire](recruits.md)).
- **[A tourney of your own](hosting.md),** once a season, is behind the keep from the second season. [The showground](hosting.md#the-showground) it is held on is a page
  you get to from there, from the keep and from the plot it stands on.
- **[Claims on land](land.md#claims)** are behind Your land, from the third season. In the weeks something can be done, the village's notice goes there too.
- **[Houses that fall](land.md#houses-that-fall)** show how safely they stand on Your rivals, with the button to lend them money. A part of that page gets the desk for its `house`, and can add a word to the list with `brief`.
- **[Losing your own house](land.md#losing-your-own-house)** is behind Your land. While somebody else has the keep it is the borrowed barn, and the village's notice goes there.
- **[The Armoury](armoury.md#the-armoury-page)** is where horses and gear are bought, mended and made better.
- **A melee or a castle is one screen from the entry desk to the prize-giving.** Every beat is saved before it is shown, and coming
  back to one part way waits for you to press Play.

## The notice

**Draft:** the order, the four rows and what counts as standing are first guesses for Leon. `boardNow(game)` in `src/knights/game/board.ts` works it out.

1. **One card,** bigger than the rest: the contest you are halfway through, or this week's stage. It is in the host's colours, with their face and name,
   or yours when you are the host. The Grand Tourney has its cup. After the last event it says "How it ended" until you have looked.
2. **What ends this week,** by the same list as [what is still undone](#what-is-still-undone). It is never folded away.
3. **What is new.**
4. **"Whenever you like",** one row that unfolds: anything that will still be there next week. It is only used for two or more.

- **At most four rows come before the fold,** the card included, unless more than that end this week.
- **A standing offer** is news for its first week or two, then goes in the fold. `KEEPS` says which screens those are, and for how long. A new screen that
  only ever says "you could" belongs in it.
- **"How it ended"** is `seen` on the trip in the save. A save from before it has not been seen, so it shows once.

## What is still undone

Next week ends the week at once if nothing is lost by it. Otherwise a card lists what would be, and what happens to each. A row
goes to the screen that sees to it, **Not yet** (or Back) goes back to the village, and **End the week anyway** does.

The list is `undone(game)` in `src/knights/game/undone.ts`, in this order:

| What | When it is on the list |
|---|---|
| [Somebody left behind](delve.md#left-behind) | It is the week they can be fetched, and nobody has got them. Always first |
| [The hole](delve.md#in-a-real-house) | Yours are down it, for the season's trip or to fetch somebody |
| [The hand](delve.md#the-hand) | The smith is waiting for an answer. A hook if the week ends first |
| A competition | You are halfway through one, or could still enter one |
| A claim on your land | It is ridden this week, nobody has, and somebody could |
| A stage of the tour | Nobody has set off, your own gates are shut, or there are events left that your wagon has the kit for |
| The road | Something is in your way, and nothing has been done about it |
| Promises and oaths | They break as the week ends |
| The morning court | It is somebody's last week to wait |
| Contracts | It is the last week of the season, and somebody who would talk has nothing signed |
| Letters | Your liege wants an answer, a neighbour is about to give up, or somebody on a quest has asked what to do |
| Grain | There isn't enough for this week of winter, and you could buy it |
| Your invitations | Your own stage is next week, they haven't gone out, and you could afford the smallest purse |
| The gate | A lodger is about to give up |
| Your people | They are at the gate today, and nobody has been out to them |

- **Only what can't wait.** Somebody at court with another week to wait stays on the village's notice and is not on the card. Nor
  is anything you are free to ignore, such as the quest board, the horse dealer, building or hard training.
- **Only what you can still do something about.** A stage with nobody fit to go is not on it.
- A new system that takes something away as the week ends adds a row there.

## One new thing a week

The weeks are first guesses. They live in `OPENS` in `src/knights/game/opening.ts`, except the last two, which are in the
liege's and the lodgers' own tuning files. A test keeps any two from landing in the same week.

| Week | New |
|---:|---|
| 1 | Building, and one competition: the goose |
| 2 | The calendar, a knockout, and a second joust beside it |
| 3 | Your knights, and competitions of every other kind |
| 4 | The first Quarter-Day, and the [armoury](armoury.md#the-armoury-page) to dress for it |
| 5 | Quests |
| 6 | Hiring |
| 7 | The Post. The horse dealer is on the notice too |
| 8 | The [morning court](court.md) |
| 9 | The liege's first decree |
| 10 | Lodgers, unless a quest brings one home sooner |
| 11 | [Feasts](feast.md) |
| 12 | The Grand Tourney |
| 13 | A tourney of your own: the first week of the second season |
| 14 | Strangers who want an oath ([small print](recruits.md#oaths-with-small-print)) |
| 15 | Rooms in the keep |
| 16 | [Pages and a coach](pages.md) |
| 17 | [The hole under Barrow Hill](delve.md#in-a-real-house), and the mound behind the keep |

- **A new place in the menu has a dot until it is first opened.** Give a screen `hello: 'line'`, one of the steward's in `steward.ts`: he
  says it as the screen first opens, and the dot goes. Something new inside a building has a row on the village's notice instead.
- **The page of [silly trophies](trophies.md)** opens in week 4 too, with the first stage, because the stage's page leads to it. Nobody announces it, and it never has a dot.
- **The steward's line never covers what you came to read** (**Draft**, for Leon to try). On a page it has a row of its own under the title
  bar, everything below moves down for it, and it goes after 6 seconds or at a tap. In the village it stands at the left, clear of the
  notices, until a tap. In a contest it goes as soon as you call (`desk.tell(null)`), and in a joust after 4.5 seconds anyway, because
  on a small phone it hangs over the rider it says to watch. A tap in its first 0.9 seconds doesn't count, but it still goes 2.5 seconds
  later. Only `translateY` is ever animated on it: anything else crashed WebKit 26.0.
- **The Crier comes to you every week.** To read it again, it is under Post.
- **A second house starts the same gentle way.** The storyboard wanted everything there from the start for that one. Not built.

## The banner

The pattern, badge and motto are the `banner` system. How to draw your knights under it is in [banner.md](banner.md).

## The rules this step added

- **Season 1 opens the same way for everybody:** Trial by Joust in week 1, the Pig Fair Tilt in week 2, then [the tour](season.md)
  ([first ten minutes](first-ten-minutes.md)).
- **A competition with no screen is never on the calendar.** `playable()` in `competitions.ts` decides. To add one that
  isn't a joust, put its sport in `ON_SCREEN` there and an opener in `OPENERS` in `src/knights/ui/screens/contest.ts`.
- **One competition at a time.** Finish one before you enter the next that week.
- **Between two jousts comes [the tent](competitions.md#the-tent-between-rounds),** with time for one job.
- **Walk out halfway and your knights finish without you** when the week ends.
- **The twist of the day** is named on the calendar from the season's first day, and explained on this week's cards and
  the entry page. The chances shown there already count it ([competitions](competitions.md)).
- **Riding tires knights,** and rivals too. The words are on the entry page and Your knights ([tired legs](competitions.md#tired-legs)).
- **A week is a stage or a week at home.** `stageNow(game)` says which, and `season.md` has [the rules](season.md).
- **The season's calendar is saved** when the season starts, so an update can't change it halfway.

## Following one rider through a week

For [the art review](https://github.com/ch-leon/knights-of-brackenford/issues/220), start a new house
and repeat with an established one. Note the recruit's identity, colours and mount on the board.
Find the same knight in town, equip a different horse and check the entry, ride and return. Compare
the equipped horse with the entry record. The recruit's original horse stays on their profile data.

Record the purse before and after the prize, then reload and check the saved event and knight.
Replay, fast tapping, skipping a return, hiding the page or retrying a failed save must never settle
the same prize twice. Use disposable saves for these checks. See [phone comfort](phone-comfort.md)
for the motion and frame checks.
