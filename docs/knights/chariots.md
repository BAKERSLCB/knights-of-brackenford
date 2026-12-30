# The chariot race

Four chariots, three laps, and nothing you can do about it once it starts. Everything here is a **draft** except what
[the plan](tour-steps/chariots.md) marks as decided. The numbers were found by bots.

- Rules: `src/knights/chariots/`. Every number is in `tuning.ts` and every word in `words.ts` and `telling.ts`.
- Screen: `src/knights/chariots/screen/`. Pictures: `src/art/knights/chariots/`. Try it at `#chariotlab`.
- Tests: `chariots.test.ts` and `chariotScreen.test.ts` in `tests/knights/`. The bots that check the balance are in `chariotBots.ts` beside them.

## What you choose

Seven things, all before the start: who **drives**, who stands **behind** them, the **cart**, two **horses** (they needn't
match), one **part** bolted on, one **weapon**, and the crew's **orders**.

| | What it is good for | What it costs |
|---|---|---|
| Light cart | Turning. It gets to the inside first and misses the wall | It breaks early, and gets thrown about |
| Racer | Fastest down the straight | It is wide in the corners |
| War cart | The most to break, and it wins shoves | Slow, and it won't turn |
| Fast horses | Gaining places on the straight | Spent by the last lap if they're pushed |
| Steady horses | The same on lap three as on lap one | No burst |
| Heavy horses | Shoving, and soft ground | Slow |
| Ram | Much worse for whoever you hit | Weight |
| Spiked hubs | Bites whoever touches you, and whoever you squeeze | Weight |
| High sides | A pole hardly ever lands on your crew | Weight. No help against an axe or a net |
| Wide axle | Few corners hurt you | It gives a ram something to hit |
| Pole | Knocks people out of their carts | No good against sides or a shield |
| Axe | Takes the cart apart | It lands less often |
| Net | Costs somebody a lot of ground | One throw |
| Big shield | Stops poles, most axes and some of a ramming | It never hits back |
| Take the inside | The shortest way, if nobody else wants it | Tires the horses, and the wall is there |
| Hunt them | Catches whoever cuts inside | Hits air if they swing wide |
| Save the horses | Fresh horses for the last lap and a half | You start at the back |

Better things are better at what they're good at. Their weakness stays. Friends drive better, Rivals hit harder, and two who
are Not Speaking are bad at both. Crews follow their orders most of the time.

## How a race goes

Twelve beats, a straight and a turn six times over. `raceBeat` plays one, and `runRace` plays them all.

1. **On a straight** the horses decide who gains. Then whoever stands behind swings at whoever is close.
2. **At a turn** everybody cuts inside, goes wide or rams, all at once. Only one crew fits on the inside.
3. **A cart with nothing left** breaks up, and stays in that lane for the rest of the race.
4. **A knight who is knocked out** is gone. The driver carries on alone, with nobody to fight for them.
5. **One race in three** has a cow in a lane on the second lap. Never a final.

It ends after twelve beats, or when one cart is left. Whoever is still going beats whoever isn't.

**Every moment says which choice did it,** and whose. Where that isn't plain, the rules ask what the same dice would have
done without that choice. `creditedTo` in `telling.ts` turns it into the words for your own list.

**The same seed and the same chariots always give the same race.** Each beat has its own dice and always throws the same
number of them, so a different cart never changes anybody else's luck.

## A day of it

Eight houses, one chariot each: two heats of four, then the first two of each in a final. `runMeeting` does all of it.

- **Between a heat and the final** a cart gets back half of what it lost, or all of it with a smith. Horses get half back.
- **A crew that qualified in pieces** keeps its place in the standings but doesn't start the final. Four go through all
  the same, so about one final in five has fewer than four carts at the start.

## The ground

An optional field on a race. Left out, it is firm. How often each pair wins on it, where a fair share is 25%:

| Ground | Fast | Steady | Heavy |
|---|---|---|---|
| Firm | 22% | 23% | 25% |
| Fast | 24% | 23% | 23% |
| Soft | 19% | 23% | 28% |
| Mud | 19% | 22% | 28% |

Mud also makes every corner more dangerous.

## What each house brings

Their usual, with one thing changed each time but never their orders. `turnout` in `houses.ts` says what.

| House | Usually |
|---|---|
| Lady Marrowfat | War cart, heavy horses, high sides, shield. Takes the inside |
| Lord Grubb | Whatever you brought last time |
| Lady Catchpole | Racer, steady horses, wide axle, shield. Saves the horses |
| Lord Lull | Light cart, fast horses, spiked hubs, net. Saves the horses |
| Lady Strake | Racer, fast horses, wide axle, pole. Takes the inside |
| Lord Oddwick | Something different every time |
| Lady Blunt | War cart, heavy horses, ram, axe. Hunts |

## What the bots measured

All 432 chariots that can be built from Plain things and a matching pair, with equal knights in every cart. The best 20 are
raced again on new seeds, because the top of 432 is partly luck.

| Question | Target | Measured |
|---|---|---|
| How often does the best one win? | 36% at most | 33% |
| Does any one part win on its own? | Each averages 21% to 28% | 22.6% to 25.3% |
| Does building for the three in front of you help? | 4 points at least | 36.4%, against 30.7% for the best all-round one |
| Is there more than one good idea? | Two of the best ten share no cart and no orders | Yes: light carts that take the inside, and war carts that hunt |
| What are the steps worth? | All Master beats all Plain by 4 to 8 | Plain 23.4%, Fine 27.2%, Master 30.9% |
| Does every house get a turn? | None wins twice as often as another | Lady Blunt wins 18% of days, Lady Marrowfat 11% |
| How often is somebody wrecked? | | 74% of races |
| How often is somebody knocked out? | | About one every two races |
| Who should drive? | | A Squire with a Berserker behind wins 40%. Swap them and it is 11% |

To run it again, about half a minute a part:

```sh
CHARIOT_SURVEY=400 CHARIOT_PART=builds npx vite-node tests/knights/chariotBots.ts
```

The parts are `builds`, `field`, `steps`, `crews` and `days`. Run all five after any change to `tuning.ts`.

**Each part and shield costs a lot and does a lot, on purpose.** When they were cheap and mild, one chariot was right against
everybody and nobody needed to look at who they were racing.

## Watching it

You can't steer, shout or stop it. So the screen has one job, which is to make plain what your choices did.

- **Before the flag** it shows all four chariots close up, and what each one brought.
- **During the race** the whole track is in view. A green or red word pops up over whatever one of your choices just did, and
  the same thing is written in the list beside it. The bar on top has the order and what is left of each cart.
- **A wreck or a knight in the air** is watched slowly and close up. Everything else is at full speed. At 6×, or when the player has
  asked for less motion, nothing is slowed, zoomed or shaken.
- **The shouts** come down after 2.5 seconds. There is one for the last corner if nothing else is going on, and one on the home straight for who is in front
  and how far back the next one is (Draft).
- **Afterwards** the list is sorted into what helped and what it cost you. That list and the pops are the same notes (`notesOf`),
  so nothing pops up that the list leaves out.

A race takes 30 to 45 seconds. Everything that happens leaves something behind: wheels that roll off, planks, ruts, loose horses that find
some grass, and knights who sit up, wonder where they are and shake a fist at the next cart to pass. Three geese on the wall count the laps.
In some races there is a cow.

| File | What it holds |
|---|---|
| `film.ts` | A finished race as places and times. No drawing, so tests can check all of it |
| `oval.ts` | The shape of the track, and where a spot on it is on the page |
| `scene.ts`, `ground.ts` | Drawing it. The ground, stands and rail are painted once and stacked |
| `sound.ts` | What it sounds like. Hooves swell as the pack comes round to your side |
| `screen.ts`, `style.ts` | The page around it |

**`openChariots()`** takes a finished race, how to draw each chariot (`rigs`), which one is yours, and the buttons for the end. It changes
nothing and saves nothing. `aftermath` is for lines under the result, such as who was hurt.

**`#chariotlab`** races any two builds on any ground. The address holds them and the seed, so a good race can be sent to someone:
`#chariotlab?me=war.heavy.hubs.axe.hunt&seed=5` has a cow, two wrecks and a fight on the last corner.
`#chariotlab?them=war.heavy.hubs.axe.hunt&ground=mud&seed=77` goes less well. A number after a thing is how well it's made:
`racer2` is a Master racer.

**Speed:** 60 frames a second in Chrome on a desktop machine at 844×390, and 52 with the processor slowed four times. It hasn't been timed on
a real phone.

## The Bram and Pip study

**Draft**, for [#264](https://github.com/ch-leon/knights-of-brackenford/issues/264). `#chariotstudylab` is ten seconds of animation to look hard at, not a race.
Bram swings at Pip, Pip brakes, and Bram goes across the road into a milestone. The wheel comes off, the horses run clear, and Bram
cartwheels into a haystack. It has no rules, no dice, no sound and no save, and nothing in the game uses it yet.

- **Look for:** Bram leaning away before the swing, the miss, the wheel losing height at each bounce and then rattling flat, and the legs.
- **The buttons:** replay, the moment before or after, one frame back or on (30 a second), play, a slider, and full, half or quarter speed.
  A keyboard has the arrows, `[` and `]`, space and R.
- **To send somebody a frame,** stop on it and copy the address: `#chariotstudylab?t=5.2&speed=0.25`.
- **With Reduce Motion on** it waits on the first picture until it is played, nothing shakes and the camera holds still (a little lower than usual, so that Bram stays in shot at the top of his flight).

| File | What's in it |
|---|---|
| `src/labs/knights/chariotStudy/timeline.ts` | Where everything is at any moment, from the time alone. No drawing. The two hits and the flight are slowed down here, whatever speed it is played at |
| `src/labs/knights/chariotStudy/scene.ts` | Drawing one moment, dust and straw included. It remembers nothing, so stepping back always gives the same picture |
| `src/labs/knights/study/` | The clock and the page. The next study gives `openStudy()` its length, its moments and a way to paint itself |
| `src/art/knights/chariots/tumble.ts` | The cartwheel, the legs, the cart going over, the wheel, the milestone and the haystack |

Tests: `chariotStudy.test.ts`. A frame takes about 5 ms to paint in WebKit on a desktop machine. It hasn't been timed on a real phone.

## On the tour

Lady Strake and Lady Blunt hold it, from the second season on. Eight houses, two heats and a final, and the same
[points](season.md#points) as archery. The house is paid once, however many of its crew come home.

- **You need a cart.** Nobody lends one, so without one the event is shut, and the setting-off page says so before you leave. Everything else has
  something old to fall back on.
- **The wagon** takes the chariot as three spaces.
- **One page chooses it all** (`src/knights/ui/crew.ts`): both seats, the cart, both horses, the part, the weapon and the orders. It opens on last time's
  chariot and the best two for the job. Six bars, the odds and the three others in your heat change as you do.
- **What they'll bring** is what each house is known for, or what they had when you last met. They may have changed it since.
- **Between the heat and the final** you can give new orders. Nothing else. What the chariot is was settled when it was entered.
- **Good jousters aren't good drivers.** Speed and piety drive, strength, melee and defence stand behind, and two who are friends beat two who aren't speaking.
- **The other houses never practise it:** their crews are 3 points worse at everything for the day (`TOUR.worse`), and the page says so.
- **A wreck can kill a horse:** 1 in 7 that one of the two dies, and likelier if one is Tired or old ([armoury.md](armoury.md#horses-can-die)). The page says what it is for the two you've chosen. The village's horses are never killed.
- **It tires both of them** as much as a joust.
- **Afterwards** the smith sends [a bill](armoury.md#carts), and every house you met has seen what you brought.

| | Where |
|---|---|
| The day: heats, final, places | `src/knights/tourney/races.ts` |
| The sport, which is one call: your orders | `sports.ts` beside it |
| Entering, odds, who's in your heat | `enterCompetition(..., racing)`, `chances`, `heatFor` and `bestCrew` in `src/knights/game/competitions.ts` |
| Between races, and the prize-giving | `src/knights/ui/screens/contest.ts` and `src/knights/ui/chariots.ts` |

What was chosen is kept on the driver's entry (`Entrant.chariot`), and a race is played again from its seed. So the save holds no film, and
closing the game anywhere comes back to the same day. Tests: `chariotTour.test.ts` and `chariotDay.test.ts`.

### What it leaves behind

A race is on for forty seconds and gets talked about all season. Everything here comes from the same list, `blowsIn()`: who went over the side
or went down with the cart, and whose doing it was.

- **Hurts.** Someone thrown out has 25 chances in 100 of being hurt, and each of the two in a wreck has 8. It lasts one to three weeks, and one race day in six has one in it. **Nobody dies.**
- **Feuds.** A crash you caused, or they did, adds to a [feud](competitions.md#rivals-who-remember-you). One alone isn't enough to start it. The first thing they say before a joust is about it, and
  the entry page says what happened last time under any house in your heat.
- **[A grudge that travels](season.md#grudges-that-travel).** The worst thing done to yours that day, or the last thing yours did.
- **A letter** from the lord or lady whose cart you turned into planks. Being thrown out isn't worth the ink.
- **[Friends or Not Speaking](bonds.md).** Two who win together may come home friends. Two who crash together may not be talking.
- **[Remembered](memory.md)** by both crews, and it's on the knight's own page.
- **The Crier** puts a crash above almost everything, and there is a [postcard](postcards.md) with somebody in mid-air on it.

Tests: `chariotAftermath.test.ts`. Numbers: `CHARIOT_TUNING.hurt`, `RIVALS_TUNING.cart`, `BONDS.chance`.
