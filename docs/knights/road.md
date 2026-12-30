# The road

**Decided** by Leon, 29 December 2026: go ahead with the road, the second step of [the season](season.md). How it works and every
name, number and joke below is a **draft**.

- Rules: `src/knights/road/`. Numbers in `tuning.ts`, words in `content.ts`. Pure: it never changes a house.
- In the house game: `src/knights/game/road.ts`. What a trip remembers is `party`, `road` and `home` on `Trip` in `src/knights/stages/stages.ts`.
- Screens: `src/knights/ui/screens/road.ts`, and "Who goes?" and "While you were away" in `stage.ts` beside it.
- Pictures: `src/art/knights/road/`, one moving scene for each meeting, before and after.
- Tests: `tests/knights/road.test.ts`. `roadBots.ts` beside it is how a sensible house deals with things.

## How far it is

Two houses are next door, three are a day away and two are a long way off. It is dealt out once for each house and never changes. The
Grand Tourney is a day away for everybody.

| | Tires whoever goes |
|---|---|
| Next door | 0 |
| A day | 4 |
| A long way | 8 |

A joust takes 30, and a week at home gives back 25. **The rival houses travel too,** and are tired by it in the same way.

## Who goes

You pick who comes, and the game suggests the best people for whatever you packed the kit for.

- **Whoever goes** can enter things, and gets no rest that week even if they only watch.
- **Whoever stays** rests, trains and minds the land.
- **At least one has to go.** You may take everybody, and then nobody is at home.
- Anybody left out of the Grand Tourney minds it, whether they came and watched or stayed at home.

## What you meet

The first season has a broken wheel on the way to week 6 and the bridge on the way to week 10. After that, five of the eight trips have
something on them: three troubles, one joust, and the Masked Stranger. It only happens with the wagon. Nothing comes round
twice until everything has.

**The page says everything a choice can do before you make it,** good and bad, with the chance if there is one. `whatText()` writes that
from the same data the game acts on, and a test plays every choice both ways to check that nothing else changes.

| Trouble | What you can do |
|---|---|
| A wheel comes off | The smith mends it, somebody lifts it, everybody pushes, or something is left behind |
| The river is up | Straight through, pay the ferryman, or go round |
| Somebody's in the ditch | Help a rival house, wave, or see what fell out |
| Rain, sideways | It is after your bowstrings: push on, wait, pay for a barn, or give up your cloaks |
| Four men and a goat | Fight them, pay them, or hand something over |
| A wedding needs guests | Dance, give them your supper, one cup, or go |
| A signpost that points at itself | Send somebody up a tree, follow the horse, or pay a shepherd |
| An old woman wants a lift | Make room, carry her bags, or say no. She is somebody's mother |
| A cage at the crossroads, straw on every door | See for yourself |

- **A choice that takes somebody** uses one of their stats: 1.18% for each point, from 10% to 92%.
- **Being late** misses the first event of the stage.
- **A hurt** keeps somebody out of the rest of the stage, and a healer on the wagon takes a week off it. Nobody dies on the road.
- **If the week ends and you are still standing there,** you never arrived. [Next week warns you first](house-game.md).

**Hold the Bridge, the Ogre's Toll Bridge and the Masked Stranger** are met here now, not on the calendar. They are the same
[competitions](competitions.md) as before, and tire whoever rides just before the stage. You can always go round: 15 crowns, 25 crowns, and nothing. The
ogre takes the place of the bridge in odd seasons once your renown is 30. They count for the Stranger's case and the year's story, but not the season's points.
Nobody is given a place for losing one: there is nobody else to be placed among.

## Minding the land

From week 8 of the first season, something at home wants watching each time you go: a fox, the river bank, a loose bull, a tax man. There are nine. Each takes one
stat, and whoever is best at it of those who stayed sees to it. With nobody at home there is a 15% chance that it sorts itself out.

"Who goes?" shows it as you choose: who would see to it, their chance, and what happens either way. You hear how it went when the stage is over. It is worth 25 to 40
crowns, a little renown, some grain or a pleased family if it goes well, and up to 65 crowns if it doesn't.

When [raiders](land.md#raids) come, they take the place of all this, and "Who goes?" counts who is left to meet them.

## Calls to use

| For | Call |
|---|---|
| How far, and how tired they will be | `howFar(game, stop)`, `legsThere(game, stop, id)` |
| Who to suggest, and why a party won't do | `bestParty()`, `whyNotParty()` |
| Is something in the way | `onTheRoad(game)`, `roadStory(game)`, `roadFight(game)` |
| Dealing with it | `takeWay(game, id, { who, thing })`, `rideOn(game)` |
| What is happening at home | `concernThisWeek(game)`, `mindedBy(game, id, party)` |

To add a trouble, write a row in `TROUBLES` and a scene with the same name. The tests ask for both.
