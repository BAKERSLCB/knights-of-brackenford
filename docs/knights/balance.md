# Balance over ten seasons

Bots play the whole house game, everything joined up: hiring, wages, the village, rooms, lodgers, quests, the liege, a
feast and a tourney of their own each season, and real jousts with a call each pass. Ten kinds of player, 32 houses each, ten seasons.
The bots are in `tests/knights/gameBots.ts`, and `gameBots.test.ts` checks a few houses on every pull request. Rerun the tables with
`GAME_SURVEY=32 GAME_SEASONS=10 npx vite-node tests/knights/gameBots.ts`, adding `GAME_PLANS=family,plain` to pick some.

## Before Release 1

The figures [Release 1](release-1/README.md) is judged on, measured on `ad234b10`, before any of it was built: 128 houses of
each kind, ten seasons. One command prints both tables, and always gives the same ones for the same code:

- `npx vite-node tests/knights/releaseBots.ts` plays 16 houses of each kind, in about a minute.
- `RELEASE_HOUSES=128 npx vite-node tests/knights/releaseBots.ts` plays the ones to write down, in about five.

| Figure | Before | Target |
|---|---|---|
| First places in season ten, playing sensibly | 58% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.1 / 2.5 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | No more than a sensible house |
| Knights a sensible house loses against its will | 0 | 2 to 5 |
| Houses that met a former knight in the saddle by the end of season three | 0% | At least 60% |
| Three ways to run a house: first places, whole career | Raise 52%, stars 52%, veterans 46%: 12% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | Raise 3.0, stars 2.6, veterans 2.1: 30% apart | Within 20% of each other |
| Competitions a season, busiest knight / average knight, sensibly | 11.3 / 3.7 | Busiest 8 or fewer |

| A house that | Knights, season 10 | Overall, season 10 | First places, season 10 / career | Won the Grand, season 10 / times in a career | Weeks saved | Sent away | Rides, busiest / average |
|---|---|---|---|---|---|---|---|
| plays sensibly | 12.0 | 72 | 58% / 53% | 37% / 2.5 | 5 | 4.7 | 11.3 / 3.7 |
| ignores everything it can (`plain`) | 12.0 | 67 | 57% / 53% | 34% / 3.1 | 5 | 2.7 | 10.4 / 3.6 |
| never hires (`family`) | 8.6 | 71 | 55% / 46% | 30% / 1.9 | 14 | 0 | 10.7 / 5.7 |
| raises its own (`raise`): beginners, kept for good | 12.0 | 77 | 65% / 52% | 58% / 3.0 | 3 | 0 | 10.9 / 3.4 |
| buys stars (`stars`): eight at most, the weakest makes room | 8.1 | 77 | 59% / 52% | 40% / 2.6 | 7 | 4.8 | 10.8 / 5.5 |
| keeps six veterans (`veterans`): 28 or older when hired | 6.1 | 75 | 54% / 46% | 38% / 2.1 | 20 | 4.4 | 10.7 / 5.7 |

- **The three ways are nearly level on first places, but not on the Grand Tourney.** Six veterans win it least and end up the richest.
- **Raising beginners is the strongest by season ten,** because everybody learns and nobody fades. Ageing should cut into that.
- **"Never hires" doesn't mean four knights.** Quests bring some home, so that house has eight or nine by season ten.

How they are counted:

- **Lost against its will** is anybody who goes except when the bot sends them away. A system where the bot agrees to a knight
  leaving, such as selling, must say so in `play()`.
- **Met a former knight** is a joust between one of yours and somebody with the id of a knight who left.
- **Rides** are competitions entered, contests included. The average counts everybody in the house, even those who never rode.
- **Ignoring everything** is `plain`, which skips quests, rooms, lodgers, the liege, feasts and hosting. Leave each Release 1 system out of it too.

## After tired legs

The same 128 houses of each kind, with [tired legs](competitions.md#tired-legs) (piece 4) and the rivals in the save (piece 3). Only the lines that moved:

| Figure | Before | After | Target |
|---|---|---|---|
| Competitions a season, busiest knight / average knight, sensibly | 11.3 / 3.7 | 7.2 / 3.5 | Busiest 8 or fewer |
| First places in season ten, playing sensibly | 58% | 51% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.1 / 2.5 | 3.5 / 2.2 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | 11 / 6 | No more than a sensible house |
| Three ways to run a house: first places, whole career | 12% apart | Raise 45%, stars 41%, veterans 36%: 21% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | 30% apart | Raise 2.1, stars 1.9, veterans 1.1: 50% apart | Within 20% of each other |

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Rides, busiest / average | Rides on Tired or Spent legs |
|---|---|---|---|---|---|
| plays sensibly | 51% / 46% | 2.2 | 6 | 7.2 / 3.5 | 46% |
| ignores everything it can | 53% / 50% | 3.5 | 7 | 7.3 / 3.5 | 37% |
| never hires | 40% / 36% | 1.2 | 11 | 8.0 / 5.0 | 70% |
| raises its own | 58% / 45% | 2.1 | 2 | 7.9 / 3.2 | 47% |
| buys stars | 47% / 41% | 1.9 | 8 | 8.2 / 5.0 | 69% |
| keeps six veterans | 37% / 36% | 1.1 | 13 | 7.8 / 4.7 | 68% |

- **A small house now pays for being small.** One that never hires came first in 55% of what it entered in season ten, and now 40%.
- **Two things moved the wrong way.** Six veterans fell further behind, and the house that ignores everything wins the Grand more often than
  the sensible one, by more than before. The bots don't rest anybody for the Grand, and quests tire knights too, which may be why.
- **The bots only look at today.** They send whoever is best on the legs they have, and never save anybody for next week. A player who does should do better.

## After ageing

The same 128 houses of each kind, with [birthdays](house.md#getting-older) (piece 7): nobody learns from 28, stats fade from 35, and
people retire. "Before" is the table above.

| Figure | Before | After | Target |
|---|---|---|---|
| First places in season ten, playing sensibly | 51% | 50% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 3.5 / 2.2 | 3.0 / 2.0 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 11 / 6 | 12 / 6 | No more than a sensible house |
| Three ways to run a house: first places, whole career | 21% apart | Raise 41%, stars 36%, veterans 31%: 24% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | 50% apart | Raise 1.3, stars 0.9, veterans 0.4: 66% apart | Within 20% of each other |

| A house that | Overall, season 10 | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Sent away / retired | Rides, busiest / average |
|---|---|---|---|---|---|---|
| plays sensibly | 69 | 50% / 44% | 2.0 | 6 | 6.4 / 0.4 | 6.9 / 3.3 |
| ignores everything it can | 64 | 51% / 47% | 3.0 | 7 | 3.9 / 3.0 | 7.2 / 3.5 |
| never hires | 60 | 32% / 31% | 0.4 | 12 | 0 / 1.1 | 6.7 / 4.5 |
| raises its own | 68 | 50% / 41% | 1.3 | 5 | 0 / 1.0 | 6.5 / 3.0 |
| buys stars | 66 | 41% / 36% | 0.9 | 7 | 1.5 / 1.0 | 7.2 / 4.7 |
| keeps six veterans | 59 | 31% / 31% | 0.4 | 13 | 2.6 / 1.0 | 6.5 / 4.2 |

- **A house that never hires now stands still.** In season six, over 100 houses, it came first in 31% of what it entered against 44% for a
  sensible one, and won 1 Grand Tourney between them against 28. It never gets better after that. Only new people can change that, and for a
  house that won't hire those are pages ([#148](https://github.com/ch-leon/knights-of-brackenford/issues/148)).
- **Six veterans fell further behind.** They learn nothing after they are hired, and then fade. Letting everybody from 28 to 34 learn at half
  speed (32 houses) lifted all three ways and left veterans 23% behind, so the ages stay as the spec has them. Something only veterans have would help, such as the coach.
- **Winning still gets easier over a career.** The best six rivals now stay at about 70 overall, where they used to climb to 75, because the old ones go.
  The seven houses' own week ([#145](https://github.com/ch-leon/knights-of-brackenford/issues/145)) is where they start to keep up.
- **The sensible bot looks at age when it hires** and `plain` doesn't. A knight who retires counts as neither lost nor sent away.

## After loyalty

The same again, with [loyalty and ambition](loyalty.md) (piece 6). All the bots but `plain` now rest anybody Spent, from quests as well as
competitions, and let a name stick when it is what a knight wants most.

| A house that | Loyalty, average | Restless or worse | Wishes granted in a career | Won the Grand, times in a career | Rides, busiest / average |
|---|---|---|---|---|---|
| plays sensibly | 74 | 2% | 7.4 | 2.7 | 6.6 / 3.4 |
| ignores everything it can | 70 | 5% | 1.7 | 3.4 | 7.4 / 3.5 |
| never hires | 85 | 0% | 3.4 | 2.2 | 6.7 / 5.0 |
| raises its own | 71 | 5% | 7.2 | 2.8 | 6.3 / 3.1 |
| buys stars | 81 | 0% | 5.1 | 2.8 | 6.6 / 4.7 |
| keeps six veterans | 81 | 1% | 3.6 | 2.0 | 6.4 / 4.4 |

- **Resting Spent knights before the Grand helps win it:** the sensible house went from 2.2 in a career to 2.7, and six veterans from 1.1 to 2.0.
- **At first the house that ignores everything had the most loyal knights,** 70 against 62 for the sensible one. Nearly all of it was quests. The
  bots sent Spent knights on them, which cost about 3 points a knight each season, and a house that never quests never pays that. The
  quest board didn't warn a player about it either. It does now, and the bots heed it.
- **What is left is that loyalty is too easy.** Four points for every season served is most of what moves anybody, and it comes to those who wait. A
  house that only rests its tired knights has almost nobody Restless. Asking for wages, broken promises and bids turned down are meant to
  push the other way. If contracts (#44) and promises (#144) don't bring some Restless knights back, look at `served` first.

## After the morning court

The same 128 houses of each kind, with the [morning court](court.md) (piece 5), ageing and loyalty all joined, and the keep's rooms moved from
week 8 to week 15. The bots give whichever answer is worth most to them, and `plain` never answers anybody.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Loyalty, average | Restless or worse |
|---|---|---|---|---|---|
| plays sensibly | 49% / 45% | 2.3 | 5 | 77 | 1% |
| ignores everything it can | 50% / 47% | 2.9 | 6 | 59 | 11% |
| never hires | 31% / 32% | 0.9 | 14 | 85 | 1% |
| raises its own | 51% / 42% | 1.8 | 5 | 79 | 2% |
| buys stars | 40% / 37% | 1.8 | 7 | 84 | 0% |
| keeps six veterans | 31% / 32% | 0.8 | 15 | 81 | 1% |

- **Never answering anybody now shows.** That house's knights went from 70 to 59 on average, and one in nine is Restless or worse.
- **It doesn't cost that house any wins yet.** It still wins as much as the sensible one, because Restless knights only train slower. Until one can
  be bid for or leave ([#44](https://github.com/ch-leon/knights-of-brackenford/issues/44), [#144](https://github.com/ch-leon/knights-of-brackenford/issues/144)), the price is mostly in how they talk to you.
- **On its own the court moved nothing by more than two points,** or by more than 0.2 of a Grand Tourney in a career. That was measured before ageing and loyalty were joined to it.

## After promises

128 houses of each kind again, with [promises](promises.md) (piece 8). `sensible` promises what it means to keep, `silent` is the same house but never
promises anything, and `liar` is the same house but promises whatever it is asked for and forgets.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Loyalty, average | Restless or worse | Promises kept / broken in a career |
|---|---|---|---|---|---|
| never promises (`silent`) | 48% / 44% | 2.3 | 76 | 1% | 0 / 0 |
| keeps its word (`sensible`) | 48% / 44% | 2.4 | 79 | 1% | 11.0 / 1.0 |
| promises anything (`liar`) | 49% / 44% | 2.4 | 59 | 19% | 3.6 / 15.4 |
| ignores everything it can (`plain`) | 51% / 47% | 3.1 | 56 | 16% | 0 / 0 |

- **Breaking your word now hurts.** The liar's knights are 20 points less loyal, and one in five is Restless or worse.
- **Loyalty is still too easy for a careful house.** Keeping promises makes it 3 points more loyal, not less, and 1% of it is Restless.
- **None of it costs a win yet.** The liar wins as often as anybody, because a Restless knight only trains slower. That has to come from contracts (#44).
- **A season served, at +2 instead of +4,** was tried on 16 houses of each kind: the sensible house came to 73 with 4% Restless, the liar to 50 with 26%, and
  `plain` to 49 with 22%. It became +2 [with contracts](#after-contracts).
- **No promise broke without a warning** in any of the 512 careers.

## After the captain

48 houses of each kind, with the [captain and who looks up to whom](captain.md) (piece 11). All the bots but `plain` choose a captain in week 3 and never change them.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Loyalty, average | Restless or worse |
|---|---|---|---|---|
| plays sensibly | 49% / 44% | 2.0 | 80 | 1% |
| ignores everything it can | 51% / 47% | 2.9 | 60 | 10% |
| never hires | 32% / 32% | 1.0 | 88 | 0% |
| raises its own | 53% / 43% | 1.9 | 82 | 1% |
| buys stars | 42% / 37% | 1.7 | 86 | 0% |
| keeps six veterans | 29% / 32% | 1.0 | 84 | 0% |

- **Loyalty went up by 1 to 3 points, not down.** Good news travels too, and most of what happens to a knight in a well run house is good. The
  captain and heroes make whatever a house already is stronger, so they will cost more once contracts and promises give knights more to be unhappy about.
- **Winning hardly moved.** This was measured on fewer houses than the tables above, so read a point or two as nothing.

**With promises as well,** 48 houses of each kind:

| A house that | First places, season 10 / career | Loyalty, average | Restless or worse | Promises kept / broken in a career |
|---|---|---|---|---|
| never promises (`silent`) | 52% / 45% | 79 | 1% | 0 / 0 |
| keeps its word (`sensible`) | 50% / 44% | 81 | 1% | 9.4 / 0.7 |
| promises anything (`liar`) | 50% / 44% | 60 | 18% | 3.5 / 14.9 |
| ignores everything it can (`plain`) | 53% / 47% | 58 | 14% | 0 / 0 |

- **The two together change neither finding.** Breaking your word costs about 20 points of loyalty, and still costs no wins.

## After the seven houses

48 houses of each kind, before and after [the rival houses began to live their own week](houses.md) (piece 10). For your house, nothing
that matters moved by more than luck does: 48 houses are too few to tell 2.3 Grand Tourneys from 2.4.

| Figure | Before | After | Target |
|---|---|---|---|
| First places in season ten, playing sensibly | 50% | 52% | 35% to 45% |
| Grand Tourneys won in a career, ignoring everything / sensibly | 2.8 / 2.3 | 3.3 / 2.4 | At most half as many |
| Weeks of wages saved, never hiring / sensibly | 14 / 5 | 15 / 5 | No more than a sensible house |
| Three ways to run a house: first places, whole career | Raise 43%, stars 37%, veterans 33% | Raise 43%, stars 37%, veterans 31% | Within 20% of each other |

- **Winning is no harder.** The rivals are about as good as they were (57 on average in season ten, and it was 59), and the best squad is
  a little weaker (65, and it was 68), because it no longer belongs to one house for ever.
- **What changed is who they are.** Before, 1.8 of the seven houses had the best squad at some point in ten seasons. Now 6.1 do.

## After contracts

48 houses of each kind, with [contracts](contracts.md) (piece 9), the seven houses, promises and the captain all joined. `plain` never signs
anybody again. The rest sign whoever is worth it, and keep three weeks of wages back before they do.

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Lost against its will | Loyalty, average | Restless or worse |
|---|---|---|---|---|---|---|
| plays sensibly | 49% / 44% | 2.0 | 5 | 2.5 | 76 | 3% |
| ignores everything it can | 39% / 40% | 1.6 | 7 | 18.5 | 37 | 46% |
| never hires | 32% / 32% | 1.1 | 14 | 0.2 | 85 | 3% |
| raises its own | 51% / 41% | 1.8 | 5 | 2.9 | 77 | 3% |
| buys stars | 39% / 36% | 1.7 | 7 | 0.8 | 82 | 4% |
| keeps six veterans | 31% / 31% | 1.2 | 17 | 0.3 | 85 | 3% |

- **Ignoring everything costs wins at last.** That house won more Grand Tourneys than the sensible one (2.9 against 2.0 after the captain). Now it wins
  fewer, 1.6 against 2.0. The target is at most half as many, so it is still too good.
- **A sensible house loses 2.5 knights against its will,** inside the target of 2 to 5, but only just. It depends on how much money the bot keeps back: with two
  weeks of wages, not three, it lost 1.9.
- **Never hiring still saves the most:** 14 weeks of wages against 5. A small house has few contracts to sign, and its knights are Loyal, so they ask a fair wage. Contracts don't fix this.
- **A season served is now worth 2 loyalty, not 4,** because once promises were in, a sensible house lost only 1.8. Being wanted by the other houses adds up to 30% to a wage, not 15%, for the same reason.
- **Loyalty is still high** in every house that tries.
- **Dearer signing fees** (1.5, 3.5 and 5 weeks) were tried and not kept. They lost a sensible house 3.0 knights, but left too little for the keep's rooms.
- **Nobody left without at least five weeks of warning,** in 100 houses over eight seasons.
- **Few houses meet a former knight by the end of season three:** 2% of the sensible ones, where the target is 60%. Piece 15 (#150) [took it to 92%](#knights-who-used-to-be-yours).

## After the armoury

48 houses of each kind, with [all of the armoury](armoury.md) but weapons and carts, which no event uses yet. All the bots but `plain` now see to theirs
through the same calls the page makes (`tests/knights/armouryBots.ts`): each week they mend, buy one thing, set each workshop going, and dress riders for
whoever is coming. They keep four weeks of wages back, never give anybody a horse somebody else would mind losing, and rest Tired ones. "Before" is the same
week's game with bots who never opened the Armoury, against rivals who already had gear, and with rooms at the old prices.

| Figure | Before | After | Target |
|---|---|---|---|
| Rooms a sensible house builds in ten seasons | 0.6, once it bought gear | 1.8 | At least 1 |
| First places in season ten, playing sensibly | 44% | 47% | 35% to 45%, and no more than the 49% before there was an armoury |
| Weeks of wages saved, never hiring / sensibly | 13 / 5 | 8 / 4 | Never hiring: 9 or fewer |
| Weeks a sensible house owes wages | 0.8% | 1.0% | Under 2% |
| Jousting events a rider goes to in something new | 2% | 90% | At least half |
| Knights a sensible house loses against its will | 4.5 | 2.9 | 2 to 5 |
| Three ways to run a house: first places, whole career | 21% apart | Raise 41%, stars 37%, veterans 34%: 17% apart | Within 20% of each other |
| The same three: Grand Tourneys won in a career | 46% apart | 34% apart | Within 20% of each other |
| Grand Tourneys won in a career, ignoring everything / sensibly | 0.8 / 1.2 | 0.8 / 1.8 | At most half as many |

| A house that | First places, season 10 / career | Won the Grand, times in a career | Weeks saved | Owing | Rooms | Loyalty, average | Horses died / retired |
|---|---|---|---|---|---|---|---|
| plays sensibly | 47% / 42% | 1.8 | 4 | 1.0% | 1.8 | 74 | 0.5 / 4.0 |
| ignores everything it can | 35% / 37% | 0.8 | 7 | 3.8% | 0 | 37 | 0.2 / 1.8 |
| never hires | 35% / 35% | 1.6 | 8 | 0.3% | 3.0 | 82 | 0.9 / 6.0 |
| raises its own | 52% / 41% | 1.9 | 4 | 1.1% | 2.2 | 75 | 0.8 / 5.3 |
| buys stars | 39% / 37% | 1.7 | 6 | 0.3% | 2.7 | 85 | 0.7 / 5.9 |
| keeps six veterans | 35% / 34% | 1.3 | 12 | 0.1% | 3.4 | 83 | 0.9 / 5.7 |
| plays sensibly, but sends horses out Tired (`bold`) | 48% / 42% | 1.7 | 4 | 0.6% | 1.7 | 74 | 1.1 / 3.2 |
| plays sensibly, but never opens the Armoury (`unarmed`) | 43% / 40% | 1.3 | 5 | 0.6% | 2.9 | 75 | 0 / 1.0 |

**On the bigger village map,** which landed just after, the same 48 houses gave: sensibly, 49% first places in season ten, 2.1 rooms and 0.3% of weeks owing; never hiring, 9 weeks of
wages saved. All of that is within the noise, but the first and the last now sit right on their targets, so look at them first when anything new brings in crowns.

**What changed:**

- **Every room in the keep costs half what it did** (`ROOM_COSTS`). At the old prices a house that bought gear built 0.6 of a room in ten seasons.
  Taking 30% off gave 1.2, and left four houses in ten with none.
- **Rivals spend more readily on gear** (`HOUSES_TUNING.gear`): they keep half a week less of their wages back, and go shopping and to the smith more often. Once the bots
  dressed properly, rivals had slipped to about two thirds of keeping up.
- **Nothing in the shop changed price,** finds included. A Plain set is within reach in the first season, and a sensible house's things end up a little short of Fine on average.

**Tried and not kept,** 24 to 96 houses each:

- **The smithy losing 5 crowns a job, not 10.** It costs a sensible house about 1,900 crowns in ten seasons, more than all the gear it buys. Halving it built no more rooms:
  the crowns went on other things.
- **Rivals who learn your habits after one look, not two.** It changed nothing you could measure, because a house that dresses for its rivals rarely looks the same twice.
- **A bigger weekly income for rivals,** 125 crowns and not 112. No harder to beat.

**Still not right:**

- **Six veterans still get rich,** with 12 weeks of wages. The house that never hires no longer does.
- **Season ten is still a little too easy,** at 47% to 49%. That is knights growing while the competitions don't, and not the gear: against rivals with none, in the same jousts, the old set wins about as many
  first places as a full armoury does against these rivals ([the table](armoury.md#the-rivals-things)).
- **Fewer horses die than the plan says:** 0.5 in ten seasons for a sensible house, where it says one to three. It only has three or four to lose, and rests them. Riding them Tired brings it to 1.1.

## Where it stands

The middle house of each 32, with tired legs but before ageing. "Weeks" is weeks of wages put by.

| A house that | Weeks, after 1 / 3 / 5 / 10 seasons | Weeks in debt | First places, season 1 / 10 | Won the Grand in season 10 |
|---|---|---|---|---|
| plays sensibly, and reads the rival | 4 / 4 / 5 / 6 | 0% | 34% / 52% | 47% |
| the same, but leaves the calls to the knights | 4 / 4 / 5 / 6 | 0.2% | 31% / 49% | 53% |
| never hires | 5 / 7 / 8 / 11 | 0.2% | 33% / 39% | 31% |
| wants only six knights | 4 / 5 / 6 / 6 | 0% | 33% / 50% | 38% |
| skips quests | 4 / 4 / 5 / 4 | 0% | 38% / 54% | 50% |
| hardly rides | 4 / 4 / 5 / 6 | 0.1% | 46% / 52% | 9% |
| spends everything at once | 1 / 2 / 2 / 3 | 23.2% | 31% / 53% | 56% |
| holds only cheap tourneys | 4 / 4 / 6 / 6 | 0% | 34% / 53% | 38% |
| never holds a feast or a tourney | 4 / 4 / 5 / 6 | 0% | 34% / 52% | 56% |
| ignores quests, rooms, lodgers, the liege and both of those | 3 / 7 / 7 / 7 | 1.4% | 38% / 53% | 34% |

- **Feasts and tourneys of your own use up a small rich house's money.** Without them, a house that never hires had 27 weeks of
  wages put by after ten seasons, not 16. They cost a sensible house about one week, and bring it 300 renown. (Measured before tired legs.)
- **Nobody gets rich from holding cheap tourneys.** That house ends no better off than the one holding the best it can afford.

- **A poor start recovers.** Houses that began broke and in debt, with weak knights, or with three of four hurt, owed wages for
  four weeks on average at worst, and were still building ten knights or more by season three.
- **Reading the rival is worth it:** 65% of jousts won, against 61% for knights left to themselves.
- **No class is always or never worth hiring.** Archers joust worst for the same wage, since no jousting number reads their archery.

## What each room is worth

Given free from the first week, then compared with the same 32 houses without it, after eight seasons. Measured before feasts and tourneys of your own.

| Room | Crowns earned | Anything else |
|---|---|---|
| Map room | +9,200 | +220 renown |
| Guest wing | +5,200 | +240 renown |
| Cheese dungeon | +5,000 | Nothing at all before it also paid the last week |
| Dressing-up room | +2,600 | +170 renown |
| Great hall | +2,600 | |
| Library | +1,800 | Knights nearly 10 better overall, and dearer to pay |
| Bath house | +1,500 | |
| Printing room | +800, within the noise | +1,140 renown |
| Pages' loft | +400, within the noise | |
| Trophy room | +300, within the noise | +640 renown |

The noise is about 1,200 either way.

## After dues, harvests and moods

48 houses of each kind, ten seasons, both with families' quarrels at court.

| | Before | Now |
|---|---|---|
| First places in season ten, sensible house | 48% | 48% |
| Weeks of wages saved, sensible house | 5 | 5 |
| Weeks of wages saved, never hiring (limit 9) | 8 | **12** |
| First places in season ten, light / heavy dues all along | | 49% / 48% |

- **A house that never hires is over its limit again.** Neither lever tried fixed it: grain a crown dearer left it at 12, and
  a visit less from every family at work in town left it at 11. The second also made light dues worth less, so both were put back.
- One set of 48 houses can differ from another by a few weeks here: the same numbers gave 9 before the quarrels were merged in.
- **Heavy dues lost about one family a house by season three,** in 20 houses that never softened them.

## After what families bring

48 houses of each kind, ten seasons, before and after #187. Nothing was tuned to fit: this is what #188 starts from.

| | Before | Now |
|---|---|---|
| First places in season ten, sensible house (target 35% to 45%) | 48% | **51%** |
| First places over a career, sensible house | 42% | 44% |
| Grand Tourneys won in a career, sensible house | 1.8 | 2.5 |
| Weeks of wages saved, sensible house | 5 | 5 |
| Weeks of wages saved, never hiring (limit 9) | 12 | **13** |
| Rooms built, sensible house | 2.1 | 2.5 |
| Weeks wages were owed, sensible house | 0.1% | 0.0% |
| First places over a career: raise / stars / veterans | 42 / 39 / 33% | 45 / 39 / 36% |

- **Armoury prices still hold.** Riders change what they wear as often as before (90% of jousts), nobody owes wages more, and a sensible
  house builds slightly more rooms.
- **The house that never hires gains one week,** which is less than one set of 48 houses can differ from another. It was over its limit already.
- **Winning gets easier by about 3 in 100,** and the house that raises its own knights gains most: 49% to 56% in season ten. That fits the
  Vanes, old knights and Orla Quince all helping whoever is young or hurt, but no family has been tried alone. #188 should start there.
- These bots always say yes to a family with room for it, and rarely upset one, so this is close to a full, happy village. No bot fills the
  village and ignores it yet.

**What each family did,** in 12 sensible houses over ten seasons (`npx vite-node tests/knights/bringsBots.ts`). The last column is reasoning
from the rules, not a measurement.

| Family | Lives in, of 12 houses | Seen to help, times a season | Worth little when |
|---|---|---|---|
| Tulls | 6 | 1.1 | The barn is already full |
| Bess Harrow | 8 | 1.9 | There is no stall free |
| Vanes | 9 | 11.7 | Everybody is 28 or over |
| Reeds | 3 | 0.8 | Cael has gone |
| Marta Pike | 11 | 8.7 | Nothing is broken |
| Sallows | 1 | 0.9 | The barn is full and there is no supper |
| Jory Finch | 8 | Not counted | You enter few jousts |
| Coles | 11 | Not counted | Few families, or heavy dues |
| Larches | 7 | Not counted | The town is built |
| Widow Crabb | 7 | 1.2, bees included | Nobody lives beside her |
| Brandts | 6 | Not counted | There is no smithy, or everything is Master |
| Wat Dunnock | 3 | Not counted | You enter neither archery event |
| Mossops | 7 | 1.0, slow mornings only | You hold no feasts |
| Orla Quince | 9 | 3.1 | Nobody is hurt for more than a week |
| Fennimores | 7 | 0.5 | You hold no tourneys |
| Rook twins | 4 | 1.7, deer included | The barn is full |

- So every family is worth something in some house, and nothing in another. Marta Pike and the Vanes come nearest to always, because something is
  broken and somebody is young nearly every week.
- Who lives where is mostly who asked and which ground was free. The bots don't choose by what a family brings.
- An old knight had a cottage in 0.4 sensible houses in an average week, and 4.7 families were Settled enough to stand in the crowd.

## After balancing the land

The last piece of the land's first version (#188). 96 houses of each kind, ten seasons. "No families" is the game just before the first family
arrived (`53937303`). The command counts whole events now, as well as riders: two of yours at one tourney can't both come first.

| | No families | Now | Target |
|---|---|---|---|
| Crowns that came in over ten seasons, sensible house | 60,600 | 62,800, 4% more | Within 10% |
| First places in season ten, sensible house | 46% | **49%** | 35% to 45% |
| Events won in season ten, a full village / an ignored one | | **58% / 55%** | 5 to 10 apart |
| The same over a career | | 51% / 49% | |
| Weeks of wages saved, never hiring | 8 | **12** | 9 or fewer |
| Weeks of wages saved, sensible house | 5 | 5 | |

**What changed:** fair dues are 5 crowns, not 6, and heavy ones 8, not 9. Two thirds of what a family makes in town reaches you, not all of it. Before that, income
was 10% up. Light, fair and heavy are still each the best for somebody ([the table](land.md#dues-food-and-moods)).

| A house that | First places, season 10 / career | Won the Grand in season 10 | Weeks saved | Owing | Rooms | Homes / Settled or better |
|---|---|---|---|---|---|---|
| plays sensibly, with a full village | 49% / 43% | 46% | 5 | 0.7% | 1.9 | 9.0 / 8.7 |
| takes families in, then never answers them (`neglects`) | 48% / 43% | 40% | 5 | 0.6% | 1.9 | 8.8 / 0.2 |
| never answers a family at all (`ignores`) | 47% / 42% | 27% | 4 | 2.1% | 1.4 | 1.0 / 0 |
| never hires (`family`) | 39% / 37% | 27% | 12 | 0.2% | 3.7 | 4.2 / 4.1 |
| ignores everything it can (`plain`) | 35% / 38% | 8% | 6 | 4.5% | 0 | 1.0 / 0 |
| takes light dues (48 houses) | 48% / 42% | 38% | 4 | 0.6% | 1.7 | 9.0 / 9.0 |
| takes heavy dues (48 houses) | 50% / 43% | 42% | 4 | 0.1% | 2.1 | 3.4 / 1.0 |

**Three targets were missed, and no number in the land fixes them.** Harder seasons, below, fixed the first and the last:

- **Season ten is too easy whatever you do with your land.** A house that ignores it still takes 47%.
- **A full village wins about 4 more events in a hundred in season ten,** give or take 2, and 2 over a career. It shows most in the Grand Tourney, 46% against
  27%. It helps with money and lessons, and knights reach the best they can be without it: with the Vanes and old knights teaching three times as
  much, nothing moved. More would have to come from something families do on the day.
- **A house that never hires** is still over its limit. With families paid nothing for work in town it saved 11 weeks, without Hobb's pies 11, and without lessons from
  families 12. It has bought nearly every room it can have, so whatever it wins piles up.

**Also tried and not kept:** knights who don't rest in a week the grain runs out. The gap between a full village and an ignored one stayed the same (48 houses).

**Harder seasons** came next, on their own: see below.

## Half a point harder each season

Leon's call, 26 December 2026 ([the rule](competitions.md#harder-each-season)). Every level but the Novices' goes up half a point a season.
96 houses of each kind, ten seasons. "Before" is the table above, and "One point" was only a trial:

| | Before | Now | One point | Target |
|---|---|---|---|---|
| First places in season ten, sensible house | 49% | **43%** | 36% | 35% to 45% |
| Weeks of wages saved, never hiring | 12 | **9** | 6 | 9 or fewer |
| Rooms a sensible house builds | 1.9 | **1.2** | 0.6 | At least 1 |
| Knights it loses against its will | 2.7 | **4.2** | 5.8 | 2 to 5 |
| Weeks it owes wages | 0.7% | **1.4%** | 2.3% | Under 2% |
| Crowns that came in, sensible house | 62,800 | 56,400 | 50,200 | 54,500 to 66,600 |
| Events won in season ten, a full village / an ignored one | 58% / 55% | 50% / 46% | | 5 to 10 apart |

| A house that | First places, season 10 / career | Won the Grand in season 10 | Weeks saved | Owing | Rooms |
|---|---|---|---|---|---|
| plays sensibly, with a full village | 43% / 41% | 30% | 4 | 1.4% | 1.2 |
| never answers a family at all (`ignores`) | 39% / 39% | 22% | 3 | 3.5% | 0.8 |
| never hires (`family`) | 35% / 35% | 22% | 9 | 0.2% | 3.4 |
| ignores everything it can (`plain`) | 30% / 35% | 5% | 5 | 5.5% | 0 |

- **It meets every target but the last,** and the careless house doesn't go broke, as it did when levels rose by 2.
- **It costs weak houses most.** One that ignores its village owes wages in 3.5% of weeks, and the careless one in 5.5%, up from 2.1% and 4.5%.
- **48 houses are too few for this.** One point a season gave 41% in the first 48, just before the dues came down, and 36% in 96 after.

## On tour

[The tour](season.md), 29 December 2026. 32 sensible houses for ten seasons, answering three tells in four. The tables further up are from the old
calendar, where a house chose which rivals to meet, so their 43% can't be compared with this.

| | Season 1 | 5 | 6 | 10 | Target for ten |
|---|---|---|---|---|---|
| Season titles | 0% | 6% | 22% | **31%** | About 30% |

| In season ten | |
|---|---|
| First places | **19%** (target 15% to 20%) |
| Usual place in the table | 2.9 |
| Firsts in the popinjay / melee / joust / castle | 15% / 10% / 8% / 29% |
| Firsts in the odd contests, and at the Grand Tourney | 10% to 15%, and 10% |
| Rides on Tired legs | 20% |

It owes wages in 2.3% of weeks, and 87,900 crowns come in over the ten seasons.

- **The castle is the easiest to win and the joust the hardest.** Nothing has been done about either yet.
- **Rivals get 0.7 better a season, up to 6.** `lift` in `src/knights/tourney/tuning.ts` is the one number to move if titles come too easily.
- **Signature moves needed fewer wins,** because a house rides far fewer jousts: about 2.4 moves a house after five seasons, against 6.4 before.
- **Feuds ended nowhere** when this was measured. [Grudges](season.md#grudges-that-travel) settle them now.

## After pages

[Pages and a coach](pages.md), 29 December 2026. 48 houses of each kind for ten seasons. "Raises its own" takes in every page it has a bed for and hires few; "buys stars" hires
the best anybody will sell it and takes in nobody.

| | Raises its own, before | Raises its own, with pages | Buys stars |
|---|---|---|---|
| First places over ten seasons | 16% | 18% | 9% |
| First places in season ten | 25% | 28% | 9% |
| Grand Tourneys in ten seasons | 1.0 | 1.1 | 0.9 |
| Weeks owing wages | 5.7% | 2.6% | |

- **Grand Tourneys come out about level**, which was the aim: 1.1 against 0.9, and with this many houses that is hardly a difference.
- **First places don't.** A house that raises its own wins twice as many. The gap was there before pages (16% against 9%), so pages didn't make it, and barely widened it.
- **It isn't training or the size of the house.** Cutting a week's training by nearly a third left both where they were, and so did letting the house that buys have twelve knights.
- **It isn't what a star costs, either.** With `PAY.premium` cut from 0.04 to 0.025 (24 houses), buying went from 9% to 11% and raising stayed at 17%. Nobody knows yet what it is.
## After hard winters

[Children who grow up](land.md#children-who-grow-up) and [hard winters](land.md#hard-winters), 29 December 2026, before claims. Ten seasons.

| | Sensible | Takes families in, then never feeds them |
|---|---|---|
| Houses | 12 | 10 |
| Had a year when the harvest failed | 9 | 8 |
| People who starved, for each house | **0** | 1.0 |
| Riders who grew up on the land, for each house | 1.8 | 1.6 |

48 sensible houses won 24% of first places in season ten and 0.9 Grand Tourneys each. With pages and no hard winters it was 25% and 1.1, which is within the noise.

- **Three sensible houses in twelve never had a rider off their own land,** because no family with a child near fourteen came.
- **A house that looks after its barn never loses anybody.** The sensible ones didn't need half bread once.

## In camp

[The evening before a stage](camp.md), 29 December 2026. 96 houses for ten seasons in every column. "Reads" does whatever is worth most to it that evening.

| | Before | Reads the choices | Always an early night | Target |
|---|---|---|---|---|
| Season titles in season ten | 27% | **27%** | 24% | 25% to 35% |
| Season titles, all ten seasons | 10% | 8% | 9% | |
| First places in season ten | 21% | **21%** | 19% | 15% to 20% |
| Rides on Tired legs in season ten | 32% | 34% | 34% | 20% to 35% |
| Weeks owing wages | 1.5% | 1.5% | 2.3% | 0% to 2% |
| Average loyalty in season ten | 81 | 81 | 77 | |

- **An evening is never a chore.** Going to bed early every time costs about nothing: the gaps between the last two columns are inside the noise (about 6 in 100 for one season's titles).
- **Dining is chosen 74% of the time,** then your own table (10%), the horses (9%) and your own people (8%). That is too often, and is looked at again once there is more to do.
- **Watching a rival is worth 6 jousts in 100** against the rider you watched (27% won, was 21%, in 134,400 jousts against the best rider there). Knowing what they wear is
  worth 1 of them, and tells that are true more often the other 5. The bots answer three tells in four. They watch on 8% of evenings, when the best rider is close enough to beat.
- **Houses that leave a kit at home** haven't made the first places easier: somebody local shoots about as well.

### The deal tent

[Deals](deals.md), 29 December 2026, with claims on land in the game. 96 houses for ten seasons in the first two columns and 24 in the last two, which were measured before claims.

| | Never deals | Deals when it is worth it | Trades every time | Tempts every time | Target |
|---|---|---|---|---|---|
| Season titles in season ten | 17% | 16% | 17% | 21% | 25% to 35% |
| First places in season ten | 18% | 18% | | | 15% to 20% |
| Points a season | 93 | 92 | 90 | | |
| Rides on Tired legs in season ten | 34% | 35% | | | 20% to 35% |
| Weeks owing wages | 2.3% | 0.2% | | 10.1% | 0% to 2% |
| Crowns in season ten | 2,287 | 2,409 | 2,503 | 1,874 | |
| Average loyalty in season ten | 77 | 80 | | 49 | |

- **Nobody gets rich in the tent.** A house that trades at every chance ends with about as much as one that never does.
- **It pays the wages.** Selling one spare knight is what a poor house does instead of owing, and that is where the difference in weeks owing comes from.
- **Going after other people's riders costs you your own.** A house that does it every time ends with loyalty at 49, and owes wages one week in ten.
- **A deal is struck on 5% of evenings.** The bots only sell somebody outside their best seven, or when they can't pay. Selling out of the best five made them worse.
- **Titles are below the target in both columns.** They were 27% before land could be claimed. That is for the balance of the whole season, and not for the tent.

### Something underhand

[Cheating in the dark](camp.md#something-underhand), 29 December 2026. 96 houses for ten seasons that do it when it is worth it, and 48 that do it every evening.

| | When it is worth it | Something every time | Target |
|---|---|---|---|
| Season titles in season ten | 26% | 21% | no better than playing fair |
| First places in season ten | 19% | 17% | 15% to 20% |
| Points a season | 94 | 96 | |
| Weeks owing wages | 0.3% | 2.7% | 0% to 2% |
| Crowns in season ten | 2,420 | 2,404 | |
| Average loyalty in season ten | 80 | 68 | |

- **It doesn't pay to live by it.** A house that does it every evening wins no more, owes wages more often, and is less liked by its own.
- **What an evening is spent on now:** dining 51%, watching a rival 12%, your own table 11%, something underhand 9%, your own people 7%, the horses 6% and the deal tent 5%.
  Dining was 74% when there were four things to do. It is still about half, because everybody can do it and it nearly always helps.

### Going straight on

[Camping by the next host](onward.md), 29 December 2026. The same 168 seasons, each played twice from the same Monday: once always going home, and once going
straight on whenever it looks worth it. A house does that 1.8 times a season, about three chances in ten.

| | Always home | Straight on when it is worth it | Difference |
|---|---|---|---|
| Points a season | 96.3 | 98.2 | 1.9 more, give or take 1.2 |
| Season titles | 6% | 6% | none |
| Crowns at the end | 1,580 | 1,608 | 28 more, give or take 28 |
| How good the house is, on average | 60.1 | 59.9 | 0.2 less |

- **Always going straight on is a bad idea.** 24 houses that did it for ten seasons won none of their last titles, and had 72 points a season against about 90.
- **What it cost at first, and doesn't now:** nobody in tents practised or earned what they would have in the village, and the best people looking for work left while you were
  away. They practise now, the locals pay for odd jobs, and whoever is looking for work waits.
- **It still costs a little skill.** You take people on a week or two later, and over ten seasons that adds up. 48 houses that chose won 25% of their tenth titles, and 48 that
  always went home won 31%. With so few houses those two are too close to call, and both are inside the target of 25% to 35%. Everything is balanced together
  in [#287](https://github.com/ch-leon/knights-of-brackenford/issues/287).
- **The bots go home before the Grand Tourney.** Going straight on to it costs 2 to 3 points, because it wants the best of the whole house, and rested.

## On the road

[The road](road.md), 29 December 2026. 48 sensible houses for ten seasons. They take the best people for the day, leave somebody at home, and read what each choice on
the road does. They let the bridge and the ogre go unless they have a fair chance.

| | Before | With the road, nothing changed | As it is now | Target |
|---|---|---|---|---|
| Season titles in season ten | 31% | 8% | **27%** | About 30% |
| First places in season ten | 19% | 12% | **17%** | 15% to 20% |
| Usual place in season ten | 2.9 | 5.3 | 3.2 | |
| Rides on Tired legs in season ten | 20% | 33% | 31% | |
| Weeks owing wages | 2.3% | 0.0% | 1.7% | Few |

The first column is 32 houses and the second is 12, so read the second as "far too hard" and no closer.

- **What was wrong first was the bots' party,** which the game suggests to you as well. It took the fewest people an event allows, so walls were stormed three
  against five. Now it takes full sides (and so, since 30 December, does [the entry page](season.md#a-stage)), and castles went from 10% of firsts back to 22%.
- **Then two numbers.** A day's road tires 4 and a long one 8 (they were 5 and 10), and rivals get 0.5 better a season, up to 4 (it was 0.7, up to 6).
- **The bridge is held to the end 25% of the time** by a house that only tries with a fair chance. The Stranger loses 28% of the time.
- **Four houses in 48 owed wages for more than one week in twenty.** The rest hardly ever did.

## On all sorts of ground

[The ground](season.md#the-ground), 29 December 2026. 96 sensible houses for ten seasons, before it and with it. They pick a horse for the ground, and so do the rivals. No number was changed to fit it in.

| | Before | With it | Target |
|---|---|---|---|
| Season titles in season ten | 27% | 26% | About 30% |
| First places in season ten | 20% | 21% | 15% to 20% |
| Usual place in season ten | 3.3 | 3.6 | |
| Weeks owing wages | 1.6% | 1.2% | Few |

All of it is within the noise of 96 houses.

## After raids and uprisings

[Raids](land.md#raids) and [uprisings](land.md#uprisings), 29 December 2026. The same 48 sensible houses for ten seasons, before and after.

| | Before | After |
|---|---|---|
| Season titles in season ten | 27% | 29% |
| First places in season ten | 21% | 22% |
| Rooms built | 2.1 | 2.1 |
| Weeks owing wages | 1.7% | 2.2% |

These differences are within luck, so nothing else was changed. What each kind of player meets in ten seasons, over 8 houses each:

| Plays | Raids | Seen off | Lost | Hidden from | Uprisings |
|---|---|---|---|---|---|
| Sensibly | 6.9 | 5.6 | 1.1 | 0.1 | 0 |
| Heavy dues, but kind at court | 6.9 | 4.1 | 1.1 | 1.6 | 0 |
| Ignores their families | 6.9 | 3.6 | 3.3 | 0 | 0.4 |
| Heavy dues, ignores them and lets them go hungry | 6.9 | 4.4 | 2.5 | 0 | 4.6 |

**No uprising or raid came without its warning** in any of them.

## Claims on land

[Claims](land.md#claims), 29 December 2026. 64 houses for ten seasons. "Never claims" is a sensible house that leaves everybody's land alone. "Sensible" claims when it has a
fair chance. "Takes everything" is the worst there could be: every claim there is a reason for, won without a joust, whoever it would have sent.

| | Never claims | Sensible | Takes everything | Limit |
|---|---|---|---|---|
| Claims made, and won | 0 | 1.9, 1.0 | 3.8, 3.8 | |
| Claimed from, and lost | 0.8, 0.5 | 0.9, 0.7 | 1.8, 1.2 | |
| Plots in season ten | 11.3 | 11.4 | 11.3 | 12 |
| First places in season ten | 22% | 21% | **17%** | 45% |
| Season titles in season ten | 31% | 25% | 14% | |

- **Land can't win you everything.** Whoever takes the most does worse, because all seven houses ride harder at them. The first try was twice as hard on them,
  a point for each plot and up to four, and was eased.
- **By season ten nearly everybody has all their land** from quests. A claim gets you some of it sooner, in seasons three to seven, or gets a family back.
- **If claims turn out not to be worth it,** `harder` and `hardest` in `src/knights/claims/tuning.ts` are the numbers to lower. There is plenty of room under the limit.

## Houses that fall

[Houses that fall](land.md#houses-that-fall), 29 December 2026, before raids. 48 houses for ten seasons, played three ways: no claims, a claim with a fair chance, and every claim it can.

| | Never claims | Sensible | Claims all it can | Target |
|---|---|---|---|---|
| Houses that fell in ten seasons | 1.5 | 1.6 | 1.5 | 1 or 2 |
| Careers with none, one, two, more | 0, 25, 23, 0 | 0, 21, 27, 0 | 0, 22, 26, 0 | |
| Falls you pushed, of all of them | 0 of 71 | 22 of 75 | 30 of 74 | |
| Falls without every step shown first | 0 | 0 | 0 | 0 |
| First places in season ten | 19% | 17% | 20% | under 45% |

- **About half of all careers see the first fall as season four ends,** the soonest there can be. The second is mostly in seasons eight and nine.
- **Coming near the bottom does most of it.** It was only last place at first, and 10 careers in 24 saw no house fall. The number is `bottom`.
- **Winning every claim** there is still brings 18% of first places in season ten.

## Losing your own house

[Losing your own house](land.md#losing-your-own-house), 29 December 2026. 96 houses for ten seasons, played five ways. The first two act on the warning: once they are stretched and owe wages, they let the
dearest knight go. "Ignores it" is the same sensible house, carrying on. "Careless" hires anybody and ignores court, the liege, the land and the rooms. "Cruel" takes heavy dues and feeds nobody.

| | Sensible | Four knights | Sensible, ignores it | Careless | Cruel | Target |
|---|---|---|---|---|---|---|
| Houses that lost the keep | **0** | **0** | 3 | 12 | 30 | none that are sensible |
| Soonest it was lost | | | season 8 | season 7 | season 5 | not before 4 |
| Seasons begun on the last warning | 1% | 0% | 1% | 3% | 6% | |
| Jousts for the keep, and won | | | 5, 1 | 20, 4 | 60, 20 | |

- **Bad luck alone can't do it.** At first any two things made a bad season, and 3 sensible houses in 96 lost the keep, one of them only by coming last, being raided and losing land. Now one of the
  two has to be wages owed or an uprising.
- **The three that ignored the warning had owed wages for years,** up to 17 weeks of a season. Letting the dearest knights go saved all of them.
- **Coming last is not enough by itself.** A house of four knights came last in more than half of its seasons and kept its keep.
- **A house that is badly run stays badly run in the barn,** which is why few of them win it back. The holder's champion gets worse each season, and the keep is given back after three.

## Hosting properly

[Your own stage](hosting.md), 30 December 2026, with everything above in: the showground, the camp, claims, raids, falling houses, pages and losing the keep. 96 houses
for ten seasons, played four ways. `away` never hosts and never builds a showground, `penny` only ever puts up the smallest prize, and `anyhow` picks a show
without looking.

| | Never hosts | Sensible | Smallest prize | Anything | Target |
|---|---|---|---|---|---|
| Titles in season ten | 25% | 36% | 29% | 29% | 25% to 35% |
| Titles, seasons eight to ten | 17% | 25% | 25% | 19% | |
| First places in season ten | 20% | 23% | 22% | 21% | 15% to 20% |
| Weeks owing wages | 0.2% | 0.3% | 0.0% | 0.3% | up to 2% |
| Rides on Tired legs in season ten | 38% | 29% | 29% | 32% | 20% to 35% |
| Crowns at the end of season ten | 2,470 | 2,937 | 2,726 | 2,449 | |
| Rooms in the keep | 2.3 | 2.4 | 2.4 | 2.1 | at least 1 |

About 4 points of titles in one season is noise. A sensible house holds 6.9 shows in ten seasons: 53% good, 42% ordinary and 5% bad, against a target of 50, 40 and 10. Half of
them make 210 crowns or more after everything.

**Before this,** hosting was a mistake: with 64 houses, never hosting won 27% of titles in season ten and hosting 14%. The showground cost more than it brought back. Now every
piece costs about a third less, more people come, there is room for half as many again, and supper is lighter. Only numbers in `tuning.ts` files changed.

**Still off** at the time. [The whole tour](#the-whole-tour) is where it stands now:

- **First places are over their range,** and titles are at the top of theirs.
- **The smallest prize does as well as choosing** over seasons eight to ten. It should do worse. Picking anything does do worse.
- **Most houses hold the same two events.** The Hat Shoot suits nearly every house best by season six, because archery is one stat and everybody's archer is good by then. With
  somewhere to hold everything, eight houses choose between three pairs. The aim is four.

## Chariots on the tour

[Chariots](chariots.md#on-the-tour), 30 December 2026. 48 sensible houses for ten seasons. They took the place of castle and melee stages, which a careful house did well in:
about 5.8 points a time at the castle, against 2 to 3 from a chariot race. So `lift`, how much better the rivals get each season, went down from 0.5.

| Season ten | No chariots, 0.5 | Chariots, 0.5 | 0.3 | **0.2** | 0.1 | Target |
|---|---|---|---|---|---|---|
| Season titles | 25% | 6% | 13% | **19%** | 21% | About 30% |
| First places | 21% | 13% | 15% | **19%** | 17% | 15 to 20% |
| Place in the season | 3.5 | 5.3 | 4.7 | **4.0** | 3.9 | |
| Weeks owing wages, all ten seasons | 0.8% | 5.4% | 1.5% | **0.9%** | 2.8% | 2% at most |

- **Read titles with care:** 48 houses can be out by 6 in 100 either way, and the 0.5 column was measured a few merges earlier.
- **Titles are still short,** and `lift` has little left to give. What would help is points: racing is where a careful house falls behind. [The whole tour](#the-whole-tour) did something about it.
- **With [what a race leaves behind](chariots.md#what-it-leaves-behind)** (hurts, grudges and quarrels), the same 48 houses won 15% of titles and 16% of first places in season
  ten, came 4.4 on average, and owed wages in 2.5% of weeks. That is a little worse each time, and all of it within luck.
- **Where the points go.** 32 careful houses, seasons three to eight, 373 race days:

  | | Careful house | A rival | Rivals who won |
  |---|---|---|---|
  | Reached the final (an even share is 50%) | 44% | 49% | |
  | Won the day (an even share is 12.5%) | 8% | 13% | |
  | Out of their heat before the end | 32% | 24% | |
  | Points | 3.0 | 3.7 | 10 |
  | How good the driver is, and the knight behind | 59, 61 | 62, 64 | 66, 68 |
  | Steps their things had been made better, in all | 2.7 | 3.8 | 3.9 |
  | Nothing bolted on | 76% | 14% | 12% |

  So winners have better knights for the job, an axle, and a pole or a big shield. The careful bots mostly race with nothing bolted on, which a person needn't.
- The bots buy a cart in the third season. Sooner, and they can't finish their showground.

## The whole tour

30 December 2026, with every step in but [pairs](pairs.md) ([#286](https://github.com/ch-leon/knights-of-brackenford/issues/286)). [One against one](#with-one-against-one) joined the tour after these were measured.
Sensible houses for ten seasons, answering three tells in four. Rerun it with `TOUR_HOUSES=96 npx vite-node tests/knights/tourBots.ts`, about ten minutes on four cores.

| | Before, 48 houses | After, 96 houses | Target |
|---|---|---|---|
| Titles in season ten | 19% | 31% | 25% to 35% |
| Titles, seasons eight to ten | 15% | 24% | |
| Titles in ten seasons | 0.8 | 1.2 | |
| First places, seasons eight to ten | 14% | 16% | 15% to 20% |
| Weeks owing wages | 0.1% to 0.6% | 0.4% | up to 2% |
| Rides on Tired legs in season ten | 26% to 29% | 25% | 20% to 35% |
| Rooms in the keep | 1.8 to 2.0 | 2.1 | at least 1 |
| Horses lost in ten seasons | 0.7 to 1.1 | 0.9 | 1 to 3 |

**Days won at each event,** seasons eight to ten. An even share is 12.5%.

| | Castle | Hats | Popinjay | Chariots | Joust | Poetry | Dragons | Melee | Pies |
|---|---|---|---|---|---|---|---|---|---|
| Before | 28% | | | 9% | 13% | | | 10% | |
| After | 38% | 22% | 16% | 13% | 15% | 12% | 16% | 13% | 10% |

**What was wrong.** Every rival house ended up with one champion far better than anybody of yours, and the rest level. Six careful houses against their rivals, by rating:

| | Best rider | Best three | Best five |
|---|---|---|---|
| Yours in season ten, before | 68 | 66 | 64 |
| A rival's in season ten, before | 75 | 67 | 62 |
| Yours, after | 69 | 66 | 64 |
| A rival's, after | 72 | 66 | 61 |

They had them by season three. Rivals hire a stranger every time they lose somebody, and more than one in eight of those was a star. The joust is the event with the most days in it, and
one great rider is all it takes, so that was where the points went.

**What changed:**

- `strangers.tiers.star` 3 to 1: about one stranger in twenty is a star.
- `rail` from 59 and 5 to 55 and 3, so all the rival houses together are held nearer to where a careful house can get.
- `reins` 25 to 40: rival lords choose worse crews, which is most of what a careful house has over them in a chariot.
- **A fault:** a ram, a pole or a cart part bought after your first race was never put on unless you did it by hand. It goes on by itself now, and somewhere you left empty on purpose stays empty.
- The bots choose their chariot's parts, as a person would.

**Tried and left out:** `whim` at 12 and 20 (rivals choosing champions worse) moved nothing outside luck. Slower young riders and no `lift` closed half as much of the gap. Letting the best jouster into
the castle's five, along with `reins` at 40, took castles from 35% to 30% of days won and titles in ten seasons from 1.2 to 1.0. A weaker gate did nothing to storms.

**Still off:**

- **The castle is won more than twice as often as the melee,** the pies or the joust. It comes round about twice a season, a careful house has a good five for it, and rivals who send five have six riders to choose
  from. Making it harder costs titles, so it wants another event to get easier first.
- **Horses lost** is at the edge: 0.9 here, and 1.1 over 96 other houses with `reins` still at 25. Nothing was changed for it.
- **The Hat Shoot and the popinjay** are still most of what houses [hold themselves](#hosting-properly).
- **Titles in one season** are out by 4 or 5 points either way with 96 houses. Read the ten seasons together.

### With one against one

30 December 2026. [Last Knight Standing](pairs.md#one-against-one) took the melee's place at Lady Catchpole's and Lord Lull's. The same 96 houses, ten seasons, and nothing else changed.

| | Before | With it | Target |
|---|---|---|---|
| Titles in season ten | 31% | 27% | 25% to 35% |
| Titles, seasons eight to ten | 24% | 26% | |
| Titles in ten seasons | 1.2 | 1.5 | |
| First places, seasons eight to ten | 16% | 17% | 15% to 20% |
| Weeks owing wages | 0.4% | 0.7% | up to 2% |
| Rides on Tired legs in season ten | 25% | 21% | 20% to 35% |
| Rooms in the keep | 2.1 | 2.3 | at least 1 |
| Horses lost in ten seasons | 0.9 | 0.9 | 1 to 3 |

- **It is won 23% of the time,** the same all career long, where an even share is 12.5%. Rivals keep their best rider for the joust, you can send your best fighter, and the page tells you
  how each house fights. The bots always answer that, and take the best weapon the house has. A careful house ought to do well at it.
- **In a second season** your best fighter wins 37 in 100, against rivals six points worse on average. The entry page says 33.
- The rest of the events moved by less than their luck.
- If the castle is made harder, this is the event that can pay for it.

### With beasts

30 December 2026. [The Beast Pen](beasts.md#on-the-tour) took the melee's place at Lady Blunt's and archery's at Lady Strake's. The same 96 houses, ten seasons.

| | With one against one | With beasts too | Target |
|---|---|---|---|
| Titles in season ten | 27% | 30% | 25% to 35% |
| Titles, seasons eight to ten | 26% | 26% | |
| Titles in ten seasons | 1.5 | 1.6 | |
| First places, seasons eight to ten | 17% | 17% | 15% to 20% |
| Weeks owing wages | 0.7% | 0.5% | up to 2% |
| Rides on Tired legs in season ten | 21% | 21% | 20% to 35% |
| Rooms in the keep | 2.3 | 2.2 | at least 1 |
| Horses lost in ten seasons | 0.9 | 0.9 | 1 to 3 |

- **It is won 11% of the time,** and 12% as the seasons end, where an even share is 12.5%. The bots pick their weapon with care and then leave the rest to the knight, as the rivals do, so somebody who reads the beast should do better.
- **It is a job for somebody else:** at 116 of 119 stages they sent a different knight to it than to the joust.

### With pairs

30 December 2026. [The Pairs](pairs.md#pairs-on-the-tour) took the melee's place at Lady Marrowfat's. The same 96 houses, ten seasons, and the same code with and without it.

| | Without | With pairs | Target |
|---|---|---|---|
| Titles in season ten | 43% | 42% | 25% to 35% |
| Titles, seasons eight to ten | 35% | 38% | |
| Titles in ten seasons | 2.0 | 2.1 | |
| First places, seasons eight to ten | 18% | 19% | 15% to 20% |
| Weeks owing wages | 0.1% | 0.2% | up to 2% |
| Rides on Tired legs in season ten | 21% | 20% | 20% to 35% |
| Rooms in the keep | 2.6 | 2.5 | at least 1 |
| Horses lost in ten seasons | 1.0 | 1.0 | 1 to 3 |

- **Pairs change little.** Every difference is inside luck, which is about 5 points of titles either way at 96 houses.
- **Titles were too common before pairs came.** 43% in season ten is well over the 30% measured [with beasts](#with-beasts), on the code as it was before everything met. Pairs aren't
  the reason, and nothing outside pairs was changed here. It belongs to [the whole tour](#the-whole-tour).
- **It is won 19% of the time,** and 23% as the seasons end. An even share is 12.5%, and one against one is won 24%. The bots answer each house's habit, choose the best two of three and arm
  them with care.
- **It was 30% at first.** Lord Lull's and Lady Strake's pairs threw the fight in whenever somebody fell, which loses seven in ten. Now they don't, and that made it 26%. Then every
  house's pairs were given 3 points for practising (`PAIRS_DAY.drilled`).

### After everything met

30 December 2026. Bids, poaching, former knights, one against one, beasts and pairs were each measured alone and were fine. Together they made it too easy. 96 houses before, 192 after.

| | Before | After | Target |
|---|---|---|---|
| Titles in season ten | 42% | 29% | 25% to 35% |
| Titles, seasons eight to ten | 38% | 25% | |
| Titles in ten seasons | 2.1 | 1.3 | |
| First places, seasons eight to ten | 19% | 18% | 15% to 20% |
| Weeks owing wages | 0.2% | 0.2% | up to 2% |
| Rides on Tired legs in season ten | 20% | 20% | 20% to 35% |
| Rooms in the keep | 2.5 | 2.2 | at least 1 |
| Horses lost in ten seasons | 1.0 | 1.1 | 1 to 3 |

**Days won at each event.** An even share is 12.5%.

| | One against one | Pairs | Castle | Hats | Popinjay | Joust | Chariots | Melee | Beasts | Poetry | Dragons | Pies |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ten seasons | 23% | 20% | 17% | 18% | 16% | 14% | 13% | 12% | 11% | 11% | 11% | 10% |
| Seasons eight to ten | 27% | 27% | 28% | 18% | 16% | 17% | 18% | 15% | 10% | 14% | 13% | 13% |

**What changed:**

- `lift` 0.2 to 0.45 a season, still up to 4 in all, so rivals get better faster.
- `TOUR.holds`: whoever holds a castle at a stage is 5 points better at everything for the day. The entry page says so. Castles went from 40% of days won to 28% in the last three seasons, and from 29% to 17% over ten.
- A house with six riders sends its best jouster to the castle as well, instead of leaving them at home.

**Tried first:** `lift` at 0.35 and the best jouster, without `holds`. Titles in season ten came to 39%, and castles to 38%.

**Why it got easy** is a guess: knights you send away fill beds in rival houses that would have gone to strangers, and one against one is won nearly twice as often as an even share. Neither was taken out to check.

**Still off:** one against one is won a little more than twice as often as the pies, the dragons and the beasts.

### After a right call was worth more

30 December 2026. [Out-calling a rival](competitions.md#what-a-right-call-is-worth) is worth more, which made the tour too easy, so the rivals get better faster. Ten seasons each.
"Before" is the 192 houses of [After everything met](#after-everything-met) and "Now" is the same 192. The middle column is 48 other houses, who won 25% of season-ten titles before the calls changed.

| | Before | The calls alone | Now | Target |
|---|---|---|---|---|
| Titles in season ten | 29% | 46% | 30% | 25% to 35% |
| Titles, seasons eight to ten | 25% | 40% | 27% | |
| Titles in ten seasons | 1.3 | 2.2 | 1.4 | |
| First places, seasons eight to ten | 18% | 21% | 17% | 15% to 20% |
| Joust days won, ten seasons | 14% | 19% | 17% | |
| Joust days won, seasons eight to ten | 17% | 24% | 19% | |
| Weeks owing wages | 0.2% | 0.2% | 0.2% | up to 2% |
| Rides on Tired legs in season ten | 20% | | 20% | 20% to 35% |
| Rooms in the keep | 2.2 | | 2.4 | at least 1 |
| Horses lost in ten seasons | 1.1 | | 1.0 | 1 to 3 |

**What changed:** `lift` 0.45 to 0.9 a season, and up to 8 in all, not 4. What a right call is worth stays as it was built. Draft.

**Tried first:** 0.8 up to 7 left titles in season ten at 40% (152 houses). 1 up to 9 gave 35%, and first places at 16% (52 houses).

**The `level` of the Champions' Joust does nothing here.** At a stage every house sends whom it likes, so 85 and 56 gave exactly the same seasons.

**A house that never reads the rival pays for some of it.** `sensible` answers three tells in four, here and in every table of the tour so far. `handsOff` leaves every call to the knights. 48 houses each:

| Leaves the calls to the knights | Before | Now |
|---|---|---|
| Titles in season ten | 23% | 19% |
| Titles in ten seasons | 1.0 | 0.7 |
| First places, seasons eight to ten | 15% | 13% |

**The first season is no harder.** `lift` starts in the second. 300 new houses each:

| Season one | Before | Now |
|---|---|---|
| Jousts won, three tells in four | 57% | 59% |
| Jousts won, calls left to the knights | 51% | 50% |
| Titles, three tells in four / left to the knights | 8% / 4% | 8% / 4% |

### After the other houses practised

31 December 2026, [#287](https://github.com/ch-leon/knights-of-brackenford/issues/287). One against one was still won about twice as often as the harder events. Ten seasons each. The first four columns are the same 96 houses. The
last adds 48 that nothing was tuned on, and is the best guess at where the tour stands.

| | Before | 3 points | 7 points | Now, the same 96 | Now, 144 houses | Target |
|---|---|---|---|---|---|---|
| One against one, ten seasons | 21% | 18% | 12% | 12% | 12% | about 10% to 13% |
| One against one, seasons eight to ten | 22% | 17% | 13% | 13% | 13% | |
| Titles in season ten | 28% | 26% | 23% | 27% | 25% | 25% to 35% |
| Titles, seasons eight to ten | 26% | 19% | 17% | 19% | 18% | |
| Titles in ten seasons | 1.4 | 1.2 | 1.0 | 1.2 | 1.1 | |
| First places, seasons eight to ten | 17% | 16% | 15% | 16% | 16% | 15% to 20% |
| Weeks owing wages | 0.1% | 0.3% | 0.3% | 0.3% | 0.2% | up to 2% |
| Rides on Tired legs in season ten | 20% | 20% | 21% | 22% | 22% | 20% to 35% |
| Rooms in the keep | 2.4 | 2.4 | 2.2 | 2.2 | 2.3 | at least 1 |
| Horses lost in ten seasons | 1.0 | 0.9 | 0.7 | 1.0 | 0.9 | 1 to 3 |

**Days won at each event,** ten seasons. An even share is 12.5%.

| | One against one | Pairs | Hats | Joust | Popinjay | Castle | Beasts | Melee | Dragons | Poetry | Chariots | Pies |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Before, 96 houses | 21% | 16% | 17% | 17% | 14% | 15% | 11% | 9% | 11% | 7% | 9% | 9% |
| Now, 144 houses | 12% | 20% | 20% | 17% | 15% | 13% | 11% | 10% | 10% | 10% | 9% | 7% |

**What changed:**

- `TOUR.practised`: whoever another house sends to fight one against one is 7 points better at everything for the day, as they are when they hold a castle. Locals aren't. The entry page says so, and the odds on it count it.
  Rivals gain nothing on each other by it.
- `lift` 0.9 to 0.85 a season, and up to 7 in all, not 8. That is one point less in seasons five, six and ten, and nothing in the others. It pays back some of the titles the first change cost. Draft.

**How 7 was chosen.** The days on foot from 24 careers were fought again twelve times each, with nothing else changed:

| Points better | 0 | 3 | 6 | 7 | 8 | 10 |
|---|---|---|---|---|---|---|
| Days won | 21% | 17% | 13% | 12% | 11% | 9% |

**A first season is harder on foot too.** Its one day of it was won 22% of the time and is now won 12%, an even share (60 new houses). Leaving it to the knights comes to the same.

**Still off:**

- **Pairs and the Hat Shoot are won more than twice as often as the pies:** 20% against 7%. One against one isn't out of line any more. The widest gap was 21% against 7% before, so it is no wider, but it hasn't closed.
  Making pairs harder would cost titles, which have none to spare.
- **Titles are at the bottom of their range,** and fewer than before late on. 144 houses can be out by 4 points in season ten. If they are short after the next change, `lift` is the number to move, and 0.8 is the next step down.
- **Horses lost** is just under one, as it has been in most of these tables.

### After the events were evened out

31 December 2026, [#287](https://github.com/ch-leon/knights-of-brackenford/issues/287). Pairs and the Hat Shoot were won more than twice as often as the pies, titles were at the bottom of their range, and too few horses died. The same
144 sensible houses for ten seasons, before and after. The numbers were chosen on the first 36, and the last column is the 48 of them that nothing was tuned on.

| | Before | Now | Now, the 48 | Target |
|---|---|---|---|---|
| Titles in season ten | 25% | 30% | 31% | 25% to 35% |
| Titles, seasons eight to ten | 18% | 22% | 24% | |
| Titles in ten seasons | 1.1 | 1.2 | 1.2 | |
| First places, seasons eight to ten | 16% | 16% | 16% | 15% to 20% |
| Weeks owing wages | 0.2% | 0.2% | 0.4% | up to 2% |
| Rides on Tired legs in season ten | 22% | 21% | 21% | 20% to 35% |
| Rooms in the keep | 2.3 | 2.2 | 2.4 | at least 1 |
| Horses lost in ten seasons | 0.9 | 1.5 | 1.7 | 1 to 3 |
| The most won event against the least | 2.7 times | 1.6 times | 1.8 times | up to 2 |

**Days won at each event.** An even share is 12.5%.

| | Joust | Castle | Pairs | Hats | Popinjay | Dragons | Chariots | Poetry | Beasts | One against one | Pies | Melee |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Before, ten seasons | 17% | 13% | 20% | 20% | 15% | 10% | 9% | 10% | 11% | 12% | 7% | 10% |
| Now, ten seasons | 17% | 15% | 15% | 14% | 14% | 13% | 13% | 12% | 12% | 12% | 11% | 11% |
| Before, seasons eight to ten | 18% | 17% | 23% | 18% | 17% | 12% | 11% | 11% | 11% | 13% | 8% | 9% |
| Now, seasons eight to ten | 19% | 20% | 19% | 13% | 14% | 14% | 15% | 16% | 12% | 13% | 11% | 11% |

**What changed,** all of it Draft:

- **The Hat Shoot is harder** (`TOUR.shoots`): whoever another house sends is 5 points better at everything for the day.
- **Pairs are harder** (`PAIRS_DAY.drilled`): 3 points to 5.
- **Four events are easier** (`TOUR.worse`): whoever they send is 5 points worse at everything at the pies, and 3 at the poetry, the dragons and the chariots.
- **The page says each of these before you choose who goes,** made from the same numbers, and the odds count them. What pairs get used to be said only once you were in. Locals get none of it, and no house gains on another by it.
- **Rivals stop getting better sooner:** `lift` 0.85 to 0.8 a season, and up to 6 in all, not 7. That is a point less in seasons four, nine and ten.
- **A wreck is worse for the horses** (`HORSE_TUNING.wreck`): 1 in 14 for each, not 1 in 24, so 1 in 7 for a pair, not 1 in 12. The chariot page says what it comes to for whichever two are going. The village's own horses never die, so leaving yours at
  home is always a choice. About two in three of the horses lost before should have been in a wreck, reckoning from what the horses in 24 careers went through, so jousts were left as they were.
- **Nothing in a first season changed.** None of the events that changed is ever in one, and `lift` is the same until season four.

**How the points were chosen.** Every day from 24 careers, on the old numbers, was held again 8 or 12 times with nothing else changed. Days won, over ten seasons:

| Points better | 0 | +2 | +3 | +4 | +5 | +6 |
|---|---|---|---|---|---|---|
| Hats | 17% | 16% | 15% | 14% | 13% | 13% |
| Pairs, on top of the 3 they had | 20% | 16% | 15% | 13% | 12% | 11% |

| Points worse | 0 | -2 | -3 | -4 | -5 | -6 |
|---|---|---|---|---|---|---|
| Pies | 8% | 9% | 11% | 12% | 13% | 14% |
| Poetry | 10% | 13% | 14% | 15% | | |
| Dragons | 10% | 13% | 14% | 16% | | |
| Chariots | 11% | 12% | 14% | 14% | 15% | |

**Tried first,** over 36 houses: only the hats, the pairs (6 points) and the pies, with the same `lift`. Titles in season ten came to 25%, first places to 15%, and the joust was won 2.3 times as often as the poetry. Easing the poetry, the dragons and the
chariots as well, with pairs at 5, put all three right.

**Read with care:**

- **144 houses can still be out by 4 points in season ten,** and one event by 1 (the pies, the dragons, the poetry and pairs come round least).
- **The last three seasons are more uneven than the ten together:** the castle and pairs reach 20% and 19%, against 11% at the pies and the melee. That is inside twice, but only just.
- **A house that leaves the calls to its knights,** or never races, wasn't measured again. One that never races will lose fewer horses.

## Bids at court

[Bids at court](deals.md#bids-at-court) and asking about rivals' riders, 48 houses each, ten seasons (`TOUR_HOUSES=48 TOUR_PLAN=… npx vite-node tests/knights/tourBots.ts`, plans in `tests/knights/gameBots.ts`):

| | `sensible`: deals when it helps | `settled`: the same house, never at a fair | `trader`: sells and buys whatever it can |
|---|---|---|---|
| Titles in season ten | 29% | 29% | 2% |
| Titles in ten seasons | 1.4 | 1.3 | 0.2 |
| First places, seasons eight to ten | 17% | 16% | 11% |
| Weeks owing wages | 0.0% | 0.1% | 7.9% |
| Crowns after ten seasons | 2,821 | 2,766 | 1,641 |

The first two are the same inside luck, so the fairs are a choice and not a chore. About two bids a season come, for 55 to 225 crowns early on.

## Poaching

[Poaching](deals.md#poaching), both ways, ten seasons. `sensible` is 96 houses and `tempter`, which goes to a rival's rider in the dark in the tent and at court whenever one would listen, is 48.

| | Careful | Always poaches |
|---|---|---|
| Titles in season ten | 29% | 17% |
| Titles in ten seasons | 1.2 | 1.0 |
| First places, seasons eight to ten | 16% | 14% |
| Weeks owing wages | 0.3% | 4.9% |
| Crowns after ten seasons | 2,640 | 2,161 |

**How often you lose somebody to it,** over 30 to 40 seasons each: never for a careful house, 2 for one that breaks its word (`liar`), and 23 for one that never answers anybody (`plain`), out of 56 who walked out of that one.

## Knights who used to be yours

30 December 2026, the same sensible houses with and without [#150](competitions.md#knights-who-used-to-be-yours). Nobody makes a call here, so this leaves out what they know about how you ride.

| | Without | With | Target |
|---|---|---|---|
| Met a former knight by the end of season three, 64 houses | 14% | 92% | at least 60% |
| Titles in season ten, 96 houses | 19% | 29% | 25% to 35% |
| Titles, seasons eight to ten | 18% | 28% | |
| Titles in ten seasons | 1.0 | 1.5 | |
| First places, seasons eight to ten | 15% | 16% | 15% to 20% |

- **"Without" is lower than the 31% under [The whole tour](#the-whole-tour),** measured the same day over the same 96 houses. Fixes to the rules went in between ([#333](https://github.com/ch-leon/knights-of-brackenford/pull/333)), and which of them did it, if any, wasn't traced.
- **Why titles went up wasn't traced.** A likely part of it: knights you send away now fill beds in rival houses that would have gone to strangers, and some strangers are stars. 96 houses swing by 4 or 5 points on their own.

## After the hole

31 December 2026. [The hole under Barrow Hill](delve.md#in-a-real-house), once a season, ten seasons, 72 houses each, with [carrying somebody](delve.md#left-behind) costing half the crowns found below the Black Door. `sensible` reads the clues and goes when four are at home and its best three aren't tired. `upstairs` is the same house and never goes.
`GAME_PLANS=sensible GAME_SURVEY=12 GAME_FROM=24 npx vite-node tests/knights/gameBots.ts` is one part of it, and 36, 48, 60, 72 and 84 are the rest.

| A trip, `sensible` | Season 2 | Season 3 | Seasons 4 to 7 | Seasons 8 to 10 |
|---|---|---|---|---|
| Crowns | 109 | 134 | 178 | 250 |
| Target | | 150 to 250 | | 220 to 400 |
| Carried out | 22% | 22% | 21% | 14% |
| Below the Black Door | 17% | 35% | 36% | 45% |
| Hurt, of the three | 1.7 | 1.6 | 1.7 | 1.4 |

| After ten seasons | `sensible` | `upstairs` | Target |
|---|---|---|---|
| Crowns, the middle house (the average of six lots of 12) | 2,799 | 3,012 | never more than 3% richer |
| Average knight | 65 | 65 | the same |
| Points in season ten | 127 | 128 | the same |

- **Going down is not a wage.** The house that goes is 7% poorer, which is well inside the luck of the draw: one lot of twelve against another moves by more than that. What it brings home is renown, experience, odd things and a story.
- **Season 3 pays a little under its target,** at 134 crowns against 150. It was 163 over 24 houses before carrying cost anything.
- **The first trip or two go wrong more often** than the bots' plain hole does, because a young house has few good weapons and the old sword and coat are wrong for a good deal of what is down there.

### Leaving somebody

31 December 2026, ten seasons, the same 24 houses each. `sensible` always carries whoever is down. `leaves` leaves them every time it may, and goes back in the week it can, as often as it can. `abandons` leaves them and never goes back. Short runs, so only big differences mean anything.
`GAME_PLANS=leaves GAME_SURVEY=12 GAME_FROM=12 npx vite-node tests/knights/gameBots.ts` is one part of it.

| | `sensible` | `leaves` | `abandons` | Target |
|---|---|---|---|---|
| Left down there | 0 | 23 | 24 | |
| Fetched, first try | | 20 of 23 | | 70 to 85% |
| Fetched in the end | | 23 of 23, in 27 tries | | 92 to 97% |
| Did not come back up | **0** | 0 | 24 | 0 for `sensible` |
| Points, all ten seasons together | 1,036 | 1,045 | 1,044 | `leaves` the same, `abandons` at least 5% fewer |
| Points in season ten | 127 | 131 | 130 | |
| Crowns after season ten, the middle house (two lots of 12) | 3,066 and 2,618 | 2,809 and 2,635 | 3,090 and 2,695 | `leaves` never more than 2% richer |

- **Leaving somebody and fetching them is not a trick that pays.** It comes out level.
- **Never going back costs a house nothing you can measure,** and it was meant to cost 5% of its points. It only comes up about once in ten seasons for each house, and a house of twelve hires somebody else. So what it costs is somebody you knew, and not the table.
- **The bot doesn't play the deep floors any differently** for knowing it can leave somebody. A player who counted on it might go deeper, and that hasn't been measured.

### The hand

31 December 2026. [The wall and the smith](delve.md#the-hand), with the three treasures kept out of the pay figures above.
`WALL_HOUSES=1000 FITTED_KNIGHTS=2500 npx vite-node tests/knights/fittingBots.ts` runs both checks.

- **1.13 offers in ten seasons** against a target of 1 to 3. A thousand houses went each season the hole was open, seasons 2 through 10, with the same three adults at 55 in ordinary kit. They read the doors, kept their notes and always walked past. The wall appeared 1,130 times in 9,000 trips. Nobody lost a hand.
- Of those houses, 145 never saw it, 622 saw it once, 195 twice, 34 three times and 4 four times. A refusal leaves the same treasure for next time. A house that takes every offer stops at three.

**Wins over two seasons.** The same 2,500 hires rode each way against the same eight opponents each season, with the same equipment, birthdays and dice. Each column is 40,000 bouts per event. The smith's 60 XP counts when the knight still learns.

| Event | Both hands | Hook | Iron hand | Ladle |
|---|---:|---:|---:|---:|
| Joust | 49.11% | **50.35%** | 48.89% | 48.31% |
| On foot | 48.67% | 47.80% | **49.39%** | 47.15% |

Each stayed within two wins in a hundred of the same knight with both hands. The hook did best in the lists, the iron hand on foot. With `FITTED_XP=0` they still did, and the biggest difference was the ladle on foot at 1.78 fewer wins in a hundred.

In the first 16,000 pairs without XP, the draft hook won 3.96 more jousts in a hundred and the ladle lost 2.68 more fights on foot. The hook now costs 10 speed in the joust, the ladle costs 2 strength instead of 4, and the shared cost is 5 defence instead of 6.

**Titles.** The first 24 houses in the paired run for #380 won 37 titles in 240 seasons before and 37 after. Every finishing place and every point matched. They used the tour bot’s `sensible` plan, walking past the wall, from seed 7000 in steps of 7919. Both builds used the same gear rules, before #389, and ran those 24 in order in one process apiece.

Run `TOUR_HOUSES=96 npx vite-node tests/knights/tourBots.ts` for the wider check in groups of six. Add `TOUR_PLAN=trades` to take every offer and choose a hook, an iron hand and a ladle in that order. Both count the offers separately from the treasures taken.

## Season stories

[What to play and how to repeat it](story-playtest.md) · 31 December 2026 · [#380](https://github.com/BAKERSLCB/knights-of-brackenford/issues/380)

**The first 24 houses.** Same sensible tour plan and seeds, played in the same order for ten seasons, before the stories (`852c4428`) and with them (`ac91d419`). Both used the original gear comparison. Nobody took the wall’s offer, made a boast or voted. Ransom Day stays in its lab.

| Measure | Before | With the stories |
|---|---:|---:|
| Finishes from first to eighth | 37, 42, 31, 42, 28, 28, 16, 16 | 37, 42, 31, 42, 28, 28, 16, 16 |
| Season points | 25,560 | 25,560 |
| Rider entries / events entered | 9,491 / 6,345 | 9,491 / 6,345 |
| Weeks owing wages / weeks played | 16 / 4,176 | 16 / 4,176 |
| Hurt knight-weeks / knight-weeks | 2,468 / 45,360 | 2,468 / 45,360 |
| Mean crowns / renown after season ten | 2,984 / 2,599 | 2,984 / 2,599 |
| Mean / largest save in bytes | 290,270 / 304,565 | 341,693 / 357,416 |
| Mean / largest Hall section in bytes | — | 23,076 / 25,376 |

Every recorded play measure matched for each house. Averages round to the nearest whole number. The first morning after season ten includes the settled supper and the paper. The 51,423 extra bytes per save include the Hall and the supper scene. At two copies per house the game writes two separate envelopes. The 39 older checkpoints from seed 7000 opened, saved and advanced. Ten spring mornings offered a boast and none invented a past season in the Hall.

## Still out of line

Each of these needs a choice, not a correction.

- **Buying stars wins half as often as raising your own.** [After pages](#after-pages) says what has been ruled out.
- **A house that never hires is still the richest,** though it now saves 9 weeks of wages, the limit. It enters 26 competitions a season, against 39 for up to twelve knights, and costs half as much. Tired legs have narrowed it.
- **Weak houses pay for the harder seasons.** They owe wages a little more often ([the table](#half-a-point-harder-each-season)). Nothing past
  season ten has been measured with the live rule.
- **Renown stops mattering.** Nothing asks for more than 40, and a house has about 130 after one season.
- **Lodgers hardly change the money.** All of them were within the noise except the dragon, and it only just.
- **Traits are gentle.** Given to all four starters, the strongest moved jousts won by about 4 in 100.
