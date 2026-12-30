# Beasts

One knight on foot against a boar, three wolves or a bear. You see what it is, choose who goes and with what, then you watch. Leon asked for it. The
numbers and words are drafts.

**Built:** the rules, the fight on screen, and [the Beast Pen](#on-the-tour) on the tour. Try any knight against any beast at `#beastlab`. The [spec](tour-steps/beasts.md) is what was planned.

- Rules: `src/knights/beasts/`. Every number is in `tuning.ts` and every word in `words.ts`.
- Screen: `src/knights/beasts/screen/`. The animals: `src/art/knights/beasts/`. Lab: `src/labs/knights/beasts/`.
- Tests: `tests/knights/beasts.test.ts`, `beastsDay.test.ts`, `beastsScreen.test.ts` and `beastsTour.test.ts`. The bots that check the balance are in `beastsBots.ts` beside it.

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

## A day of it

`huntDay()` is one knight from each house, all against the same beast. Whoever beats it comes before whoever doesn't. Among the winners it is who has most left, and among the rest
who hurt it most. Then it is whoever was quicker, or lasted longer, and then a coin.

- **Each knight's fight has its own dice,** so who else turned up changes nothing but the places.
- **Rivals choose for themselves.** `theirPlan()` is what looks best with what they're holding, and they can be up to 12 points out about each way of doing it.
- With eight ordinary knights about four of them beat it. Against rivals who choose for themselves, a knight 10 points better comes first in about 25 days in 100, and 20 points better about 35 to 40.
- **It leans a little towards not being bitten:** light armour comes first 14.6 times in 100 and an axe 14.0, where even would be 12.5. Nothing is under 11.

## On the tour

**The Beast Pen:** one knight from each house, each alone with the same beast, and [ranked points](season.md#points) for all eight. Nobody pays to come in.

- **It's on show from the first day of the season.** What it is and what it's like are on the offer (`offer.beast`). How good it is goes by the season: 52 in the second, one more each
  year after, up to 62 (`fierceIn()`), which keeps it level with the rivals.
- **You choose** who goes, their weapon and armour, and then how they fight and one thing to take in. Each page says what every choice does to this beast. The odds for each knight are on the first of them.
- **One call,** `stand.net` and the like, and it is saved before the gate opens. Left alone, your knight does what looks best to them, as the rivals do.
- **What it costs.** Being mauled is a week in the infirmary about one time in three, more on Spent legs, and the weapon gets trodden on. A bad bite dents mail or plate. The smith mends both, for the rivals as well.
- **Hosts:** Lady Blunt and Lady Strake, from the second season, and you if you like. It needs the armour on the wagon, and a ring at your own place.
- **Afterwards** the page lists all eight: what each had on, how they went about it, and how it ended.

`src/knights/tourney/beasts.ts` is the event, `src/knights/ui/beasts.ts` the pages, and `penToll()` what it did to their things.

## Watching it

About 20 seconds at normal speed, with 2× and 6× and nothing else to press.

- **Each beast moves like itself.** The boar puts its head down and charges, and goes straight past if they step aside. Wolves jump, from both sides if you keep moving. The bear
  stands up first, so you can see it coming.
- **You can see what it's like:** ribs on a hungry one, white eyes on a jumpy one, old scars, and a young one is smaller.
- **The net, the torch and the meat** are all there. A net that fails lies on the ground, and meat that fails is walked over.
- **Your choices** are named over whoever they mattered to, green if it helped and red if it didn't, and listed at the end.
- **When the knight goes down** their helmet and weapon come off, and the handlers haul the beast away on a rope. They are out of the picture.
- **Calm motion** tells the same fight by cutting from one stance to the next: no shake, slow motion, flashes, or anything flying.

`film.ts` stages the whole fight up front and everything after that is a plain function of time, so a replay is the same film. `scene.ts` paints it. The knight is posed and dressed as
in a [pairs](pairs.md) fight, and the strips are its stylesheet.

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

- **The screen** is `openBeast(host, { fight, figure, endings })`. It plays a finished fight and decides nothing, says nothing twice in one fight, and puts the weapon and armour on them itself. `host` is whose flags fly.
- **A save** needs the seed, the beast, who, what they had and what they chose. The same ones always give the same fight, from `faceBeast()` or `faceRound()` one at a time.
- **What decided it.** `because` is the choice a bite or a blow would have gone differently without. `actAtWork()` puts it in words and `beastAtWork()` is the whole list for the end.
