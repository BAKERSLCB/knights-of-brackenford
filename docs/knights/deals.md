# The deal tent

Every house is in one field the night before a stage, so that is where knights change hands. It is one of the things to do with [the evening](camp.md), from week 7 of the first season, which is when the houses start trading with each other. Rules: `src/knights/deals/`. In the game: `src/knights/game/deals.ts`.

Looking is free. The evening is gone once hands are shaken, or somebody walks off, or somebody listens and says no.

| Deal | Who | Price |
|---|---|---|
| Sell | One offer, from a house with a bed and the money, for somebody it would like | What they are worth × what that lord pays × 0.9 |
| Ask for a fifth more | The same offer, once | 45% they pay it, 30% they pay what they said, 25% they walk off |
| Buy | Up to two riders, from two houses that would sell anyway | What they are worth × what that lord asks × what they think of you |
| Tempt | One rider who is unhappy where they are | Half what they are worth, and only if they come: 35% |

- **What somebody is worth** is `worthOf()` in `src/knights/houses/week.ts`, the same as when two rivals trade. Whoever wears the gold plume costs a fifth more, and whoever has won two [morning cups](season.md#the-morning-cup) this season a tenth more.
- **What a house thinks of you** changes what it asks: a fifth less from a friend, a third more in a feud. Nobody in a feud with you will buy from you.
- **Who would sell anyway:** a house in trouble with money, one selling up or starting again, one with a rider too many, and Lady Strake with anybody over 27. Never the best rider Lady Marrowfat has.
- **Unhappy** is paid under 85% of what they'd ask today, or sixth best or worse in a full house. Somebody who comes for the money is paid what they'd ask.
- **Tempting is never forgotten.** That lord thinks 3 less of you whether it works or not, and it is a scar in [the long memory](memory.md).

## The limits

- Nobody goes from a house with four riders or fewer, or to one that is full. You never sell your last knight, or have more than there are beds for.
- Nobody in their last season changes hands, and nor does whoever is under the Masked Stranger's mask.
- Nobody of yours can be sold until the season after they came, so nobody lives by passing knights on.
- **They ride for the new house from the next stage.** Tomorrow they ride for nobody.

## What comes with it

- A knight you sell goes through `sellKnight()` in `src/knights/game/memory.ts`: a scar, a broken word if you had said you wouldn't, and everybody who looked up to them. The page shows all of that first, worked out by doing it (`ifDealt()`).
- A knight you buy is the same person: name, face, traits, move, and the seasons left on their contract. If they were yours once, their record with you comes back too. Buying somebody better breaks a promise that nobody would take a place.
- The Crier prints it, whichever way they went.

Bids at the morning court ([#147](https://github.com/ch-leon/knights-of-brackenford/issues/147)) can use the same folder: `offerFor()` says who wants whom and for how much, and `sellKnight()` does it.
