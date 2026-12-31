# Going straight on

**Decided** by Leon, 28 December 2026: the week between two stages is free for quests and training, and you may spend it camped by the next host.
How it works and every name, number and joke below is a **draft**.

- Numbers: `STAGES.tents` in `src/knights/stages/tuning.ts`. Words: `src/knights/stages/onward.ts`.
- In the house game: `src/knights/game/onward.ts`. It is all on `Trip` in `src/knights/stages/stages.ts`: `on` is who is going, `camped` is that they did, `week` is what each of them is doing, and `scouted` is what came of the watching.
- Pages: `src/knights/ui/onward.ts`, shown by the stage page.
- The fourteen quests: `src/knights/quests/hosts.ts`, with their numbers beside the others in `quests/tuning.ts`.
- Tests: `tests/knights/onward.test.ts`. `onwardBots.ts` beside it is how a sensible house chooses.

## Home, or straight on?

The stage page asks once everything there is over, from week 12 of the first season, if you came with the wagon and there is a stage in two
weeks that isn't yours. The Grand Tourney counts. You choose who goes on, and can change your mind until the week ends.

| | Going home | Straight on |
|---|---|---|
| The week's rest | 25 off how tired they are (20 for anybody over 35), plus 5 if a [ladle](delve.md#the-hand) is at home | 20 off (15 for anybody over 35), no soup |
| Practice | As usual | As much as at home, unless they are on a quest or watching somebody |
| The road to the next stage | 0, 4 or 8 more tired | None |
| What is on the road | Met in the stage's week | Met at the start of the week before. Being late costs everybody 5 more tiredness, and not an event |
| The wagon | Packed again | What is left on it. Supper has been eaten. The stall fills up again from whatever the locals can't sell each other |
| Money | Everybody at home earns about 14 crowns in the village | Supper is 2 crowns a head. The locals pay 14 crowns to everybody with nothing better to do |
| Hurt knights | Mend as usual | The same with a healer on the wagon. Without one, a week longer |
| The land | Something may need minding in the stage's week | In both weeks, by whoever is at home |
| Court | As usual | Whoever comes is told you are away, and finds you on their last day. Nobody silly comes |
| Hiring and the rooms | As usual | Wait until you are back, and so does whoever came looking for work |

- The rest figures change as you choose who goes on. A cook brings their own ladle if they go home. The other knights get soup only if a cook will be at home with them.
- **You can do it again,** stage after stage. A house with nobody in it for four weeks running notices, and every family on your land thinks less of you.
- **Left standing on the road** when the week ends, they come home, and can set off again as usual.
- **"Next week" warns you** about anybody still on the road, and anybody at court on their last day.

## The week in tents

One page. Tap something to do, then whoever does it. Nothing happens until the week ends, so all of it can be changed.

- **Rest**, and odd jobs for the locals, which is what everybody does unless they are told otherwise.
- **Train hard**, as at home. The odd jobs still get done.
- **A quest nearby.** Two in each lord or lady's country, and nobody at home ever hears of them. There are none once that house has [changed hands](houses.md#who-runs-it). They take a week for one to three knights, and pay 50 crowns and 7 renown. The
  host thinks 1 better or worse of you for how it went. Whoever fails is hurt, and is back in camp for the stage, but can't ride.
- **Watch the locals.** One knight, all week, with no rest and no odd jobs. You learn who the host is sending to one event and everything about them, as when [watching a rival](camp.md), and still have your evening.
  One time in ten they are seen, and one thing they were shown is wrong.

Then the stage begins with everybody there already: no road, and an evening in camp as usual. Until the first event starts you can **send home for more**: whoever comes is tired by the road, and isn't minding the land.
