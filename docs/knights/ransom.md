# Ransom Day

**Draft experiment · #379.** Open [the lab](http://localhost:5173/#ransomlab) after `npm run dev`. Nothing here reads or writes a house, changes a prize or opens in a release build.

## At the table

Pick a situation and a seat. **Quick melee** leaves the calls to both captains. **Lead my four** opens the [melee](melee.md) to play out yourself. Both use the recorded verdict, the standing knights and the blows on the last beat. **The bout** opens the clerk’s account. After a return, **Try their side** gives you the other house and fresh purses for the very same fight. Changing seats before a quick melee leaves the teams and calls alone. When you lead your four, they start on the left and your calls can change the result.

For a repeatable hand-played fight, try [seed 61 as Dragon](http://localhost:5173/#ransomlab?seed=61&side=right), choose **Lead my four**, keep the starting places, sound the horn and give no shouts. Torra stays for supper.

There is one spare chair. A captain aged 18 or over can occupy it only if all four winners are standing, all four losers are down and the losing captain fell on the final beat. Taking the banner and winning on points never count. Nobody dies or takes a lasting injury.

The guest still belongs to their own house. Their deputy leads while they cannot enter or be sold. The keeper pays 6 crowns per week. Release comes before entries open three weeks later, before the Grand or at the turn of the season, whichever comes first. A booked transfer or retirement is honoured after the return, even if they went home early. A house without supper money must release them straight away. Both spare horses have names. Nobody loses their own mount.

### Try it

Pick the named situation and **Quick melee** each time. **Start over** takes you back to the seed and situation. The address carries the setup only. For the first row, open [seed 8](http://localhost:5173/#ransomlab?seed=8). Lastlight Teal win, Aldous stays, Hesper leads Dragon Knight. Switch houses to bring Aldous home yourself.

| Situation | Seat and choice | What to look for |
|---|---|---|
| Full purses | Teal, Ask 36 | Aldous goes home at once. The purses read 156 and 84. |
| Full purses | Teal, Demand 180 | Refused. Wait and ask 36 next week for a net gain of 30, or send them home free now. |
| Short of crowns | Teal, Ask 36, Agree to 18 | Dragon keep 18 for food. |
| Full purses | Teal, Trade horse | Damson changes hands once. Try [seed 47](http://localhost:5173/#ransomlab?seed=47&side=right) for Torra going home and Hazel moving the other way. |
| Full purses | Teal, Send home free, Next week | Dragon’s letter promises a supper. |
| Full purses | Dragon, Pay 36 or Trade horse | The same price or the same spare as at the other end of the table. |
| Full purses | Dragon, Offer 18 | A counter of 24. Wait two weeks and offer 18 on the last evening to settle for 18. |
| Full purses | Dragon, Beg a favour | Refused while they can afford to pay. |
| [Penniless losers](http://localhost:5173/#ransomlab?seed=8&side=right&case=broke) | Dragon, Beg a favour, Next week | The captain is home free. Read the thank-you letter. Teal asking for money or a horse here gets a refusal. |
| Full purses | Either, wait three times | Week 11, two unavailable weeks, one lost start, 18 spent at supper. No ransom. |
| Home for next stage | Either, wait twice | The stricter trial gets them back for week 10. |
| Before the Grand | Either, wait twice | Back for the Grand in week 18. |
| At the Grand | Either, wait once | Home in week one of the new season. |
| A transfer due | Either, wait once | Released before the move to Emerald Order. Pay first and turn the week for the same move. |
| Last day of service | Either, wait once | Home in time for retirement, deputy still in charge. |
| No supper to spare | Either | Released immediately. |
| Young captains | Either | The same sweep earns no claim. |
| Full purses, [seed 1](http://localhost:5173/#ransomlab?seed=1) | Either | Everybody goes home. The clerk explains why. |

## What it costs

Run `npx vite-node tests/knights/ransomBots.ts`. The defaults are `RANSOM_FROM=10001` and `RANSOM_BOUTS=10000`. Three pairings use the same 10,000 seeds and the real captain calls. Every policy sees the same recorded fights. A weakened team loses 15 from every stat, with a floor of 5. Each trial gets fresh purses. That deliberately tests the risk of finding fresh opponents to pick on. The survey holds the squads fixed and leaves tour scheduling out.

| Pairing | Teal wins | Dragon wins | Teal captures | Dragon captures | Either captures | Teal net per bout at 36 |
|---|---:|---:|---:|---:|---:|---:|
| Matched | 4,918 | 5,082 | 311 | 150 | 4.61% | +0.5796 |
| Weaker Dragon | 8,275 | 1,725 | 1,192 | 27 | 12.19% | +4.1940 |
| Weaker Teal | 1,272 | 8,728 | 34 | 622 | 6.56% | −2.1168 |

Net counts money received less money paid and suppers. Horses are counted separately. Fees, normal prizes, the value of a missed start and future goodwill are outside the lab. Teal’s matched return includes the 150 times Teal had to pay. Even evenly matched wins hide an imbalance in which captain falls last.

Each guest has one booked start per stage. An unavailable week means missing that morning’s entries. A return at dawn costs the previous supper but leaves the captain free to enter. The table gives results per capture, followed by the keeper’s mean gain across **all** 10,000 matched bouts, including those without a guest.

| Keeper’s choice | Suppers | Weeks unavailable | Starts lost | Net crowns per capture | Net per bout |
|---|---:|---:|---:|---:|---:|
| Ask 36 now | 0 | 0 | 0 | +36 | +1.6596 |
| Release free or take a spare horse now | 0 | 0 | 0 | 0 | 0 |
| Demand 180, wait, ask 36 | 1 | 1 | 0 | +30 | +1.3830 |
| Wait twice, ask 36 | 2 | 2 | 1 | +24 | +1.1064 |
| Wait until the deadline | 3 | 2 | 1 | −18 | −0.8298 |
| Release before next stage, wait twice | 2 | 1 | 0 | −12 | −0.5532 |
| Last stage, wait until the Grand | 2 | 1 | 0 | −12 | −0.5532 |
| Grand, wait until next season | 1 | 0 | 0 | −6 | −0.2766 |

**Recommendation · Keep it in the lab.** Targeting a weaker house pays. With ordinary deadlines a keeper can cost a rival a start and still pocket 24 crowns. Nobody missed the Grand. Across the three pairings, deliberate delay cost 2,336 starts. Sending either side’s guest home before the next stage cut that to zero. It left immediate collections unchanged. Before considering a campaign version, keep that earlier return and try a favour in place of repeat cash or spare horses. The invitation in this trial is a letter only. It has no effect on [neighbours](houses.md) or [deals](deals.md).

The rules and the two seats live in `src/labs/knights/ransom/`. `tests/knights/ransom.test.ts` walks every legal bargain in both seats and both capture directions. It checks ownership, supper bills, final returns and repeated taps.
