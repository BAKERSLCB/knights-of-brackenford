# Beasts

One knight on foot against a boar, three wolves or a bear. You see what it is, choose who goes and with what, then you watch. Leon asked for it. The
numbers and words are drafts.

**Built so far:** the rules. The [spec](tour-steps/beasts.md) has the rest: the fight on screen (#335) and the tour (#336).

- Rules: `src/knights/beasts/`. Every number is in `tuning.ts` and every word in `words.ts`.
- Tests: `tests/knights/beasts.test.ts`. The bots that check the balance are in `beastsBots.ts` beside it.

## What you choose

Weapons and armour are the ones from [pairs](pairs.md), and gear is worth the same: a Fine weapon is two and a half points of hitting and a Master one five.

| | Boar | Wolves | Bear |
|---|---|---|---|
| Suits it | Spear, plate or a padded coat, net | Sword or mace, mail, stand firm, torch | Axe, padded coat, go at it, meat |
| Doesn't | Mail, go at it, torch | Spear, padded coat, keep moving, meat | Sword, stand firm |

- **Sword and shield** keeps some bites off. **Great axe** hits 40% harder and tires its owner. **Spear**: standing firm against a boar, one charge in seven ends on the point.
- **Not being caught:** a padded coat, keeping moving, a shield and a torch all help, but you can only not be there once. The best of them counts in full and the others
  for two fifths.
- **Stand firm** gets breath back, and fewer wolves come at once. **Keep moving** is hard to catch and tiring. **Go at it** lands more and hits harder, and gets caught more.
- **The net and the meat** go in on the second round and may not work. While they hold, that animal doesn't bite and is easy to hit. **The torch** works all fight.

| What it's like | What changes |
|---|---|
| Hungry | Bites a little more. Stops for meat one time in four more often, and for a round longer |
| Jumpy | Bites a little more. A torch keeps it off far better, and a net catches it less |
| Scarred | Bites a little less. Swords and spears take less off it |
| Young | Can take a little less. Axes and maces miss it more |

`beastWeapon()`, `beastArmour()`, `beastStance()` and `beastHelp()` say all that about one beast in a line, read off the numbers the fight uses.

## Who to send

**Hitting** is the average of Strength and Melee, **not being caught** the average of Defense and Speed, and Piety gets breath back sooner. Archery does nothing. All of it is
measured against how `fierce` the beast is, on the same scale, so a fight for a knight of 55 is a beast of 55.

## The fight

Up to 14 rounds, usually 8. In each, whatever is free comes at the knight, then the knight has one swing, at whatever is held or nearly done. After 14 the handlers rope it and nobody
has won. That is one fight in forty, mostly bears. When two wolves are down the third runs, which is a win. Nobody dies but the beast.

## What the bots found

Every build against every beast in every mood, 400 times each, with a knight of 55 against a beast of 55.

| | Boar | Wolves | Bear | All | | Boar | Wolves | Bear | All |
|---|---|---|---|---|---|---|---|---|---|
| Sword and shield | 47% | 56% | 47% | 50% | Stand firm | 50% | 56% | 44% | 50% |
| Great axe | 48% | 47% | 54% | 50% | Keep moving | 52% | 43% | 53% | 49% |
| Spear | 53% | 44% | 51% | 49% | Go at it | 44% | 51% | 55% | 50% |
| Mace | 47% | 53% | 49% | 50% | Net | 54% | 48% | 48% | 50% |
| Padded coat | 53% | 46% | 53% | 51% | Torch | 45% | 55% | 49% | 49% |
| Mail | 42% | 56% | 48% | 49% | Raw meat | 48% | 47% | 55% | 50% |
| Plate | 51% | 48% | 51% | 50% | | | | | |

- **Looking first is worth most.** The best build against everything wins 58%, and the right answer to the beast in front of you 78%. The worst answer wins 14 to 28%.
- **What it's like changes the answer.** A boar is best met by a braced spear and plate, with meat for a hungry one, a torch for a jumpy one and a net for a young one. For a scarred
  one it is a mace, a padded coat and keeping moving.
- **A better knight wins more, not always.** 5 points better at everything wins 60%, 10 wins 70%, 20 wins 85%.
- **Twenty more in one stat:** Strength or Melee 60%, Defense or Speed 59%, Piety 51%.
- **Gear is a nudge:** everything Fine wins 55% and everything Master 60%. Starting 3 of 14 down wins 32%.

Rerun it, in about ten seconds, with `BEASTS_SURVEY=400 npx vite-node tests/knights/beastsBots.ts`.

## For the other pieces

- **A save** needs the seed, the beast, who, what they had and what they chose. The same ones always give the same fight, from `faceBeast()` or `faceRound()` one at a time.
- **What decided it.** `because` is the choice a bite or a blow would have gone differently without. `actAtWork()` puts it in words and `beastAtWork()` is the whole list for the end.
