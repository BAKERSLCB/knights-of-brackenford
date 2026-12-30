# The evening before a stage

**Decided** by Leon, 28 and 29 December 2026: you see the other houses at a stage, and do something with the evening. How it works and every
name, number and joke below is a **draft**. What is still to come is in [the spec](tour-steps/camp.md).

- Rules: `src/knights/camp/`. Numbers in `tuning.ts`, words and what each thing does in `content.ts`. Pure: it never changes a house.
- In the house game: `src/knights/game/camp.ts`. What was done is `evening` on `Trip` in `src/knights/stages/stages.ts`.
- Screen: `src/knights/ui/screens/camp.ts`. Pictures: `src/art/knights/camp/`, one moving scene for each thing there is to do.
- Tests: `tests/knights/camp.test.ts`. `campBots.ts` beside it is how a sensible house spends its evenings.

## Who gets one

Anybody who came with the wagon and got there in time, from week 6 of the first season. One evening for each stage, and always at your own.
Nobody who was late, sent one jouster or stayed at home. It is gone once the first event starts, and then it was an early night.

**It is saved before you see how it went,** so loading again gives the same evening.

## What there is to do

| One thing | What it does | What may come of it |
|---|---|---|
| Dine with the host | They like you more (+1), and you hear one thing about tomorrow | 25%: whoever you took is 8 more tired |
| Lay your own table | Needs supper on the wagon. One house likes you a lot more (+2) | The same, for one of theirs as well |
| Watch a rival practise | You pick a house and whom it is sending to one of the events. A jouster: everything they will wear, how their house rides, and tells that are true 33 times in 100 more often against yours, up to 92 in 100 and never certain. A side: how it will line up for the melee or the castle | 10%: they saw you, and one thing you are shown is wrong |
| The deal tent | Sell a knight, buy one, or tempt one away: [who, for how much, and who minds](deals.md) | Everybody who minds is named first |
| Something underhand | A loose girth, a rumour or a bad bow: [below](#something-underhand) | Being caught, which nobody forgets |
| Sit with your own | Two who aren't speaking make it up 60% of the time. Or somebody under twenty has 4 more Piety until the stage is over | 10%: the quarrel starts its weeks again |
| See to the horses | Every horse there rests by 15, and none of yours goes lame between two jousts | |
| An early night | Nothing | |

- **The page says all of it first,** both ways. `doesText()` writes that from the same numbers the rules use, so a new row can't forget to.
- **What you hear is true.** It is the host's secret event if there is one, or one thing the best jouster of another house will really bring. Getting
  ready then shows that piece as certain, and the squire dresses your rider for it.
- **If they saw you, nobody says so until the event is over.** The odds use what you were shown, so they are wrong too. Then this week's page tells you which thing was for
  your benefit. What was seen is `hint` on the evening, and ends with the stage: `putRightKit()`, `ordersSeen()` and `hadText()` in `src/knights/game/camp.ts` read it.
- **Nobody can be watched for a secret event,** or for one where there is nothing to see. A new event with sides or carts joins in through `toWatch()` and `ordersSeen()`.
- **Lady Marrowfat lays you a place.** Do anything else at her stage and she likes you less (−2).
- **At your own stage** dining is "Who sits beside you?", and you choose the house.
- **At the Grand Tourney** there is no host, so nobody to dine with.

## What the others brought

Every camp shows what is on its wagon. A rival house packs for the events it means to enter, then by its lord or lady's taste, into the same eight spaces as you.
**It is held to that:** a house with no bows isn't in the archery, and somebody local fills in and takes no points from anybody. Lady Catchpole and Lady Blunt
sometimes leave the bows (35%), and Lord Lull (20%) and Lord Oddwick (25%) the armour. The host has everything, and so has everybody at the Grand Tourney.
When there is a secret event everybody brings bows, so what is on the wagons gives nothing away.

## Something underhand

Pick what, to whom, and which of yours does it. Rules: `src/knights/camp/underhand.ts`. What it does to the game: `src/knights/game/underhand.ts`.

| What | If it works | Works | Caught |
|---|---|---|---|
| Loosen a girth | Whoever they send to the joust starts their first joust with a crack in the shield already | 55% | 25% |
| Start a rumour | Their best two don't speak for 4 weeks, and are 8 worse in a melee, the castle or as a pair | 65% | 15% |
| Swap the bows | Their best archer shoots 10 worse at this stage | 60% | 20% |

- **Who you send moves the first number** by up to 15 either way: Speed over 50 helps, and Piety over 50 doesn't.
- **Caught, it never works.** That house thinks 3 less of you and the other six 1 less. You lose 10 renown, it is a scar in [the long memory](memory.md), and the Crier prints it.
  For the rest of the season you are twice as likely to be caught again. That is read from the memory (`watchedNow()`), so anything else that gets a house caught only has to write a `caught` fact.
- **Whoever you send remembers being asked:** 4 less loyal, or 3 more for a Daredevil or a Poor Loser.
- **They do it too.** Lord Grubb and Lady Strake each have a 15% chance, on a night when you are above them in the table, of a girth or a bow. Never twice in one season. You find out in the morning, on the
  stage page, before you enter anybody. It says who only if they were caught. Seeing to the horses always catches a loose girth.
- **Nobody is ever hurt by it,** and what works is known to nobody but whoever did it.

## Adding something to do

1. A row in `CHOICES` in `content.ts`: what it asks you to pick, what it always does, and what may come of it.
2. If it does something new, add it to `Does` in `types.ts`, say it in `whatOf()`, and do it in `spendEvening()`.
3. Why it can't be done tonight goes in `whyNotEvening()`.
4. Teach `ideas()` in `campBots.ts` what it is worth, and draw a scene if it needs one.
