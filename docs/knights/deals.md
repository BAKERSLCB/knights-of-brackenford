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

# Bids at court

The other half of [#147](https://github.com/ch-leon/knights-of-brackenford/issues/147), and **Draft**. Houses also buy at home, at the two fairs each season: weeks 1 to 3, and weeks 7 to 10 (the
same weeks they [trade with each other](houses.md), and later in a longer season). It is the same deal at the same price as in the tent, brought to the [morning court](court.md). Rules: `src/knights/game/bids.ts`. Words: `src/knights/deals/court.ts`.

## Somebody wants one of yours

The knight comes to court with the offer, and says what they think of it. You can:

| Answer | What happens |
|---|---|
| Take the crowns | They ride for that house from now on, with their name, face and record |
| Ask for a fifth more, once | The same odds as in the tent. They come straight back with the answer, unless the house walked off |
| No | Somebody who wants to stay is pleased. Somebody Restless minds, as with any no |
| No, and I won't sell you | The [promise](promises.md) as well. A Restless knight takes that far better |

- **One in five fair mornings brings a bid,** and a quarter of those a second. Never more than two at once, counting [letters](letters.md) that offer for somebody, and never two from one house in a season, letters again included.
- **Nobody bids** for somebody who is out, in their last season, new since last season, or already waiting to see you. Nobody bids while you are in camp, or when court is nearly full.
- **What they think of you moves the price:** a tenth less if they are frosty, a twentieth more from a friend, and nothing at all in a feud.
- **Lady Blunt's price is her price.** She can't be asked for more.
- **No answer is a no,** and a Restless knight remembers that you didn't bother.

## Asking about one of theirs

**Ask about them** on a rider's card on the Rivals page says whether they would come, why, and about what they would cost. Sending Perkin is free. He is back at the next court with a price or a reason, and one question is out at a time.

- **Anybody can be asked about,** unlike in the tent. A house that wasn't thinking of selling wants a fifth more, and about a third of the time it means to keep them whatever you pay. That is the same all season.
- **Never:** the best rider Lady Marrowfat has, one of the best three of a house that is out to win, somebody in their last season, or anybody whose going would leave too few to ride.
- **They have to want to.** What they want most, their pay, your captain, wages you owe, bad blood and whether you sent them away once all count (`comes` in `tuning.ts`).
- **After a no** you can leave it, send a pie (30 crowns, and that lord thinks 1 more of you), or, if the rider is unhappy, ask them after dark. That is tempting, as in the tent: the same price, chance and cost.

## Does it add up?

48 bot houses each, ten seasons ([balance](balance.md#bids-at-court)). A careful house sells and buys when it makes sense, and ends up where it would have without fairs. **Nobody gets rich by passing knights on:** a house that takes every offer and buys whatever it can has fewer crowns than a careful one, wins almost nothing, and owes wages in one week of thirteen.

# Poaching

A house can also talk to one of yours behind your back ([#149](https://github.com/ch-leon/knights-of-brackenford/issues/149), **Draft**). Rules: `src/knights/game/poaching.ts`. Words: `src/knights/deals/poaching.ts`. Numbers: `poach` in `tuning.ts`.

- **Who:** only somebody Restless or Leaving, in the last season of their contract. At most once a season, from week 8.
- **By whom:** a house with a bed that would like them and could pay them. A feud makes it three times likelier, and so does ever having gone to one of its riders in the dark. Friends never do it.
- **While it goes on they won't sign,** and as the season ends they go to that house for nothing. It stops the moment they are Content again.

**Somebody may tell you.** Your captain, or anybody who looks up to that knight, comes to [court](court.md) if they are Loyal and at home. Then you can:

| Answer | What happens |
|---|---|
| Offer more | They sign for up to two seasons, at 15% over what they'd usually ask. A house that owes wages can't, and somebody Leaving won't |
| Ask them in front of everybody | Half the time it ends there. They mind it either way |
| Sell them now | That house pays half what they are worth, if it can |
| Say you didn't hear | Nothing. They go as the season ends, unless they cheer up |

**If nobody tells you,** it isn't out of nowhere: the village's notice and their page still say that the contract is ending, they come to court to say that they won't sign, and their loyalty says why.

Whoever goes this way leaves two scars in [the long memory](memory.md): `ranOut` for them, and `poached` for that house against you.

**You can do it too.** Ask after dark in the tent, or at court when a lord says no. It costs half what a purchase does. That lord thinks 3 less of you, and is three times as keen on yours for ever after.

**It pays now and costs later.** Houses that go after somebody else's rider at every chance win [fewer titles than careful ones](balance.md#poaching), and owe wages more often. A careful house hardly ever has anybody Restless, so it is hardly ever poached from. A house that opens nothing but the first screens loses about three knights in four seasons this way.
