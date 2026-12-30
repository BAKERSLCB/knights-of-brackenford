# The three extras

**Decided** by Leon, 28 December 2026: these three go in. **Draft:** how each one works. None of them waits for the four steps, and none changes the house's points.

## Best jouster of the season

One gold plume for one knight, kept beside the house table. It takes the place of the riders' race to the Grand Tourney, which decides nothing now that every house sends one champion.

- **What counts:** jousts won in the tour's knockouts, one point for each, two at the Grand Tourney, and one more for putting them on the grass. Ties go to whoever fell less.
- **Everybody is in it,** all eight houses' champions, whether or not you were there. You see the first five and your own best, on the stage page and the calendar.
- **The prize:** after the Grand Tourney the best jouster has a gold plume on their helmet all next season, wherever they are drawn. If they are yours: 20 renown, a fact in the long memory that counts for loyalty, and a postcard. If they're somebody else's, the hiring and deal pages show it, and their price goes up a fifth.
- **It pulls against the house.** Sending the same champion every time wins the plume and wears them out.

## Morning cup

Each stage opens with a small cup for knights under twenty. No points: it's where you spot the next star.

- **Four riders,** two rounds, before the first event. You may enter one knight under twenty who came with you. Rival houses send their youngest, and locals fill the gaps.
- **It costs a third of a joust** in tired legs, and is one of the two events a knight may do that day.
- **The prize:** the experience of a full joust, 3 renown, and a mention in the Crier. If somebody wins two in a season, their loyalty goes up and their price does too.
- **You see the others.** Any of them you beat or lost to is on their house's page from then on with how good they might become, which is worth knowing when somebody is for sale.
- **It's quick:** you can ride it, or have it told in two lines. It is not on in the first season, and not at the Grand Tourney.

## Grudges that travel

Beat somebody badly at one stage, and they come looking for you at the next.

- **What counts as badly:** put on the grass in the first pass, or beaten by five points or more, or knocked out of a chariot once there are chariots.
- **What they do:** at the next stage they are at, that rider's house enters them in whatever your knight enters, even if somebody else would be better. The stage page says so the evening before: "Sir Odo has asked which one is yours".
- **On the day** they are up for it: their stats are 3 better against your knight and 3 worse against everybody else. If they meet, the talk before the joust says what it's about (`src/knights/rivals/talk.ts`).
- **It ends there.** Whoever wins that meeting settles it, for the renown a settled feud pays (`settling` in `src/knights/rivals/tuning.ts`). If they don't meet, it is carried to one more stage and then forgotten.
- **It works both ways.** A knight of yours who was badly beaten asks for the same, once, and minds a little if you leave them out.
- **One at a time for each house,** and at most three in a season.
- This gives feuds an ending again. Since the tour, feuds have only been able to grow.
