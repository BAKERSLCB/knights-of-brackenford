# The chariot race and the two-a-side fight, as a prototype

**Reference only.** Nothing in the game may import from this folder, and nothing here is tested or type-checked. It is the moving mock-up
Leon saw in December 2026. The rules are real and tuned. The code is dense because it was written to be thrown away: port the
ideas and the numbers into the Knights folders in the repo's own style, and don't copy the files across.

Delete this folder when both are in the game ([the build order](../tour-steps/README.md)).

## See it move

```bash
npm run dev
```

Then open `http://localhost:5173/docs/knights/match-prototype/index.html`, at 844×390. `?seed=7` gives the same rivals each time.

## What is here

| File | What it is |
|---|---|
| `race/rules.ts` | The whole chariot race with no drawing: four carts, three laps, six turns. Its numbers are `race/tuned.json` |
| `race/track.ts` | The drawing: the whole track in view, the carts, crashes, people thrown out, and the names of your choices where they happened |
| `race/survey.ts` | All 432 builds against each other, 20 seconds. `crews.ts` and `classes.ts` do the same for who is on board. `tune.ts` is how the numbers were found |
| `fight/rules.ts` | Two against two, with no drawing. Its numbers are `fight/tuned.json` |
| `fight/scene.ts`, `fight/survey.ts` | The drawing, and every weapon, armour and order against each other, 35 seconds |
| `main.ts`, `index.html`, `stage.ts`, `squad.ts` | The page round them |

```bash
npx vite-node docs/knights/match-prototype/race/survey.ts
npx vite-node docs/knights/match-prototype/fight/survey.ts
```

## What it leaves out

Sound, saving, owning anything, injuries, horses dying, and everybody but five of the house's knights. The joust that was beside them is in the game already.
