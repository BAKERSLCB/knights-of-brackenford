# Handover

**Where the work stands on 31 December 2026,** and what to do next. For whoever picks it up: a person, or an AI agent in a new session.

All completed dungeon work through PR B is on `main`: [#367](https://github.com/BAKERSLCB/knights-of-brackenford/pull/367), [#368](https://github.com/BAKERSLCB/knights-of-brackenford/pull/368) and [#369](https://github.com/BAKERSLCB/knights-of-brackenford/pull/369). The [phone playtest](https://bakerslcb.github.io/knights-of-brackenford/) publishes from `main`; check the latest Pages deployment for the version served.

## Start here

1. [CLAUDE.md](../../CLAUDE.md): what goes in which folder. [AGENTS.md](../../AGENTS.md): how work gets checked and merged.
2. The [game bible](bible.md): what the game is, and what Leon has decided. Only Leon changes something marked Decided.
3. [What next](ideas.md): twenty ideas, ranked, with the ones already built marked.
4. The page in this folder for the part you are changing.

Use Node 22. `npm ci`, then `npm run dev`, and open `http://localhost:5173/`.

**To carry on with an AI agent,** ask it to read this handover and pick up the next open issue from the current plan.

## What was just built

The aim was to make it a sports game first, with a silly medieval sports culture, and then to bring in quests, dungeons and brutality.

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

**It is in the real game,** from week 5 of the second season: the mound behind the keep. Somebody can be left down there below the Black Door, and if nobody goes back for them they don't come back up. That is the only way anybody of yours can die. The lab is still at `#delvelab`.

| Step | State |
|---|---|
| The lab: rules, art, screen, bots ([delve.md](delve.md)) | Done |
| **PR A:** in the real game, once a season, with your own knights | Done ([in a real house](delve.md#in-a-real-house)) |
| **PR B:** leaving somebody behind, and going back for them | Done, merged in #369 ([left behind](delve.md#left-behind)). Different from the plan in two numbers, which that page gives |
| **PR C:** trading a hand for something worth having | Built for [#375](https://github.com/BAKERSLCB/knights-of-brackenford/issues/375). [The hand](delve.md#the-hand) and [its numbers](balance.md#the-hand) |

[The plan](delve-plan.md) covers what the player sees, the numbers, the files and the tests for each. Its numbers are first guesses for the bots to correct.

**Still weak in the lab:** which door you pick matters less than who you send first. The rest is under "Still off" in [delve.md](delve.md#whether-its-worth-thinking).

## What next, in order

1. **Watch two people play.** Give them a phone, say nothing, and watch the first four weeks. Everything so far was judged by scripts, bots and reading.
   [What to look for](first-ten-minutes.md#how-to-tell-if-it-works).
2. **Try [the hand](delve.md#the-hand).** On the stairs below the Black Door, check that the price is clear before you decide, and that you can tell the three fittings apart in a fight.
3. **[The Long Table](ideas.md#the-long-table):** the last night of the season, with the cup, the awards and the goodbyes.
4. **[The Boast](ideas.md#the-boast):** two old men say you'll finish sixth, and you swear otherwise.
5. **[Something took the goose](ideas.md#something-took-the-goose):** quests that end in a fight you watch.

The rest of the list is in [ideas.md](ideas.md#the-list).

## Waiting for Leon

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
- **A crash in the test version of Safari,** now and then, going from the village to a stage. Nobody knows yet whether a real iPhone does it ([#362](https://github.com/BAKERSLCB/knights-of-brackenford/issues/362)).
- **A slow test.** `tests/knights/gameBots.test.ts` has a limit of 120 seconds and has gone over it once on GitHub. If it fails for time alone, raise the limit.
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
