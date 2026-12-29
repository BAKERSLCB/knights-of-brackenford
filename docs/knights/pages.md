# Pages, their teachers and a coach

From season two, children from the village come and ask to be knights. They are too young to ride, so for a season or two they
learn from somebody who can. And one knight who has stopped riding can stay, and shout at everybody.

Every number, name and line here is a **draft** that Leon has not agreed yet. The plan is in
[release 1](release-1/your-knights.md#age-coaches-and-pages).

- Rules: `src/knights/pages/`. Numbers: `tuning.ts` there. Words: `words.ts`.
- In the house game: `src/knights/game/pages.ts`. What they say at court: `src/knights/game/matters/pages.ts`.
- Screen: **Pages and coach**, in the Knights menu (`src/knights/ui/screens/pages.ts`). It opens in week 16, which is week 4 of season two.
- Tests: `tests/knights/pages.test.ts`.

**Why:** hiring was the only way to get anybody new, so nobody in the house was really yours. A page takes time instead of
money, and turns out partly like whoever you gave them to.

## Pages

- **One or two ask each season,** at the [morning court](court.md). They ask once. Say no, or say nothing, and they go home for good.
- **A child off your own land comes before a stranger,** under their own name. [Children who grow up](land.md#children-who-grow-up) has the rest.
- **They are 14 or 15,** rated about 18 to 30, and could go further than a beginner off the hiring board.
- **You have two beds for them.** They don't take a knight's bed, and they aren't paid, but they do eat in winter. With both beds full, nobody comes.
- **The pages' loft,** a [room in the keep](keep.md), makes it four beds, and then a child comes three times a season.
- **On the first day of the season after they turn sixteen they can ride,** if there is a knight's bed. If there isn't, they wait and go on learning.
- **They sign for three seasons, and start at loyalty 70.** Somebody you hire starts at 50.

## Teachers

- **One knight teaches one page.** You pick who when the child asks, and can change your mind on the screen.
- **A page with a teacher learns more:** 16 experience a week, not 10, and a point in whatever the teacher is best at. Never past
  how good the teacher is. A teacher who is away or hurt teaches nothing that week, and nobody teaches a house that owes wages.
- **It costs the teacher nothing.** What you are choosing is what the page will be good at, and whose habits they get.
- **Whoever taught them longest rubs off on them.** There is a 40% chance of one of that knight's traits, good or bad. If the page had
  one about the same thing, the new one takes over.
- **They look up to that knight** ([captain and heroes](captain.md)), so they feel a third of whatever moves them.
- **You can see who taught whom** on the knight's own page, on their teacher's, and under *Raised here* on this one.
- **"I'll find you a pupil"** is a [promise](promises.md) you can keep now, by giving them a page. Knights can [want a pupil](loyalty.md) too. They
  get their wish when somebody they taught is rated 50 or better.

## The coach

- **One knight, once they have stopped riding.** They have to be [in their last season](house.md), at least Content, and not having a cottage.
  They may ask you at court, or you can ask them on the screen.
- **Half of what they were paid, and no bed.** They start the week after they stop.
- **Two points a week for one knight,** in what the coach was best at, and never past how good the coach was. Pick who, or leave it
  to whoever has most to learn. Only knights under 28 who are at home learn anything.
- **They can teach a page as well.**
- **If the week's money runs out before they are paid,** there is no coaching the next week.
- A new one takes over from the old one, who goes home.

## For other systems

- `pageMouths(game)` counts the pages and the coach for the winter store.
- `raisedHere(game, id)` says who taught a knight who was a page here, and `pupilsOf(game, id)` whom a knight has taught.
- `takeInPage`, `giveTo` and `stayAsCoach` are the only ways in. `giveTo` keeps a promise about a pupil by itself.
- Everything is saved in `pages`. A save from before has none of it, and starts empty.
