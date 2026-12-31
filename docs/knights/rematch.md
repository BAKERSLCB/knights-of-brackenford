# Pip’s rematch

[Open Pip’s book](https://bakerslcb.github.io/knights-of-brackenford/#storylab?story=pip) · [Torra’s season](story-playtest.md) · [Your houses](https://bakerslcb.github.io/knights-of-brackenford/) · [Draft #396](https://github.com/BAKERSLCB/knights-of-brackenford/issues/396)

## Two rides

Hold the phone sideways. Open **Automatic**. Ride against Rohese and **Aim high** every pass.
At **To the tent** go straight to **Ride out**. Watch what happens on the second pass against Jocelot.

Reload to return to the book. Open **Defense** and make the same calls. Who stayed in the saddle?
Carry on, go **Home**, then tap **Next week**. Find Briarwood and the house on the same points.

Practice starts fresh each time. You can also leave through **Settings → Back to chapters**.
Your own saves stay on the title screen. **My houses** takes you there.

## Eight starting points

| Open | Try this |
| --- | --- |
| The fall | Aim high. Rohese puts Pip on the grass in week four. |
| Train Pip | Open **Training**, pick **Defense**, then **Set & watch**. Follow Pip in the village. Finish the week. |
| Automatic | The tiltyard shared the lesson between Defense and Speed. Watch the second pass against Jocelot. |
| Defense | Both points went to Defense. Same draw, kit and purse. |
| The Crier | Read the paper after the Defense ride. Why does Lady Catchpole blame the clerk? |
| Barrow Hill | Next spring, take the suggested party through the left door. Send Pip first, **Hold**, then go home. Check **Season → Rivals → Golden shovel**. |
| Meet Gerald | A guest chapter at Honeyhill. Pick Torra, **Go at it** and **Net**. Who rang the bell? |
| He remembers | A year later, look at the odds for the net. Take Cael, **Go at it** and **Raw meat**. Win the Pen and make Gerald a bed. |

The first six chapters follow [Briarwood, seed 141](../../src/labs/knights/story/pip.ts), with ordinary contracts.
The last two follow [Gerald](beasts.md#gerald-the-unbeaten) at Lady Blunt’s stage.
That [guest house](../../src/labs/knights/story/gerald.ts) uses seed 11 and keeps the four founders under contract for both visits.

## What happened in the test rides

**Both** beat Rohese 8–4. Both led Jocelot 3–2 after one pass. The extra point mattered on the next pass.

| Week six | Automatic | Defense |
| --- | --- | --- |
| Defense and Speed | 26 and 51 | 27 and 50 |
| Second pass | Down, 4–7 | Still up, 4–5 |
| Finish | Lost the semi-final | 7–7, then 10–9. The horse pulled up lame. A walkover in the final. |
| Prize on top of 70 crowns | 130 | 220 |
| Next morning | 175 crowns, seventh with five points | 265 crowns, fifth with eight points |
| The Crier | Pip dismounts early | Peace breaks out |

After Defense, Catchpole also had eight but stood sixth. Skip the remaining stages and supper.
Briarwood finishes eighth on those eight points. In week five next spring Pip still has two wins from four bouts,
one unhorsing and a settled score with Rohese. The party comes home from floor one with 11 crowns, taking the purse from 132 to 143.

## One house on two phones

The [browser walk](../../scripts/e2e-webkit/house/rematch.mjs) starts with a saved copy of **The fall**.
It plays the week-five lesson, picks **Send one jouster** and sends Pip to the stage in week six.
To repeat the move with a saved house, leave the lists after a pass. Tap **Back to the village → Settings → Save and close**.

1. Under **House files**, export the house. Keep the first copy. Send the file to the other phone.
2. Pick **Import** under an empty slot. Check the name, week, knights and purse. Confirm the slot and **Carry on**.
3. Open the contest. The test picks up against Jocelot at 3–2 with 70 crowns. Finish it, collect the prize, go home and reload. The purse should still be 290.
4. End the week. After a night away, the [steward](homecoming.md#coming-back-to-a-house) remembers Pip came second and offers Lady Marrowfat’s week-eight plan. Dismiss it and reload straight away. The note stays gone.

[File safety and old houses](save.md#carry-a-house-to-another-phone) · [Repeat the phone checks](story-playtest.md#repeat-the-checks) · [Rules checks](../../tests/knights/rematch.test.ts)
