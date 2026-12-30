# Spec: the hole under Barrow Hill, in the real game

Three pull requests, in this order. Each is one agent's work.

- **PR A, "in the game".** Once a season three of your own knights go down, get paid and come home. Nobody dies.
- **PR B, "left behind".** Below the Black Door somebody can be left, and fetched, or not.
- **PR C, "the hand".** Once a season at most, a hand can be traded for something worth having. It needs nothing from B except the save section, so it can wait.

Everything here is **Draft** except the two rules marked **Decided**. Numbers are first guesses for the bots to correct. Nothing in this spec has been built or run. File names and functions were checked against `main` at 9eb7a171, and against the unfinished fights branch, on 31 December 2026.

## 0. Read first

- CLAUDE.md, AGENTS.md, docs/hub/tone.md, docs/knights/bible.md (line 121, "a knight can die, rarely", and the decision log), docs/knights/delve.md, docs/knights/house-game.md ("Adding a system", "Adding a screen", "The menu").
- **The fights are changing under you.** Branch `claude/delve-fights` (worktree the repo, never edit it) rewrites the rounds, removes the "lost interest" ending, adds a "Finish it" answer and a goatherd at the top, and moves what the player knows out of the screen into `src/knights/delve/lore.ts`. Start PR A from `main` once that is merged, or from that branch if it isn't. This spec is written for the code after it. Read numbers from `DELVE_TUNING`; never copy one.
- **Decided by Leon, 31 December 2026:**
  1. A knight can die in the dungeon only by being left behind on the deepest floors, below the Black Door, at most one a trip.
  2. A knight can lose a limb for good only from a choice whose price is written on the button, at most once a season.
- **Words.** A new feature takes out as many words as it puts in, or lives in a picture, a sound or a button. Each PR description gives the count. Crier and steward lines don't count, because each is read once.
- Dry, short, about 12+. Everybody is "they". No betting. The game's name comes from `src/brand.ts`, never typed.
- Phone landscape: check 844x390 and 568x320.
- Rules are pure: plain data in and out, seeded dice only. Each new decision gets its own dice (`branch(seed, label)` or `diceFor(seed, turn, label)`).
- Run heavy commands through `a temporary file`. Never `git stash`. Commit messages end with exactly:

```
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01M8GKaoJb5oDJ1jmQabgu4T
```

No model name anywhere else in anything committed.

### Words used below

- **Home week:** `!stageNow(g) && !tentsBy(g) && !g.competitions.calendar.some((o) => o.week === g.house.week)`. Write it once, as `isHomeWeek(game)` in `src/knights/game/delve.ts`. From season 2 these are the odd weeks 1 to 17. A joust for land or for the keep can still happen in one: those are never in `calendar`.
- **Turn:** a week counted from the start of the game (`turnOf`).
- **Below:** past the Black Door, so `floor > DELVE_TUNING.black`.

---

# PR A: in the game

Branch `claude/delve-in-game`. Title: "Put the hole under Barrow Hill in the game".

## A1. What the player gets, minute by minute

**Season 2, week 5 (turn 17). 0:00.** Behind the keep there is a green mound with a black doorway and six unlit lanterns over it. The notice has one row: **"Barrow Hill is open"**. In the menu, Season has a sixth place, **"The hole"**, with a dot until it has been opened once. Before turn 17 it is greyed out like every other place that isn't open yet, and there is no mound. The mound, the row and the menu open the same page.

**0:05. The packing page,** the one from the lab. The first time only, the steward says: **"There's a hole. Nobody knows how deep. I have ordered more bandages."**

- Across the top: the goatherd and what they say, and Notes, as in the lab.
- Three slots, filled with your best three who are at home and not Tired. The weapon and armour buttons cycle through what the house owns and can use today, then the plain old set. Fine and Master things carry the armoury's own mark.
- Faces: everybody who can go. Tired and Spent faces wear the same mark as on the entry page.
- The shed: any two things, free.
- One gold button: **"Down we go"**, with a small **"Once a season"**. In the last home week of the season the small line is **"The Grand Tourney is next week"** instead, because anybody who falls will miss it.

**0:30. Down.** The game saves, then the doors. Doors, fights, the question and the stairs are the lab's. The door prizes are bigger numbers.

**About 3:00. The stairs.** "Deeper" or "The Black Door" with the most a door there could pay, or **"Home, with 214 crowns"**.

**About 3:30. The end card.** Pictures replace the lab's sentence for each floor.

- Title: **"Home, with 214 crowns"**, or the lab's line for being carried out. Small, only when true: **"Deepest yet"**.
- One row: the face of everything they met, with its crowns under it. The one that beat them is crossed through.
- One row: the three knights. Anybody hurt has the infirmary's bandage and **"1 week"** or **"2 weeks"**.
- **"8 renown"** if there was any, and the name of a find if there was one.
- One button: **"Home"**.

**Then the village.** The view goes to the mound, and its lanterns light one after another, one for each floor the house has ever walked out from. A new one comes last, with a bell. No procession: those come up the south road, and the hill is on the other side of the keep.

**Later that season.** The same page, shut: the lanterns, **"Deepest: floor 5. Torra, Bram and Cael, season 3."**, Notes, and one line in place of the button. `whyNotDown` gives the first that is true:

| Why | Line |
|---|---|
| Been this season | "Shut until next season. They're tidying up." |
| In a barn (`house.turnedOut`) | "Not while somebody else has the keep." |
| Not a home week | "Open on a week at home." |
| Something is half ridden (`game.competitions.running`) | "Finish the joust first." |
| Fewer than three can go | "It takes three who can stand." |

**The Crier** has a story if they went below, broke the record or were carried out. An ordinary trip is one line in the books.

## A2. Rules and numbers

House-side numbers go in a new `src/knights/delve/house.ts`, as `DELVE_HOUSE_TUNING`. The fights stay in `tuning.ts`.

**Who can go.** Exactly three (`DELVE_TUNING.party`) who are `atHome` (that already leaves out the hurt), on a home week, once a season. No fee and no age limit. They are `busy` for the week, so they miss its training and rest.

**The same hole all season.** The seed is a whole number from `branch(house.seed, 'hole ' + season)`. Backing out and packing again never finds a different hole.

**A harder hole as the house improves.** Worked out once, on "Down we go", and stored on the trip:

```
level = mean over the three best knights in the house of (hitting + guarding) / 2   (from ../pairs)
hard  = clamp(round((level - 55) * 0.7), -4, 22)     added to every door's fierce
pays  = clamp(2 + 0.07 * hard, 1.8, 3.5)             multiplies every door's crowns, rounded
```

- The best three in the house, hurt or away included, not the three who go. Sending weaker knights doesn't make it easy.
- The share is 0.7, not 1, so getting better still helps. Good gear isn't counted: it is an edge the player keeps.
- Apply both in `doorsOf(t)`, the only place in `delve.ts` that reads `holeOf`. Return new doors: `holeOf` keeps its answers, so changing them in place would change every later trip.
- Missing `hard` and `pays` mean 0 and 1, so the lab doesn't change.

**What it pays.**

| | |
|---|---|
| Crowns | The pile, if they walk out. Carried out pays nothing |
| Renown, by the floor walked out from | 0, 1, 2, 4, 8, 14 |
| Training | 8 xp for each floor won, to all three. A week at home is 20 |
| One odd object | Only from floor 6, walked out. One chance in two of a find the house hasn't got (`bringHome` in game/finds.ts). Dice `find` on the trip's seed. If the house has them all, nothing |

**Who is hurt and tired.**

| | |
|---|---|
| Fell, but the party walked out | 1 week, or 2 if they fell below. The next stage is next week, so this is the real cost |
| All three down | 1 week each |
| Tired | 20 each, or 30 for anybody who fell (`tireBy`). A stage is 30 and a week at home gives back 25, so a trip is felt at the next stage or the one after |
| Their armour | Anybody who fell needs theirs mended, at the price in `afterFoot` (armoury/foot.ts). Pull the loop out of it rather than inventing a competition to pass in. Weapons are safe, and the old set never breaks |

`hurt()` applies traits and never shortens an earlier injury. Always use it. Sending somebody Spent goes on the record through `sentSpent`.

**What they learn is for good** and belongs to the house. Three new knights still know what a troll hates.

### Targets for the bots

| Check | Target | How |
|---|---|---|
| Crowns a trip, sensible, season 3 | 150 to 250 | `gameBots`, new plan field |
| Crowns a trip, sensible, season 8 to 10 | 220 to 400 | same |
| Going every season against never | Points, cash at the end and average knight within normal noise. Never more than 3% richer | `sensible` against `sensible` with `delves: 'never'` |
| Reading against ignoring | At least 1.5 times, at hard 0, 8 and 16 | `delveBots` |
| All three down, and how deep they get | At hard 0, whatever the merged fights give. In seasons 3 and 8, within 6 points of that | both |

The fights own how often it goes wrong. Halfway through their retuning, a bot that thinks loses everybody in about one trip in five and gets below in about half. Don't pull that to another number here. Fix pay with the 2 and the 0.07 in `pays`, and difficulty with the 0.7.

## A3. Data and the save

New section `delve`, owned by `src/knights/game/delve.ts`. No version bump: a missing section becomes `fresh`.

```ts
export interface DelveState {
  /** The season they last went down, or 0. */
  season: number;
  /** What is known for good: `Lore` from delve/lore.ts, as lists. Unknown ids are kept. */
  facts: readonly string[]; tells: readonly string[]; met: readonly string[];
  /** The deepest anybody has walked out from. */
  deepest: { floor: number; season: number; names: readonly string[] } | null;
  /** A trip under way. `before` is the trip as this floor's doors were reached, so its film can be made again. */
  trip: { before: Trip; now: Trip } | null;
  /** How the last trip went, for the end card, the lanterns and the Crier. */
  last: { turn: number; out: 'home' | 'carried' | 'back'; floor: number; crowns: number; renown: number; party: readonly string[]; hurt: Readonly<Record<string, number>>; find?: string; record?: true; log: readonly FloorLog[] } | null;
}
```

- **Lore.** `loreOf(state)` starts from `newLore()` and adds the lists. The Sets never reach the save, which refuses them. The lab's `openDelve` calls `listen` as it opens; in the game that only touches the screen's own copy. `goDown` writes down what the goatherd said, and `step` writes down what a floor taught.
- `fresh`: season 0, empty lists, nulls.

`check` returns a problem only for what would crash:
- not an object; lists that aren't lists of strings; `season` not a whole number from 0
- a trip without a `now` and `before`, without a party of delvers with finite health, with a floor outside 1 to `floors`, or with an unknown `at`

It must accept a party member who no longer lives here (settling skips them), unknown creatures in the lists, and a trip with no `hard` or `pays`. **Old saves:** the section starts fresh, and the hole is open at once if it is past turn 17.

`Trip` and `TripSetup` gain `readonly hard?: number; readonly pays?: number;`. `Errand.kind` gains `'delve'`. `Line.what` gains `'delve'`.

**The saving recipe. Nothing is ever shown before it is saved.**

1. "Down we go": one save with the season mark, `send(house, ids, {kind:'delve', id:'delve', title:'Down the hole'})`, what the goatherd said, and the trip.
2. Each door, answer, bandage, "Deeper" and "Home": make the new trip, `desk.keep(game)`, `desk.saveNow()`. If the save fails, put the old game back, show nothing, and let them tap again. The pattern is in `ui/screens/contest.ts`, about line 173.
3. If the new trip's `at` is `'over'`, that same save also settles it: pay, hurt, tire, mend, record, `trip: null`, `last` filled in. So a trip that is over but unpaid never exists, even if the app dies during the film.

**Settling is one function,** `settleTrip(game, trip): Game`, used by the screen and by the week step. (`delve.ts` already has a private `settle`, for a floor.)

**If the week ends half way.** The phone's Back button leaves this page for the village with the trip still open, and Next week is right there. So `turnBack(trip)`, used only by the week step, must never be a better way out than the stairs:

| They were | What happens | The undone card's cost |
|---|---|---|
| On the stairs | Home with the pile, exactly like the button | "They come home with what they've got." |
| At the doors | Home with nothing: no crowns, no renown, no record. `out: 'back'` | "They come home without the crowns." |
| In a fight | They hold. Won: home with the pile. All down: carried out | "They fight on without you." |

There is no "Home" at the doors in the lab, on purpose. If leaving from there paid, a player could look at the next floor's clues and then walk away with everything.

## A4. Files

**New**

| File | What |
|---|---|
| `src/knights/delve/house.ts` | `DELVE_HOUSE_TUNING`, `hardFor(level)`, `paysFor(hard)`, `renownFor(floor)`, `turnBack(trip)`. Pure, exported from the delve's index |
| `src/knights/game/delve.ts` | The system: state, check, `loreOf`, `isHomeWeek`, `whyNotDown(game): string \| null`, `packFor(game)`, `piecesFor(game, who, taken)`, `goDown(game, packing)`, `step(game, next)`, `settleTrip`, the week step, the screen entry |
| `src/knights/ui/screens/delve.ts` | `open(desk)`: joins `openDelve` to the desk. Draws the shut page |
| `src/knights/ui/barrow.ts` | `BARROW` guest id, `BARROW_AT`, `barrowAbout(game, ms): Guest[]`. Copy the shape of `ui/trophies.ts` |
| `src/art/knights/village/barrowHill.ts` | `barrowHillArt(lit: number)`: mound, doorway, six lanterns. No shadow painted in. Exported from the art index |
| `tests/knights/delveGame.test.ts`, `tests/knights/delvePage.test.ts` | See A6 |

`src/art/knights/quests/barrow.ts` already exists and is a quest scene, not a village sprite. Borrow its colours only.

**The delve itself**

| File | Change |
|---|---|
| `delve/types.ts`, `delve/delve.ts` | `hard`, `pays`; applied in `doorsOf`; carried on by `startTrip` |
| `delve/screen/screen.ts` | The options below. The lab must work exactly as before with none of them |
| `delve/words.ts` | Only words that change. `floorLine` stays for the lab |

```ts
// added to Kit
made?: { weapon?: FootKit['weapon']; armour?: FootKit['armour'] };   // a real thing: kind, step, id (pairs/types.ts)
// added to DelvePerson
note?: string;                                                       // Tired or Spent
// added to DelveScreenOptions
next?(pack: Packing, slot: number, what: 'weapon' | 'armour'): Kit;  // cycles real things. Default: cycles kinds
under?: string;                                                      // the small line on "Down we go"
game?: {
  resume: { before: Trip; now: Trip } | null;
  /** Save this before anything is shown. False: it couldn't be, so show nothing. */
  commit(next: { before: Trip; now: Trip }): boolean;
  /** Starts the trip and saves it. Null if it couldn't be. */
  begin(pack: Packing): Trip | null;
  /** The end card's contents. Its button is "Home". */
  ending(trip: Trip): Node[];
  leave(): void;
};
```

- `fighter()` must pass on `made`. Today it drops the step and the id.
- With `game` set, "Same hole" and "Another go" are not drawn.
- Every action goes through one place, `take(next)`: commit, then film.

**Resuming.** On open, if `delve.trip` exists: `doors` goes to the doors, `stairs` to the stairs, and `fight` plays that floor's film again up to its question, from the rounds already in `now`. Never fight the rounds again: the numbers may have changed since.

**Small edits to files others are working in.** Keep each to the line or two named.

| File | Edit |
|---|---|
| `game/systems.ts` | Import, a `delve: DelveState` field, and `delve` in `SYSTEMS` **directly before `ageing`**. B needs that order |
| `game/opening.ts` | `delve: 17` in `OPENS`. Nothing else opens on 17 |
| `game/menu.ts` | `{ screen: 'delve', opens: OPENS.delve }` last in Season, which makes six, the most the test allows; `'delve'` in `AWAY` |
| `game/board.ts` | `delve: [OPENS.delve]` in `KEEPS`, so only week 17's row is up front |
| `game/steward.ts` | `delve: 'There’s a hole. Nobody knows how deep. I have ordered more bandages.'` |
| `game/undone.ts` | If `delve.trip`: "Three of yours are down the hole", with the cost from the table in A3, screen `delve`. First in the list. `competing()` returns early, so don't put it in there |
| `game/legs.ts` | In `yours`, treat errand kind `'delve'` like `'duty'`. Otherwise their week away counts as rest |
| `game/memory.ts` | `sellKnight` strips `busy` before it asks `letGo`, so a bid at court could sell somebody who is down there. Refuse errand kind `'delve'`. Everything else that lets people go already refuses anybody who isn't at home |
| `game/index.ts` | Exports |
| `house/types.ts` | `'delve'` in both unions |
| `crier/types.ts`, `tuning.ts`, `content.ts`, `crier.ts` | Story kind `delved`, worth 54, or 72 for a record. Tokens house, knight, floor, note |
| `ui/screens/village.ts` | `if (pick.id === BARROW) desk.go('delve')` before the other guest ids, because any unknown id opens the lodgers; `...barrowAbout(...)` in `stage.guests`; and once after a trip, `stage.reveal` on the mound while the lanterns light. Remember in `ui/barrow.ts` which turn has been shown, as `ui/homecoming.ts` does with `seen` |
| `art/knights/village/layout.ts` | A clearing for the mound in `country()`. See below |
| `ui/screens/entry.ts`, `stage.ts`, `knights.ts` | "Down the hole" beside a busy knight, if the errand's title doesn't already show |
| `CLAUDE.md` | The row for `src/knights/delve/` no longer says "A lab only" |

The screen entry: `{ id: 'delve', label: 'The hole', hello: 'delve', when: (g) => isOpen(g, 'delve'), notice, waiting, load: () => import('../ui/screens/delve') }`.
- `notice`: "Three of yours are down the hole" with a trip under way, "Barrow Hill is open" when `whyNotDown` is null, else null.
- `waiting`: true only with a trip under way. **No dot for merely being open.** A dot every home week would make it compulsory.

`game/` may import only the delve's rules. `delve/screen` and its art stay behind `load()`. `close()` must stop the film and its sounds, because Back can come at any moment.

**Where the mound goes.** At gx 17, gy 2.5, on the open strip between the plots `keepback` and `stumps`, where nothing can be built. Worked out from the layout, the keep's picture doesn't reach it, but the wood does: about eight trees and bushes stand on it or in front of it. Leave a clearing in `country()`, from about gx 15.5 to 18.9 and gy 1.5 to 5.8, and move no other tree (filter the finished list; the dice are by tile). From the usual view it is at the very top of an 844-wide screen and just off a 568 one, so check that a short drag finds it. It needs `whole: true` so a thumb can hit it.

**The week step:** `{ id: 'delve', when: 'village', run }`. `village` is the first place in the week, so it comes before training and wages. If a trip is under way it calls `settleTrip(game, turnBack(trip))`.

**Words out, to pay for words in.** Out: the sentence for each floor on the end card, "Same hole", "Another go", "All of it" under Home. In: "Once a season", "Deepest yet", and the shut page's two lines.

**Crier starters** (45 characters or fewer, no full stop; at least one with no `on`):
- "Three go down a hole on purpose" / "Three came up again. The paper checked twice."
- Record: "{house} reach floor {floor}" / "The skeletons are said to have stood."
- Below: "Past the Black Door, and home for supper" / "{knight} says it was mostly stairs."
- Carried: "Carried out by the locals" / "The locals are skeletons. They were very kind about it."

## A5. Edge cases

| Case | Answer |
|---|---|
| Only three in the house | They can go. If nobody else is at home, "Nobody would be at home." takes the place of the small line. A raid, or a rival come for your land, works as it does whenever everybody is away |
| Promised something, or sworn an oath | Nothing to do. No promise or oath can break in a home week: they are judged on competitions, quests and the Grand Tourney. Don't touch `oaths.ts` or `promises.ts` |
| Booked for a stage | Nobody is booked during a home week. Being hurt or tired for it is the price. Whoever is going straight on is in tents, so it isn't a home week |
| Quits half way | It opens at the same floor. The notice and the undone card say so |
| Two trips in a season | `goDown` refuses, whatever the screen shows |
| Hired that week and sent down | Fine |
| Contract ends that week | Trips are settled before the `season` steps |
| Armour sold mid-trip | The armoury can be reached through Back, and `sell` doesn't refuse things that are out. The trip has its own copy, so the fight doesn't change. Settling skips things that are gone |
| Save fails | Nothing moves, and `saveNow` tells the player |
| Armoury empty | The old set. Always playable |

## A6. Tests, and playing it

`delveGame.test.ts`: opens at turn 17 and not before · only on home weeks, across two whole seasons · not with a joust half ridden · once a season · the same hole however often it is packed · `hardFor` and `paysFor` at 45, 55, 65, 80 and their limits · `doorsOf` with `hard` and `pays` changes fierce and crowns and nothing else, and the lab's hole for that seed is the same afterwards · settling pays, hurts, tires and mends as in A2, for home, one down, two down and carried · settling twice pays once · **ending the week never pays more than the stairs would: with the pile from the stairs, nothing from the doors** · a save round trip at every `at`, lore included · the check accepts everything A3 says it must · an old save opens · `deepest` only goes up, and only for walking out · legs don't rest in that week · `sellKnight` refuses · nobody dies, and nobody leaves the house, in 300 bot trips.

`delvePage.test.ts` (copy delveScreen.test.ts): nothing is filmed when `commit` says no · resumes at doors, stairs and the question · quality steps reach the fighter · the shut page for each reason · no "Another go" in the game.

**Existing tests that will need a row:** menu, gameScreens (opening week, steward line), crier (story kind), and any list of `Errand` kinds or `Line` kinds.

**Bots.** In `delveBots.ts`, split `trip()` so the loop takes a started `Trip` and a `Habit`. In `gameBots.ts` add `delves: 'reads' | 'blind' | 'never'` to `Plan` (sensible is `'reads'`), and one call beside `quest(game, plan)`. The sensible bot goes when four or more are at home, the best three are not Tired, and it isn't the last home week. Run in parallel, about a minute each, for example `GAME_SURVEY=8 GAME_SEASONS=10 GAME_PLANS=sensible`. Write the tables into delve.md and balance.md.

**By hand,** with Playwright (ideas in `a temporary file`), at both sizes, with touch: from a season 2 save, find and tap the mound; swap a weapon; go down; reload in the middle of a fight; press Back at the doors and end the week, reading the card; go home from the stairs; see the lanterns light and the Crier; open the shut page. Look at every screenshot yourself. Also with reduced motion.

**Docs.** delve.md: no longer a lab only, how it joins the game, new tables, "Not done" trimmed, the questions answered. house-game.md: the week 17 row, and "The hole" in the undone list. balance.md: "After the hole". ideas.md row 10: in the game. CLAUDE.md row. Bible: see "Bible entries".

---

# PR B: left behind

Branch `claude/delve-left-behind`, on top of A. Title: "Let somebody be left down the hole, and go back for them".

## B1. Minute by minute: leaving

**Below the Black Door a knight weighs what the crowns do.** In A, one down cost you a pair of hands. From B, once you are below:

- **To carry anybody home you leave behind every crown found below the door.** What was found above it is safe.
- **Or you leave them.** Offered on the stairs when exactly one is down and two are standing.

With two down there is no choice: everybody comes home, and the crowns from below stay. All three down is as before. **The game never leaves anybody by itself.**

**It is said before it can happen.** At the stairs above the Black Door, on its button, every time: **"Up to 260 more. Carrying costs it"**. Today that small line stops at "more".

**The stairs, floor 5, Bram down, week 7:**

> [ **Deeper** · Up to 260 more ] [ **Home, carrying Bram** · 176 crowns ] [ **Leave Bram** · 331 crowns ]

"Leave Bram" is dark, never gold. It opens a card. It never happens on one tap, and the card's buttons do nothing for the first half second, so a double tap can't do it either.

> **Leave Bram down here?**
> The way is blocked until **week 9**. Fetch them that week, or they die.
> [ **Carry Bram** · 176 crowns ]  [ **Leave Bram** · 331 crowns ]

One more line only when week 9 would be the last home week of the season: "They'll miss the Grand Tourney."

**What happens on "Leave Bram".** Saved first. The other two put down their torch beside Bram, and the picture holds on it for two seconds. No joke and no music. Then the stairs again, with both hands free: "Deeper", or "Home, with 331 crowns". Nobody else can be left on this trip.

**The end card** has Bram's face in the dark with a lantern beside it, and "**Fetch them in week 9**".

**Until then,** without a page of text:
- One lantern burns in the doorway of the mound, and blinks.
- Notice, every week: **"Bram is still down the hole"**. The place in the menu has its dot.
- On every list of knights: "Down the hole", with no number of weeks beside it.
- The steward, once: **"They have half a blanket and the end of a loaf. Go and get them."**
- The Crier: "{knight} is still down there" / "The house says it is going back. The paper has written down the date."

## B2. Minute by minute: fetching

**When.** In the next home week after the trip, all week. Until then the page is shut: "Blocked until week 9." So the stage in between is played without them.

**Who.** One, two or three who are at home; the page fills three. It doesn't use up a season's trip. Nobody can be left on it. If a try fails, anybody still on their feet can go again the same week, more tired each time.

**0:00. The packing page,** with one change across the top. In place of the goatherd: Bram's face, and what they are shouting up: **"It's still the troll!"** It is whatever put them on the floor, so you know what to bring. The button: **"Go and get Bram"**.

**0:20. Three floors,** straight down the rope: the two above where they are, then theirs. No crowns on any door: you aren't here for that. Supper can still be there, and still helps. The stairs between ask one thing: **"Deeper"** or **"Home, without Bram"**.

**1:10. The last floor.** Bram can hear you, and shouts through both doors what is behind each. Both are named outright, even if you have never met them. One is the thing that got them. Both lead to Bram.

**1:20. The last fight.** Bram is in the room, on the floor by the loot, with 6 health. When the fight stops to ask, there is one more button, with Bram's face: **"Bram gets up"**. They go in front, as in any swap, even when somebody is down and swapping isn't allowed.

**1:50. Won.** "**Home, with Bram**", the only button. The clapping starts, from one seat, then all of them.

**The end card:** everybody's faces, Bram's in the middle. The Crier: "{knight} is back" / "They would like a bath, and then a word."

**Fetched, they get** a week in the infirmary, a tie with whoever led the way, and the name **"the Fetched"** to choose on the names page. Being left was -15 loyalty and being fetched is +15. No crowns, no xp, no renown, and no free knowledge of creatures. The player is ahead by the crowns they chose and behind by a knight for two stages. It is a good story, not a trick that pays.

**If it fails.** All of them down: carried out by skeletons, a week in bed each, and Bram is still there. "Home, without Bram" is the same without the bed.

**If everybody else in the house is hurt when the week ends,** the skeletons bring Bram up themselves, with three weeks in the infirmary and without their gear. A small house that tried everything never loses somebody because it had nobody left to send. The card then says "**Nobody can stand. The skeletons will bring them.**"

## B3. If nobody comes

**The last warning.** Ending that week asks first, at the top of the undone card: **"Bram is still down the hole"** / **"They die as the week ends."** (already in `undone.ts`, for somebody starving) / its button goes to the hole.

So the player has been told by the button at the Black Door, the card, the end card, the lantern, the notice each week and the undone card.

**They die** in the `season` step of that week. Never from a roll.

**Monday, before the Crier,** one page, told plainly. Portrait, no helmet.

> **Bram Oakley**
> Three seasons with the house. Won at Greymoor. Never once shut a gate.
> Nobody went back for them.
> [ **Go on** ]

How long; their best result from their record, left out if there is none; one dry line about **who they were**, from their traits or background, already written in the game if possible. Never about how they died. Then the fact. No joke in it or beside it.

**What the house does:**
- **A stone** beside the mound, in the house's colours, for good. One stone, however many names. Tapping it opens the hole's page at **"Not forgotten"**: portraits, with name, seasons and that one line.
- **Friends:** -12 loyalty for anybody with a good tie to them, -5 for everybody else. Whoever looked up to them mourns, as they do now when a hero leaves.
- **Renown:** -10.
- **The Crier** leads with it: "{knight} did not come back up" / "The paper has nothing clever to say this week."
- **Their gear** is gone.
- **Nobody new is ever given that name.**

## B4. Rules and numbers

In `DELVE_HOUSE_TUNING`, under `below` and `fetch`.

**Leaving is offered when all are true:** below; `at` is `stairs`; exactly one down, two standing; nobody left yet this trip; nobody already down there; not a fetch; whoever is down is 18 or older; the house has at least **four** knights; and there is another home week this season (`nextHomeTurn(game)` isn't null). If not, the button isn't drawn and nothing is said. Anybody can go below. The carrying price is the same for everybody.

- **Under 18.** A few hired beginners and your own pages. They can fall and be carried, never left. Pip is 18 by the time the hole opens, so Pip can be.
- **Another home week this season.** So nobody is ever down there across the end of a season, when birthdays, retirements, contracts and losing the keep all happen at once. In week 17 the only answer is to carry them.

**The date.** `until = nextHomeTurn(game)`: the first later week this season with no stage and nothing on the calendar. Fixed when they are left. **Whether the fetch is open is `turnOf(house) >= below.until`,** never `isHomeWeek` again: hosting and the road can move the calendar, and the way must never be shut in the one week it matters. A half-ridden joust is the only other thing that shuts it, and it says so.

**While somebody is below,** going straight on to the next stage is refused: "Not with Bram down the hole." Otherwise the player could spend the week by accident.

**Fetching.** Same fights, `hard` worked out afresh and then minus 8. From `floor - 2` to `floor`. The seed is from `branch(house.seed, 'fetch ' + turn + ' ' + tries)`. On the last floor, door 0's creature is the one that floored them. A chest counts as plain coins, or it would be fiercer for nothing. Afterwards the ordinary hurt and tired rules apply.

### Targets

| Check | Target |
|---|---|
| Fetching, first try, reading bot, next-best three who are fit | 70 to 85% |
| Fetching, by the end of the week, trying as often as it can | 92 to 97% |
| With two knights / with one | At least 50% / at least 15%, so it is never hopeless |
| "Bram gets up" wins fights that holding would lose | At least 1 in 8 fetches |
| A bot that always leaves and always fetches, against one that always carries | Within noise on points and cash after 10 seasons, never more than 2% richer |
| A bot that always leaves and never fetches | Clearly worse: at least 5% fewer points |
| The sensible bot | Never leaves anybody. No deaths in 32 houses over 10 seasons |

## B5. Data and the save

Added to `DelveState`, optional so A's saves open as they are:

```ts
/** Somebody left behind. They are still in house.knights, and busy. */
below?: { id: string; name: string; floor: number; foe: string; tell: string; since: number; until: number; tries: number; kit: { weapon?: string; armour?: string } } | null;
/** Those who weren't fetched, oldest first. Their face comes from here, because they are gone from the house. */
graves?: readonly { id: string; name: string; title: string; byname?: string; look: Look; turn: number; seasons: number; best?: string; line: string; seen?: true }[];
```

- **The truth is `below`.** The knight stays in `house.knights` with `busy[id] = { kind: 'below', id: 'delve', title: 'Down the hole', freeFrom: until + 2 }`. The `+ 2` keeps them busy until this system has dealt with them. It also means a list that shows weeks would show one too many, so show none. Fetching, being brought up or dying removes the entry by hand.
- `Errand.kind` gains `'below'`. `Line.what` gains `'died'`.
- **Their gear is down there with them.** In `armoury/types.ts`, `Thing.away.why` gains `'below'`, with `until` the same as `freeFrom` and "Down the hole" in `whyNotUse`. Selling it is refused. Fetched, `away` comes off and the armour needs mending. Otherwise the things are removed.
- **The check never refuses a save over this.** If `below.id` isn't in the house, a `morning` clears `below`. If the knight is there but not busy, it puts the entry back. If `until` has somehow passed, this week is the week, so there is always one chance to go. An unknown creature falls back to the first one allowed on that floor.
- `Trip` gains `readonly left?: { who: PairFighter; floor: number; foe: Foe; tell: string }` and `readonly fetch?: { who: PairFighter; to: number; foe: Foe; tell: string }`.
- **`leave(t, id)`** in delve.ts moves that delver from `party` to `left`. Then nobody is `fallen`, so swapping works by itself.
- **`canGoDeeper` must change.** Today it asks for fewer than two fallen, which only works for a party of three: after leaving one, a single knight could carry the other deeper alone. Ask for `!fallen(t).length || standing(t).length >= 2`.
- `startTrip` insists on exactly three. A separate `startFetch(setup)` accepts one to three. So do the packing page's `checked()` and its slots. `lastFloor(t)` is `t.fetch?.to ?? T.floors`. `carryCost(t)` is the crowns in `log` from floors past the door; `goHome` takes it off when anybody is down.
- On a fetch's last floor `openDoor` adds `fetch.who` to `party` with 6 health and full wind. `answers()` then always offers a swap to them, even with somebody down: `spare()` says nobody then. If everybody else falls they get up by themselves, which `goRound` already does with anybody still standing.
- **Memory:** three new kinds in `FACT_KINDS`: `leftBelow` (to them, -15, a scar), `fetched` (to them, +15), `lostBelow` (to their friends, -12, a scar). Each needs a row in `memory/tuning.ts` `SCARS` and `WEIGHTS`, `memory/words.ts`, and `loyalty/tuning.ts` `MOVES`. The smaller fall for everybody else goes in through `given` points, as `felt` does. Deed `fetched` in `people/earned.ts`, with its one name.

**`lostBelow(game): Game`,** new, in `game/delve.ts`. In order: the grave; the knight out of `house.knights`, `busy`, `hurt` and `armoury.wearing`; their gear out of the armoury; the memory facts, with `were` as the game before; mourning for whoever looked up to them, **without** the `heroLeft` fact (give `putOnRecord` an option, `died: true`); if they grew up in the village (`grewUpAs`), their family told with `lose` in `game/souls.ts`, with a line of its own: `W.lost` there is about famine; the renown; the `died` line with name and house in `told`. **Never `sendAway`, `letGo` or `letFollow`:** those put them on the free list, and a rival would hire the dead.

It runs in this system's second step, `when: 'season'`. `delve` is before `ageing` and `contracts` in `SYSTEMS`, so if that empties the house, the two volunteers from the village come the same night, as they do now.

## B6. Files

**New:** `src/knights/ui/delveFarewell.ts` (the Monday page and "Not forgotten"), `src/art/knights/village/knightStone.ts`, `tests/knights/delveBelow.test.ts`.

**The delve:** `types.ts`, `delve.ts`, `house.ts`, `words.ts`; `screen/screen.ts` (the leave card, the fetch's top line and shouted doors, one to three slots); `screen/film.ts` and `scene.ts` (somebody lying by the loot who can get up; the torch put down; the slow clap). In `screen.ts`, `dress()` and `show()` look everybody in `pack.party` up in the trip, so **take away the plate of whoever was left or it throws**. `story()` and the end card need names from `folk`, not from the party. The doors page has room for three beside the doors and no more, which is why the fourth is only added as the last door opens.

**Small edits elsewhere**

| File | Edit |
|---|---|
| `game/undone.ts` | The line in B3. First in the list, only in the week it runs out |
| `game/onward.ts` | Refuse going on while somebody is below; `pitch` must never write over a `below` entry |
| `game/legs.ts` | Kind `'below'` like `'duty'` |
| `game/memory.ts` | The `died` option; `sellKnight` refuses `'below'` |
| `house/house.ts` | `letGo` counts only knights who aren't below against `HOUSE.fewest`, so the last one who could fetch them can't be sent away |
| `game/contracts.ts` | `whyNoTalk`: "Down the hole." |
| `game/feast.ts`, `pages.ts`, `poaching.ts` | Leave out whoever is below: no seat, not teaching, not tempted. Go through every reader of `house.knights` that doesn't ask `atHome` and decide each one. **Their wage is still paid** |
| `crier/*` | Kinds `leftBelow` (80), `fetched` (88), `lostBelow` (108). The face comes from the grave when the knight is gone |
| `game/hiring.ts`, `pages/pages.ts` | The graves' names in `known()` and in the pages' `others`, so they are never reused. No "met before" about them in `former.ts` |
| `ui/shell.ts` | After `nextWeek`, an unseen grave opens before the Crier |
| `ui/screens/entry.ts`, `stage.ts`, `knights.ts`, `infirmary.ts` | "Down the hole", greyed |
| `game/steward.ts` | `below` |
| Comments that say nobody dies | `crier/content.ts` (6), `house/supperWords.ts` (6), `quests/content.ts` (6), `quests/quests.ts` (144), `raids.ts` (2). Still true of quests, raids and sport: say so exactly |

**Words out, to pay for words in.** The goatherd's line and the door prizes go on a fetch. "Two to carry. No further" becomes the bandage picture and the crowns.

## B7. Edge cases

| Case | Answer |
|---|---|
| Only three knights in the house | Leaving isn't offered. It needs four |
| The house shrinks to one or two afterwards | Whoever is left can still go, and somebody new can be hired and sent |
| The others are away on a quest that week | The player chose that. Only being hurt brings the skeletons |
| Captain left behind | They are still captain, and nobody leads until they are back. If they die, the player picks a new one, as when a captain leaves |
| Sold, bid for, sacked, poached, sent on an errand | Refused: "Down the hole." His lordship doesn't pick them. A bid already waiting at court has that answer greyed out, with the same words |
| Quits on the leave card | Nothing has happened. It opens at the stairs |
| Quits just after leaving | Saved. It opens at the stairs with two |
| Week ends mid-trip with somebody down | From the stairs they come home **carrying** them, less the crowns from below. The step never leaves anybody |
| Week ends mid-fetch | In the last fight they hold, and if it is won they are fetched. Anywhere else the fetch failed. Then the date is checked, in the same week |
| Two left after leaving one, and both fall | Carried out with nothing. The one who was left is still where they were left |
| Raid, claim or his lordship's errand in the same week | The player chooses. That is the price |
| A named knight dies (Torra, Pip) | Same rules. Their id never comes back |
| A grave with a broken look | Drawn as a stone with a name |

## B8. Tests, and playing it

`delveBelow.test.ts`: **leaving is the only way to die**: 3,000 bot trips and 32 careers that never tap it have no deaths · at most one a trip, through the rules and not only the screen · never above the door · never offered for a fetch, a house of three, somebody under 18 or in the last home week · carrying costs exactly the crowns from below · after leaving one, one knight can't carry the other deeper · the date for every home week of two seasons · the fetch is open in its week even if the calendar changed after they were left · alive the week before, dead only as that week ends · fetched on the last day lives · brought up only if all are hurt · every way out of the house is refused while below · wage paid, no rest, no training · the dead are on no free list, no rival's roster, no hiring list · saves round trip at every stage, and one from PR A opens · the last knight's death brings volunteers.

The Crier test bans "dead", "dies" and "killed", so keep "did not come back up". Every new fact kind has words. The tests in A pass unchanged, except for the crowns when somebody is carried from below.

**Bots:** `delves` gains `'leaves'` (always leaves, always fetches) and `'abandons'` (never fetches). Extend `tourBots`' "lost against its will" to count deaths.

**By hand, both sizes,** from a save made by a script in the scratchpad: leave somebody; read the card aloud; see the lantern; play the stage without them; fetch them with "Bram gets up"; then the same again and let the week end, reading every page that follows. Two things to judge with your own eyes: **the leave card must be impossible to tap by accident on 568x320, and nothing within two pages of a death may read as a joke about it.** Look at that week's supper too.

**Docs:** delve.md ("Left behind"), house-game.md (undone list), balance.md, memory and loyalty docs if they list facts, ideas.md, quests.md only to say that nobody dies on a quest.

---

# PR C: the hand

Branch `claude/delve-hand`, on top of A or B. Title: "Let a knight trade a hand for a crown, and choose what goes on the end". Most of it is drawing.

## C1. Minute by minute

**Where.** On the stairs below the Black Door, with nobody down. The first time a house gets there with nobody down it is always there. After that, one chance in three each trip, on the first floor won below. At most once a season, never for a knight who has lost one already, never under 18, never on a trip where somebody was left, never on a fetch. Whoever went first on that floor is the one asked, if they have more than 4 health; if not, there is no wall. There are three things to be had in the whole game. After that the wall is only a wall.

**The picture:** a small hole in the wall with something gold in it, and teeth marks round the edge. It is a third button on the stairs, a picture with no words. It can be walked past. Tapping it opens:

> **There is a crown in the wall.**
> [ **Leave it** ]  [ **Reach in. It will cost the hand, for good.** · Torra · 500 crowns, 40 renown ]

So it takes two taps, and the price is on the button. It is never the gold button, and never under the thumb that opened the card. It does nothing for the first half second. It is saved, then shown: a clean snap, dark, a second of quiet, and Torra holding up the crown in the other hand. Flat pixel blood, as in the fights. **"Worth it," says Torra. They sit down.** Then the stairs as before. Torra has lost 4 health.

| | What | Worth |
|---|---|---|
| 1st | The Barrow King's crown | 500 crowns, 40 renown |
| 2nd | His rings, all eleven | 700 crowns, 25 renown |
| 3rd | His cat. It isn't dead. It has opinions | 60 renown, and a cat asleep on the mound for good |

The crowns and renown are paid when they get out, even if they are carried out, or the week ends at the doors: it is in the other hand, and nobody was brave enough to take it. They are never part of the pile, so carrying somebody doesn't cost them. The price was paid, so the reward is certain.

**At home, the same evening: "What goes on the end?"** Three pictures of Torra, one with each. One must be chosen, and it is for good.

| Button | Plus | Minus |
|---|---|---|
| **A hook** | Once a joust, what would have unhorsed them only cracks the shield. It is through the saddle | Archery 10 worse |
| **An iron hand** | Hits like 10 more strength in anything on foot, and down the hole | 6 slower in the same. It doesn't let go when it should |
| **A ladle** | Everybody at home gets 5 more rest a week. It is the soup | Hits like 4 less, everywhere |

And for all three, once: **defence 6 lower, piety 8 higher**, in both stats and ceilings. "Nothing frightens them now." With +10 loyalty, 60 xp and a name to choose: **"the Hooked", "Ironhand" or "of the Ladle"**. Losing a hand is the start of their best chapter.

**The Crier:** "{knight} is a hand down and a crown up" / "They say it was the bad one." Steward, once: **"In the melee we find them again. That thing swallowed."** A melee arm is "back on by supper" (`melee/words.ts`, about line 60), so this one needs that line.

## C2. Rules, data and files

- The wall has its own dice on the trip's seed, `wall`. The seed is fixed for the season and the trip can't be taken twice, so there is nothing to retry.
- `DelveState` gains `hand?: { season: number; taken: readonly ('crown' | 'rings' | 'cat')[]; choose?: string }`. `choose` is a knight who still has to pick. Until they do, the hole's page opens on the choice, and the notice says "Torra needs something on the end". If the week ends first, it is a hook.
- `Trip` gains `readonly wall?: { floor: number; what: string; who: string; taken?: true }`.
- **Look** (`src/art/knights/roster.ts`) gains `fitted?: 'hook' | 'iron' | 'ladle'`. A plain string: `figureKey` joins the look's values as text, so an object would make every fitting look the same to the cache. The look travels with a knight who changes house, so a rival's knight keeps their hook.
- **New:** `src/art/knights/fitting.ts` (the three, for the body and the portrait), `src/knights/people/fittings.ts` (the table above, and `asFitted(sport, stats, look)`), `tests/knights/fittings.test.ts`.
- **Where it works.** `asFitted` in `entrantOf` (`game/competitions.ts`, about line 92) and in the delve's `fighter`. It changes that day's numbers, never the knight's. The hook is an `Effect` with the rule `{ kind: 'turn', lance: 'rival', from: 'unhorse', to: 'crack' }` and `uses: 1`, added in `asJouster` (`tourney/sports.ts`), as the traits are. The ladle is in `game/legs.ts`: `restedBy`'s last argument, 5 less, if anybody with a ladle is at home. Two ladles are no better than one. Rivals with a fitting get the same.
- Losing defence can lower their overall rating, so lower `best[id]` in `game/ageing.ts` by the same, or they will think they are past it.
- Deeds `hook`, `iron`, `ladle` in `people/earned.ts`. Crier kind `hand` (78). Steward line `hand`.

**Drawing it.**
- It replaces the **shield hand** only. Weapons stay in the good hand, so every weapon pose is still true. A shield is strapped on over it.
- `body.ts` `gauntlet()` knows near and far, not which hand, and in the rider seen from the front near and far swap over. So pass which hand it is; don't guess from `far`. Callers: `body.ts`, `injury.ts` (lines 39 and 103); `iso/rider.ts` has its own hands.
- In the side view the shield arm is behind the body, shield and horse. The hook and ladle must reach past the edge of the shield by a few pixels, or nobody will ever see them.
- Portrait: at the bottom corner, held up. Painted in `portraitArt` for hired knights and laid over the fixed picture for named ones, the way the plume is. Both `likeness` in `joust/hud.ts` and `ui/faces.ts`.
- Check at: portrait, village, wagon, rider both ways, melee, pairs, pen, castle, popinjay, delve. Villagers and quest scenes have their own arms and are left alone.

## C3. Targets and tests

| Check | Target |
|---|---|
| The hand is offered, to a house that goes down every season | 1 to 3 times in 10 seasons |
| A knight with each fitting, against the same knight with both hands, over the next two seasons | Wins within 2 in 100 either way in their usual events. The hook best in the joust, the iron hand best on foot |
| Titles in `tourBots` | Unmoved for sensible houses |

Leave its treasures out of every pay check in A.

`fittings.test.ts`: **no hand is ever lost without the button**, in 3,000 bot trips · once a season, once a knight, three a house · never under 18 · the week step never takes one · paid once, however they get out · the stats change once, however often it is loaded · the hook saves once a joust · the ladle helps those at home and only once · three different `figureKey`s · which hand is right in the side view and both ways on a horse (compare pixels on that side) · portraits differ for a named and a hired knight.

**By hand:** the wall, each fitting, and a joust and a fight on foot with each. **Docs:** delve.md ("The hand"), character-design.md (which hand, and that it is for good), balance.md.

---

# Bible entries

**PR A,** two rows in the decision log:

| 2026-12-31 | A knight can die in the dungeon only by being left behind on the deepest floors, below the Black Door, at most one a trip | Leon |
|---|---|---|
| 2026-12-31 | A knight can lose a limb for good only from a choice whose price is written on the button, at most once a season | Leon |

And in the paragraph "a knight can die, rarely" (line 121): **Decided** (31 December 2026), with both rules in one line, and "Not built yet, so today nobody dies."

**PR B:** that last sentence becomes how it works, in two lines. **PR C:** the open question "Which events can cause permanent injuries" is answered for the dungeon, and stays open everywhere else.

Everything else in this spec goes in as **Draft**.

# For Leon

The builders go ahead with the answer in brackets.

1. The hole can be done once a season. (Yes, so it's a treat and not a wage. It is also the easiest thing to change if once isn't enough.)
2. Below the Black Door, carrying somebody home costs the crowns you found down there. (Yes. Without a price nobody would ever leave anybody.)
3. Under-18s can go down, but can't be left there or lose a hand. (Yes. That covers your own pages. Pip is 18 by then, so Pip can die down there.)
4. The wall has three treasures in a whole game, not one a season for ever. (Yes. Otherwise half the house has a hook by season 10.)

# Order of work

**A:** 1. `hard`, `pays` and the house numbers, with bots. 2. The system, settling and saving, with tests. 3. The screen's options and the page. 4. The mound, the menu and the Crier. 5. The career survey, docs, playing it.

**B:** 1. Leaving, carrying and the date. 2. Fetching, with bots until the targets hold. 3. Dying, and everything that must leave them out. 4. The village: lantern, stone, page, Crier. 5. Survey, docs, playing it.

**C:** 1. The wall and the fittings' numbers, with bots. 2. The drawing. 3. The choice, the Crier, docs, playing it.

One open pull request each.
