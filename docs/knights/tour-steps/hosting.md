# Step 3: hosting properly

**Draft**, but for these, which Leon decided: you host a stage, you need the facilities, and hosting really well has benefits.

Today your stage comes round once a season whatever you own. You choose two events, a purse, a gate price and an attraction ([hosting.md](../hosting.md)).
After this step you have to build somewhere to hold it, the ground itself matters, and a good or bad show follows you into the next season.

## 1. The showground

A new part of the game, `game.grounds`, with its rules in `src/knights/grounds/`. These are not town buildings: nobody visits them, and they take no room in the town.

| Site | Crowns | What it allows | Half price if the town has |
|---|---|---|---|
| Camping field | 40 | Seven houses somewhere to sleep. Needs a **grazing plot of yours with no family on it** | |
| Lists | 120 | The joust | A tiltyard |
| Melee ring | 80 | The melee, and pairs later | A sparring ring |
| Butts | 60 | The popinjay and the hat shoot | Archery butts |
| Mock castle | 160 | The castle. 30 crowns to put back up each time it has been stormed | |
| Track | 180 | Chariots. Needs **a second empty grazing plot**. Not offered until chariots are in the game | |
| Stands | 150, then 300 | Room for a bigger crowd (below) | |
| Stables and kitchens | 140 | Happier guests, and the proper feast | |

- **Field and lists are the least you can host with.** Pies, poetry and the Dragon Dash need nothing more.
- **Each takes one week to build,** as many at once as you can pay for. Nothing comes down again, and it costs nothing to keep.
- **The field and the track use up land.** While one is on a plot, no family can be given it, so a better showground means one family fewer. You can move
  the field for nothing to another empty grazing plot, in any week without a stage at your place. If `movePlot` ever takes the plot away, the field goes with it.
- **You see it.** The plot shows tents, rails and whatever else is built. Tap it for the showground page. The picture on the hosting page shows only what you own.
- **It opens with hosting,** in week 13, and the steward's line says you need a field and lists before the invitations.
- **Houses from before this** have been holding stages already. They are given the lists and the sites for the two events they last held, and the field if there
  is an empty grazing plot. If there isn't, the page says which family is on the only one.

## 2. The state of the ground

Every stage has a ground, for all eight houses the same. It goes on the offer (`Offer.ground`, optional), so the odds you are shown already count it.

| Ground | What it does to the joust |
|---|---|
| Firm | Nothing. It is what everything is today |
| Fast | Fast horses are harder to hit. Heavy ones tire more |
| Soft | Fast horses lose what makes them hard to hit. Heavy ones hit as hard as ever |
| Deep mud | The same as soft, and every horse but a heavy one tires twice as fast |

It should be worth between two and four points in a hundred to somebody on the right horse, and never more than six. Use the hook that twists use, `src/match/joust/effects.ts`.
A sport that the ground doesn't touch says nothing about it. Chariots read the same field when they arrive.

| Host | Their place |
|---|---|
| Lady Marrowfat | Firm |
| Lord Grubb | Whatever yours was last time, with better hedges |
| Lady Catchpole | Deep mud |
| Lord Lull | Firm. Nothing starts before noon, so **the final joust is ridden into a low sun** and nobody can read a tell |
| Lady Strake | Fast, straight and measured. She charges 4 crowns for stabling each horse you bring |
| Lord Oddwick | Different every year, and he doesn't say until you are there |
| Lady Blunt | Fast. The crowd is rough: a hurt here lasts a week longer, one in four times |
| The Grand Tourney | Firm |

The calendar, the invitation and the entry page all say it in one line. That is what makes you pack a different horse.

## 3. Planning the show

The invitations page keeps what it has and gains four things. All of it is on one page with one total.

| Choice | Options |
|---|---|
| The two events | Only what you have a site for. The rest are shown grey, with what is missing and its price |
| The ground | Firm for nothing. Soft for 20 crowns, which is a lot of buckets. Fast for 20, which is a roller |
| The feast | Bread and cheese: free. **A proper supper:** 40 crowns and 14 sacks of grain, and needs the kitchens |
| Purse, gate, attraction, twist | As today |

- **The crowd stops at what you have room for:** 200 on the grass, 400 with the first stands, 800 with the second. The page says how many you would turn away.
- **Stars** are worked out as today, up to five, with one more for stables and kitchens, one more for the proper supper, and one fewer if a quarter of the crowd is turned away. The page lists where each star comes from.
- **Grain is grain.** The sacks come out of `estate.store`. The page says what that leaves for the winter, and asks again if families would go hungry.
- **Your knights haven't travelled,** as today, and that is said here because it is a real advantage.

## 4. A good show, and a bad one

| The show | From | What follows |
|---|---|---|
| Good | 4 stars or more | You **choose your week** in next season's tour. Two of the strangers on your hiring board at the start of the season are a class better. If a family is waiting to be asked, one more may come that season. Every lord and lady who came thinks a little better of you |
| Ordinary | 2 or 3 | Only its name moves, as today |
| Bad | 1 star | 10 renown lost, a quarter of the gate handed back, and two houses, the ones who like you least, think worse of you |

- **Choosing your week** happens once, on the first morning of the season, from any stage week after the first. The last before the Grand Tourney draws a crowd a quarter bigger. Leave it and it is drawn as today.
- **Two bad shows running,** and next season's stage at your place goes to the house that won the last season (or came second, if you did). It is yours again the year after.
- **No field or no lists** when the week before your stage ends, and the same happens there and then. It costs nothing but the stage. "Next week" warns you from two weeks before.
- **When your stage is elsewhere** you still go to it, like any other: wagon, road and all.
- **The host is on the offers** (`stage.host`), so the table, the road and the Crier need nothing special. Whoever has it holds what they like to hold, on their ground.

## 5. Tilting it your way

A host is expected to help their own a little. One extra row on the page:

| Tilt | What it does | How far it goes |
|---|---|---|
| All fair | Nothing | 0 |
| A kind draw | Your champion meets the worst jouster first | 1 |
| Their end is wet | Every rival's first joust is on soft ground, and yours isn't | 1 |
| A word with the judge | A pass that would be level goes to yours | 2 |

You may pick more than one. **1 is good manners** and nobody says anything. At 2 there is a 25% chance that somebody notices, and at 3 or more 55%. The page says so.

**If they notice, it is a scandal:** two stars fewer, 12 renown lost, all seven houses think worse of you, and it goes in the long memory as a scar. The Crier prints it. For the
next season's show the most you can tilt is nothing, because the herald has come to watch.

## 6. Done when

- A sensible house earns its showground back in two or three seasons and still builds at least one room in the keep in ten.
- Good, ordinary and bad shows each happen: over ten seasons a sensible house has about 50%, 40% and 10%.
- Choosing no two events is best for everybody: the bots hold at least four different pairs between them.
- The targets for [the whole season](README.md#targets-for-the-whole-season) are met.
