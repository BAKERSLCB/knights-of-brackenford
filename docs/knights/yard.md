# A practice yard

**Draft for #410.** This lab opens a spare book and purse. It never loads or saves a house. A reload starts again, and a release build ignores the address. The tabs share animals, money and weeks until you leave. **Reset** repeats the same seed or moves to the next one.

## The stud book · #413

Open [the stables](http://localhost:5173/#yardlab?view=stable&seed=12). Try **Review pair** with Bramble and Pudding. Go back, tap Bramble and try Willow. Read the price and weeks, choose **Breed**, then give the foal a name and one lesson. Compare both test rides. Would you sell to Lady Strake at that price? Try **Keep** before taking the offer. Reopen the stud book and follow the parents.

The [older stud book](https://github.com/BAKERSLCB/knights-of-brackenford/blob/handover/raise-a-champion/prototypes/stud-book/Plan.md) suggested a choice before paying, a first lesson that changes a ride and a lineage that lasts after a sale. This is a short experiment on today's tour. The farm year, workshops, house contracts and save upgrades stay out of it.

| Question | First guess |
| --- | --- |
| Who is here? | A practice purse of 215 crowns. Bramble (Heavy), Pudding (Steady), Willow (Fast) and Old Boots on loan. The first two match Torra and Cael's horses. The [armoury](armoury.md) gives three stalls or six with stables. Start with six here. The loan uses none. |
| Who can be paired? | Two unrelated adults at home. Exclude anyone resting, sold, young or borrowed. The book checks the animals themselves, their parents and grandparents for a common name by permanent id, including sold ancestors. |
| What do I pay? | 52 crowns and one week to the birth. Both parents rest for the next week. A youngster occupies a space at once. Naming and the first lesson take one more week. No weekly upkeep in this comparison. |
| What passes down? | One parent's Pace and the other's Balance, plus one of their coats and one of their habits. Coat still determines the [horse kind](armoury.md). Switching parent order, looking twice or passing a week keeps the same draw. A confirmed birth advances that species’ sequence. |
| Which lesson? | The straight tests Pace and the bends test Balance. Each point cuts half a second from 10.5 s on that course. One lesson adds two points, only for that animal. The moving picture is a condensed comparison with a white marker for the old position. With Reduce Motion it shows the finish. |
| Who buys? | A raised horse brings 65 crowns plus four per inherited point. Compare the dealer's 130–230 crowns and half back on sale. The practice book keeps the buyer, price, week, parents and descendants. The offer here does not promise a real rematch. |

**Still open.** How long before a first ride in a real season? Should a single gift be a surprise? Would selling a home-bred horse matter more if you met its new owner in the lists? A short practice calendar and a fixed buyer are too generous to carry over as an economy. In a house, measure upkeep, dealer offers, time missed and rival ownership together before adopting any numbers.

The rules live in `src/labs/knights/yard/`, the pictures in `src/art/knights/yard/`. Run `npx vitest run tests/knights/yard.test.ts`. The checks repeat the same parents over 200 seeds and compare both courses, the two lessons, kinship, costs, room, a rejected sale and a completed one.
