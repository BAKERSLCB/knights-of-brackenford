# The hole under Barrow Hill

**Draft, all of it.** Leon asked for dungeons and brutality. This is one dungeon, in the game from week 5 of the second season, and it is there to answer one question: do you want another go?

Three knights go down a hole. Every floor has two doors with a clue on each. Pick a door, pick who goes in front, and watch. Then it's deeper, or home with what you've got.

**In the game:** the mound behind the keep, **The hole** under Season, or "Barrow Hill is open" on the notice. **In a lab:** `#delvelab`. `#delvelab?party=torra.sword.mail_bram.axe.plate_pip.mace.light&bag=net.bandages&seed=12` is one particular hole and one particular three. The lab saves nothing.
What is different for a real house is [below](#in-a-real-house).

- Rules: `src/knights/delve/`. Every number is in `tuning.ts` and every word in `words.ts`. `hole.ts` digs the hole, `delve.ts` is the trip, and `lore.ts` is what the player knows.
- Screen: `src/knights/delve/screen/`. Rooms, doors, crowd and creatures: `src/art/knights/delve/`. Lab: `src/labs/knights/delve/`.
- Tests: `tests/knights/delve.test.ts`, `delveDoors.test.ts` and `delveScreen.test.ts`, `delveGame.test.ts` for the house and `delvePage.test.ts` for its page. `delveBelow.test.ts` is for somebody [left behind](#left-behind), and `delveCareers.test.ts` for whole careers of it. The bots that check the balance are in `delveBots.ts` beside them, and what they do is in `delvePlay.ts`.

## A trip

1. **Pack.** Three knights, a weapon and armour each ([pairs](pairs.md) kinds, no poles), and two things from the shed. Two clues can be heard from the top. Both of those are behind a
   door in the first three floors, so they are worth packing for. A goatherd at the top says one true thing about the stranger of the two.
2. **Two doors.** Each has a true clue and shows what there is to take. One has a [bell](#the-bell-and-the-notebook). A chest is worth more and better guarded. Supper is worth half, and puts everybody right a little.
3. **Who goes first.** They fight. The other two hold the torches and shout.
4. **One question.** Once somebody is badly hurt, or after three rounds, it stops, once. The page shows what both of them have left.
   - **Finish it:** one rush for everything. Whoever has more left usually wins it, and whoever loses it goes down.
   - **Hold:** carry on, blow for blow.
   - **Swap:** somebody else runs in. They get bitten first, and then land a big one.
   - **Use something** from the bag.
5. **Deeper, or home.** The page says what the clue meant and what works on it. Health and breath carry over. The pile is only yours if you walk out with it.

Four floors, then the Black Door and two more. Behind the Black Door the clapping stops, and the crowns nearly double. From there, carrying somebody home costs half of what was found past it.

- **Whoever goes down has to be carried,** and whoever is carrying can't fight. With one down there is nobody to swap to. With two down it's home, and a skeleton helps.
- **All three down:** the skeletons carry them out, quite gently, and keep the crowns.
- **Nobody dies in a fight.** The only way is to be [left behind](#left-behind), and then not fetched. Nobody loses a limb yet: see [what is decided](#for-leon-to-rule-on).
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
- **You learn it by playing.** A face on a familiar clue means it could be that creature. “Or not” means there is still another possibility. Pick the door to see what helps or hurts on each knight’s kit.
- **The right weapon** adds 38 in 100 to every swing and the wrong one takes off 38. The right armour takes 30 off every bite and the wrong one adds 24.
- **The creatures** are the ones from the quests, made to walk, bite, flinch and fall over. The griffin, the serpent and the giant are left. Each would take its drawing cut into about six joints, a
  room, three clues and a row in the table. The griffin is the easy one. The other two are only heads so far, so somebody has to draw the rest.

## The bell and the notebook

**Draft · [#399](https://github.com/BAKERSLCB/knights-of-brackenford/issues/399)**

One door on each ordinary floor has a brass bell. The other is always quiet. A third of the bells need a net, a third need a healthy leader, and the rest split evenly between torch and spear. The roll for the bell is separate from the rolls for the rooms, treasure and fights. The trip back down for somebody has no bells.

| On the door | How to get past it |
|---|---|
| Net | Muffle the bell. |
| Torch | Spot the wire. |
| Spear | Somebody still standing can reach the bell with their spear. |
| 8+ ♥ | Send a knight with at least 8 health to lift it clear. A knight below that gets “Rings!” on their button. |

A ringing bell adds 12 to the creature’s strength for that fight. Catch it with a tool or spear and the party gets the jump on it, taking 6 off. A healthy leader lifts a heavy bell clear with no change to the fight. The bell takes nothing from the bag. Using the tool **in the fight** still spends it. The guard is set once as the leader goes in. Swapping, answering or reopening that fight never applies the change again.

**Two decisions with the usual three and a full notebook.** On lab seed 35, with meat, the reader takes the bear guarding 19 crowns. Bring a net instead and it takes the boar and supper behind the muffled bell. On seed 317 the reader takes the bear for 12 crowns while fit. Give each knight 7 health and it takes the quiet boar for 6 and supper. The tests keep the dice the same for each pair.

**In Torra’s season story**, seed 7000, the third floor offers 46 crowns behind a heavy bell. Aldous has 5 health and Cael 4. They would ring it. Torra has 9 and can lift it. The room behind it stays a mystery. The same route still reaches the wall with 293 crowns and Torra on 7 health.

**What comes back.** The notebook quotes each clue under the creature actually met. The saved house keeps those pairs in its existing list of facts. A tip or an older save with separate lists of clues and creatures never creates a sighting. A feather can still be either creature. On a familiar, unambiguous door, the sign picks out a useful thing still in the bag or kit on somebody still standing. It says what is missing if nobody can help. The lab keeps Notes for another go, until the page closes.

On house seed 3, turn 17, send Aldous through the right-hand door, “A rattle in step with you.” Hold. Reload on the stairs and carry Aldous home with 23 crowns. At the next season’s first doors the same rattle is on the **left**. The sign now says “Skeletons” and “No mace”. The quiet wolves on the right face three swords. This example uses the starting four signed for good and the usual kit.

## Whether it's worth thinking

### Matched door choices · Draft

**Always left now gives up 14.1% of the reader’s crowns in the lab**, up from 7.5%. The richer door gives up 10.1%, up from 4.3%. It still beats the reader on 45.1% of holes. In a first house trip always going left gives up 22.7%. The reader goes past the Black Door less often. Median returns fall by five crowns in the lab and stay at 100 for the house.

Each habit plays the same 1,500 seeds (`1 + 7i`, starting at zero) with a net and bandages. Only the door habit changes. All pick a leader and answer using the existing thinking bot. Each gets its best single stopping rule across the same nine levels of caution. The reader weighs the visible bell, the clue, the party’s kit and the value of supper to a hurt party. A fixed habit can still send its best leader through the door it picked. “Supper” takes the left when neither has supper.

The three lab knights have 55 in each stat, the usual gear and a full notebook. The house starts with the four knights of Briarwood seed 7000 signed for good. Advance to turn 17 and change just the house seed that digs the hole. The house uses its own three, gear, difficulty and purse, with first-trip knowledge and the goatherd’s tip. Every run checks the settlement with `step`. These returns describe a single trip with one roster.

Read each pair **before → now**. Crowns include the trips that paid nothing. Loss is the share that failed to get home with the pile. Floor is the mean last floor attempted. Below means past the Black Door. Wins count strictly more crowns than the reader on the same seed under the same rules. The final three habits were added for this run.

**Lab**

| Door | Crowns | Loss | Floor | Below | Wins | Ties |
|---|---:|---:|---:|---:|---:|---:|
| Reader | 97.92 → 95.89 | 18.9% → 14.9% | 4.67 → 4.45 | 58.1% → 48.4% | — | — |
| Left | 90.60 → 82.41 | 17.9% → 21.2% | 4.19 → 4.09 | 39.0% → 35.3% | 40.7% → 39.4% | 11.6% → 11.8% |
| Richer | 93.71 → 86.16 | 19.6% → 17.1% | 3.76 → 3.52 | 23.1% → 18.0% | 47.0% → 45.1% | 8.5% → 8.7% |
| Poorer | 74.38 → 67.43 | 14.3% → 17.9% | 4.59 → 4.49 | 54.4% → 50.8% | 24.7% → 19.7% | 13.2% → 15.1% |
| Supper | 78.38 → 72.23 | 16.5% → 18.9% | 4.45 → 4.35 | 49.4% → 45.3% | 30.0% → 28.0% | 11.4% → 11.9% |
| Random | 87.24 → 80.86 | 12.9% → 19.8% | 4.00 → 4.09 | 34.5% → 36.4% | 40.7% → 39.1% | 8.3% → 12.0% |
| Right | 81.69 | 20.7% | 4.11 | 36.3% | 38.3% | 12.8% |
| Quiet | 88.76 | 18.9% | 4.17 | 38.1% | 40.1% | 14.9% |
| Bell | 76.34 | 17.2% | 3.85 | 29.3% | 35.7% | 8.7% |

**House**

| Door | Crowns | Loss | Floor | Below | Wins | Ties |
|---|---:|---:|---:|---:|---:|---:|
| Reader | 113.47 → 113.52 | 24.1% → 24.0% | 3.78 → 3.69 | 27.6% → 23.9% | — | — |
| Left | 96.34 → 87.77 | 26.7% → 29.9% | 3.25 → 3.18 | 12.5% → 11.4% | 36.1% → 33.6% | 18.1% → 19.7% |
| Richer | 107.03 → 98.22 | 28.5% → 32.5% | 2.95 → 2.91 | 5.2% → 4.9% | 44.7% → 40.8% | 11.7% → 14.1% |
| Poorer | 73.93 → 70.42 | 28.1% → 28.8% | 3.57 → 3.48 | 22.5% → 19.7% | 18.5% → 19.3% | 29.9% → 26.9% |
| Supper | 78.73 → 73.80 | 29.8% → 31.3% | 3.50 → 3.41 | 20.3% → 17.6% | 24.9% → 23.9% | 23.6% → 23.1% |
| Random | 94.06 → 87.63 | 28.7% → 30.7% | 3.23 → 3.17 | 12.2% → 11.3% | 36.0% → 34.3% | 18.5% → 18.3% |
| Right | 87.79 | 24.7% | 3.02 | 8.6% | 35.5% | 14.8% |
| Quiet | 94.17 | 29.5% | 3.25 | 12.7% | 32.3% | 24.8% |
| Bell | 80.97 | 28.2% | 2.97 | 7.2% | 34.1% | 13.9% |

**What comes home.** Each depth entry counts trips reaching floors five and six, in that order. Every house run passes the wall and carries everybody home if it can. None of these trips killed a knight under either set of rules.

| Door | Lab median | Lab 5 / 6 | House median | House 5 / 6 | Houses offered the wall |
|---|---:|---:|---:|---:|---:|
| Reader | 92 → 87 | 871 / 494 → 726 / 402 | 100 → 100 | 414 / 108 → 359 / 94 | 121 → 107 |
| Left | 83 → 79 | 585 / 268 → 530 / 222 | 85 → 73 | 188 / 43 → 171 / 36 | 48 → 47 |
| Richer | 83 → 76 | 347 / 94 → 270 / 55 | 87 → 87 | 78 / 11 → 74 / 12 | 23 → 20 |
| Poorer | 68 → 62 | 816 / 447 → 762 / 397 | 66 → 61 | 337 / 93 → 296 / 79 | 101 → 86 |
| Supper | 70 → 67 | 741 / 383 → 680 / 332 | 66 → 61 | 305 / 89 → 264 / 73 | 95 → 80 |
| Random | 77.5 → 76 | 517 / 220 → 546 / 206 | 73 → 73 | 183 / 42 → 170 / 36 | 58 → 50 |
| Right | 76 | 544 / 216 | 73 | 129 / 31 | 44 |
| Quiet | 84 | 572 / 265 | 84 | 191 / 43 | 57 |
| Bell | 69 | 439 / 158 | 73 | 108 / 28 | 32 |

**The longer check.** With three adults who have 55 in each stat and a notebook that grows from season to season, `walls(334, 3000)` in `fittingBots.ts` counted 379 offers before and 336 now. The next 334 houses, starting the same seed sequence at index 334, had 347 offers over another 3,000 trips. Nobody lost a hand without choosing to reach in. The price and who is eligible stay the same. Fewer parties reach the wall with all three standing.

Run `DELVE_DOORS=1500 npx vite-node tests/knights/delveDoors.ts`. For the earlier rules, copy only that file into a checkout of `ecffda1d` with its dependencies installed and run the same command. The script prints the stopping rules as well.

**A second set of holes.** Keep the lab’s chosen stopping rules and run `tally({ ...THINKS, door, care }, 1200, 55, 50003)` from `delvePlay.ts`. With care 0, the reader earns 98.93, always left earns 84.72, always right 83.08 and always quiet 92.47. With care 3, always rich earns 86.80 and always taking the bell 76.47. Quiet is a strong fallback. The reader loses the pile less often, 13.3% against 16.8%.

**When to turn back.** Take the same reader in the lab and insist on a particular last floor. Staying for six earns fewer crowns than stopping at five and nearly doubles the risk. Looking at the party and deciding on the stairs earns more than either.

| Always home after floor | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---:|---:|---:|---:|---:|---:|
| Crowns | 12.46 | 27.40 | 46.57 | 69.15 | 84.01 | 78.97 |
| Loss | 0.1% | 1.1% | 3.7% | 10.1% | 22.6% | 40.7% |

Run `DELVE_SURVEY=1500 DELVE_PART=habits npx vite-node tests/knights/delveBots.ts` for these stopping choices.

### Earlier survey before the bells

The wider survey below describes the rules at `ecffda1d`. It also changed gear, leaders and answers. Use the matched figures above to compare the doors.

Bots, 1,500 trips each with the same three knights of 55. Each stops wherever suits it best, so nothing loses only because it went home at the wrong time.

| | Crowns a trip | Lost it all |
|---|---|---|
| Reads the clues, packs for what it can hear | **100** | 18% |
| Reads the clues, packs the usual | **98** | 19% |
| Ignores the clues | **67** | 19% |
| Never reads a door, picks who goes first well | 87 | 13% |
| Reads the doors, sends whoever is freshest | 85 | 14% |
| Somebody anyhow goes first | 64 | 15% |
| Always uses something | 82 | 17% |
| Always holds | 79 | 17% |
| Always finishes | 67 | 19% |
| Always swaps | 61 | 20% |

Measured again once [carrying somebody up from below](#left-behind) cost half the crowns found there. Everything pays less than it did, the best most of all, because the best go deepest. It was 118 and 72 at the top.

**Reading is worth 1.5 times as much as not.** The target was half as much again. For knights of 45 it is 70 against 48, and for 65 it is 135 against 88.

**It works on the very first trip.** Somebody who reads the page brings home 76. Somebody who only presses things brings home 41.

**No answer is always right.** Each is the best one about a quarter of the time it is offered: finish 30 in 100, use 27, swap 25, hold 25.

**No habit beats thinking.** The left door 91, the richer 94, the poorer 74, supper 78, the same one always in front 68.

**Nor does any one floor.** Reading the clues, and always home after:

| Floor | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Crowns | 12 | 27 | 47 | 70 | 86 | 85 |
| Lost it all | 0% | 1% | 3% | 8% | 20% | 37% |

So the Black Door is a real gamble, and it pays best for whoever looks at the state of the three of them first.

**Nor does any one set of gear,** though it is closer than it was. The best sets make 96 or 97, against 100 for packing what you hear, which is within the noise. The best two things from the shed make 97 and the worst 86.

**Questions from the earlier survey**

- Always going to the bottom makes 85 against 98. That is no better than always stopping at five, so the last floor is only for whoever looks first.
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
- **Carrying somebody up from below the Black Door** leaves half the crowns found past it down there. What was found above it is safe.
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
| 0 | 55 | 197 | 13% | 46% | 134 | 16% | 21% | 1.5 |
| 8 | 66 | 283 | 15% | 58% | 187 | 8% | 17% | 1.5 |
| 16 | 78 | 384 | 13% | 62% | 249 | 12% | 26% | 1.5 |

What it does to ten seasons of a whole house is under [After the hole](balance.md#after-the-hole).

## The golden shovel

**Draft [#403](https://github.com/BAKERSLCB/knights-of-brackenford/issues/403).** From the second spring, look under **Season → Rivals → Golden shovel**. Rivals can already have a score when your three get their first chance in week 5. Tap the shovel when packing to check who to beat. Back leaves the bag as it was. The table is also on the result card and at the closed hill. A fitting, someone still down there or a rescue takes precedence.

- One ordinary trip per house each season. Clear a floor and bring all three home to score it. Carrying counts at the usual cost. All down, back from the doors or someone left below shows the floor they reached and scores nothing. Going back for someone never changes the score.
- A new hill record goes on the board when the party gets home. If it is yours, the goatherd puts it in the books and you see it on the way out. The first house home from that depth keeps the line in the record book. Equal floors share a place.
- When the final week ends, the deepest **scoring** trip wins. All houses tied for first hold the shovel for the following season. If nobody scores, even if nobody went, the shovel goes back in the shed. Skip as often as you like.
- The gardener plants it beside the village mound if you won or tied. A line in the books and the shovel itself are the whole prize. No extra crowns, renown, season points or stop at supper.
- `src/knights/game/depths.ts` keeps this season, the previous winter and the hill record in `delve.depths`. The trip's settlement writes its mark. The week that awards the shovel opens a blank page for the next season in the same save. An older house starts on the week you open it. Its personal best stays on the hill. No made-up results for earlier weeks.

**The other seven.** Each house has its own draw for the week and its own hole. There is a 16% chance of staying home. Otherwise they pick one week without a competition. Three of their own riders go, with today's legs, armour, weapons, a net and bandages. `src/knights/delve/expedition.ts` plays the same fights at their own difficulty. They read the clues, learn as they go, mind the bells, swap who's in front, use their bag and turn back when they're low on health. They carry everyone out if they can and pass the wall by. Their trip leaves the tour, riders, purse and gear alone.

**Try it.** In Torra's `#storylab` chapter at the wall, choose Home. Strake and Lull had tied on floor 3. Grubb went down on 5 and lost the lot. Briarwood comes home from 5 with a record. In the next spring's chapter Oddwick has made it to 6. The two phone sizes play these scenes in `scripts/e2e-webkit/house/depths.mjs`.

**A check over nine contests per house.** `DEPTH_HOUSES=24 npx vite-node tests/knights/depthBots.ts` starts at seed 7000 and adds 7919 each time. Keep the first four signed, leave the rest to the house and take the first trip you can with the reader in `delvePlay.ts`. Across 216 seasons the house went 137 times, won outright 18 times and shared the shovel 32 times. There were 83 shared winters in all. Rivals went 1,270 times out of 1,512 chances. The winning floor was 2 once, 3 in 13 seasons, 4 in 70, 5 in 79 and 6 in 53.

## Left behind

**Draft,** all but the first rule, which is [decided](bible.md): somebody can only die down there by being left, below the Black Door, at most one a trip. The rules are `src/knights/game/below.ts` and `leave`, `startFetch` and `carryCost` in `src/knights/delve/delve.ts`. The numbers are `below` and `fetch` in `src/knights/delve/house.ts`, and `carry` and `fetch` in `tuning.ts` beside it.

**Leaving**

- **Only on the stairs below the Black Door,** with exactly one down and two standing. You carry them, and leave half the crowns from down there, or you leave them, and keep the lot. The two who are left have their hands free, and can go deeper.
- **It never happens by itself.** It takes two taps, and a trip that ends with the week always carries them.
- **It isn't offered** for anybody under 18, by a house of fewer than four, with somebody down there already, or when there isn't another week at home this season. So nobody is ever down there as a season ends.
- **The date is fixed as they are left:** the next week at home. It never moves, whatever the calendar does.
- **Until then** they are still yours and still paid, and their gear is down there with them. Nobody can sell, tempt, sack or send them, and nobody can go straight on to the next stage. It costs them 15 loyalty.

**Fetching**

- **All of that week,** by one, two or three who are at home. It doesn't use up the season's trip. Anybody still standing can try again, more tired each time, and the doors are different.
- **Three floors:** the two above them, then theirs. No crowns, no renown, no experience. It is 10 easier than the house's own hole.
- **On the last floor** they shout what is behind both doors. One of them is what got them. They are in the room with 6 health, and can always get up and go in front.
- **Fetched, they get** a week in the infirmary, 15 loyalty, as likely as not a friend, and "the Fetched" to choose as a name.
- **If everybody else is in bed when the week ends,** the skeletons bring them up: three weeks in the infirmary, and without their gear. A small house that tried everything never loses somebody for being small.

**If nobody comes,** they don't come back up. It happens as that week ends, never on a roll, and everything has said so: the button, the card, the notice each week and the [undone card](house-game.md#what-is-still-undone).
It costs 10 renown, 12 loyalty from their friends and 5 from everybody else. Their gear is gone. The Crier has [one story and nothing else](crier.md#the-hole). There is a stone by the mound, and nobody new is ever given that name.

### What the plan said, and what was built

- **Carrying costs half,** and not all of it. All of it made the hole worse to play: past the door, nobody sensible went on.
- **Fetching is 10 easier,** and not 8.

### Whether they can be fetched

16 sensible houses over ten seasons. In every week at home that had four or more there, one of the best three was taken to be down on floor 5 or 6 with something at random, and the house went back for them as often as it could (`GAME_FETCHES=8 npx vite-node tests/knights/gameBots.ts`, twice):

| | Weeks | First try | By the end of the week |
|---|---|---|---|
| Floor 5, seasons 2 and 3 | 145 | 81% | 97% |
| Floor 5, seasons 4 to 7 | 273 | 86% | 99% |
| Floor 5, seasons 8 to 10 | 182 | 87% | 99% |
| Floor 6, seasons 2 and 3 | 95 | 62% | 92% |
| Floor 6, seasons 4 to 7 | 261 | 74% | 96% |
| Floor 6, seasons 8 to 10 | 217 | 76% | 97% |
| **All of them** | 1,173 | **79%** | **97%** |
| Target | | 70 to 85% | 92 to 97% |

How many go matters more than anything. On paper, with fresh legs, the right things for whatever is down there, and somebody who knows it all (1,500 tries each):

| | Three | Two | One |
|---|---|---|---|
| Floor 5, a house of 55 / 66 / 78 | 90 / 91 / 93% | 53 / 58 / 62% | 25 / 28 / 34% |
| Floor 6 | 84 / 86 / 89% | 38 / 42 / 48% | 14 / 18 / 22% |
| Target | | at least 50% | at least 15% |

**Off the target:**

- **"Gets up" is a good moment more than a rescue.** Nothing bites them as they get up, because it had forgotten they were there, and their first blow lands hard. It is never the wrong thing to press. It wins a try that holding would lose in 3 of 100 with three gone down, 1 with two and 4 with one, where it is 15 of the 100 times it is asked. The target was 12 in every 100 tries. With three there, somebody else steps in anyway, and whoever was left gets up by themselves when nobody else can.
- **Two on floor 6** are under half, and one is just under for a house of 55.
- **Floor 6 in the first two seasons** is under the target at the first try.

What leaving does to ten seasons of a house is under [After the hole](balance.md#leaving-somebody).


## The hand

**Decided by Leon, 31 December 2026.** A permanent loss needs a choice with the price written on the button. At most once a season.

**Draft, built.** On the stairs below the Black Door look for teeth marks in the stone. Everybody must still be standing. The knight who went through this floor's door first must be at least 18, have more than 4 health left and still have both hands. Swapping places during the fight doesn't pass the choice on to anybody else. The wall never appears on a rescue or after somebody was left behind.

The first eligible visit is certain. After that the house gets one roll on the trip's `wall` dice, one chance in three on the first floor won below the Black Door. Walking past or choosing **Leave it** spends the offer for that season. It costs nothing and the same treasure waits for another visit.

Tap the glint to see who it is, what they can get and how much health they would have left. Even on a resumed trip, the steward stays clear of the portrait and question. This also applies when you decide whether to carry somebody home. **Leave it** is the gold button. **Reach in. It will cost the hand, for good.** is on the other side of the screen from the glint. Neither works for half a second. Only that second choice takes 4 health and the shield hand. The house saves both the price and the treasure before the snap. A failed write leaves the knight and the offer as they were.

| In order, once each | Crowns | Renown |
|---|---:|---:|
| The Barrow King's crown | 500 | 40 |
| All eleven of his rings | 700 | 25 |
| His cat, now asleep on the mound for good | 0 | 60 |

The treasure is in the other hand. It goes in the books when they come out, even if everybody fell or the week ended at the next doors. It is always separate from the pile that a party carrying somebody has to halve. You can still go deeper, but nobody can be left behind on this trip. After the cat there are no more offers.

### What goes on the end?

The smith has three pictures of the knight. Try them all, then choose one for good. The house can go back to the village and return through **Season → The hole** that evening. The notice says who is waiting. Ending the week fits a hook automatically, **only** if the hand is already gone.

| Fitting | What it does | What it costs | Name offered |
|---|---|---|---|
| Hook | Once each joust a fall becomes a cracked shield. The hook is through the saddle | 10 less speed in jousts, 10 less archery | the Hooked |
| Iron hand | 10 more strength on foot, in pairs, the melee, castle, pen and dungeon | 6 less speed in those same fights | Ironhand |
| Ladle | 5 more rest a week for everyone at home. Two ladles still make one pot of soup | 2 less strength everywhere | of the Ladle |

Once, at the smith's, defence falls 5 and piety rises 8, including both ceilings. They gain 10 loyalty and 60 XP under the usual rules for learning. The [fitting](character-design.md#the-shield-hand) and its effects follow them if they change houses. The melee's temporary loss is still on the weapon side.

`src/knights/game/hand.ts` handles the offer, choice and payment. `src/knights/people/fittings.ts` has the lasting changes and the ones counted only for the day. [The survey](balance.md#the-hand) gives the original numbers, what changed and how to run it. `tests/knights/fittings.test.ts` and `delvePage.test.ts` cover the rules, pictures and taps.

## For Leon to rule on

**Decided** (31 December 2026):

1. **Death.** Only by being left behind, and only below the Black Door. At most one a trip. **Built:** see [Left behind](#left-behind).
2. **Limbs.** For good only from a choice whose price is written on the button. At most once a season. See [The hand](#the-hand).

Still open. [The plan for the real game](delve-plan.md) goes ahead with these suggestions unless Leon says otherwise.

3. **How often.** Suggested: once a season, on a week with no competition, so that it's a treat and not a wage.
4. **What it pays in renown,** by how deep you got and walked out from. If you are carried out, only a treasure from the wall pays.

   | Floor | 1 | 2 | 3 | 4 | 5 | 6 |
   |---|---|---|---|---|---|---|
   | Renown | 0 | 1 | 2 | 4 | 8 | 14 |

5. **Who is hurt afterwards.** Suggested: whoever was carried gets a week or two in the infirmary, as after a bad fall.

## Not done

- A house with no weapons for fighting on foot has only the old swords, so it can hear that it wants a mace and not have one. Nothing there says that the armoury sells them.
- Gear quality does nothing in the lab. Every sword there is an ordinary sword.
- No new sounds. Everything heard is from the joust, the melee or the village.
- Nobody has played it with their thumbs yet.
