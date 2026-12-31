# What a phone loads on the first day

**Draft · #404** · In the [opening](first-ten-minutes.md), the first joust comes before the other events. Fetch that field when the player opens the event. The joust still arrives with the competition page. Prize giving for a finished event needs no field.

## A cold start on the Pages path

These are cumulative bytes from the same week-one save on both builds. The second column is `ecffda1d`. The third changes only the work for #404. Both 844×390 with safe areas and 568×320 gave the same counts on Chromium with Larger text, muted sound and reduced motion.

| Point reached | Before | After | After, scripts and styles | After, pictures and fonts |
| --- | ---: | ---: | ---: | ---: |
| Entry files named in the HTML | 3,845 | 3,869 | 3,869 | 0 |
| Title | 953,187 | 876,344 | 789,827 | 86,517 |
| Village | 953,187 | 876,344 | 789,827 | 86,517 |
| Choosing a rider | 1,037,492 | 960,627 | 860,499 | 100,128 |
| First call in the lists | 1,262,231 | 1,026,543 | 926,415 | 100,128 |

The first pass took no more files. The walk to it saved 235,688 bytes (18.7%) and fell from 82 files to 71. The full build, including every lab, went from 1,446,916 to 1,371,626 bytes of gzipped scripts and styles. That is still 1,339 KiB against the 1,220 KiB warning in `scripts/perf-budget.json`. New features, the base path, browser and build tools can all move these figures.

We count each distinct requested local file once. We gzip each script and sheet separately, as in `scripts/bundle-size.mjs`, and take media at its stored size. The walk excludes the HTML, manifest, headers and transport overhead. It measures the work on the route. Wall time, radio traffic, memory use and the cause of #362 are separate questions.

## Repeat it

The regular `npm run e2e:webkit` walk logs **Cold** for the title, village, entries and first call. It fails if a lab book or one of the other fields travels with them. It still plays all four weeks. For the same Pages path as the table, run these from the project root with Node 22 and the checked-in dependencies.

```sh
BASE_PATH=/knights-of-brackenford/ npm run build
node scripts/bundle-size.mjs
BASE_PATH=/knights-of-brackenford/ npx vite preview --port 4198 --strictPort
```

In another terminal, point the walk and the size check at that very build. Set `E2E_CHROMIUM_PATH` to a Chromium executable for comparison, or leave it unset for Playwright WebKit.

```sh
E2E_URL=http://localhost:4198/knights-of-brackenford/ E2E_FIRST_DAY_DIST=dist npm run e2e:webkit
```

The opening fixture uses seed 7000 and the house Bot before the boast, supper and Hall sections. In a fresh profile, **Carry on**, **Build**, **Place**, tap the notice and **Ride**. Tap the first call. The score is 0–2. An external URL with no matching directory skips measurement and keeps the playtest.

## How the game loads each field

- `vite.config.ts` leaves small stat and menu pictures and starting expressions eligible for Vite’s usual inlining. Other pictures have their own URLs. The art and names stay the same.
- Keep the imports for each field inside its `forSport` loader in `ui/screens/contest.ts`. A quest [postcard](postcards.md) brings its painting with the quest board. A marksman, a jouster and a prize winner can all make cards without fetching the quest scenes.
- The shell waits for the selected field before opening the page. A later tap or closing the house cancels that visit. The loader must leave the save alone. Some fields run a race or a fight as soon as they open.
- To check a slow file, pause a cold race script in the browser, open Settings and resume the request. Settings should stay open with the same purse and no new call. A failed request while offline should leave the contest on the notice. Try it again when connected. If the site is up but the file has gone, **Reload** brings the house back in the new edition.
