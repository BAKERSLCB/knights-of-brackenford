# The King’s Steeplechase

**Draft for [#419](https://github.com/BAKERSLCB/knights-of-brackenford/issues/419).** Try `#fairlab?event=race&seed=11`. Pip borrows a horse here. No house, real stable, calendar, injury, prize or save is involved.

Pick a horse and race Torra and Bram. Each stretches the lead by the number of lengths beside their lane. Five calls cover five hundred yards. The one with the most lengths wins. Level on the line means a shared place.

- **Mist** runs fastest on the bend and in the home straight. She only has four breath.
- **Pudding** has six breath and jumps fences well.
- **Bramble** has five breath and likes a muddy ford.
- **Ease up** to recover one breath. A sure crossing gives up to four lengths. A push gives up to eight and uses up to two breath. The percentage on the button is the chance of pulling it off. A stumble costs the breath and gains nothing. Low breath, rough ground and pushing twice in a row each lower the chance.
- **Torra** charges early. **Bram** likes a ford and keeps an eye on the finish. Everyone uses the same rules. Each new draw changes the order out of the gate, the going and the rolls at each stretch. Changing a call leaves the rivals and the course alone.

## Try the finish

On draw 11, take Mist. Wade, jump, cut inside and ease up. You pass Torra and draw level with Bram by the home straight. Hold pace, then try the same draw and sprint instead. Watch where the noses finish. Now take Bramble and push at every opportunity. See where it goes wrong.

Was there a moment you wished you had saved your horse? Would you try the same course with another mount? Compare the calls here with the [chariot race](chariots.md), where orders end at the start.

## What the bots found

First or joint first in 5,000 draws per horse, in percent. The first plan checks the chance of a good jump and saves for a sprint. It cannot see the rolls.

| Plan | Mist | Pudding | Bramble |
|---|---:|---:|---:|
| Read the ground | 59.5 | 42.9 | 41.8 |
| Always push | 6.3 | 10.1 | 5.4 |
| Always ride steadily | 5.7 | 11.9 | 11.9 |
| Save everything for the sprint | 11.2 | 5.0 | 5.0 |

Run `RACE_SURVEY=5000 npx vite-node tests/knights/fairRaceBots.ts`. Mist does especially well on a clear bend. These are draft numbers for comparing approaches. Some courses are unwinnable even with a different mount. A player testing the choices can move to a new draw.

The event lives in `src/labs/knights/fair/race/`. The art lives in `src/art/knights/fair/`. See `tests/knights/fairRace.test.ts` for the last sprint, a stumble and the cost of every available call.
