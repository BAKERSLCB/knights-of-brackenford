# Pairs

Two against two on foot, and the most brutal event there is. You choose who goes, what they carry and what they've been told, then you
watch. Leon asked for it, and for choosing before instead of calling during. The numbers and words are drafts.

**Built so far:** the rules and the fight on screen. Try any two pairs at `#pairslab`. The [spec](tour-steps/pairs.md) has the rest: the tour and
the shop (#286). The rules and the screen take one against one as well, but the numbers below are all for two against two.

- Rules: `src/knights/pairs/`. Every number is in `tuning.ts` and every word in `words.ts`.
- Screen: `src/knights/pairs/screen/`. Lab: `src/labs/knights/pairs/`.
- Tests: `tests/knights/pairs.test.ts` and `pairsScreen.test.ts`. The bots that check the balance are in `pairsBots.ts` beside it.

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
