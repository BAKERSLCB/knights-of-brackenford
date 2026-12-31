# The hole under Barrow Hill

**Draft, all of it.** Leon asked for dungeons and brutality. This is one dungeon, in the game from week 5 of the second season, and it is there to answer one question: do you want another go?

Three knights go down a hole. Every floor has two doors with a clue on each. Pick a door, pick who goes in front, and watch. Then it's deeper, or home with what you've got.

**In the game:** the mound behind the keep, **The hole** under Season, or "Barrow Hill is open" on the notice. **In a lab:** `#delvelab`. `#delvelab?party=torra.sword.mail_bram.axe.plate_pip.mace.light&bag=net.bandages&seed=12` is one particular hole and one particular three. The lab saves nothing.
What is different for a real house is [below](#in-a-real-house).

- Rules: `src/knights/delve/`. Every number is in `tuning.ts` and every word in `words.ts`. `hole.ts` digs the hole, `delve.ts` is the trip, and `lore.ts` is what the player knows.
- Screen: `src/knights/delve/screen/`. Rooms, doors, crowd and creatures: `src/art/knights/delve/`. Lab: `src/labs/knights/delve/`.
- Tests: `tests/knights/delve.test.ts` and `delveScreen.test.ts`, `delveGame.test.ts` for the house and `delvePage.test.ts` for its page. The bots that check the balance are in `delveBots.ts` beside them, and what they do is in `delvePlay.ts`.

## A trip

1. **Pack.** Three knights, a weapon and armour each ([pairs](pairs.md) kinds, no poles), and two things from the shed. Two clues can be heard from the top. Both of those are behind a
   door in the first three floors, so they are worth packing for. A goatherd at the top says one true thing about the stranger of the two.
2. **Two doors.** Each has a clue that is always true, and what's in there to take. A chest is worth more and better guarded. Supper is worth half, and puts everybody right a little.
3. **Who goes first.** They fight. The other two hold the torches and shout.
4. **One question.** Once somebody is badly hurt, or after three rounds, it stops, once. The page shows what both of them have left.
   - **Finish it:** one rush for everything. Whoever has more left usually wins it, and whoever loses it goes down.
   - **Hold:** carry on, blow for blow.
   - **Swap:** somebody else runs in. They get bitten first, and then land a big one.
   - **Use something** from the bag.
5. **Deeper, or home.** The page says what the clue meant and what works on it. Health and breath carry over. The pile is only yours if you walk out with it.

Four floors, then the Black Door and two more. Behind the Black Door the clapping stops, and the crowns nearly double.

- **Whoever goes down has to be carried,** and whoever is carrying can't fight. With one down there is nobody to swap to. With two down it's home, and a skeleton helps.
- **All three down:** the skeletons carry them out, quite gently, and keep the crowns.
- **Nobody dies and nobody loses a limb.** Not here. See [what is decided](#for-leon-to-rule-on).
- **Somebody always wins.** After six rounds there is one last rush. If the knight loses it, the next one steps up.

A floor takes about 12 seconds to watch, and nine in ten are under 21. Before, it was 24. There is 2× and 4× as well. About 3 swings in 100 do nothing at all.

## What's down there

| | Hit it with | Not with | Wear | Not | Stops it | From floor |
|---|---|---|---|---|---|---|
| Boar | Spear | Sword | Padded coat | Mail | Net | 1 |
| Three wolves | Sword | Spear | Mail | Padded coat | Torch | 1 |
| Bear | Axe | Sword | Padded coat | Mail | Meat | 1 |
| Three skeletons | Mace | Spear | Mail | Padded coat | Nothing | 1 |
| Troll | Axe | Mace | Plate | Padded coat | Meat | 2 |
| Basilisk | Mace | Spear | Padded coat | Plate | Net | 2 |
| Ghost | Sword | Axe | Padded coat | Mail | Torch | 2 |
| Dragon | Spear | Mace | Mail | Plate | Meat | 3 |
| The goose | Spear | Axe | Plate | Mail | Net. Bread ends it | 3 |

The boar, the wolves and the bear mind the same things as in the [Beast Pen](beasts.md), and everybody knows those three from the start. A test keeps the two pages the same.

- **Three clues each, and five that could be either of two.** “One white feather.” is the basilisk or the goose.
- **You learn it by playing.** Once met, its face is chalked on any clue you've had before (with “or not” if it could be something you haven't met), green and red marks show on everybody's kit, and Notes has the lot. That lasts until the page is closed.
- **The right weapon** adds 38 in 100 to every swing and the wrong one takes off 38. The right armour takes 30 off every bite and the wrong one adds 24.
- **The creatures** are the ones from the quests, made to walk, bite, flinch and fall over. The griffin, the serpent and the giant are left. Each would take its drawing cut into about six joints, a
  room, three clues and a row in the table. The griffin is the easy one. The other two are only heads so far, so somebody has to draw the rest.

## Whether it's worth thinking

Bots, 1,500 trips each with the same three knights of 55. Each stops wherever suits it best, so nothing loses only because it went home at the wrong time.

| | Crowns a trip | Lost it all |
|---|---|---|
| Reads the clues, packs for what it can hear | **118** | 19% |
| Reads the clues, packs the usual | **115** | 25% |
| Ignores the clues | **72** | 25% |
| Never reads a door, picks who goes first well | 99 | 25% |
| Reads the doors, sends whoever is freshest | 95 | 20% |
| Somebody anyhow goes first | 69 | 21% |
| Always uses something | 97 | 29% |
| Always holds | 92 | 29% |
| Always finishes | 77 | 25% |
| Always swaps | 68 | 27% |

**Reading is worth 1.6 times as much as not.** The target was half as much again. For knights of 45 it is 79 against 50, and for 65 it is 161 against 98.

**It works on the very first trip.** Somebody who reads the page brings home 86. Somebody who only presses things brings home 42.

**No answer is always right.** When all four are offered, each is the best one about a quarter of the time: finish 29 in 100, use 28, swap 26, hold 24.

**No habit beats thinking.** The left door 104, the richer 102, the poorer 87, supper 92, the same one always in front 75.

**Nor does any one floor.** Reading the clues, and always home after:

| Floor | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Crowns | 12 | 27 | 47 | 70 | 96 | 103 |
| Lost it all | 0% | 1% | 3% | 8% | 20% | 37% |

So the Black Door is a real gamble, and it pays best for whoever looks at the state of the three of them first.

**Nor does any one set of gear.** The best sets make 107 to 110, against 118 for packing what you hear. The best two things from the shed make 111 and the worst 97.

**Still off:**

- The doors matter less than who goes first. Always taking the left one costs only a tenth.
- Always going to the bottom makes 103 against 115, so the deep floors could be crueller still.
- Any three weapons with a sword, an axe and a mace beat any with a spear.
- A knight of 65 brings home 1.4 times what one of 55 does.

Rerun it with `DELVE_SURVEY=1500 DELVE_PART=mind npx vite-node tests/knights/delveBots.ts`, and `habits`, `packs` or `watch` for the rest. Each takes about a minute, and they can run at once.

## Watching it

- **A room each:** acorns for the boar, a laid table for the wolves, statues for the basilisk, a wedding for the ghost. The goose has the only clean one.
- **The stands are full of skeletons in scarves.** They clap politely, whoever wins. Behind the Black Door there is one.
- **It lands:** the picture stops for a moment and shakes, blood stays on the floor, helmets and weapons come off and lie there, something comes off the creature too (a tusk, an ear, an arm), and the troll brings some of the ceiling down.
- **Calm motion** tells the same floor by cutting from one stance to the next, with no shake, slow motion or anything flying.

`filmFloor()` stages a floor up front as a plain function of time. An answer makes a new film of the whole floor that is the same up to the question, so it carries on from there.

## In a real house

**Draft.** `src/knights/game/delve.ts` is the system, its numbers are `DELVE_HOUSE_TUNING` in `src/knights/delve/house.ts`, and its page is `src/knights/ui/screens/delve.ts`.

- **When:** from week 5 of the second season (turn 17), once a season, in a week at home. Three knights who are at home. It is the same hole all season, however often you pack.
- **With what:** what the house owns and can use today, or the old sword and coat. Fine and Master things help, as they do in a fight on foot.
- **How bad it is** goes by the best three in the house, whoever is sent. `hard = (level - 55) × 0.7`, from -4 to 22, is added to how fierce everything is, and the crowns are multiplied by `2 + 0.07 × hard`, from 1.8 to 3.5.
- **What it pays:** the crowns if they walk out, renown by how deep (0, 1, 2, 4, 8, 14), 8 experience each for every floor won, and from the bottom floor one chance in two of a [find](armoury.md) nobody has.
- **What it costs:** whoever fell misses 1 week, or 2 if it was below the Black Door. All three down is a week each. Going tires everybody by 20, or 30 for whoever fell, against 30 for a stage. Armour that went down with somebody needs mending.
- **What they learn is the house's,** for good. Three new knights know it too.
- **If the week ends with them down there,** it is never better than the stairs: home with the crowns from the stairs, home with nothing from a door, and in a fight they hold. The [undone card](house-game.md#what-is-still-undone) says which.
- **A trip is saved at every step,** and the save that ends one also pays for it, so closing the game is never a second go. Open it again and it is where it was: at the doors, at the question, or on the stairs.
- **The page** is the lab's, with your own knights and gear. The rest of the time it is the hill with its door shut: why, how deep anybody has got, and what you know about what is down there.
- **The mound** (`src/knights/ui/barrow.ts`) has six lanterns, one for every floor somebody has walked out from. They light one after another when three of yours have just come home.
- **The Crier** prints a story for the first trip, for the deepest yet (floor 3 or lower), for anybody past the Black Door, and for being carried out. Any other trip is a line in the books.

Reading the clues against ignoring them, for a house whose three are as good as the hole expects (`playOut` in `delvePlay.ts`, 600 trips each, the most careful or careless that suits each best):

| Hard | Knights of | Reads: crowns | carried out | below the Black Door | Ignores: crowns | carried out | below | Times better |
|---|---|---|---|---|---|---|---|---|
| 0 | 55 | 226 | 19% | 55% | 146 | 16% | 21% | 1.5 |
| 8 | 66 | 342 | 20% | 66% | 203 | 22% | 28% | 1.7 |
| 16 | 78 | 447 | 24% | 74% | 275 | 18% | 31% | 1.6 |

What it does to ten seasons of a whole house is under [After the hole](balance.md#after-the-hole).

## For Leon to rule on

**Decided** (31 December 2026), and not built yet:

1. **Death.** Only by being left behind, and only below the Black Door. At most one a trip.
2. **Limbs.** For good only from a choice whose price is written on the button. At most once a season.

Still open. [The plan for the real game](delve-plan.md) goes ahead with these suggestions unless Leon says otherwise.

3. **How often.** Suggested: once a season, on a week with no competition, so that it's a treat and not a wage.
4. **What it pays in renown,** by how deep you got and walked out from. Carried out pays nothing.

   | Floor | 1 | 2 | 3 | 4 | 5 | 6 |
   |---|---|---|---|---|---|---|
   | Renown | 0 | 1 | 2 | 4 | 8 | 14 |

5. **Who is hurt afterwards.** Suggested: whoever was carried gets a week or two in the infirmary, as after a bad fall.

## Not done

- A house with no weapons for fighting on foot has only the old swords, so it can hear that it wants a mace and not have one. Nothing there says that the armoury sells them.
- Gear quality does nothing in the lab. Every sword there is an ordinary sword.
- No new sounds. Everything heard is from the joust, the melee or the village.
- Nobody has played it with their thumbs yet.
