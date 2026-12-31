# Handover

**Where the work stands on 31 December 2026,** and what to do next. For whoever picks it up: a person, or an AI agent in a new session.

[Play a house](https://bakerslcb.github.io/knights-of-brackenford/) · [Pip’s rematch](https://bakerslcb.github.io/knights-of-brackenford/#storylab?story=pip) · [Torra’s season](https://bakerslcb.github.io/knights-of-brackenford/#storylab)

In practice, start with **Automatic**, then repeat with **Defense**. **Aim high** on every pass and go straight through the tent. Watch the second pass against Jocelot. Reload to pick a chapter without touching a saved house. The phone playtest publishes from `main`.

## Start here

1. [CLAUDE.md](../../CLAUDE.md): what goes in which folder. [AGENTS.md](../../AGENTS.md): how work gets checked and merged.
2. The [game bible](bible.md): what the game is, and what Leon has decided. Only Leon changes something marked Decided.
3. [What next](ideas.md): twenty ideas, ranked, with the ones already built marked.
4. The page in this folder for the part you are changing.

Use Node 22. `npm ci`, then `npm run dev`, and open `http://localhost:5173/`.

**To carry on with an AI agent,** ask it to read this handover and pick up the next open issue from the current plan.

## What was just built

[Train for the rematch, #396](https://github.com/BAKERSLCB/knights-of-brackenford/issues/396) follows Pip from his first fall to the next spring.
The [short route](rematch.md) has the calls and scores. The [longer check](rematch.md#one-house-on-two-phones) moves one real house during the semi-final. The choices below are Draft.

| In the house | Where to look |
| --- | --- |
| [Training](house.md#training-for-a-rematch) and [the last pigeon](crier.md#the-last-pigeon) | Choose a lesson from week five. Check the change alongside the rival on the rider card. After a stage, see who passed whom. |
| [Gerald](beasts.md#gerald-the-unbeaten) | Visit Lady Blunt’s Beast Pen from season two. Try the net twice and read the odds. |
| [The reminder](homecoming.md#coming-back-to-a-house) and [house files](save.md#carry-a-house-to-another-phone) | Come back after eight hours. A rescue or unfinished contest takes precedence. On the title, export a house and import it into an empty slot. |
| [The first day](first-day-load.md) | Measure through the first pass. The other fields load as needed. The full game is still over the existing size warning. |

### Torra’s season

[The season stories](https://github.com/BAKERSLCB/knights-of-brackenford/issues/371) follow a knight through a good year for her and a rotten one for her house. [Repeat the walk](story-playtest.md) or [check the numbers](balance.md#season-stories).

| Part | What to try | PR |
|---|---|---|
| [The Long Table](season.md#the-long-table) and [the Boast](season.md#the-boast) | Swear a finish from the second spring. Let the herald settle it. Give a knight the award. | [#382](https://github.com/BAKERSLCB/knights-of-brackenford/pull/382), [#385](https://github.com/BAKERSLCB/knights-of-brackenford/pull/385) |
| [Supporters](joust-screen.md#three-people-and-a-dog-draft) and [the sporting press](crier.md#the-sporting-press) | Compare your first following with a later win away. Read the rival’s answer. | [#383](https://github.com/BAKERSLCB/knights-of-brackenford/pull/383), [#387](https://github.com/BAKERSLCB/knights-of-brackenford/pull/387) |
| [The Hand](delve.md#the-hand) and [the goose](quests.md#something-took-the-goose) | Walk away from the wall or choose a fitting. Watch or skip a wooded quest ending. | [#384](https://github.com/BAKERSLCB/knights-of-brackenford/pull/384), [#381](https://github.com/BAKERSLCB/knights-of-brackenford/pull/381) |
| [Hall of Legends](house.md#the-hall-of-legends) | Ride a farewell for a retiring knight and hang their portrait. | [#388](https://github.com/BAKERSLCB/knights-of-brackenford/pull/388) |
| [Ransom Day](ransom.md) | A separate experiment. Repeatedly capturing weaker rivals pays too well to put it in a house. | [#386](https://github.com/BAKERSLCB/knights-of-brackenford/pull/386) |

An earlier gear query could change the next house’s purchase. [#390](https://github.com/BAKERSLCB/knights-of-brackenford/pull/390) fixes it. Compare the same horse rules on both sides in bot surveys.

### Earlier work

| What | Pull request |
|---|---|
| Pages hold up: the steward stays out of the way, and the village no longer saves all the time | [#348](https://github.com/BAKERSLCB/knights-of-brackenford/pull/348) |
| The phone buzzes when somebody gets hit | [#349](https://github.com/BAKERSLCB/knights-of-brackenford/pull/349) |
| Every house has a proper name, and yours is the one you typed | [#350](https://github.com/BAKERSLCB/knights-of-brackenford/pull/350) |
| Winning the season gets a parade and the front page | [#351](https://github.com/BAKERSLCB/knights-of-brackenford/pull/351) |
| Sound in every contest, and a melee you can follow | [#352](https://github.com/BAKERSLCB/knights-of-brackenford/pull/352) |
| "Win all three and the season is yours", a page for a new signature move, and a line from whoever lost | [#353](https://github.com/BAKERSLCB/knights-of-brackenford/pull/353) |
| Fewer pages between you and the event on a stage day | [#354](https://github.com/BAKERSLCB/knights-of-brackenford/pull/354) |
| Reading your rival in the joust is worth more | [#355](https://github.com/BAKERSLCB/knights-of-brackenford/pull/355) |
| The first dungeon, as a lab | [#356](https://github.com/BAKERSLCB/knights-of-brackenford/pull/356) |
| The ranked list of ideas | [#357](https://github.com/BAKERSLCB/knights-of-brackenford/pull/357) |
| Dungeon fights: half as long, with a better question, and the plan for the real game | [#365](https://github.com/BAKERSLCB/knights-of-brackenford/pull/365) |

Merged alongside, from other sessions: harder one-against-one fights ([#359](https://github.com/BAKERSLCB/knights-of-brackenford/pull/359)), the [seven silly trophies](trophies.md)
([#361](https://github.com/BAKERSLCB/knights-of-brackenford/pull/361)), a chariot animation study ([#363](https://github.com/BAKERSLCB/knights-of-brackenford/pull/363)) and evener tour events
([#364](https://github.com/BAKERSLCB/knights-of-brackenford/pull/364)).

## How far the dungeon is

**Barrow Hill opens in week five of the second season.** Look for the mound behind the keep. If you leave an adult knight below the Black Door, go back in time or lose them for good. The lab is still at `#delvelab`.

| Step | State |
|---|---|
| The lab: rules, art, screen, bots ([delve.md](delve.md)) | Done |
| **PR A:** in the real game, once a season, with your own knights | Done ([in a real house](delve.md#in-a-real-house)) |
| **PR B:** leaving somebody behind, and going back for them | Done, merged in #369 ([left behind](delve.md#left-behind)). Different from the plan in two numbers, which that page gives |
| **PR C:** trading a hand for something worth having | Built for [#375](https://github.com/BAKERSLCB/knights-of-brackenford/issues/375). [The hand](delve.md#the-hand) and [its numbers](balance.md#the-hand) |

[The plan](delve-plan.md) covers what the player sees, the numbers, the files and the tests for each. Its numbers are first guesses for the bots to correct.

[The bell and the notebook](delve.md#the-bell-and-the-notebook) make the two doors a choice. Check how often parties find the Hand. Fewer parties reached the wall with all three still standing in the [paired runs](delve.md#matched-door-choices--draft). The price is unchanged.

The [golden shovel](delve.md#the-golden-shovel) belongs to the deepest party home for a season. Ties share it. It pays no points, renown or crowns. Rivals can record a trip before the player’s first one in week five.

## What next, in order

1. **Watch two people play.** Give them a phone, say nothing, and watch the first four weeks. Everything so far was judged by scripts, bots and reading.
   [What to look for](first-ten-minutes.md#how-to-tell-if-it-works).
2. **Compare the [two rides](rematch.md#two-rides).** Ask what changed for Pip. Then see if the player spots the other house level on points and remembers that after a night away.
3. **Try [the hand](delve.md#the-hand) on a phone.** Check whether the price is clear before you decide. In the lists, can you spot the fitting, read the tell and catch the song?
4. **Come back the next day.** Ask who earned a portrait and why. Record the player’s own words. The scripts can check that Torra’s results are true. Only people can tell us if they care.
5. **Compare the goose separately.** The campaign still opens Quests in week five. Keep the [week-three version](quests.md#something-took-the-goose) in the lab until it has been tried.

The rest of the list is in [ideas.md](ideas.md#the-list).

## Waiting for Leon

**[Six event trials](https://bakerslcb.github.io/knights-of-brackenford/#fairlab).** Try each twice on the same draw. Copy the verdicts from **Play notes** before leaving. See [the comparison](fair.md) and [#410](https://github.com/BAKERSLCB/knights-of-brackenford/issues/410). The campaign keeps its current events while Leon tries them. **Wagon & yard** also opens the [wheelwright](wagon-lab.md) and the [practice household](yard.md) in separate tabs.

**The dungeon.** The builder goes ahead with the suggestion unless Leon says otherwise.

| Question | Suggested |
|---|---|
| How often can you go down? | Once a season |
| Does carrying somebody home from below the Black Door cost the crowns found there? | Built as half of them. All of them made the hole worse to play |
| Can under-18s be left behind or lose a hand? | No. Both choices are for adults only |
| How many treasures are worth a hand? | Three in the whole game. The crown, eleven rings and a cat |

**Everything else.** These do need an answer first:

- How much luck should be left in a joust?
- Do any of the seven house names want changing?
- May a boast that fails cost renown?
- May a tame beast turn up in the first season?
- How silly may a sponsor make your knights look?
- The game's real name ([#35](https://github.com/BAKERSLCB/knights-of-brackenford/issues/35)). The app ids and icon wait for it ([#36](https://github.com/BAKERSLCB/knights-of-brackenford/issues/36)).

Most pages in this folder also end with "Open, for Leon".

## Loose ends

- **Not tried on a real phone.** The recent work was played in a browser at phone size, 844×390 and 568×320.
- **Village to stage in WebKit.** [#362](https://github.com/BAKERSLCB/knights-of-brackenford/issues/362) is open. We saw no crash in 240 crossings on two builds and two rendering paths. The cause and any impact on iPhone are unknown. [Repeat the walk](phone-comfort.md#from-the-village-to-a-stage) and keep a trace if it happens.
- **A slow test.** The 48-season economy check in `tests/knights/gameBots.test.ts` now uses the suite’s 180 seconds. The earlier override timed out at 120 on a GitHub runner. Every seed and check stays in the run.
- **The stud book is not on `main`.** Branch `handover/raise-a-champion` has a big playable draft about breeding horses, a farm year and a workshop, with its own guide in
  `prototypes/stud-book/`. It was started before the rugby game was removed, so it is over 400 commits behind and clashes with `main` in about 50 places. Take ideas from it, or
  bring parts across. Don't merge it whole.
- **Old issues.** Some look finished but are still open: [#38](https://github.com/BAKERSLCB/knights-of-brackenford/issues/38), [#40](https://github.com/BAKERSLCB/knights-of-brackenford/issues/40)
  and [#42](https://github.com/BAKERSLCB/knights-of-brackenford/issues/42) (removing rugby), and [#272](https://github.com/BAKERSLCB/knights-of-brackenford/issues/272) (the travelling season).
  Check each against its "done when" line, then close it.
- **Old branches.** There are about 250, nearly all merged. They do no harm.

## Repository transfer and future account moves

The repository moved to `BAKERSLCB/knights-of-brackenford` on 31 December 2026. The new Pages origin is `https://bakerslcb.github.io/knights-of-brackenford/`; saved houses on the previous origin do not move automatically. The Stud Book remains a separate prototype, not a live game update.

1. **Transfer it** in Settings, at the bottom. Issues, pull requests and branches come along, and GitHub redirects the old repo links.
2. **Keep the repo's name,** or the address of the live game changes twice.
3. **The live game moves** to the new account's `github.io` address, and the old one stops. Check that Settings → Pages still says "GitHub Actions", then run "Deploy to GitHub Pages" by hand
   from the Actions tab. Games saved in a browser stay with the old address.
4. **Reconnect Vercel.** It makes the preview for each pull request.
5. **Check the four Android signing secrets** are still there. Their names are in [android-test-build.md](../android-test-build.md).
6. **Update the links** that say `ch-leon`. Start with `README.md`, `AGENTS.md`, `CLAUDE.md` and `.github/workflows/pages.yml`.
7. **Give the AI tools access** to the repo in its new home.
