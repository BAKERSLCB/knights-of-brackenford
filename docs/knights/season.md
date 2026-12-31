# The season: a tour of the eight houses

**Decided** by Leon, 28 and 29 December 2026: a season is made of stages, each held by one house, with a week at home before every
one. You take a wagon, you may skip any stage you like, and you hold one yourself. The names, numbers and jokes are **drafts**.
Steps 1 and 2 of six are built: the tour, and [the road](road.md). [The evening before a stage](camp.md) and [going straight on](onward.md) are in too. The rest is [written up for building](tour-steps/README.md), and what isn't here yet is [at the end](#not-here-yet).

- Who comes, what is held and what it is worth: `src/knights/tourney/stage.ts`. Numbers: `TOUR` and `STAGE_NUMBERS` in `tuning.ts` there.
- What your house remembers: `src/knights/stages/`. Numbers in `tuning.ts`, words in `content.ts`.
- In the house game: `src/knights/game/stages.ts` (going, sitting out, settling up) and `tour.ts` (questions only).
- Screens: `src/knights/ui/screens/stage.ts`, with `wagon.ts`, `tourTable.ts` and `ties.ts` in `src/knights/ui/`.
- How long a season is: `src/knights/house/time.ts`. **Never divide a turn by a number of weeks. Ask there.**
- Tests: `tour.test.ts`, `ground.test.ts` and `time.test.ts` in `tests/knights/`. `onTour.ts` beside them gets a test to a stage.

## The year

| Season | Weeks | What is on |
|---|---|---|
| The first | 12 | Trial by Joust, the Pig Fair, then stages in weeks 4, 6, 8 and 10 and the Grand Tourney in week 12. Each stage adds one new thing: the joust, then archery, the melee, and whatever the host likes. You hold nothing |
| Every other | 18 | A stage every even week, one at each of the eight houses, and the Grand Tourney in week 18. Odd weeks are at home |

- **The hosts come in a new order every year,** all known on the first day. Yours is never the first.
- **Everybody rests over the winter,** so week 1 starts with fresh legs.
- **Anything that comes once a year** (harvest, winter, talks about contracts) keeps its place in the year: `weekFor()` turns a week of a short season into this one's.

## A stage

Three events in one day, the joust always last. Every house sends one entry to each: one champion, or one team.

| Host | Holds, besides the joust |
|---|---|
| Lady Marrowfat | Archery and [pairs](pairs.md#pairs-on-the-tour). In a first season, archery and the melee |
| Lord Lull | Archery and one against one |
| Lady Catchpole | The castle and one against one |
| Lady Blunt | [The chariots](chariots.md#on-the-tour) and [beasts](beasts.md#on-the-tour). In a first season, the castle and the melee |
| Lady Strake | The chariots and beasts. In a first season, archery and the castle |
| Lord Grubb | Whatever you held last time |
| Lord Oddwick | An odd contest, and another that is a secret until you are there |
| You | Your choice of two ([hosting](hosting.md)) |
| The Grand Tourney | The melee and the castle. It belongs to nobody |

- **The joust** is a knockout for eight champions, so three jousts win it.
- **The melee and the castle** are eight teams, house against house, in three rounds. You fight yours, and hear how the others went.
- **One against one** is a knockout on foot, [Last Knight Standing](pairs.md#one-against-one), for one knight a house. A first season has it once, in week 10.
- **Pairs** is the same for two knights a house, side by side, [once a season](pairs.md#pairs-on-the-tour).
- **Beasts** are the Beast Pen: one knight a house, each alone with the same boar, wolves or bear. The best of the eight wins. There are none in a first season.
  **Draft.** [Gerald the Unbeaten](beasts.md#gerald-the-unbeaten) returns to Lady Blunt’s Pen each season until a knight makes him bow.
- **The chariots** are two heats of four and a final, with a crew of two from each house.
- **Nobody does more than two events in a day** (three with a dressing-up room), and the second is done Tired at best.
- **The entry page picks for you** (`src/knights/game/picks.ts`, a **draft**): a full team for the melee and the castle, as far as the purse goes, and as few as it takes for anything else.
  It leaves out anybody Spent, and anybody it would break your word to, unless it can't make up the number. Somebody is kept back for the last event if nobody else could ride it.
- **A long shot is put another way.** Where winning a whole knockout is under 10% likely, a knight's button says how the first one looks, such as "About even against Fenella".
  The number is at the foot of the page. The 10% and the four ways of putting it are first guesses (`oddsText` in `src/knights/ui/words.ts`).
- **A rival house keeps its best jouster for the joust,** and picks the rest by who is good at it and rested.
- **The pages say where points came from:** what the next one is worth before you ride it, how far you got, and under each house what every event paid it
  (`src/knights/ui/tourTable.ts`). If a lame horse is what ended your joust, the prize-giving says so.
- **There is a [silly trophy](trophies.md) in it,** between you and the host. The page says before you decide whether it is theirs, or yours to lose by going.
- **Sit any event out** and it goes ahead with some locals in your place, who score for nobody.

## The ground

Every stage is ridden on something, the same for all eight houses. It is kept on each offer (`Offer.ground`, left out when it is firm), so the odds you are shown count
it already. The rules and words are in `src/knights/tourney/ground.ts`, and the numbers are `GROUND_NUMBERS` and `PLACE_NUMBERS` in `tuning.ts` there. All of them are **drafts**.

| Ground | What it does to a joust | The right horse wins | The wrong one |
|---|---|---:|---:|
| Firm | Nothing | | |
| Fast | Fast horses are harder to hit. Spurring tires heavy ones twice as much | 52.2 in 100 | 49.9 |
| Soft | Fast horses are no harder to hit than any other. Heavy ones hit as hard as ever | 51.6 | 48.7 |
| Deep mud | The same as soft, and spurring tires fast horses twice as much | 51.7 | 48.8 |

Those are Plain sets picked at random, equal knights, 8,000 jousts each: `GROUND_RIDES=8000 npx vite-node tests/knights/groundBots.ts`. The most the ground moves any pairing
is 3 points in Plain and 4 in Master. A steady horse never minds: spurring never wears it out, whatever it stands in.

| Host | Their place |
|---|---|
| Lady Marrowfat, the Grand Tourney | Firm |
| Lord Grubb | Whatever yours was last time |
| Lady Catchpole | Deep mud |
| Lord Lull | Firm. The final joust is ridden into **a low sun,** so nobody can read a tell, and there is nothing to spy on |
| Lady Strake | Fast. **Stabling is 4 crowns** for each horse you bring, one for each knight and one for the spare. If you can't pay all of it she takes what you have. The other houses pay too |
| Lord Oddwick | A new one every year, and **he doesn't say** until you are there. His own riders don't know either |
| Lady Blunt | Fast. **The crowd is rough:** a hurt lasts a week longer, one time in four |
| You | Firm, until you can [choose it](tour-steps/hosting.md) |

- **Where it is said:** the calendar, the stage before you go, the week at home before it, the entry page, and beside each horse when you get ready (`src/knights/ui/ground.ts`).
  Every one of them asks `placeNotes()`, which is what keeps Lord Oddwick's to itself. **Never show `offer.ground` without it.**
- **Only the joust takes any notice.** Anything on foot and archery ignore the ground and don't mention it. A rough crowd counts for all of them.
- **Rival houses choose horses for it,** as soon as they know it: [their things](armoury.md#the-rivals-things).
- **It colours the field** (`src/knights/joust/fields/underfoot.ts`): dust, damp, puddles or a low sun. It is painted once, before anybody rides.
- **In an old save** there is no ground on this season's calendar, so all of it is firm and every joust goes as it would have. The next season has it.

## Points

| Finished | 1st | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th |
|---|---|---|---|---|---|---|---|---|
| Archery, beasts, the chariots and the odd contests | 10 | 7 | 5 | 3 | 2 | 1 | 1 | 0 |
| The joust, one against one, pairs, the melee and the castle | 10 | 7 | 4 | 4 | 1 | 1 | 1 | 1 |

Double at the Grand Tourney. The best house at a stage gets 12 renown. After the Grand Tourney the first three of the season get
900, 350 and 150 crowns, and 60, 25 and 10 renown. More events won settles a tie, and you get the last one.
[The Crier](crier.md) says who won each of them, and if the season is yours [the ride home](homecoming.md#coming-home) is the biggest of the year.

## The title sums

From the third-last stage on (`STAGES.sums`), the steward says at the top of the stage page what you need: "Win the castle and you go top." **Draft:**
the words, and when it starts.

- **It is always true.** `whatYouNeed()` in `src/knights/stages/sums.ts` works it out from the points banked and every place still to be won, with
  the Grand Tourney's counted double. A test holds it against every way a few small seasons could end, and against whole seasons as they are played.
- **It asks for the least that will do:** one event before two, second place before first. If that isn't enough by itself, it names the house in the
  way and how far they may get.
- **It is done again after every event,** including each one at the Grand Tourney.
- **Can't win the season?** Then it says what is left: a place that pays, the gold plume, or one house to finish above. Before the last event
  of all it also says whom to cheer for, which is whoever is still in it and likes you best.
- **The table** strikes through a house that can no longer win. A small arrow says who has gone up or down since the last stage, all season.
- **Going without** counts as nothing: an event you can't enter, or left the kit for at home, is never part of what you need. Only what is shut for
  good counts. A chariot race still counts while you could buy a cart, and so does everything after a road or a week in tents.
- **No secrets.** Lord Oddwick's hidden event is "the secret one" until you are there.
- In the game: `src/knights/game/sums.ts`. The words: `src/knights/stages/sumsWords.ts`. The line: `src/knights/ui/sums.ts`. Tests: `sums.test.ts` for the sums, and
  `titleRace.test.ts`, which holds everything he says against how whole seasons really end. Nothing is saved.

## The gold plume

Every joust on the tour counts for whoever won it: **a point for the joust, two at the Grand Tourney, and one more for putting somebody on
the grass.** Whoever has the most after the Grand Tourney wears a gold plume all next season, in every drawing of them.

- **The table** ("The best jouster") shows the first five and your own best, on the stage page and the calendar. It says how the points were made.
- **Fewest falls** settles a tie, then yours goes first.
- **Winning by default is worth nothing,** and a passing stranger can be beaten for a point but isn't listed.
- **If it is yours:** 20 renown for the house, they [like you better for it](loyalty.md), and there is a [postcard](postcards.md).
- **It goes with the knight.** Sell them and the plume leaves too. A rival who wears one costs [a fifth more](houses.md).
- **The race to the Grand Tourney** is hidden on the Rivals page while there is a tour: it was the old calendar's table.
- Counting: `src/knights/stages/plume.ts`. In the game: `src/knights/game/plume.ts`, where `hasPlume(game, id)` says who wears it.
  The feather: `src/art/knights/plume.ts`. Numbers: `STAGES.plume`. Tests: `plume.test.ts`. A save from before it starts counting from its next joust.

## The Long Table

After the Grand, the eight houses hear the standings from last to first over supper. The cup goes round once. The herald reads the table and
Gold Plume already settled by the tour, even if you stayed home. **Skip supper** goes straight to the season paper. The champion still gets
the ride home. The new season is already under way.

- **Fall of the Year** shows the last pass of one actual fall of yours, with the riders, kit, ground and calls from that day. Sudden death
  comes first, then the first pass, then the widest gap on points. An equal fall leaves the earlier one in place. Before the smith or the
  hat collector gets to work, a better fall is held aside until the horse news arrives. If a horse died at that event, the old film stays.
  No qualifying fall means no replay.
- **Knight of the Season** is your call. Pick one of your knights and give the award, or pass it over. The favourite makes a face if passed
  over for somebody else. The Calendar and the season paper remember your choice. A knight can win on their last night. Only someone who
  actually retired gets a farewell. If a pupil or rival is available, **Ride once more** opens an exhibition.
  The [Hall of Legends](house.md#the-hall-of-legends) keeps the vote and the official record. The exhibition changes neither.
- A save keeps the current toast and the vote. Leaving supper clears the seating plan and film. The roll of honour stays with the house.
  Before you go, the map shows the actual stops and weeks of next season. A house that lost someone below gets a quiet morning instead.

See `src/knights/game/longTable.ts`, `src/knights/ui/screens/longTable.ts` and `tests/knights/longTable.test.ts`. The timing and the herald’s
words live in `src/knights/stages/tuning.ts` and `tableWords.ts`.

## The Boast

**Draft.** Starting in season two, visit Wat and Geoffrey on the first morning, either from the notice in the village or by tapping their
slate. Wat likes last year's table. Geoffrey adds up each house's four best riders. Sort the field by twice the old finishing place plus
the new place on riding strength, lowest first. Last year's table breaks ties. They give you one forecast for the whole season. A save
from before they arrived gets its first forecast in week one, never halfway through a year.

| What you swear | What settles it | Renown for keeping it |
|---|---|---|
| Safe | One place below the forecast or better, at worst seventh | 3 |
| Bold | Two places above the forecast or better, at worst fifth. If they tipped you for first or second you have to win | 7 |
| A rival | Finish above the house you name. Tap the arrow to change it before you swear | 4 |

**Say nothing** leaves their prediction standing. Letting the week end does the same. Otherwise the slate and the Calendar remember
what you actually said. A rival can quote it back at their own stage and the Grand. A new lord inherits the challenge along with the
colours. The clerk uses the final order even if you stayed home. On equal points he counts events won, then gives you the benefit of
the doubt. At the Long Table, Wat eats his hat if you kept your word. Otherwise you eat yours. Wat gives the next forecast bareheaded
and has a new cap at the first stage. Neither cap belongs to a knight. Skipping supper changes nothing. The Calendar keeps last season's
boast and the table that settled it.

**Open for Leon.** Should a miss cost renown? For now the only cost is embarrassment. Nobody stakes crowns.

**Checking the numbers.** Run `npx vite-node tests/knights/boastBots.ts` for 12 sensible houses, seeds 7000 + 7919 × 0 through 11.
We took the same 36 finished tables from seasons two through four and tried all three targets against each. For the rival, take the
one proposed first, the neighbour immediately above you in the forecast or second if you're first. The average error was 2.33 places.
The houses averaged 229.6 renown earned a season. These are projected additions to that total, holding play and final tables fixed.

| Boast | Kept | Smaller award | Draft award | Larger award |
|---|---|---|---|---|
| Safe | 23 of 36 | 1 adds 0.64 | 3 adds 1.92 | 5 adds 3.19 |
| Bold | 13 of 36 | 4 adds 1.44 | 7 adds 2.53 | 12 adds 4.33 |
| A rival | 19 of 36 | 2 adds 1.06 | 4 adds 2.11 | 8 adds 4.22 |

The middle set keeps the bold choice worth more on average than the others, and the biggest award below one stage win.
Replaying seed 22838 with each actual choice finished fourth on 110 points and 1,764 crowns every time. Renown was 318 with either
kind of silence, 321 with Safe, 325 with Bold and 322 with a challenge to House Lull. For that run, set `BOAST_PAID=22838`.

The sums are in `src/knights/stages/boast.ts`, the words in `boastWords.ts` and the numbers in `tuning.ts` beside them. The save and
settlement live in `src/knights/game/boast.ts`. See `src/knights/ui/screens/boast.ts` and `tests/knights/boast.test.ts`.

## Grudges that travel

Beat somebody badly at one stage and they come looking for that knight at the next. It works the other way round too.

- **Badly** is on the grass in the first pass, or beaten by five points or more. So is being knocked out of a chariot, or being in one that somebody wrecked. Only what happens at a stage counts.
- **At the next stage** the two of them end up in the same event: the rival's house enters them in whatever your knight enters, even if
  somebody else would be better. The page says so before anybody packs, on the card, on each knight's button and on the Rivals page.
- **Whoever is sore** is 3 better at everything against the other, and 3 worse against everybody else. Archery and the odd contests have
  everybody in at once, so it makes no difference there.
- **Whoever finishes ahead settles it,** in a joust, a fight between their houses, or by a better place. The feud is over either way, and
  it pays you what [a settled feud](competitions.md#rivals-who-remember-you) pays (4 renown at least) if you won. The Crier says so.
- **If they never meet,** it is carried to one more stage and then forgotten, and the week's news says which. Staying at home uses a stage up.
- **Your own knight asks once.** Fit and left out of everything at that stage, they [mind a little](loyalty.md).
- **One at a time for each house, and three begin in a season.** Nobody forgets over the winter. If either of them leaves, it goes too.
- Rules: `src/knights/rivals/grudges.ts`, with the list in the ledger (`grudges`). In the game: `src/knights/game/grudges.ts`. Who turns up:
  `sends` in `stage.ts`, and `facing` there does the 3. Numbers: `grudge` in `src/knights/rivals/tuning.ts` and `TOUR.spite`. Tests: `grudges.test.ts`.
- **A new event at a stage** works by itself if it has bouts, ties or places. Something new that counts as badly goes in `badly()`.

| 96 houses, by season | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Feuds going, before | 1.4 | 2.9 | 3.9 | 4.6 | 4.7 | 4.8 | 4.9 | 4.9 | 4.8 | 4.9 |
| Feuds going, with grudges | 1.1 | 2.5 | 3.2 | 3.5 | 3.9 | 3.9 | 3.9 | 4.0 | 3.9 | 3.7 |

About two and a half begin in a season, and nearly two in five of them are settled.

## The morning cup

Every stage but the Grand Tourney opens with the Squeaky Boots Cup: **four riders under twenty, two rounds, and no points for any house.** It
starts in the second season.

- **You may enter one knight** under twenty who came with you, until the first event starts. It needs the jousting kit, like any joust.
  One jouster sent alone rides in the joust only. Three other houses each send their youngest under twenty, and locals fill the gaps.
- **Each joust teaches as much as any other** and tires them, and the horse, a third as much. It is one of the two things they can do that day. Winning pays 3 renown.
- **The lances are cork, and the host's,** and everybody lands on a quilt: nothing to pay for and nobody hurt. The quilts make any [ground](#the-ground) ride as firm. With real falls and real lances it cost
  a house that raises beginners more training than it gave.
- **Ride it, or send somebody** and hear how it went in two lines on the stage page. Starting the first event is how to say no.
  It is held in the morning, so [the evening in camp](camp.md) is gone once somebody goes in.
- **You see the others.** Any rival your knight met is on their house's page from then on with how good they could become. It starts no feud.
- **Two wins in a season** are news: yours [likes you better for it](loyalty.md), and anybody who has done it costs [a tenth more](houses.md) until the season ends.
- **It isn't on the calendar.** The offer has `cup` where a stage's event has `stage`, so points, results, the plume and grudges never see it.
- In the game: `src/knights/game/cup.ts`, where `isKnown(game, id)` says who has won two. Who turns up: `cupDraw` in `stage.ts`. Its row: `CUP_NUMBERS`.
  Numbers: `TOUR.cup`, `STAGES.cup`. Tests: `cup.test.ts`. A season already on the calendar when a save opens has none. The next one does.

Measured with the cup off and on, over ten seasons: houses run sensibly win 5.5% and 5.1% of titles (96 houses), and houses that raise beginners 8.2%
and 7.8% (192 houses). Both are inside the noise.

## Going, or not

The wagon is packed when you open the stage. **Who goes?** takes you to the party. **Send one jouster** takes you
straight to the choice of rider. **Stay at home** asks before the stage goes on without you. At your own stage
the house has everything to hand and the button is **Open the gates**.

The programme shows each winner’s crowns and season points, including double points at the Grand Tourney.
Tap an event for its story and the renown. A secret gives away neither its prize nor its kit. Tap the trophy
to see who holds what. It changes hands on the day and does not add to the purse. Ground, travel, the title
race and the tables follow the programme.

On the first departure the steward speaks under the title. The space left below the line determines how
much countryside you can see around the wagon. The flag, wheels and load stay in view.

Tap the picture or **Edit load** to unpack something or fill a space. The picture and the slip underneath
change together. The page names events you would miss and says how much room to free. **Done** keeps the
load for the party page, even if you go back and even if you emptied it. **Back** in the editor discards
the edit. The party page repeats any missed events before you set off. You can still travel to watch.
Nobody travels or pays until **Set off**.

| Choice | What it means |
|---|---|
| Take the wagon | Eight spaces, and the whole lot would fill fifteen. You choose [who comes and who minds the land](road.md#who-goes), and may meet something on the way |
| Send one jouster | The joust only. Ten points at most, or twenty at the Grand Tourney. No camp |
| Stay at home | Nothing but the points is lost, as often as you like |

| On the wagon | Spaces | Without it |
|---|---|---|
| The jousting kit | 2 | No joust |
| Armour for the melee and the castle | 2 | Neither of them |
| Your chariot | 3 | No chariot race. It's a big thing to put on a wagon |
| The bows | 1 | No archery, and no hat shoot |
| The smith and anvil | 2 | Nothing is mended between jousts |
| The healer | 1 | Hurts last a week longer |
| A spare horse | 1 | A horse can go lame after a joust it won (12%), which ends the day |
| A supper for seven houses | 2 | Costs 35 crowns and brings 7 renown |
| Goods to sell | 1 | Brings 55 crowns |

## A week at home

Quests, the keep, the land and House Night as before. Anybody at home can **train hard** (tap them on the stage page): 15 more experience,
and it tires them instead of resting them.

## Rival houses

Six knights each, not three. Every season everybody in them gets 0.8 points better at everything, up to 6 in all, on top of what the young learn.
See [the seven houses](houses.md).

## Saves

Version 4. **A season in progress finishes on its old calendar,** and the tour starts in week 1 of the next. A house keeps how many of its
seasons were short (`house.short`), which is 1 for a new one. A house from before the tour takes on more riders as it goes, so its first
stages may have a few borrowed ones.

## What the bots found

144 houses for ten seasons, run sensibly and answering three tells in four ([balance](balance.md#after-the-events-were-evened-out)):

| | Target | Came to |
|---|---|---|
| Season titles in season ten | 25% to 35% | 30% |
| First places, seasons eight to ten | 15% to 20% | 16% |
| Weeks owing wages | Up to 2% | 0.2% |
| Horses lost in ten seasons | 1 to 3 | 1.5 |
| The most won event against the least | Up to twice as often | 1.6 times |

**What the other houses are better and worse at.** For one day, at everything, and the page says so before you choose who goes (`dayNote` in `src/knights/tourney/stage.ts`). Draft.

| Event | Whoever they send |
|---|---|
| [One against one](pairs.md#one-against-one) | 7 points better |
| [The castle](siege.md), if they hold it | 5 better |
| [Pairs](pairs.md#pairs-on-the-tour) | 5 better |
| The Hat Shoot | 5 better |
| The Pie-Off | 5 worse |
| The Poetry Slam, the Dragon Dash and [the chariots](chariots.md#on-the-tour) | 3 worse |

It is written down as you enter, so a day saved halfway finishes as it began, whatever has changed since.

## Not here yet

These come in [the later steps](tour-steps/README.md), and are off the calendar until then:

- **A Matter of Honour.** [A grudge](#grudges-that-travel) is what settles a feud now.
- **The other old jousts:** the full Squeaky Boots Cup with eight riders, the Immovable Cup, the Cheese Round, the Duke's Garden Party, A Neighbourly
  Disagreement and the Clash of Banners. Quarter-Days are gone for good.
