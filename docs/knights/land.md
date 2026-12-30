# Land and villagers

The land round the village, who holds it, and the people who live on it. All seven pieces of the first version are
built, and so are claims, [children who grow up](#children-who-grow-up) and [hard winters](#hard-winters). Every number and name is Draft.

| Piece | Issue | State |
|---|---|---|
| 1. The bigger map | #182 | Built |
| 2. Plots | #183 | Built |
| 3. Families at home | #184 | Built |
| 4. Food, dues and moods | #185 | Built |
| 5. Families at court | #186 | Built |
| 6. What they bring | #187 | Built |
| 7. Balance | #188 | Measured and tuned. One target is missed: see [Done when](#the-rest-of-the-first-version) |
| 8. Claims on land | #189 | Built: see [Claims](#claims) |
| 10. Rival houses that fall | #191 | Built: see [Houses that fall](#houses-that-fall) |
| 12. Losing your own house | #193 | Built: see [Losing your own house](#losing-your-own-house) |

## The map

The map is 38 tiles by 32 (`VILLAGE_W`, `VILLAGE_H` in `src/art/knights/village/layout.ts`). The town is the
18 by 16 in the middle, from tile (10, 7): `TOWN`. Round it are lanes, woods, a river and a bridge.
The game opens on the town as it always has. Drag to look round, pinch to zoom.

| Character | What it is | Built on | Knights walk it |
|---|---|---|---|
| `.` | The town's grass | yes | only on footpaths |
| `=` `#` | The town's roads | no | yes |
| `,` | Open country | no | no |
| `-` | A lane | no | no |
| `~` `+` | The river, and the bridge | no | no |

- Give anything in the town its place counted from the town's corner, and put it through `inTown`. Only the
  country uses whole-map tiles.
- `onLand` and `isRoad` in `src/knights/village/land.ts` mean the town's own ground. That keeps every walk,
  footpath and day's earnings the same as on the old map, and stops a bigger map making the rules slower.
- The old horses stand in the strip between the town's west side and the lane, so nothing else goes there.
- Processions use the south road from the edge of the map. On a screen that can't see that far they start at
  the town's end of it, so they take as long as they did.

## Plots

Twelve, four each of good soil, grazing and timber. A plot's ground never changes. You start with three: Hobb's Acre,
Damp Meadow and Crooked Wood. The others are wild until a quest wins them, in the order in `LAND.order`.

- A cleared plot has pennants in its owner's colours at the corners, and furrows, rails, or stumps and logs. A wild
  one is scrub. Tap either for its name, its ground and whose it is.
- You can hold twelve. Land won after that is paid in crowns: 72.
- A plot pays nothing by itself. A family living on it pays [dues](#dues-food-and-moods).
- Each rival house has five plots round its own village, kept as a number. [Claims](#claims) move them.

**What to call**

| To | Use |
|---|---|
| Move a plot to a new owner | `movePlot(house, { from, to, why, plot? })` in `src/knights/house/holdings.ts` |
| Read who holds what | `house.land`, with `plotsOf(land, 'you')`, `plotsHeld(land, rival)` and `nextPlot(land)` from `src/knights/land/` |
| Know a plot's ground or name | `groundOf(id)`, `PLOT_NAMES[id]` |
| Know where a plot is, or which one a tile is on | `PLOTS[id]` and `plotAt(gx, gy)` in `src/art/knights/village/plots.ts`, in whole-map tiles |
| Change what stands on a cleared plot | `plotDecor(id, lived)` in the same file |
| Add to what tapping a plot shows | the `plot` part of `fill()` in `src/knights/ui/screens/village.ts` |

- **`movePlot` is the only thing that changes an owner.** Quests and [claims](#claims) use it. Anything later that moves land uses it
  too, and adds its reason to `LandWhy` in `types.ts` and `WHY_WORDS` in `words.ts`.
- It gives back `ok: false` and the same house if the plot wasn't theirs to lose. Say what happened in your own words:
  it only writes in the diary when land comes to you.
- Leave `plot` out and it picks. You lose what you won last, first. Land from a rival is a plot of theirs beside your
  village if they have one, and otherwise one from their own, with your next wild plot cleared in its place.
- Keep who lives on a plot in your own section of the save, by plot id. Don't add it to `house.land`.
- Villagers walk the lanes, but the town's walking plan leaves lanes out on purpose. They have their own, in `daily.ts`.
  Leave `isRoad` alone, or every knight's week changes.

## Families

Seventeen families, one of them Hobb's. He is on his acre from the first day, and the rest come to the
[morning court](court.md).

1. **They ask for work.** At most two families a season, and the first is there as soon as the court has a place. Say
   yes and they sleep in the barn, west of Hobb's Acre, and work on his land.
2. **They ask for a plot** once the season ends. You choose between two that suit them, ask them to wait, or say no.
   Somebody who is waiting comes back only when there is land for them. You can also give land by tapping the plot.
3. **They build.** A frame goes up that week, and a cottage and a yard of their own the next.
4. **Turn them away** and they go to a rival, whom the button names. You hear about it four weeks later.

- The Reeds come in the snow, in trouble, and ask for land at once. It costs renown to say no.
- Who comes depends on which plots are free, what you have built, who lives here already and your renown. So two players
  with the same start meet different people.
- If a plot stops being yours, whoever lives there goes back to the barn as the week ends.
- **What each brings** is under [What they bring](#what-they-bring).

| Where | What |
|---|---|
| `src/knights/families/content.ts` | **Everything about each family:** words, faces, clothes, the ground they need, friends, door and yard. To change one, change it here |
| `src/knights/families/tuning.ts`, `words.ts` | The numbers, and what the game says about any of them |
| `src/knights/game/families.ts` | The rules, and their part of the save: `game.families` |
| `src/knights/game/matters/families.ts` | What they ask at court: work, shelter and land |
| `src/knights/families/affairs.ts` | **Everything families want or fall out over once they live here:** what they say, your answers, and what each leads to |
| `src/knights/game/matters/affairs.ts` | When each comes up, what it costs, and what is written down |
| `src/art/knights/village/homes.ts`, `villagers.ts` | Cottages, yards and the barn. People, animals and the cart |
| `src/knights/ui/daily.ts` | What they do all day. Only for show: it reads the game and never changes it |

**What to call**

| To | Use |
|---|---|
| Know who is here, and since when | `game.families.here`, or `settlerIn(game, id)` |
| Know where they live | `homeOf(game, id)`: null while they are in the barn. `familyOn(game, plot)` is the other way round |
| Find land for them | `plotsFor(game, id)`, then `settle(game, id, plot)` |
| Have a family leave | `turnAway(game, id, why)`. A new reason goes in `GoneWhy` in `types.ts`. It tells the friends and enemies they leave behind |
| Say who would mind if they went | `minds(game, id)`. Put it on any button that would do it |
| Please or upset a family | `putOnRecord(game, facts)` with the family's id in `to`. At court, `yes('tull')` and `no('tull')` do it |
| Have them come about something | A matter whose `who` is the family's id. The court shows their face |
| Draw the head of a family | `familyLook(id)` in `src/knights/ui/villagers.ts` |

- **The ids are in saves,** so they never change. A save from before there were families opens with Hobb in it.
- **On a plot with a family** the cottage has the back corner, two tiles by two, and the yard is one tile beside it.
  `HOMESTEADS` in `plots.ts` has the path to the door. Nothing else goes on those tiles.
- **They come out in the morning, work, run errands, visit friends, and go home at dusk.** A new kind of work is a `Trade` in
  `types.ts` and a line in `workAt`. With Reduce motion on, everybody is already standing where they were going.
- **Speed.** Twelve families took 3.5 thousandths of a second of script a frame at the usual zoom, against 2.6 before
  there were any, and 6.0 against 4.8 zoomed right out. The whole frame took as long as before, because pictures no longer
  carry empty space round them (`trimmed`). That was Chrome, slowed four times. No real phone has been timed.

## Wants and quarrels

Once families live here they come to court about each other, and about you. They share the one village place a week.

| What | How many | When |
|---|---|---|
| **A quarrel** between two who can't stand each other | 8, one for each pair | Both have been here four weeks |
| **Something they want** | 17, one each | Four weeks in, once they have a home |
| **What came of it** | 36 of those answers and silences lead to one of 23 later scenes | 10 to 20 weeks after you answered |
| **Asking for a friend back** | Once for each family you sent away | 14 weeks after they went |

- **Both sides remember whose side you took.** Paying for peace costs a share of a week's wages, so it never becomes small change.
- **The loser comes back.** Tell the Tulls that the dam is only one small pond, and one night it bursts. Say nothing, and it goes the way of whoever minds least.
- **Some quarrels can end with one of them gone.** The button says who takes them in, who will mind and who will be glad. It is always the last answer.
- **Nothing comes up twice.** `game.families.told` holds what was settled, when, and the chapter it leads to.
- **To add one:** an entry in `AFFAIRS`, and its name in `MATTER_NAMES`. Tests check that every chapter fits a phone, costs something and can be reached.
  A chapter's id is in saves, so it never changes.

A sensible house meets 4 of these in its first four seasons and 13 in ten, and 4 or 5 come back. Nobody is at court in 32% of weeks, as before.
That is 40 bot houses over four seasons and 8 over ten.

## Dues, food and moods

The Land page opens in week 8, with the court. The numbers are in `src/knights/estate/tuning.ts` and `src/knights/families/moods.ts`.

| Thing | How it works |
|---|---|
| **Dues** | Light 3, fair 5 or heavy 8 crowns a week from each family with a plot. One rate for everybody, changed once a season. They replace the rent. Hobb pays nothing, and neither does an empty plot or anybody furious |
| **Work in town** | A settled family runs the field, the mill or the market. A devoted one can run two, and makes more. Two thirds of what they make comes to you. Knights stop working there, and train |
| **Harvest** | Week 9. 11 sacks from a family on good soil, 2 from each grown pair of hands, 5 from each field in town. Happier families bring in more. One year in four is wet, and one in four is golden. Now and then [it fails](#hard-winters) |
| **Winter** | Weeks 10 to 12. Everybody eats a sack a week, knights too. Grain costs 3 crowns a sack before the harvest, 4 after it and 6 in the snow |
| **Running out** | What is left is shared, and every family drops about a step. Once a winter |
| **Harvest supper** | Uses a sack a mouth, out of whatever the winter doesn't need. Every family remembers it |
| **Leaving** | A furious family says so at court, and that is the warning. They go at the end of a season, at least three weeks later, if they are still furious. Hobb never leaves |

**A mood is never saved.** `moodOf(game, id)` adds it up from how things stand and from the long memory, so the reasons under "Why?" always
come to exactly the number. Five words, 20 points each: furious, grumbling, content, settled, devoted.

**Each rate is the best one for somebody.** Crowns from dues and town work, less grain, with everybody housed from the start:

| House | Light | Fair | Heavy |
|---|---|---|---|
| Two families, a busy town, three seasons | **860** | 752 | 384 |
| Six families, a busy town, three seasons | 1536 | **1740** | 962 |
| Eleven families, a busy town, one season | 623 | 884 | **1073** |
| The same, three seasons | 2087 | **2684** | 638 |

So heavy dues are for one hard season. After that they cost more than they bring, and by season three they have cost about one family.
A test keeps it that way.

| To | Use |
|---|---|
| Know how a family feels, and why | `moodOf(game, id)`: `now`, `word` and `reasons` |
| Move a mood | `putOnRecord(game, facts)` with the family in `to`, and a row for that kind of fact in `MOOD_MOVES` |
| Show it | `moodOfThem` in `src/knights/ui/moods.ts` |
| Know what the store holds and what it needs | `larder(game)` |
| Know who is about to go | `leavesOn(game, id)`, or null |
| Know who runs a building | `game.village.runs` |

## Children who grow up

Eight of the people on your land come as children. They get a year older each season, wherever you put their family.

- **At fourteen they come to court and ask to be a page,** before any stranger does, under their own name. The Tulls' Tam has business of his
  own at court first, so he may ask at fifteen. Their family remembers what you say.
- **Say yes** and they move into the keep, and become a [page](pages.md) like any other. The season after they turn sixteen, they ride for you.
  Their page, and *Raised here*, say which family they grew up in.
- **Say no, or send them home later,** and they do a grown day's work at harvest from then on.
- **Anybody who never got to ask** is grown at sixteen.
- Families take their children with them if they leave. A page stays.
- In an older save, children start growing in the season it is opened.

| To | Use |
|---|---|
| Know who lives in a family's cottage today | `soulsOf(game, id)`, never `FAMILIES[id].souls`: it has their age, and leaves out pages, riders and the dead |
| Know where one person is | `whereIs(game, soulId('tull', 2))` |
| Know which family a knight grew up in | `grewUpAs(knightId)`, or null |

Somebody's place in their family is in saves, so never change the order of `souls`. A family doesn't bring a quarrel or a wish to court if the words are
about somebody who has left home (`speaksOfGone`). Numbers and words: `src/knights/families/growing.ts`. Rules: `src/knights/game/souls.ts`.

## Hard winters

From season three, about one year in seven the harvest fails, and never two years running. Nobody can die in any other kind of winter.

1. **Week 5: it is foretold.** Hobb goes quiet, and the Land page says that the harvest will be about a third of what it should be. Grain is still at its cheapest.
2. **Week 9: the harvest fails.** The Land page says what will happen if the barn stays empty.
3. **The barn runs out.** Every family goes hungry, as in any winter, and the news names whoever won't last another week of it.
4. **A week later, if there still isn't enough,** they die. The Land page, the menu and the card before *Next week* all say so first.

- **There is always a way out that needs no money and no luck.** *Half bread for the house* costs every knight about 4 loyalty, and nobody dies that winter.
- **One person at most, and never a child,** nor whoever speaks for a family, nor anybody on their own. `HARD.frail` is the list, in order. If none of them live here, nobody dies.
- **Every family remembers it.** It costs them about a step of mood, on top of going hungry.
- The weeks above are of a short season, as everywhere on this page.

| To | Use |
|---|---|
| Know whether this harvest will fail, or did | `hardYear(game)` |
| Know who dies as this week ends, if nothing is done | `atRisk(game)`, or null |
| Empty the barn, in a raid for example | lower `game.estate.store`. Nobody dies of it without the week's warning |

Numbers: `HARD` in `src/knights/estate/tuning.ts`. Rules: `src/knights/game/estate.ts`.

## What they bring

Each family does one thing crowns can't buy, and you can watch it happen. Nobody does it from the barn, in the week their roof goes up, or
while they are grumbling or furious. The trouble goes on however they feel. All numbers are Draft, in `src/knights/families/brings.ts`.

| Family | What they do | The trouble | Where you see it |
|---|---|---|---|
| Hobbs | 12 off the tiredness of your most tired knight at home, each week | | Over the cottage |
| Tulls | 6 more sacks at harvest | | The week's news |
| Bess Harrow | A foal in week 3, yours when the season ends if a stall is free. It leaves with her | | The foal in her yard, then your stable |
| Vanes | A point a week or so for one knight. You choose who | | Their card |
| Reeds | Cael's loyalty goes up 5 at the season's end | It goes down 8 if they are unhappy | Cael's "Why?" |
| Marta Pike | Mends one thing a week for a quarter less, the same day. No finds | | The mend button |
| Sallows | 8 sacks for their wool in week 8. A harvest supper takes half the grain | | News, and the Land page |
| Jory Finch | What the best rider at a joust is really bringing, and that house's habit | | The entry page and Get ready |
| Coles | 4 to every other family's mood, a season after they settle. Not while heavy dues are felt | | Every "Why?" |
| Larches | 10% off anything built in the village | | The Build list |
| Widow Crabb | The two plots beside hers bring in a quarter more | Her bees tire one of your horses once a season | News, and her card names the neighbours |
| Brandts | Smithy upgrades a week sooner | Nobody beside them can be happier than Settled | The upgrade button |
| Wat Dunnock | 8 archery at the Popinjay and the Wooden Castle | | The entry page |
| Mossops | A feast costs a third less | One knight has a slow morning once a season | The feast page |
| Orla Quince | Anybody hurt is up a week sooner, once a season each | Send a Spent knight and it costs 1 renown | News, and a warning before you send them |
| Fennimores | 5 more renown from your own tourney | | The count afterwards |
| Rook twins | They and the two families beside them eat no grain in winter | 2 off your liege's favour each year | News, and the Land page |

- **Old knights.** One of yours who has said they are stopping, and is at least Content, may ask for a plot. It is kept until they retire. A rival
  you have met, whose house has retired them, may turn up in Hobb's barley within four weeks. Either trains one beginner a week: somebody under
  28, 60 overall or less, and not as good as their teacher. They pay no dues and eat a knight's share. Whoever the rival has unhorsed loses 4 loyalty.
- **The crowd.** Every family that is Settled or better stands at the front of your own tourney, in their own clothes, and is named.
- **Up to five things done last week** go up over the cottages when you are back in the village, with who did them. If the cottage is out of sight they stay at the edge of the view.

| To | Use |
|---|---|
| Know whether a family does its thing today | `helps(game, id)`. `whyNoHelp(game, id)` has the reason they don't |
| Add a trouble | Ask `livesHere(game, id)`, not `helps`: it doesn't stop when they are cross |
| Know who is beside whom | `nextTo(game, id)`, or `beside(plot)` in `src/knights/land/` |
| Charge the right price | `costOf(village, id)`, `spreadCost(game, spread)`, `mendPrice(game, thing)`, `improveWeeks(game, thing)`. Never the number in a tuning file |
| Know who has a cottage and isn't a family | `oldHands(game)`, and `handOn(game, plot)`. `freePlots` already leaves theirs out |
| Say that somebody did something | `did` in `src/knights/game/brings.ts`. With `pop` it goes up over their roof |
| Know what each is doing in played games | `npx vite-node tests/knights/bringsBots.ts` |

## Raids

From the second season, seven seasons in ten have one raid. It comes in a week when everybody is at somebody else's stage, never at
yours and never in the last week. **You are told a full week ahead**, in the news and on the village's notice, with the plot they are after.
They never pick one that another house has [claimed](#claims), or new land with nothing on it yet.
A raid takes the place of [the usual trouble at home](road.md#minding-the-land) that week.

| What to do | What happens |
|---|---|
| **Stand and fight** | Seen off: 12 crowns that they drop, 3 renown, and every family that came thinks more of you. Not seen off: they get what they came for, you lose 2 renown, and whoever was in front may be hurt for a week |
| **Hide everything** | Nothing burns. It costs 12 crowns and 2 renown, for certain |
| **Pay them** | 26 crowns, and 6 more each season. Nobody comes this year. Next year they are certain to, with 4 more |

Both sides are counted in hands, and the page shows everybody's. Even sides are an even chance, and each hand is worth 4.5%.

- **A knight who stays at home** is one hand for every 24 points overall. "Who goes?" counts again as you choose who takes the wagon.
- **A family** is one hand if they are Content, two if Settled, three if Devoted. **Grumbling and Furious families stay indoors.** The Vanes bring two more.
- **A watch** is four hands, for this raid only.

What they take goes by the ground, and stays on the map until it is put right or the season ends. The plot pays no dues until then.

| They find | They |
|---|---|
| A crop, before the harvest | Burn it. That plot has no harvest this year, even once it is mended |
| Anything on tilled land, after the harvest | Carry off up to 8 sacks of grain |
| Grazing | Drive the animals off |
| Timber | Take the logs |

Putting it right costs 24 crowns, and the family thinks a lot more of you. If a house that doesn't like you sent them, you only find out
by winning, and it pays 20 crowns for you not to mention it.

## Uprisings

A week when at least half of your families are Grumbling or Furious counts towards an uprising, once there are three or more of them. Any other
week takes one off. Farmer Hobb never joins in.

| Bad weeks | Step | You hear |
|---|---|---|
| 4 | Muttering | In the news, and on Your land |
| 8 | Meetings in the barn | The same |
| 12 | Pitchforks | Somebody comes to court and **names the day, four weeks off**. It is on the village's notice from then on |

**Your land** shows the step, how long until the next, and what would help. If fewer than half are unhappy when the day comes, nobody marches. You
can also stand everybody a barrel, or give them light dues when they come to court.

On the day, the whole crowd is in front of the keep:

| Answer | What happens |
|---|---|
| **Give them what they want** | Light dues for the rest of the season, 6 crowns a family, 2 renown lost, and they remember that you listened |
| **Send somebody out to talk** | It goes by their piety. If it works they go home happier, for 2 renown. If not, a third of the grain goes, and 4 renown |
| **Keep the gates shut** | Nobody pays dues for four weeks, you lose 5 renown, and nobody forgets it |
| Nothing | As if the talking had failed |

**Nobody dies in either, and no family leaves because of one.** Wars are not part of this: they still need a design.

| To | Use |
|---|---|
| Ask if a raid is coming, or is today | `raidComing(game)`, `raidToday(game)` |
| Ask what happened to a plot | `ruinOn(game, plot)`. `cantPay(game, id)` says why a family is excused dues |
| Ask how somebody's season went on their land | `troubleIn(game, season)`: raids lost, and uprisings |
| Count the sides | `sidesFor(game, raid, party)` |
| Ask how close they are to marching | `unrestNow(game)` |
| Change a number or a joke | `src/knights/trouble/` |
| Know how often it happens | `npx vite-node tests/knights/troubleBots.ts` |

## Claims

Between seasons you can claim a plot from another house, and they can claim one of yours. One joust settles it, champion against champion.
The page is behind Your land, and opens in season three. The numbers are `CLAIMS` in `src/knights/claims/tuning.ts`.

| | Yours on theirs | Theirs on yours |
|---|---|---|
| **When** | Week 1, once a season | A herald comes in week 1, and the joust is in week 3 |
| **Costs** | 50 crowns | Nothing to ride. 120 crowns to send them away |
| **Win** | The plot, and 4 renown. A family on it comes too, Grumbling | You keep it, and 4 renown |
| **Lose** | 6 renown | The plot. Whoever lives there goes back to the barn |
| **If nobody rides** | Nothing happens | They take it. If everybody you have is hurt or away, they go home |

- **You need a reason.** A family that left you lives there, or you had one and a half times their points last season. Failing those, a
  house that is [shaky](#houses-that-fall) can be claimed from, and another has sometimes moved a hedge: that is a lie, and it is theirs. Coming after you for land you took is theirs too.
- **Nobody is claimed below three plots,** and nobody ever claims the three you started with, or a plot your [showground](hosting.md#the-showground) stands on. They go for the last plot you won.
- **New land brings nothing for two seasons:** no dues, no grain, and nobody new can move in. A family that came with it eats from its own store until then.
- **Every plot you take makes all seven houses wary for four seasons.** They ride half a point better at everything for each, rounded up, and two at most.
  They are also likelier to claim yours: 12% a season, and 12% more for each plot, up to 60%. Whoever you took it from is the likeliest.
- **The lord remembers it for good** (`landTaken`), and the Rivals page says so. Land you lose to them is remembered on your side too (`landLost`).
- **It isn't on the calendar and gives no points.** It is an offer like any other, with `Offer.claim` on it, so the entry page, the joust and
  the prize-giving are the ordinary ones. `finish` hands it to `claimRidden`.

| To | Use |
|---|---|
| Know what you could claim, and why not | `claimable(game)`, or `whyNotClaim(game, house)` |
| Know about a claim on your land | `againstYou(game)`, and `claimIsDue(game)` in the week it is ridden |
| Know whether a plot is still new | `isRaw(game, plot)`, and `rawUntil` for the season it starts paying |
| Know who is wary, and how much | `waryNow(game)`. The plots you took lately are `game.claims.took` |
| Bring a family with a plot | `comeWith(game, id, plot)` in `src/knights/game/families.ts` |
| Measure it again | `npx vite-node tests/knights/claimBots.ts` |

[What it does over ten seasons](balance.md#claims-on-land).

## Houses that fall

A rival house can go under. Its seat stays, with the same colours, village and way of riding, and somebody new has it, with a new name for it.
So the calendar always has seven. The numbers are `FALLS` in `src/knights/falls/tuning.ts`, and the rules are in `src/knights/game/falls.ts`.

**Steady, stretched, shaky, fallen.** As each season ends, a bad one takes a house down a step and a good one brings it back up a step. The diary
says so every time, with the reason, and the Rivals page shows the step until it changes. A season is bad if any of these happened:

| | |
|---|---|
| `broke` | They couldn't pay their riders one week |
| `last` | They came in the bottom two of the seven |
| `land` | You took land from them with a [claim](#claims) |
| `trouble` | Something on their own land. Nothing in the game causes it yet: wars would, with `troubleFor` |

- **Nobody falls before the end of season four,** within four seasons of the last fall, or twice. A house that would have stays shaky.
- **You can lend a house in trouble 150 crowns,** once a season. It makes up for one of those things, and the lord thinks better of you. 180 comes back a year later, if they are still there.
- **You can push.** A shaky house can be claimed from for being shaky. If it falls within two seasons of you taking its land, you gain up to two more
  plots, with whoever lives on them. They make the other houses wary, as claimed plots do.
- **The riders go.** One stays. The best comes to your gate, for four weeks. The rest look for work with the other houses.
- **The new lord starts fresh:** 900 crowns, five plots, no opinion of you, no memory of what you took from the last one, and letters of their own.
- **What happened before the fall keeps the old name,** in the diary, the long memory and the news. `houseThen(game, house, turn)` says what it was.
- **Whoever lost it comes to court once,** five to sixteen weeks later.

**A house's name can change, so never read it from `HOUSES`.** [What it is called](houses.md#what-it-is-called) says where it comes from. Use `houseName(game, house)` in the rules and `houseNamed(house)` on a page. A test looks for it.

| To | Use |
|---|---|
| Know how a house is standing, and why | `standingOf(game, house)`, and `woesText(why)` for the words |
| Make a house's season a bad one | `troubleFor(game, house)`. One is enough, and more makes a loan less use |
| Know whether a house has fallen | `fallOf(game, house)`, or `game.falls.fell` for all of them |
| Know who runs a house | `lordAt(game, house)`. `seatOf(who)` is whose seat it was first |
| Take a plot from a house for you | `landFrom(game, house, why)` |
| Measure it again | `npx vite-node tests/knights/fallBots.ts` |

[How often it happens](balance.md#houses-that-fall).

## Losing your own house

The same steps apply to you, more slowly. It is never the end of a game. The numbers are `SEAT` in `src/knights/seat/tuning.ts`, the rules are in
`src/knights/game/seat.ts`, and the page is behind Your land.

**A bad season needs two of these, and one of them has to be `owed` or `risen`.** Those two are in your own hands. The others can be bad luck, and bad luck alone never costs you
the keep. Any other season clears your name, back to steady.

| | |
|---|---|
| `owed` | Four weeks or more that ended with wages owing |
| `last` | Last of the eight |
| `land` | A plot lost to a [claim](#claims) |
| `raided` | [Raiders](#raids) got what they came for |
| `risen` | An [uprising](#uprisings) reached the gate |

- **Three bad seasons running, and you lose the keep.** So there are two whole seasons of warnings: stretched, then shaky. The diary, the page and, once you are
  shaky, the village all say so. It can't happen before the end of season four, or within three seasons of getting the keep back.
- **The house that likes you least moves in.** The rent, the village's takings, the dues and the harvest go to them.
- **You leave with your three most loyal knights,** at least 200 crowns, no debts, and the family that is fondest of you, if any is Settled or better. The other knights look for a house. Pages and the coach come too, but no new child asks for a bed.
- **Everything you left waits:** land, buildings, families, cottages, rooms and the showground. None of it can be changed, and nobody can claim, raid or rise up on it.
- **From the barn you can still** ride, travel, hire up to six knights, go on quests, and answer letters and the court. There are no claims, feasts, building or shows of your own.
- **One joust wins it back.** Once a season, from week nine of the season after, your champion rides against theirs. Their champion is 4 points worse at everything for every
  season you have been out. It is an offer like a claim's, with `Offer.claim.seat` on it, and `finish` hands it to `seatRidden`.
- **Your liege gives it back after three whole seasons** if nobody has won it.

| To | Use |
|---|---|
| Know whether the player has a keep | `game.house.turnedOut`, or `game.seat.away` for who has it and what is waiting |
| Know how safe they are | `game.seat.step`, and `slipsNow(game)` for what has gone wrong this season |
| Add something that needs the keep or the land | Say no while `turnedOut` is set. `SEAT_WORDS.no` has the words |
| Know how many knights there is room for | `bedsIn(house)`, never `HOUSE.most` |
| Measure it again | `npx vite-node tests/knights/seatBots.ts`, and `SEAT_HEEDS=1` for houses that act on the warnings |

[How often it happens](balance.md#losing-your-own-house).

## Saves

A save keeps its own copy of the ground. `onThisLand` swaps in today's as a house opens, so new lanes and woods need no
upgrade. Moving the town, or making the map a different size, does. Both upgrades are in `src/knights/save/upgrades.ts`.

- **Version 2** is the bigger map. It moves every building, every knight and every step they have left to walk by (10, 7).
- **Version 3** has plots. The count of won fields in `house.land` becomes that many cleared plots, and any past the
  twelfth are paid for.

`tests/knights/oldMap.test.ts` and `land.test.ts` open a real version 1 save. They check that every building is in its
place and every field became a plot, and play six weeks beside the same village on the old map. Keep that save as it is.

## The rest of the first version

**A family has** a reason they came, a kind of ground they need, one thing they want from you, one thing they bring that
crowns can't buy, one family they are friends with and one they can't stand. No game shows all of them.

- Families share the one village place at court each week, and go in the long memory as knights do.
- Nobody rises up in the first version. They only leave. [Uprisings](#uprisings) came after it, and so did [hard winters](#hard-winters), when somebody can die.

**Done when**

- Twelve families walk about smoothly on a real phone.
- A full, happy village wins 5 to 10 more events in a hundred than an ignored one, and a sensible house still takes 35%
  to 45% of first places in season ten. **Half met:** 43% of first places since [seasons got harder](balance.md#half-a-point-harder-each-season),
  but only about 4 more events. [Why](balance.md#after-balancing-the-land).
- Income over ten seasons stays within 10% of what it was before families. **Met:** 4% more, then 7% less once seasons got harder.
- Light, fair and heavy dues each suit some kind of house, and heavy loses at least one family by season three.
- Nobody is at court in 25% to 40% of weeks, as now.
- Two players with the same start have different families by season three.

## Later

[Raids](#raids) and [uprisings](#uprisings) (#192), and children and hard winters (#190), are built. Wars, which end by moving plots, still need a design.
