# A bigger wagon

Draft for [#412](https://github.com/BAKERSLCB/knights-of-brackenford/issues/412). Does a bigger wagon give the player
an interesting purchase if it also takes away one of their decisions?

## Try it

Open [the wheelwright](http://localhost:5173/#wagonlab) on a local testing build. Tap a number across the top.
The household wagon starts with eight spaces and Lady Marrowfat’s programme. The borrowed cart is a sample.
You always keep the wagon you already own.

1. Tap **Try 10 spaces**. There is room for supper. Check the price and the purse after the sale. **Decline** keeps
   the current wagon. **Buy** trades it in and credits its full price towards the next one.
2. Put **90 crowns** aside for a racing cart. Starting with 293, you can afford a tournament wagon and the racer.
   The noble carriage leaves you seven short for both. Let the racer go and you can afford any of the samples.
3. **Reset** and choose **Chariots**. The load goes with you. It is missing a chariot and armour. **Repack**
   fits both at the cost of the smith, the spare horse, goods and bows. Try ten spaces and the smith can come too.
   The wheelwright lends you any equipment you want for the comparison.
4. Tap the picture to try your own combination. **Done** keeps the edit. Swap the smith for armour and try **10**.
   It can add the smith while keeping your armour. A larger sample uses the nearest smaller edit until you
   change its own load or press **Repack**. Pick **16** and try the fully loaded train
   against each day. Is there still a reason to unpack anything?
5. **Play week 6** opens [the actual departure](http://localhost:5173/#wagonlab?week=6) in a fresh practice house.
   Try unpacking the bows, choosing a party, sending a lone rider or staying home. Reload after a tap to return to
   the samples. Practice begins with the usual eight spaces and its own purse each time.

The comparison lives in memory. It never opens a house slot. A separate copy of the week-six house uses the
same in-memory book as the story lab. The lab addresses only open in testing builds.

## How much choice survives?

These are sample prices in crowns, all measured from the free household wagon. For each capacity we counted all
512 subsets of the nine real items. The last two columns require every announced event’s kit first, then count
how many different combinations of supplies fit **without room to add another supply**.

| Sample | Price | Spaces | All legal loads | Week 6 | Chariot day |
|---|---:|---:|---:|---:|---:|
| Borrowed cart | Loan | 4 | 71 | 3 | 0 |
| Household wagon | 0 | 8 | 327 | 5 | 3 |
| Tournament wagon | 110 | 10 | 441 | 1 | 7 |
| Noble carriage | 210 | 12 | 497 | 1 | 5 |
| Royal entourage | 280 | 16 | 512 | 1 | 1 |

The healer, smith, spare horse, goods and supper take seven spaces together. Lady Marrowfat’s two events need
three spaces for the jousting kit and bows. At ten, all the supplies fit. On chariot day the racing cart, armour
and jousting kit take seven spaces before any supplies go in. At eight you can bring one of the three small items.
At ten there is room for a smith and a healer, supper and a spare horse, or all three small items.
At twelve you still have to leave something useful behind. At sixteen **the whole inventory takes fifteen**, even
with kit for events that are not on today.

**Recommendation for playtesting** — Keep the starting eight. Try ten as the first upgrade and cap extra carrying
space at twelve. The royal train could be a ceremonial reward at that capacity. Giving it sixteen spaces would
end the packing decision altogether. The counts show which options exist. Their appeal needs a playtest.
Watch whether players still open **Edit load** after upgrading and what they would give up for a racer.

The two programmes come from the same generated career, seed 19. The weights, equipment and ordinary load
come from the game. [The enumeration](../../tests/knights/wagonLab.test.ts) checks the table and the separate
practice book. Run `npx vitest run tests/knights/wagonLab.test.ts` to repeat it.
