# The hole under Barrow Hill

**Draft, all of it.** Leon asked for dungeons and brutality. This is one dungeon to try, in a lab, before anything about it goes in the game. It is there to answer
one question: do you want another go?

Three knights go down a hole. Every floor has two doors with a clue on each. Pick a door, pick who goes in front, and watch. Then it's deeper, or home with what you've got.

**Try it:** `#delvelab`. `#delvelab?party=torra.sword.mail_bram.axe.plate_pip.mace.light&bag=net.bandages&seed=12` is one particular hole and one particular three. It saves nothing, and
nothing in the game leads to it.

- Rules: `src/knights/delve/`. Every number is in `tuning.ts` and every word in `words.ts`. `hole.ts` digs the hole and `delve.ts` is the trip.
- Screen: `src/knights/delve/screen/`. Rooms, doors, crowd and creatures: `src/art/knights/delve/`. Lab: `src/labs/knights/delve/`.
- Tests: `tests/knights/delve.test.ts` and `delveScreen.test.ts`. The bots that check the balance are in `delveBots.ts` beside them.

## A trip

1. **Pack.** Three knights, a weapon and armour each ([pairs](pairs.md) kinds, no poles), and two things from the shed. Two clues can be heard from the top. Both of those are behind a
   door in the first three floors, so they are worth packing for.
2. **Two doors.** Each has a clue that is always true, and what's in there to take. A chest is worth more and better guarded. Supper is worth half, and puts everybody right a little.
3. **Who goes first.** They fight. The other two hold the torches and shout.
4. **One question.** Below half of what they walked in with, it stops, once: hold, swap, or use something from the bag. Whoever swaps in gets the next bite and still has their swing.
5. **Deeper, or home.** The page says what the clue meant and what works on it. Health and breath carry over. The pile is only yours if you walk out with it.

Four floors, then the Black Door and two more. Behind the Black Door the clapping stops, and the crowns nearly double.

- **Whoever goes down has to be carried,** and whoever is carrying can't fight. With one down there is nobody to swap to. With two down it's home, and a skeleton helps.
- **All three down:** the skeletons carry them out, quite gently, and keep the crowns.
- **Nobody dies and nobody loses a limb.** See [the questions](#for-leon-to-rule-on).
- **It loses interest after 14 rounds** and takes its things with it. You can still go on.

A floor takes about 24 seconds to watch, from 17 to 29 for most, with 2× and 4×. After three rounds everybody gets quicker, so a long fight goes frantic. Four or five floors with the choosing is
about two and a half minutes.

## What's down there

| | Hit it with | Not with | Wear | Not | Stops it | From floor |
|---|---|---|---|---|---|---|
| Boar | Spear | Sword | Padded coat | Mail | Net, torch | 1 |
| Three wolves | Sword | Axe | Mail | Padded coat | Meat, torch | 1 |
| Bear | Axe | Mace | Padded coat | Mail | Net, meat | 1 |
| Three skeletons | Mace | Spear | Mail | Padded coat | Nothing | 1 |
| Troll | Axe | Mace | Plate | Padded coat | Meat | 2 |
| Basilisk | Mace | Spear | Padded coat | Plate | Net, torch | 2 |
| Ghost | Sword | Axe | Padded coat | Mail | Torch | 2 |
| Dragon | Spear | Sword | Mail | Plate | Meat | 3 |
| The goose | Spear | Sword | Plate | Mail | Net. Bread ends it | 3 |

These are not the answers from the [Beast Pen](beasts.md), which has a stance as well. If both end up in the game, the boar, the wolves and the bear should agree. Nobody
should have to learn a boar twice.

- **Three clues each, and five that could be either of two.** “One white feather.” is the basilisk or the goose.
- **You learn it by playing.** Once met, its face is chalked on any clue you've had before (with “or not” if it could be something you haven't met), green and red marks show on everybody's kit, and Notes has the lot. That lasts until the page is closed.
- **The right weapon** adds 24 in 100 to every swing and the wrong one takes off 28. Armour moves every bite by 24 and 20 the same way.
- **The creatures** are the ones from the quests, made to walk, bite, flinch and fall over. The griffin, the serpent and the giant are left. Each would take its drawing cut into about six joints, a
  room, three clues and a row in the table. The griffin is the easy one. The other two are only heads so far, so somebody has to draw the rest.

## Whether it's worth thinking

Bots, 1,500 trips each with the same three knights of 55. Each stops wherever suits it best, so nothing loses only because it went home at the wrong time.

| | Crowns a trip | Lost it all |
|---|---|---|
| Reads the clues, packs for what it can hear | **82** | 13% |
| Reads the clues, packs the usual | **77** | 19% |
| Ignores the clues | **48** | 17% |
| Never reads a door, picks who goes first well | 59 | 11% |
| Reads the doors, sends whoever is freshest | 61 | 12% |
| Somebody anyhow goes first | 47 | 12% |
| Always holds | 68 | 14% |
| Always swaps | 60 | 14% |

**Reading is worth 1.6 times as much as not, and 1.7 with packing.** The target was half as much again. For knights of 45 it is 43 against 28, and for 65 it is 142 against 81.

**No habit beats it.** The left door 61, the richer 62, the poorer 51, supper 53, the same one always in front 54.

**Nor does any one floor.** Reading the clues, and always home after:

| Floor | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Crowns | 12 | 27 | 45 | 65 | 67 | 47 |
| Lost it all | 0% | 0% | 2% | 11% | 37% | 62% |

So the Black Door pays only for whoever looks at the state of the three of them first.

**Nor does any one set of gear.** One each of three weapons and the three armours, all 24 ways: 56 to 77, with four sets level at the top. A sword and a mace are each worth
about six crowns more than a spear or an axe. The best two things from the shed make 81 and the worst 68, and both of the best have the bandages in.

**Still off:** always holding (68 against 77) is a smaller mistake than always swapping. Bandages are nearly always right. A knight of 65 brings home twice what one of 55 does,
which would need a harder hole as the house gets better.

Rerun it, in under two minutes, with `DELVE_SURVEY=1500 npx vite-node tests/knights/delveBots.ts`.

## Watching it

- **A room each:** acorns for the boar, a laid table for the wolves, statues for the basilisk, a wedding for the ghost. The goose has the only clean one.
- **The stands are full of skeletons in scarves.** They clap politely, whoever wins. Behind the Black Door there is one.
- **It lands:** the picture stops for a moment and shakes, blood stays on the floor, helmets and weapons come off and lie there, and the troll brings some of the ceiling down.
- **Calm motion** tells the same floor by cutting from one stance to the next, with no shake, slow motion or anything flying.

`filmFloor()` stages a floor up front as a plain function of time. An answer makes a new film of the whole floor that is the same up to the question, so it carries on from there.

## For Leon to rule on

The [bible](bible.md) already says a knight can die in a dungeon, rarely, after a warning the player could have read. None of this is built.

1. **Death.** Suggested: only by being left behind, and only below the Black Door. With somebody down there, you choose between carrying them and carrying the crowns. At most one
   a trip, and the button says so.
2. **Limbs.** Suggested: for good only from a choice that says so on it. “Reach in” by the troll's chest, say. Never from a bad roll.
3. **How often.** Suggested: once a season, on a week with no competition, so that it's a treat and not a wage.
4. **What it pays in renown,** by how deep you got and walked out from. Carried out pays nothing.

   | Floor | 1 | 2 | 3 | 4 | 5 | 6 |
   |---|---|---|---|---|---|---|
   | Renown | 0 | 1 | 2 | 4 | 8 | 14 |

5. **Who is hurt afterwards.** Suggested: whoever was carried gets a week or two in the infirmary, as after a bad fall.

## Not done

- It isn't in the game: no way in from the village, no save, no wages, no renown, and your own knights can't go.
- Gear quality does nothing down there. Every sword is an ordinary sword.
- No new sounds. Everything heard is from the joust, the melee or the village.
- Nobody has played it with their thumbs yet.
