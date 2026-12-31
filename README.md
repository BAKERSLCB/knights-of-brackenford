# Knights of Brackenford

A pixel-art management sim for phones where you run a house of knights. Hire and train
them, build the village around your keep, and send them to tourneys, where you make the
calls as they ride. TypeScript, drawn on a canvas, with no game engine. The name is a placeholder for now.

**Play it:** [bakerslcb.github.io/knights-of-brackenford](https://bakerslcb.github.io/knights-of-brackenford/),
updated on every merge to `main`.

[Play Torra’s season](https://bakerslcb.github.io/knights-of-brackenford/#storylab) in eight practice chapters without using a save slot. In **The joust**, tap **Set shield** on all three passes. Then open **The Crier** and look for Beatrix’s reply.

**Where it stands:** in development. To play on your own
computer, run `npm run dev` and open
[localhost:5173](http://localhost:5173/). It began as a fork of
[NRL Sim](https://github.com/BAKERSLCB/nrl-sim), a rugby league club sim. That game was deleted from
here on 30 December 2026, and `bc31b1b1` is the last commit that has it.

- [Handover](docs/knights/handover.md): where the work stands, and what to do next
- [Game bible](docs/knights/bible.md): what the game is, and what has been decided
- [Cut-over plan](docs/knights/cutover-plan.md): how it got here from rugby, and what's next
- [What next](docs/knights/ideas.md): ideas nobody has decided on, ranked
- [All the Knights docs](docs/knights/): the rules and numbers for each part
- [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md): what goes where, and how work moves

## Develop

Use Node 22, the version CI runs.

```bash
npm install
npm run dev                   # http://localhost:5173 (add `-- --host` to open it on a phone on the same Wi-Fi)
npx vitest run tests/knights  # the Knights tests
npm test                      # every unit test
npm run build                 # typecheck + production build into dist/
```

The [phone checks](docs/knights/story-playtest.md#repeat-the-checks) cover the first day, the opening weeks and saved moments from two seasons. Set `E2E_SEASON=1` for an extra run from one winter to the next in a single slot.

## The labs

[Try the six event prototypes](https://bakerslcb.github.io/knights-of-brackenford/#fairlab). Change a call with **Same draw** and use **Play notes** to keep a verdict. **Wagon & yard** leads to the other practice screens.

Each part of Knights can also be tried on its own. Run `npm run dev` and open one of these.
Nothing in a lab is saved, and labs never open in a release build.

| Address | What it is |
|---|---|
| [`/#storylab`](http://localhost:5173/#storylab) | [Torra’s season](docs/knights/story-playtest.md). Play eight chapters from a boast to a farewell without opening a saved house |
| [`/#wagonlab`](http://localhost:5173/#wagonlab) | [Compare five wagons](docs/knights/wagon-lab.md) or [try the week-six departure](http://localhost:5173/#wagonlab?week=6) in a practice house |
| [`/#fairlab`](http://localhost:5173/#fairlab) | [The Trial Grounds](docs/knights/fair.md). Six events, repeatable draws and play notes |
| [`/#yardlab`](http://localhost:5173/#yardlab) | [Practice yard](docs/knights/yard.md). Raise a horse, train a companion, track a stray and sell to returning merchants |
| [`/#knightslab`](http://localhost:5173/#knightslab) | The knights: art, animations and colours |
| [`/#knightslab?view=village`](http://localhost:5173/#knightslab?view=village) | The village: place buildings and watch knights use them (`&town=full` for a busy one) |
| [`/#joustlab`](http://localhost:5173/#joustlab) | Ride a joust, one call at a time (`?left=torra&right=bram&seed=12`) |
| [`/#questlab`](http://localhost:5173/#questlab) | A quest board, a house of eight and a Next week button (`?seed=12`) |
| [`/#recruitlab`](http://localhost:5173/#recruitlab) | Knights for hire (`?view=gallery` for a crowd) |
| [`/#contestlab`](http://localhost:5173/#contestlab) | The odd contests: pies, dragons, poetry and hats |
| [`/#delvelab`](http://localhost:5173/#delvelab) | The hole under Barrow Hill: a first dungeon, deeper or home (`?seed=12`) |
| [`/#chariotstudylab`](http://localhost:5173/#chariotstudylab) | Bram, Pip, a milestone and a haystack: ten seconds of animation to slow down and step through (`?t=5.2&speed=0.25`) |
| [`/#letterlab`](http://localhost:5173/#letterlab) | Letters from the rival houses, and how to answer them |
| [`/#ransomlab`](http://localhost:5173/#ransomlab) | [Ransom Day](docs/knights/ransom.md), a melee and two sides of the bargaining table (`?seed=8&side=right&case=broke`) |

The same seed always gives the same result, so an address is enough to show someone what
you saw. `src/labs/knights/route.ts` has the full list.

## Balance

Bots play thousands of competitions, contests, quests and seasons to check that each is worth doing:

```bash
TOURNEY_SURVEY=80 npx vite-node tests/knights/tourneyBots.ts
QUEST_SURVEY=300 npx vite-node tests/knights/questBots.ts
CONTEST_SURVEY=2000 npx vite-node tests/knights/contestBots.ts
HOUSE_SURVEY=200 npx vite-node tests/knights/houseBots.ts
```

The results are in [competitions.md](docs/knights/competitions.md),
[quests.md](docs/knights/quests.md) and [house.md](docs/knights/house.md).

## Phone apps

The same build runs as a sideloaded [Android test app](docs/android-test-build.md) and an
[iPhone one](docs/ios-test-build.md).
