# Village work orders

**Playable draft for Leon, 27 December 2026.** A single order can help a knight at home, a party on the road or an entrant on the day. The player chooses the trade first and how to finish the piece when it arrives. See the [farm](farm-year.md), [stud](stud-book.md) and [trial](stud-review.md).

## How the bench works

1. Open **Work orders** once the Armoury is available. Commission one piece per three-week quarter. The maker needs their building open. A helping family supplies a named maker. Otherwise the village hands can do the job.
2. Read the actual fee and date. Put the maker next to the building it supplies for a one-week turnaround. Otherwise it takes two. The quoted route holds if you rebuild later. The input materials describe the work and are included in the fee.
3. Use the delivery on either of the next two available workdays, starting on the quoted Monday. Arranging a finish in the tent reserves the batch. Put it back before riding on if you change your mind.
4. Sell a spare delivery for half the paid price, rounded down. If ignored for the whole collection window the maker does that for you. An outstanding delivery blocks another order. The [mill](farm-year.md) takes the same quarter's place. A carried-over order and a new season cannot duplicate an item.

## Three trades, nine finishes

| Collection | At home | On the road | On the day |
|---|---|---|---|
| **Fitted tack** · 10 crowns · stables to tiltyard · Harrows | Schooling reins. Spend a week with one rider and horse. One step together at completion, once per pair. | Pack saddle. On a search that pays gear and cash, give up all the coins for a lasting harness pattern if the party comes home successful. | Quick-release girth. Choose a saddle swap in a jousting tent. Save the first spur spend it can cover in the next bout. |
| **Tempered iron** · 12 · smithy to armoury · Pikes | Training weights. The first two points of actual lesson credit go into Strength. Requires an open pell yard. | Ram shoes. Answer the siege letter for up to 10 percentage points more chance and 70% of the coin reward if successful. | Shield splint. Hold one crack together for the next bout while doing another job. Restore the underlying wear afterwards. The smith still gets the real bill. |
| **Straight shafts** · 8 · fletcher to archery butts · Dunnocks | Practice sheaf. Give a better archer the week to teach at an open range. Direct one point of earned credit into Archery. | Whistling arrows. Use a free lookout outside the party for a short Archery search with no letter. Up to 4 percentage points more chance. | Heavy arrow. In a wind at the Popinjay shoot, cut the wind by one for one middle or far shot. Choose before the roll and lose the arrow on a miss. |

A paid order protects the ordinary entry reserve and requires wages up to date. Iron and ash training redirect real lessons within stat ceilings. If a knight spends no time learning, the equipment does not manufacture experience. A teacher or lookout cannot serve in a second party. Expedition odds still cap at 95%. A successful return with the pack saddle reduces every later tack price by 4, including repeat orders. A failed or recalled expedition earns no pattern. The reward screen and the bill settle what the preview quoted.

## Play the fork

* **The saddler.** Put in the tack order, then go to Delivery. Aldous can build trust with Bramble. Alternatively take Torra on the gear search and decide whether faster, cheaper future saddlery is worth giving up today's coin. To try the girth, enter Torra on Pudding at Quarter-Day with a spare high saddle. Try Aim high, Spur on, Spur on for the opener. A win gets you to the tent. Choose the girth with the saddle change.
* **Under siege.** Put in the iron order and read the letter when the party writes. The ram changes the chance and the purse together. Play it again with the weights. Check where a knight's earned points actually went this week. For the splint, enter Torra with the default kit at Quarter-Day. Call Aim high, Set shield and Set shield. In the semi-final tent, choose Calm the knight, then Fit shield splint. See how many cracks come home.
* **One heavy arrow.** Order shafts. On delivery, compare a lesson, a lookout for the search and taking a single heavy shot. A still day or an easy near shot gives you a reason to keep the arrow.

The aim is to make village layout matter once the calendar is known. Place the stables next to the tiltyard to make a particular draw, or deliberately allow two weeks when a later letter is the reason for the order. Additional storage, bulk production and a material exchange are further proposals. First measure whether an order really changes what a player does on Monday.

## Implementation

Trade descriptions and prices live in [workshop](../../src/knights/workshop). The [workbench](../../src/knights/game/workshop.ts) quotes, takes payment and settles. [Expedition supplies](../../src/knights/game/supplies.ts) starts from the ordinary legal party and payout. The [tent](../../src/knights/tourney/tent.ts) and competition screen apply the chosen finish. Tests cover consumption, taking a finish back, reloads, caps and the bill.
