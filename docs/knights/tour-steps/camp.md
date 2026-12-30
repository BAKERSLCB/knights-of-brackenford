# Step 5: evenings in camp

**Draft**, all of it. Leon agreed the order of the steps, and that you see the other houses at a stage and do something with the evening.

You get to a stage the night before. There is one evening, and time for one thing. You can't do them all, so what you pick says what kind of house you are.

## The evening

- **When:** once the road is behind you and before the first event. It is a page of its own: eight camps round a fire, each with its house's colours, wagon and people.
- **Who gets one:** a house that came with the wagon and arrived in time. If you were late on the road, or sent one jouster, there is no evening. At your own stage there is always one.
- **The Grand Tourney** has one too. So do stages in the first season, from week 6.
- **You see what the other seven brought.** Each camp lists what is on its wagon, as far as you can tell from the outside: which kits, a smith, a healer, a chariot. A rival house packs for the events it means to win, by its lord or lady's taste, and it is held to that: a house with no bows doesn't enter the archery.
- **Nobody has to choose.** "An early night" is always there and does nothing, and it is what happens if the first event starts before you have chosen.
- **It is saved before you see how it went,** like an answer at court.

| One thing | What it does | What it risks |
|---|---|---|
| Dine with the host | The host thinks better of you (+1), and tells you one thing about tomorrow | 25% that whoever you took wakes with a sore head: 8 more tired |
| Lay your own table | Needs supper on the wagon. You choose one house: they think better of you (+2) | The same, for one of theirs as well |
| Watch a rival practise | You learn one rider's habit and gear for tomorrow, for certain | 10% that they see you, and give you something false |
| The deal tent | Buy or sell one knight, or tempt somebody ([below](#the-deal-tent)) | Your crowns |
| Sit with your own | Two who aren't speaking make up (60%), or one nervous knight under twenty steadies: 4 more Piety tomorrow | A quarrel can get worse (10%) |
| See to the horses | Every horse you brought rests by 15, and one that would have gone lame tomorrow doesn't | It is dull |
| Something underhand | [Below](#something-underhand) | Everybody remembers |

**At Lady Marrowfat's the feast is not optional.** You dine with the host, or you say no and she thinks worse of you (−2), and then you may choose something else.

**At your own stage you are the host.** Dining becomes "Who sits beside you?", and you choose one house, with the kitchens' supper if you laid one. The other choices are the same.

## Watching a rival

You pick a house, then one rider they mean to send. From then on, for this stage only:

- the entry desk shows what they will really wear and carry, and not a guess (`asKnown()` in `src/knights/game/ready.ts` is where the guess comes from);
- in a joust, what they give away before a pass is honest one time in three more than usual;
- before a melee, a pair or a chariot race, you see their orders.

If they saw you, the page tomorrow says something wrong about one thing, and says afterwards that you were had.

## The deal tent

Every house is in one field, so this is where knights change hands away from home.

- **Selling:** one house with room and money offers for one of yours. You see what they'd pay, what your knight thinks of it, and what the others in your house will. Take it, ask for a fifth more once, or don't.
- **Buying:** up to two riders are for sale, by the houses that would sell one that week anyway. You see their fee, wage, age and one trait, and pay on the spot.
- **Tempting:** a rival's rider who is unhappy may be talked round for half the price. 35% that it works, and whether it does or not that lord never forgets: a scar.
- **Prices** are `worthOf()` in `src/knights/houses/week.ts`, a fifth less from a friend and a third more from a feud.
- A knight who changes houses rides for the new one from the next stage. Nobody changes sides overnight.
- **The house limits hold:** never below four riders for them, never more than your beds, and nobody in their last season.
- This is half of [#147](https://github.com/ch-leon/knights-of-brackenford/issues/147). [Bids at the morning court](../deals.md#bids-at-court) are the other half, and use the same rules folder.

## Something underhand

Pick a house, somebody of yours to do it, and one of three:

| What | If it works | Chance | Caught |
|---|---|---|---|
| Loosen a girth | Their jouster starts tomorrow as if one hit had landed already | 55% | 25% |
| Start a rumour | Their best two aren't speaking for a month | 65% | 15% |
| Swap the bows | Their archer shoots 10 worse tomorrow | 60% | 20% |

- **Speed and Piety of whoever you send** move the first number by up to 15 either way. High Piety makes it worse, because they don't like doing it.
- **Nobody is ever hurt by it.** A loose girth is a fall and a red face.
- **If you're caught:** that house thinks much worse of you (−3), the others a little (−1), you lose 10 renown, it is a scar in the long memory, and the Crier has a good week. You are watched for the rest of the season, which doubles the chance of it happening again.
- **They do it too.** Lord Grubb and Lady Strake sometimes try it on whoever is above them in the table. "See to the horses" always catches a loose girth, and then it is their scandal.
- Whoever you send remembers being asked. Two traits would enjoy it and most wouldn't.

## Done when

1. No one choice is best everywhere: over ten seasons the bots pick each of the seven at least one evening in twenty, and none more than half the time.
2. A house that always has an early night wins no more than two titles in a hundred fewer than one that chooses sensibly. An evening is worth having and never a chore.
3. A house that always does something underhand does no better over ten seasons than one that never does.
4. No bot gets rich by only buying and selling.
