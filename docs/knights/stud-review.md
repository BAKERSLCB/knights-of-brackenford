# What will you give up for a good horse?

**Local playtest draft · 27 December 2026.** Start with **Raise a champion** to make the choices yourself or **What Pickle learnt** to see the effect of a single lesson. The house rules are in [the stud book](stud-book.md), [the farm year](farm-year.md) and [village work orders](workshop.md). This is a proposal for Leon to play and change. It has no release approval.

A knight wins the first cup on a horse you bred. A rival offers a considerable sum for him. If you sell, that very horse can beat you next month. If you lose, the rival may bring him back to stud next spring. His daughter could carry your colours. The children inherit the family gifts. Each rider has to earn the new horse's trust.

## Play it

**The portable game** runs offline. Open `Knights-of-Brackenford.html` in a browser and turn a phone sideways. **Guide** points to the next decision. The gold arrow advances through real weeks with wages, weather, matches and deadlines. Check what will lapse before taking it. **Stories** goes back to the shelf. Each story resumes its own house. The circular arrow on a story asks before restarting that one.

**The ordinary game** runs with `npm run dev` at `/#house`. Enter the opening fair, then open the Armoury from week 4. **Stud book** and **Work orders** share the Armoury's opening. Look under **Land → Farm & food** from week 8. The first winter booking window is weeks 10–12. The next is weeks 1–2 of spring. **A new house** in the review also uses this calendar and ordinary purse.

**In the stories**, most starts give the house extra crowns, long contracts, prepared buildings and a repeatable draw to put a particular decision a few clicks away. Those households can still run short of wages. **One place left** comes from playing the opening ten weeks on ordinary terms. **A new house** begins before the first week is played. These are the two starts to use when judging the cost of a decision.

### Three short routes

1. **Breed for Torra.** Open Raise a champion. Check Pudding × Bramble for 50 crowns. Leave the keeper a note for Torra and Set shield, then book. Sow oats at Blossom. In week 4, give the foal a name and let Torra take the first lead. In week 7 choose winding poles, teach Balance and keep the oats for the foal. Use First saddle in winter. At graduation try a friendly ride, take the new pair to Quarter-Day and check the result in Lines. Repeat with a visiting parent if you need a horse free for this week's event.
2. **Find the difference.** In What Pickle learnt, choose **With and without Pace**. Against Mabel, one pass ends 5–1 with Pace and 5–2 without it. The same rolls and calls give a glance or a broken lance. Mabel falls both times. Watch the actual final against Vivian and switch to Bucket's bloodline. Torra won on both generations. The repeat is read-only.
3. **Trade the champion.** In The price of Bucket, sell for 100. Send Aldous to the Garden Party with the borrowed horse and Hollow lances. Aim high every time, calming him in both tents. He can lose the bout against Robin and still win the event. Look for Catapult at the dealer. In spring try Pudding and Bucket first to see the family restriction, then Catapult and Bucket for 74. Of that, 24 goes to his new owner. Keep Bucket on another run and decide whether 100 really was enough.

### All seventeen starting points

The fragments below go after `Knights-of-Brackenford.html`. Ordinary play contains the rules. The shortcuts and staged households belong to the portable build.

| Story | Fragment | Something to try |
|---|---|---|
| Raise a champion | `#tour` | Change the keeper's choice in spring. Find both the plan and the actual handlers in Lines. |
| Three generations | `#lines` | Torra on Pickle. Repeat Spur on, Spur on, Aim high, Set shield through the whole draw. Calm the knight in both tents. Keep your place in the sequence. |
| What Pickle learnt | `#stride` | Compare Pace on a single pass. Then watch the last ride of the first cup. |
| Old Regret | `#regret` | Cross the mare that beat Cael with Bramble. Raise Gravy for the rider she beat. |
| The price of Bucket | `#bid` | Ride against your own champion in another house's colours. Check his rider and next spring's price. |
| Quarter-Day | `#lists` | Pack oatcakes for Torra and Bucket, then spend the tent stop on a different job. |
| One place left | `#race` | Give Corbert the Trial by Joust. Even a loss can tie Tilda on 36. Try a week's rest or the Immovable Cup. |
| Nan’s kitchen | `#pantry` | Store turnips for three meals or spend a later harvest on a knight. Try hens alongside barley. |
| The Goose War | `#ford` | A dealer will pay 9 for flour. Send loaves to the ford for a chance of 25 on a safe return. |
| The first fleece | `#lamb` | Feed the lamb hay and fit the wool pad to a foal. Next time keep hay for a tired mount. |
| Five more bowls | `#snow` | Admit the Coles. Keeping the cheese means six sacks to buy. Sending it to Cael means eight. Check the price before waiting. |
| Bucket’s Orchard | `#orchard` | Name the trees for Bucket. Next spring pick apples and raise pigs. Reserve fruit, book the Immovable Cup stall and send his daughter Pickle. Compare 20 crowns with 8 for delivery alone or four meals. |
| The Open Table | `#table` | Seat Aldous third and give him the duck egg pie. A friendship with Torra can unlock either friend's patronage next spring. Budget 90 for the fair. |
| The saddler | `#tack` | Fit the reins, send a pack saddle for a chance at a lasting pattern, or pack a spare high saddle for a girth change. |
| Under siege | `#iron` | Answer the letter with ram shoes or enter Torra with the default kit. Aim high, Set shield, Set shield. Calm her and fit a shield splint at the tent. |
| One heavy arrow | `#ash` | Use the shafts for an apprentice, a lookout on a search or one windy shot at the Popinjay. |
| A new house | `#career` | Find out when the purse really allows a first booking. Try leaving the nursery to Bess. |

## The decisions this build tests

The earlier village study proposed a longer list of crops, animals and trades. The playable set is seven strip choices including hay and an orchard, six yard contracts, horses, the mill and three commissioned trades with three finishes each. A free fair, supper and return patron connect the village to the next season. The [tournament](competitions.md), [quest](quests.md) and [feast](feast.md) rules still resolve their own outcomes.

A strip and yard are enough to test scarcity. A player growing oats for a youngster cannot simultaneously plant a new orchard on that strip. Sheep and hay can secure both the next flock and a wool pad, at the price of the oats. A family that is hungry in winter can change the value of the same decision. With a stall at the lists, a rider can earn enough to restock the granary. Sending that rider can cost a week of handling.

Rye, brassicas, herb beds, berries, ponds, goats, geese as a flock, the other trades and permanent bulk stores remain ideas. The goose in the paddock belongs to a horse's story. Rivals can teach a horse, buy one and offer a breeding visit. Their own multi-generation nurseries and extending ridden lessons to other events are future questions.

The references in the [game brief](bible.md) informed two decisions. In [Ninja Village](https://store.steampowered.com/app/1918520/Ninja_Village/) nearby inputs and workshops matter. Here the benefit is making a particular Monday in time for a draw. [Dungeon Village 2](https://store.steampowered.com/app/1983710/Dungeon_Village_2/) connects food and facilities with visitors. In Brackenford a guest can remember a meal at supper and come back as a patron. [Pocket Stables](https://store.steampowered.com/app/1918530/Pocket_Stables/) was an additional reference for training and returning a champion to the next generation. The case to test here is whether a player remembers which knight brought the horse along and why the two suit each other.

## Does a lesson decide the joust?

In [the comparison](../../tests/knights/studBots.ts) all eight riders have 50 for each stat, matching kit and steady horses. They ride out the whole Quarter-Day, including the tent. Use seeds 1–12,000 for each condition. Only one rider's horse gets the stated call. The stronger test uses the 34% ceiling even where a real pair would struggle to reach it.

| Training | Wins with a 20% effect | Wins at the ceiling | Changed finishing places at the ceiling |
|---|---:|---:|---:|
| No training | 1,522 (12.68%) | 1,522 (12.68%) | — |
| Pace | 1,554 (12.95%) | 1,582 (13.18%) | 155 better, 7 worse |
| Balance | 1,567 (13.06%) | 1,587 (13.23%) | 162 better, 4 worse |
| Nerve | 1,564 (13.03%) | 1,589 (13.24%) | 183 better, 3 worse |

### Should I keep calling the star?

[The coaching test](../../tests/knights/coachBots.ts) rode those same draws through the player controls. One coach called the same move every pass. A second coach always answered whatever the rival's visible tell suggested. That tell can be a bluff. Neither coach knew the actual opposing call. Both left the tent to the squire.

| Lesson | Repeat the move without training | Repeat it at the ceiling | Answer the tell at 20% | Answer the tell at the ceiling |
|---|---:|---:|---:|---:|
| Pace · Spur on | 1,379 (11.49%) | 1,545 (12.88%) | 3,112 (25.93%) | 3,216 (26.80%) |
| Balance · Set shield | 1,652 (13.77%) | 2,019 (16.83%) | 3,001 (25.01%) | 3,031 (25.26%) |
| Nerve · Aim high | 1,188 (9.90%) | 1,346 (11.22%) | 3,032 (25.27%) | 3,085 (25.71%) |

Answering the tell **without any schooling** won 2,941 cups (24.51%). Even the strongest repeated move fell 922 cups short of that. With maximum Pace, the responding coach only used Spur on 16,118 times in 45,724 calls. That was enough to gain 275 cups over an untrained mount using the same strategy.

**Recommendation for the first playtest** — keep the present strength. The order of the lessons changes with the coach. Balance was best for repeating a move and Pace rewarded reading the rival. Test whether the star tells a player when to lean on a horse's strength. These are deliberately simple simulated coaches. A human can recognise patterns, doubt a bluff, manage a tired mount and make different repairs.

## Can an ordinary house breed winners?

[The career test](../../tests/knights/acreBots.ts) runs eight policies against the same 64 starting seeds, eight twelve-week seasons apiece. Each policy uses the ordinary house bot for wages, training, recruiting, quests, competition entries and equipment. These runs have no extra review purse or long contracts. Individual decisions can change who is later eligible to ride, the cost of their contracts and the play that follows.

The following numbers count households out of 64 that reached each point at least once. Generation 1 is the founders. Bess's free foal is still possible in households without a booking. A *chosen winner* is a horse bred from two named parents here that earned a cup. A *shared line* means one knight rode the first cup for successive generations. A food shortfall and pay owed each count once per house, regardless of duration.

| Policy | Booked | In year 1 | Generation 3 | Chosen winner | Shared line | Food ran out | Owed wages |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ordinary house | 0 | 0 | 0 | — | — | 23 | 6 |
| Preserve for winter | 0 | 0 | 0 | — | — | 20 | 5 |
| Oats and schooling | 63 | 6 | 51 | 59 | 14 | 23 | 5 |
| Book earlier | 64 | 56 | 52 | 57 | 9 | 19 | 8 |
| Wait for a rival | 61 | 0 | 38 | 52 | 10 | 20 | 7 |
| Hay and sheep | 63 | 6 | 47 | 58 | 12 | 24 | 6 |
| Accept the bid | 63 | 6 | 43 | 50 | 8 | 21 | 6 |
| Plant an orchard | 63 | 6 | 52 | 59 | 7 | 22 | 5 |

* **The first winter is the big choice.** Keep four weeks of wages after a purchase and the median first booking is turn 24 among those that book. Keep two for the first pairing only and it moves to turn 10. Under the latter policy eight houses owed wages at some point, compared with five. The game itself checks for unpaid wages and protects 60 crowns for entries. Those extra wage cushions belong to the simulated players. I would leave the fee alone for the first playtest and show the cost alongside upcoming pay.
* **A family story is attainable.** With oats and schooling, 57 houses won cups on successive generations. Fourteen kept the same rider for the first wins. Forty-eight had a replay showing at least one strike changed by a lesson. The book only keeps a small number of recent outings per horse, so counts of remembered calls are incomplete career totals.
* **Rivals can matter twice.** Waiting for spring resulted in 52 households using an invited rival's horse as a parent. On the selling policy, 49 houses sold a horse. In 46 a sold horse competed directly against one of its former house's knights. In 25 a sold horse won its first such meeting.
* **The orchard pays late.** Sixty houses planted trees and 51 booked at least one stall. They fielded a rider at 91 of 107 bookings and got the family payment 22 times. Gross receipts were 1,896 crowns, 17.72 per booking. That excludes the year spent planting, stock, winter provisions and entry costs. Four winter meals are worth 16 crowns at the week 9 price or 24 at the late price if the village needs all four.

These are examples of what a run can produce. They cannot tell us whether a human will enjoy waiting for a foal, optimise differently or form the same attachment to the horse after a defeat. Test the year-one decision with a new house before settling prices.

### Why these numbers were rerun

An initial repeat of 24 careers found six different outcomes in a smaller group. A gear comparison was reusing the estimate for horses of the same type and grade even with different fatigue or rider familiarity. The [comparison](../../src/knights/armoury/answers.ts) now separates those cases for both entrants. The [regression test](../../tests/knights/rivalGear.test.ts) failed first, then passed. The figures above use only the corrected runs.

The final sample joins four disjoint groups of 16 seeds. All 24 summaries for seeds 26–28 matched a separate batch, down to the saved character counts. Reversing that batch and saving, checking and reopening the house every week produced the same 24 summaries after 2,304 reloads.

## Build and verify

Use Node 22 with the project's dependencies installed. The portable game is a separate [entry point](../../src/labs/knights/stud-review/morning.ts). Its [builder](../../scripts/stud-review/build.mjs) plays the opening of One place left at build time, then embeds the resulting Monday, game code, fonts and art. The production game has no menu of staged saves. The accompanying morning guide, notes and film are review materials. The game file works on its own.

```sh
node scripts/stud-review/build.mjs
node scripts/stud-review/check.mjs webkit e2e-output/stud-book/Knights-of-Brackenford.html 844 390
node scripts/stud-review/check.mjs chromium e2e-output/stud-book/Knights-of-Brackenford.html 667 375
npx tsc --noEmit -p tsconfig.tools.json
npx vitest run tests/knights
npx vitest run
npm run build
```

To repeat the balance runs, use the following commands. The third command runs 512 long careers. `ACRE_START` selects the first seed for a smaller group.

```sh
STUD_SURVEY=12000 npx vite-node tests/knights/studBots.ts
COACH_SURVEY=12000 npx vite-node tests/knights/coachBots.ts
ACRE_SURVEY=64 ACRE_YEARS=8 npx vite-node tests/knights/acreBots.ts
ACRE_START=26 ACRE_SURVEY=3 ACRE_YEARS=8 npx vite-node tests/knights/acreBots.ts
```

The review saves use `brackenford-stud-review-v1-<story>-` in the browser. Keep the same browser and file location to resume. With storage disabled, the menu says **Session only**. Leave that tab open and use **Stories** to switch. A local link ending in `#tour?dam=visitor-willow&sire=thing-1&rider=aldous&track=nerve` suggests Willow, Bramble, Aldous and Nerve on a fresh booking screen. It cannot spend money or replace a booking. An existing house resumes where it was.

### Local checks on the review build

* Game and tool type checks, build and 11,087 tests in 817 files passed. The 2,324 Knights tests in 133 files are part of that total. Vite warned about mixed static and dynamic imports and bundles over 500 kB.
* The [offline check](../../scripts/stud-review/check.mjs) opened all 17 stories in WebKit at 568×320 and 844×390 and Chromium at 667×375 and 1280×720. It also checked the two versions of Pickle's ride, persistence, separation from an ordinary save, disabled storage and absence of network requests. Longer local browser runs followed 38 routes through the decisions, including changes of course, oatcakes, each trade, results, rival sales and family histories.
* The ordinary production build passed the WebKit house layout check at 844×390 and 568×320 with larger text on the smaller screen. In separate browser profiles, both engines opened a fresh house and used three prepared saves to book a foal, mow hay and sell a champion. Each action survived a reload.
* A separate migration check opened 233 states created with `59618dc96`, the starting commit. It compared the next week for 200 saved Mondays across eight seeds, settled 32 in-progress Quarter-Day contests and took Bess's existing foal Doorstop through graduation once. The fixtures had extra cash and long contracts. Keep original saves when switching versions. Compatibility going back to an older game is untested.

These checks ran locally in browser engines. A physical phone playtest, independent review, hosted CI and any release are outstanding. Review the prices, disclosure of a foal's abilities before birth, one-season growth and the size of the coaching benefit before adopting these as rules.
