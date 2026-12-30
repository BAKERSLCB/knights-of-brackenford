# Close combat

A 7.2-second review of the same paired poses used in house and practice melees. The close-up gives the fighters more space, slower footwork and time to follow the helmet. The field chooses moves from each recorded blow.

1. Open `/duel/#bram` in the review build. Tap **Duck**, then advance one frame at a time. The axe passes across the forearm with the glove around the handle.
2. Pause at a contact and switch knights. Torra faces Hesper so the opponent always carries a shield. **Random recruit** rolls a real applicant. The address retains the roll, for example `/duel/#recruit?seed=29`.
3. **Play melee** puts the selected fighter first on your team. Sound the horn without changing positions to watch the seeded opening. Coaching and changes of formation still affect the fight.

The viewer is built separately so the game need only load the shared combat art. To serve both from this checkout, start with an empty output directory.

```sh
OPEN_HOUSE=1 VITE_APP_ENV=pages BASE_PATH=/ npm run build
bash clashes/build.sh dist/duel
node_modules/.bin/vite preview
```

Check the cast, moving contact points, helmet release and missed cuts with `node_modules/.bin/vite-node clashes/qa.mjs`. Check the viewer types with `node_modules/.bin/tsc --noEmit -p clashes`. Use `node_modules/.bin/vitest run tests/knights` for the shared artwork and field.
