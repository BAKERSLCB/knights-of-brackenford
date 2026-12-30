# Pairs

Two against two on foot, and the most brutal event there is. You choose who goes, what they carry and what they've been told, then you
watch. Leon asked for it, and for choosing before instead of calling during. The numbers and words are drafts.

**Built:** the rules, the fight on screen, the shop, and both kinds [on the tour](#pairs-on-the-tour), with [one against one](#one-against-one) as the commoner. Try any two
pairs at `#pairslab`. Everything above those two parts is about the rules of two against two. The [spec](tour-steps/pairs.md) is what it was built from.

- Rules: `src/knights/pairs/`. Every number is in `tuning.ts` and every word in `words.ts`.
- Screen: `src/knights/pairs/screen/`. Lab: `src/labs/knights/pairs/`.
- Tests: `tests/knights/pairs.test.ts`, `pairsScreen.test.ts` and `pairsTour.test.ts`. The bots that check the balance are in `pairsBots.ts` beside it.

## What you choose

| Weapon | What it does |
|---|---|
| Sword and shield | The shield stops 11 blows in 100 that would have landed, and 28 in 100 from a spear |
| Great axe | Lands a little less, hits over half as hard again, and now and then much worse. Costs twice the breath and swings late |
| Spear | Swings first and lands more, most of all with two on one. A shield spoils it |
| Mace | Ignores most of what mail and plate would have stopped |

| Armour | What it does |
|---|---|
| Padded coat | 12 blows in 100 miss that would have landed. Costs a quarter less breath |
| Mail | Takes a little off every hit |
| Plate | Takes more off every hit. Costs over a third more breath and swings late |

A Fine weapon is worth two and a half points of hitting, and a Master one five. Armour is the same for not being hit.

| How they fight | Beats | Loses to |
|---|---|---|
| Two on one | One each | Back to back |
| One each | Back to back | Two on one |
| Back to back, which also gets breath back | Two on one | One each |

They do as they were told about six times in ten, and one of the other two the rest of the time.

| If one goes down | What happens |
|---|---|
| Go back for them | Three times in five the other one is up again with some fight left, once. Whoever went is easy to hit |
| Leave them | The one left hits far harder. The one on the floor may be kicked, which is remembered as `kicked` |
| Throw it in | It's over, and it's lost |

## Who to send

- **Hitting** is the average of Strength and Melee.
- **Not being hit** is the average of Defense and Speed.
- **Piety** gets breath back sooner and makes going back for a friend likelier to work.
- Archery does nothing here.
- When two go for one, it is whoever has least left. If that's level, it's whoever is easier to hit.
- **Friends** hit a little better and fetch each other more often. **Rivals** hit a little better, showing off. Two who are **Not Speaking** do
  everything worse, and mostly fail to pick each other up.

## The fight

Up to 14 exchanges, usually 8. Each swing costs breath, and somebody under 30 of 100 misses more and gets hit more. A pair still level
after 14 goes to the judges, who give it to whoever has more left. That's one fight in forty.

**Between rounds** breath all comes back and half the hurt goes, or all but one point of it with a healer (`stillHurt()`).

Nobody dies.

## Watching it

About 25 seconds at normal speed, with 2× and 6× and nothing else to press.

- **You can see the plan.** Two on one stands either side of somebody. One each is two fights, one behind the other. Back to back turns to meet
  whoever comes.
- **Whose side:** cream under yours, red under theirs. The bar over their head is what they can still take, and the thin one is breath.
- **Hurt and tired:** they stoop, bleed and bend over their weapon, puffing.
- **When one goes down** their helmet and weapon come off, and stay where they roll. Somebody going back sticks their weapon in the grass and
  hauls. Somebody leaving looks, then turns round and roars. Somebody giving up drops what they're holding, puts their hands up, and goes to kneel
  by the other one.
- **Your choices** are named over whoever they mattered to, green if it went your way and red if it didn't, with a line at the top. All of them
  are listed at the end.
- **Calm motion** tells the same fight by cutting from one stance to the next: no shake, slow motion, flashes, or anything flying.
- About one fight in eight has a goose in it.

`film.ts` stages the whole fight up front and everything after that is a plain function of time, so a replay is the same film. `scene.ts` paints
it. The swings, parries and shield blocks are the art kit's (`combatPose.ts`), measured so a long weapon meets a short one in the right place.

## What the bots found

40,000 fights between random pairs of plain knights who are equally good at everything.

| | Wins | | Wins |
|---|---|---|---|
| Sword and shield | 50% | Two on one | 51% |
| Great axe | 51% | One each | 49% |
| Spear | 50% | Back to back | 50% |
| Mace | 50% | Go back for them | 52% |
| Padded coat | 51% | Leave them | 48% |
| Mail | 49% | Throw it in | 28% |
| Plate | 51% | | |

- **Looking first is worth most.** The best pair against everybody wins 62% (sword and plate with an axe and padded coat, back to back, go back
  for them). The right answer to the pair in front of you wins 78%.
- **A better pair wins more, not always.** 5 points better at everything wins 59%, 10 wins 70%, 20 wins 84%.
- **Every stat but Archery counts.** Twenty more for both in Strength or Melee wins 58%, Defense or Speed 60%, Piety 52%.
- **Gear is a nudge.** Everything Fine wins 54% against everything Plain, and everything Master 58%.
- **How they get on:** friends win 53%, rivals 51%, Not Speaking 40%.
- **Hurt matters.** Both starting 3 of 12 down wins 30%, so a healer is worth having.

Rerun it, in about a minute, with `PAIRS_SURVEY=40000 npx vite-node tests/knights/pairsBots.ts`.

"Throw it in" is outside the 46% to 54% the other choices are kept in, because it's for saving your knights and not for winning.

## Pairs on the tour

**The Pairs** is a knockout for eight houses, two knights from each, once a season at Lady Marrowfat's. Three fights win it. It pays points like the melee, and is rarer than
one against one on purpose. A first season has none. The numbers and words are drafts.

- **Who goes.** The page says how your two get on, because it matters here more than anywhere. Two Not Speaking are a worse pair than their ratings.
- **What they carry.** Both can take a weapon and armour the house owns, and one axe is only one axe. The old sword and the old padded coat are always there.
- **Before each fight** you see all four of them, what they hold, how sore they are, and how that house was taught to fight. Then you choose how yours fight and what happens
  if one goes down. Nothing can be told once it starts.
- **Each house has a habit** (`PAIR_HABITS` in `day.ts`) and keeps to it seven times in ten or a little more, though its knights only do as they're told six times in ten. None of them throws it in, which loses seven fights in ten:

| House | How its pairs fight | If one goes down |
|---|---|---|
| Lady Marrowfat | Back to back | Go back for them |
| Lord Grubb | One each | Leave them |
| Lady Catchpole | Two on one | Go back for them |
| Lord Lull | Back to back | Leave them |
| Lady Strake | One each | Go back for them |
| Lady Blunt | Two on one | Leave them |
| Lord Oddwick | Nobody has asked | Nobody has asked |

- **The other houses practise:** their pairs are 5 points better at everything for the day (`PAIRS_DAY.drilled`). The page where you choose who goes says so. A day entered when it was 3 finishes on 3.
- **On the tour** a sensible house wins it 15% of the time, where an even share is 12.5%. It was 20% at 3 points ([balance.md](balance.md#after-the-events-were-evened-out)).
- **Knowing is worth something:** the answer to a house's habit wins 16 fights in 100 more than the way that loses to it.
- **Left alone,** yours do whatever beats that habit, and go back for each other.
- **Everybody stays sore.** Half the hurt goes between fights, or all but one point of it with a healer. The house you meet next has had a fight too.
- **What it leaves behind.** Dents and broken weapons, as in one against one, and what they think of each other:

| What happened | Loyalty | Between the two of them |
|---|---|---|
| One was dragged up by the other | +4 for whoever was dragged up | Half the time they become friends |
| One was left on the floor and kicked | -7 for whoever was left | Half the time they stop speaking. Old friends stay friends |
| They won it | As for any win | Three times in five they become friends |

  "Why?" on the knight's page says which. The memory keeps `wentBack` and `leftThere`, once a competition, whichever was worse.
- Rules: `day.ts` and `PAIRS_DAY`. What it means to a house: `rememberPair()` in `src/knights/game/memory.ts`, `afterRace()` in `src/knights/bonds/`. Page: `pairToPair()` in
  `src/knights/ui/foot.ts`. The bots' choice of two is `bestTwo()` in `tests/knights/armouryBots.ts`: of 45 seasons with both, they sent a different two to the pairs than to the chariots in 25.

## One against one

**Last Knight Standing** on the tour: one knight a house, on foot, in a knockout for eight. The same weapons, armour and screen, with rules of its own
because there is nobody to stand beside. You choose how your knight fights instead, before every fight. Leon picked it to go in before pairs. The numbers and words are drafts.

| How they fight | What it does | Beats | Loses to |
|---|---|---|---|
| Go at them | Swings more often and harder, and gets tired | Wear them down | Wait and hit back |
| Wait and hit back | Swings less. When the other one misses, hits straight back, hard | Go at them | Wear them down |
| Wear them down | Hits a little softer, and takes the other one's breath whether they swing or are swung at | Wait and hit back | Go at them |

- **They always do as they're told.** The page before each fight shows both of them, what they are holding, how sore they are, and how the other one's house is taught to fight.
- **Each house has a habit** (`FOOT_HABITS` in `foot.ts`), and keeps to it seven times in ten or a little more. Lord Oddwick's people have none, and the page says so.
- **Fight to the end, or yield.** Told to yield, they stop with 3 of 14 left. It's lost, but nobody is carried off and nobody writes to anybody about it.
- **Half the hurt goes** between fights, or all but one point of it with a healer. Everybody's next opponent has the same trouble.
- **Up to 16 exchanges,** usually 8. One fight in sixteen goes to the judges.
- **The other houses practise:** whoever they send is 7 points better at everything for the day (`TOUR.practised` in `tourney/tuning.ts`). The page where you choose who goes says so, and its odds count it. Locals, who stand in for a house
  without its kit, haven't. It goes on as they enter, so a day already begun is finished as it was.
- **Left alone,** your knight does whatever beats the other house's habit.
- **On the tour** a sensible house wins it 12% of the time, where an even share is 12.5%. It was 21% before they practised ([balance.md](balance.md#after-the-other-houses-practised)).

| | Wins | | Wins |
|---|---|---|---|
| Sword and shield | 49% | Padded coat | 50% |
| Great axe | 51% | Mail | 50% |
| Spear | 51% | Plate | 50% |
| Mace | 49% | Go at them | 50% |
| | | Wait and hit back | 51% |
| | | Wear them down | 49% |

That is 40,000 fights between equal knights with anything at all: `SOLO_SURVEY=40000 npx vite-node tests/knights/soloBots.ts`, about a minute.

- **The right way to fight wins 60% to 65%** against the way it beats. It holds for two people with the same things too, whatever they are, which is what most first fights are:
  50% to 79%. Two in mail with spears are the exception, where waiting is only as good as rushing.
- **The best of everything against everybody** wins 57% (sword, padded coat, wait). The right answer to somebody you know all about wins 77%.
- **A better knight wins more, not always:** 5 points better at everything wins 58%, 10 wins 65%, 20 wins 78%. Strength, Melee, Defense and Speed count the same.
- **Gear is a nudge:** everything Fine wins 54%, and everything Master 57%.
- **Being told to yield** costs about 11 fights in a hundred.

**What it leaves behind.** A good hit dents mail or plate, and whoever is put on the ground has their weapon trodden on. Both are [mended](armoury.md), and
nothing is ever lost. A knight who is floored can be hurt, and remembers who did it. How the event sits in a season is [in the season](season.md#a-stage).

- Rules: `solo.ts` for an exchange, `foot.ts` for a day's fight as the tour asks for it (`fightFoot()`), and `SOLO_TUNING` and `FOOT_TUNING` in `tuning.ts`.
- What they fight in: `src/knights/armoury/foot.ts` for anybody, and `src/knights/houses/foot.ts` for what a rival house buys and brings.
- Pages: `src/knights/ui/foot.ts`. Tests: `solo.test.ts` and `footTour.test.ts`.
- **Adding an event like it:** the row in `tourney/tuning.ts`, its words in `tourney/content.ts`, its sport in `tourney/sports.ts`, who holds it in `tourney/stage.ts`, and its opener in `ui/screens/contest.ts`.
  The type checker and the tests then list everything else that wants a line: the wagon, the Crier, homecoming, supper and the steward.

## For the other pieces

- **The screen** is `openPairs(host, { fight, figures, endings })`. It plays a finished fight and decides nothing. `figures` is what everybody
  looks like by id, and it puts the weapon and armour on them itself. `straight` keeps the odd things out, for a final or a feud. `field` is a
  competition's own field.
- **Showing a fight some other way:** `fightPairs()`, then its `exchanges` in order. Each lists the fetches, then the blows in the order they
  land, then the boots, and everybody's breath at the end. A blow has what it took off and what is `left`.
- **What decided it.** A blow's `because` is the choice it would have gone differently without, and whose choice that was. It is null for a good
  swing or a bad one, which is just over half of them. `blowAtWork()` puts it in words for one side, and `choicesAtWork()` is the whole list for the end.
- **A save** needs the seed, who, what they had and what they were told. The same ones always give the same fight, and
  `fightExchange()` stepped through one at a time gives it too.
