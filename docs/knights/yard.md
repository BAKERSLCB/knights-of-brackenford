# A practice yard

**Draft for #410.** This lab opens a spare book and purse. It never loads or saves a house. A reload starts again, and a release build ignores the address. The tabs share animals, money and weeks until you leave. **Reset** repeats the same seed or moves to the next one. **Trials** opens the [six event prototypes](fair.md) in a new tab. The yard reads the device’s text-size setting. Changing practice tabs never changes that setting.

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

## The menagerie · #414

Enter [the pens](http://localhost:5173/#yardlab?view=pens&seed=12). Take **Hounds → Review pair → Breed**. Try Scent with the first pup. Compare the wood and the marsh. Check **Family**, decline Lord Grubb's offer and find both parents in the animal book. Try **Falcons** next.

Hounds and falcons share seven pens. Horses still use their own stalls. Pairs must be the same species. Booking uses the same checks and time as a horse. Breeding costs 26 crowns for a hound or 29 for a falcon. Lord Grubb offers 10, Lady Blunt 14, plus four per inherited point. One animal can only be sold once, whatever kind it is.

| Companion | With bait | With a net | Home ground | Unfortunate habit |
| --- | --- | --- | --- | --- |
| Hound | Scent | Patience | King’s Wood | Biscuit fears ducks in the marsh |
| Falcon | Sight | Recall | Misty Marsh | Dart hates the wood chapel bell |

Each point of the matching skill adds two chances in 100, home ground adds eight and a fear here takes six away. Going alone adds nothing. Youngsters have to graduate first. At seed 12, teaching the first pup Scent gives 22 extra chances with bait in the wood and eight in the marsh. The animal book includes the family after a sale. An animal at someone else's house cannot help you.

**Later, if it earns its keep.** Let an optional groom improve one companion’s condition before an outing. Run a show on a feast day where a favourite can win a ribbon, including a peacock that contributes only prestige. Exotic visitors could teach a new field role. Keep daily care automatic and keep Beast Pen opponents and retired champions such as Gerald out of the breeding pool.

## Capture trips · #415

Enter [the trail](http://localhost:5173/#yardlab?view=trail&seed=12). In the wood try **Choose party → Pack → Set out → Watch quietly → Old oak**. Name the hound or release it. Reset, tap Biscuit, go **Alone** and repeat. Try **Creep closer** with the same party. The same tracks give three different lessons.

- The wood has a stray hound. Listen for a paw on stone or claws on bark. In the marsh, follow a falcon’s feather or look by the ferry. A companion helps to read the signs. **Take on trail** in a companion's field test brings that same animal. Try raising one from the pens first.
- A trip uses a week you could spend raising a youngster, and either bait (16 crowns) or a soft net (18). A stored supply is used first. Turning back spends the same and risks nothing. Nobody can take a second trip in the same week. The party needs a free pen and a healthy knight, a mount and optionally a rested adult companion. The loan can go.
- The chance in 100 is 28, plus seven for Torra in the wood or Cael on the marsh. Add the mount’s Balance or Pace respectively, 12 for the better gear (bait in the wood, net in the marsh) and the companion’s help. A right read adds 16 and a wrong one costs 17. Getting close gives away the hiding place and adds 12. The ceiling is 95. A missed close approach costs that knight a week off. No permanent harm.
- Only **Keep** writes a new name in the book. **Release** frees the animal with no payment. Both close the encounter. This is a practice outing, separate from a tournament hunt, the quests and the Beast Pen.

Run `npx vite-node tests/knights/yardBots.ts`. Each row gets the first outing on seeds 1 through 2,000, the suggested rider, mount and kit, following the clue unless stated. The last column is the average change in crowns if every catch is sold for 24 crowns (hound) or 26 (falcon). There is no cost here for a missed week.

| Place | Approach | Brought home | Hurt | Crowns |
| --- | --- | ---: | ---: | ---: |
| Wood | Alone, watch | 1,339 | 0 | +0.07 |
| Wood | Biscuit, watch | 1,703 | 0 | +4.44 |
| Wood | Biscuit, wrong spot | 1,032 | 0 | −3.62 |
| Wood | Biscuit, close | 1,905 | 95 | +6.86 |
| Marsh | Alone, watch | 1,328 | 0 | −0.74 |
| Marsh | Dart, watch | 1,650 | 0 | +3.45 |
| Marsh | Dart, wrong spot | 942 | 0 | −5.75 |
| Marsh | Dart, close | 1,882 | 118 | +6.47 |

**Open.** Getting close is generous when another knight can go next week. A real house needs a comparison against missing an event and a reason to keep the catch beyond the sale.

## Wagons at the gate · #416

Start at [the market](http://localhost:5173/#yardlab?view=market&seed=12). Inspect **Bait** and pay 12. **Take on trail → Choose party → Pack → Use supplies → Watch quietly → Old oak → Keep**. Now open **Market → View request**. Who should go to the Beastmaster? Biscuit brings 48 crowns. Muffin brings 36. Both are good trackers. You can keep both and decline. Otherwise follow the sale through **Family** and try to take the same hound out again.

A gold dot marks a new arrival. Each wagon stays for two weeks, including the last day shown. Let one go by with **Next week**, or spend those weeks raising a youngster. The visitor never stops play. On return the merchant remembers the last trade. The stock and requests alternate every round.

| Visitor | First visit | First request | On return |
| --- | --- | --- | --- |
| The Beastmaster | Weeks 1–2. Bait 12 or Moonpie the falcon 84 | Hound with Scent 4+ | Week 7. A soft net and Pepper the hound. Wants a falcon with Sight 4+ |
| Kit Brass | Weeks 3–4. Two soft nets 28 or three bait 36 | Falcon with Recall 4+ | Week 9. Three nets and two bait. Wants a hound with Patience 4+ |
| Aunt May | Weeks 5–6. Thunder 130 or Custard 180 | A horse you raised and taught | Week 11. Pebble 130 and Minnow 230. Wants a horse with Balance 4+ |

The stall has one of each lot. A soft net costs 14 per trip here and 18 on departure. This single-use net is a trail supply. The [armoury](armoury.md) charges 60 for a fighting net. Bait costs 12 here and 16 on departure. A horse costs 130–230 and an animal bought here brings back half, using the armoury's rates. One request per visit pays 12 above the standing offer. Even the cheapest bought animal loses 26 crowns on resale with the premium. Every price and buyer is visible before the trade. The practice book has no weekly income, bills or trading between houses.

Run `npx vitest run tests/knights/yardMarket.test.ts` for missed visits, all 12 lots, a single-use request, full stalls and pens, short purses, the field trip above and repeated orders. The visit number, availability and price are checked again when paying. Refreshing restores the opening book and purse together.

**Other wagons to sketch.** Madder May brings swatches to try a new dye on the house banner. Brother Herb sells a known remedy for an injured mount. Bea of the Bridge swaps a curious bell for a matching pair of spurs. The silk merchant commissions a very expensive parade cloth, shown on your favourite horse before payment. Each customer knows what they will receive.

**Open.** Would a longer interval make the next visit feel more special? Would you sell to a rider you might face in the next field? Try only one merchant at a time in a real calendar before committing to any stock or prices.
