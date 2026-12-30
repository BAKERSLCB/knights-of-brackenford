# The rest of the season: steps 3 to 6

Steps 1 and 2 of [the season](../season.md) are built and live: the tour and [the road](../road.md). These pages are the spec for the other four.
Each piece below is one GitHub issue and becomes one pull request. The issues say what is finished, so this page doesn't.

**Decided** by Leon, 28 and 29 December 2026: a season is a tour of stages held by houses, you host one, hosting well has benefits and needs
the facilities, chariots are the first new event, and these three extras go in: a best jouster, a morning cup, and grudges that travel. On
29 December he asked for all of it to be written up for building. **Everything else here is a draft:** names, numbers, jokes and how each part works.

| Step | Page | In a sentence |
|---|---|---|
| 3 | [Hosting properly](hosting.md) | Build a showground, choose the show, and live with how it went |
| 4 | [Chariots](chariots.md), then [pairs](pairs.md) | Two new events that you prepare for and then watch |
| 5 | [Evenings in camp](camp.md) | One evening at every stage, and one thing to do with it |
| 6 | [Camping by the next host](camping-on.md) | Spend the week between two stages on the road |
| After the one-on-one | [Beasts](beasts.md) | One knight against a boar, wolves or a bear |
| Any time | [The three extras](extras.md) | Best jouster, morning cup, grudges that travel |

## Build order

Start at [#272](https://github.com/ch-leon/knights-of-brackenford/issues/272).

| | Piece | Step | Waits for |
|---|---|---|---|
| 1 | [Build a showground: a field, lists and a site for each event](https://github.com/ch-leon/knights-of-brackenford/issues/273) | 3 | Nothing |
| 2 | [Give every stage its own ground: firm, fast, soft or deep mud](https://github.com/ch-leon/knights-of-brackenford/issues/274), [built](../season.md#the-ground) | 3 | Nothing |
| 3 | [Plan your show: events you have a site for, the ground, a feast and room for the crowd](https://github.com/ch-leon/knights-of-brackenford/issues/275) | 3 | #273, #274 |
| 4 | [Good shows, bad shows, and losing your stage](https://github.com/ch-leon/knights-of-brackenford/issues/276) | 3 | #275 |
| 5 | [Tilt your own stage your way, and risk a scandal](https://github.com/ch-leon/knights-of-brackenford/issues/277) | 3 | #275 |
| 6 | [Balance step 3 and play a hosted season through](https://github.com/ch-leon/knights-of-brackenford/issues/278) | 3 | #273, #274, #275, #276, #277 |
| 7 | [Chariot race: the rules, and bots that prove them](https://github.com/ch-leon/knights-of-brackenford/issues/279) | 4 | Nothing |
| 8 | [Chariot race: the track, the crashes and the sound, in a lab](https://github.com/ch-leon/knights-of-brackenford/issues/280) | 4 | #279 |
| 9 | [Chariots you own: carts, parts, poles and nets in the armoury](https://github.com/ch-leon/knights-of-brackenford/issues/281), [built](../armoury.md#carts) | 4 | #279 |
| 10 | [Chariots on tour: two heats and a final at Strake’s and Blunt’s](https://github.com/ch-leon/knights-of-brackenford/issues/282), [built](../chariots.md#on-the-tour) | 4 | #280, #281 |
| 11 | [What a chariot race leaves behind: hurts, feuds, letters and postcards](https://github.com/ch-leon/knights-of-brackenford/issues/283), [built](../chariots.md#what-it-leaves-behind) | 4 | #282 |
| 12 | [Pairs: the rules, and bots that prove them](https://github.com/ch-leon/knights-of-brackenford/issues/284) | 4 | Nothing |
| 13 | [Pairs: the fight on screen, in a lab](https://github.com/ch-leon/knights-of-brackenford/issues/285) | 4 | #284 |
| 14 | [Pairs on tour, with swords, axes, spears and maces to buy](https://github.com/ch-leon/knights-of-brackenford/issues/286) | 4 | #285, #281, #282 |
| 15 | [Balance step 4: chariots and pairs among everything else](https://github.com/ch-leon/knights-of-brackenford/issues/287) | 4 | #278, #283, #286 |
| 16 | [An evening in camp at every stage](https://github.com/ch-leon/knights-of-brackenford/issues/288) | 5 | Nothing |
| 17 | [Watch a rival practise the night before](https://github.com/ch-leon/knights-of-brackenford/issues/289) | 5 | #288 |
| 18 | [The deal tent: buy, sell and tempt knights at a stage](https://github.com/ch-leon/knights-of-brackenford/issues/290) | 5 | #288 |
| 19 | [Something underhand in camp, and what happens if you’re caught](https://github.com/ch-leon/knights-of-brackenford/issues/291) | 5 | #288, #289 |
| 20 | [Camp by the next host instead of going home](https://github.com/ch-leon/knights-of-brackenford/issues/292) | 6 | #288 |
| 21 | [Things to do by the next host: quests nearby and watching the locals](https://github.com/ch-leon/knights-of-brackenford/issues/293) | 6 | #292, #289 |
| 22 | [A gold plume for the best jouster of the season](https://github.com/ch-leon/knights-of-brackenford/issues/294) | Extra | Nothing |
| 23 | [Grudges that travel: beat somebody badly and they come looking](https://github.com/ch-leon/knights-of-brackenford/issues/295) | Extra | Nothing |
| 24 | [A morning cup for knights under twenty](https://github.com/ch-leon/knights-of-brackenford/issues/296) | Extra | Nothing |

- **Leon plays after each step** before he judges the next. Nothing stops the next one being built.
- **The extras** can go in whenever there is a gap, and the first is a good small one to start on.
- **Pieces that can be built side by side** are the ones that don't wait for each other. Look at the open pull requests first.

## What is there already

| Part | Where | Page |
|---|---|---|
| Stages, the calendar, who comes, points | `src/knights/tourney/stage.ts`. Numbers are `TOUR` and `STAGE_NUMBERS` in `tuning.ts` beside it | [season.md](../season.md) |
| What your house remembers of a season: the trip, the results, the tables | `src/knights/stages/` | the same |
| Going, sitting out and settling up, and questions about today | `src/knights/game/stages.ts` and `tour.ts` | the same |
| Distances, the party, what you meet, who minds the land | `src/knights/road/`, `src/knights/game/road.ts` | [road.md](../road.md) |
| The stage page, the wagon and the table | `src/knights/ui/screens/stage.ts`; `wagon.ts`, `tourTable.ts` and `ties.ts` in `src/knights/ui/` | |
| Your own tourney: the purse, the gate, the attraction, the crowd, its name | `src/knights/hosting/`, `src/knights/game/hosting.ts`, `src/knights/ui/screens/hosting.ts` | [hosting.md](../hosting.md) |
| Sports and how to add one | `src/knights/tourney/sports.ts`, with the screens in `ON_SCREEN` (`game/competitions.ts`) and `OPENERS` (`ui/screens/contest.ts`) | [competitions.md](../competitions.md) |
| Things the house owns, carts and weapons included | `src/knights/armoury/`. Carts and weapons have names and prices, and aren't on sale | [armoury.md](../armoury.md) |
| Rival houses: riders, purse, plans and gear | `src/knights/houses/`, `src/knights/game/houses.ts` | [houses.md](../houses.md) |
| Who did what to whom | `src/knights/memory/`, `putOnRecord()` in `src/knights/game/memory.ts` | [memory.md](../memory.md) |
| How each lord or lady feels about you | `src/knights/neighbours/`, `warm()` | [letters.md](../letters.md) |
| "Next week" warnings | `src/knights/game/undone.ts` | [house-game.md](../house-game.md) |

Built in pull requests #265 (the tour), #266 (where points came from) and #271 (the road).

## Rules for every piece

`CLAUDE.md` and `AGENTS.md` come first. These are the ones this work trips over:

1. **One issue, one pull request, off the latest `main`.** Say what you tried at 844×390 and what you didn't.
2. **Rules are pure:** data in, data out, in a folder with its own `tuning.ts`, `content.ts` and `index.ts`. The game's side goes in `src/knights/game/`. Screens only ask and show.
3. **The same seed gives the same day.** Use `branch(seed, 'a label')` from `src/knights/people/roll.ts`, one label for each question, and never add a roll to a label that already has some. Closing the game halfway and coming back changes nothing.
4. **Old saves open.** Every new field is optional or has a `fresh`, and `check` accepts a save without it. A season in progress finishes as it was. Add a test with a save from before.
5. **The page says everything a choice can do before it is made,** good and bad, with the chance. Write that text from the data the game acts on, as `whatText()` does for the road, and test that nothing else changes.
6. **Never divide a turn by a number of weeks.** The first season has 12 and the rest have 18. Ask `src/knights/house/time.ts`.
7. **Rivals play by the same rules,** with the same gear, tired legs and travel, unless a page says otherwise.
8. **Knights never die in sport.** Horses can, rarely, and never without a warning beforehand if they were tired or old.
9. **The bots learn to use it.** Add sensible play to the bots in `tests/knights/` and leave the `plain` plan out of it. If money, points or tiredness move, run `GAME_SURVEY=48 GAME_SEASONS=10 GAME_PLANS=sensible npx vite-node tests/knights/gameBots.ts` before and after, and put both in the pull request. `GAME_PLANS` splits it into parts that can run side by side.
10. **Update the docs in the same pull request:** the system's own page in `docs/knights/`, "Not here yet" in `season.md`, and the folder list in `CLAUDE.md` if you add a folder.
11. **This repository is public.** Don't write down plot surprises. If a piece seems to need one, ask Leon.
12. **Jokes are dry and occasional.** Finals and feuds are played straight. No event is built on a joke.

## Targets for the whole season

Sensible houses for ten seasons, answering three tells in four: 144 of them for "now". Where it stands is in [balance.md](../balance.md#after-the-events-were-evened-out).

| | Now | Keep it between |
|---|---|---|
| Season titles in season ten | 30% | 25% and 35% |
| First places (now: seasons eight to ten) | 16% | 15% and 20% |
| Weeks owing wages | 0.2% | 0% and 2% |
| Rides on Tired legs in season ten | 21% | 20% and 35% |
| Horses lost in ten seasons | 1.5 | 1 and 3 |
| The most won event against the least | 1.6 times | 1 and 2 times |

48 houses can be out by 2 or 3 points on their own, so use 96 before moving a number because of a small miss.

## Not in these steps

A second and third wagon, painting the wagon, letters from the steward on the road, House Night, sworn allies, followers, a stage of four events, and the
last-placed house picking an event. The Dragon Dash and the old jousts stay as they are. Three and one a side on foot come later.
