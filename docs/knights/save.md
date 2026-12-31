# The house save

Step A3 of the [cut-over plan](cutover-plan.md). Code: `src/knights/save/`. Tests:
`tests/knights/save.test.ts`. The title opens a slot and the house shell saves changes as you play.

## What it promises

- **Three slots,** saved automatically. A new house only ever goes in an empty slot.
- **[Coming back](homecoming.md#coming-back-to-a-house)** uses the selected slot’s last successful save. Import starts
  that clock on this phone. The steward needs no extra key or section.
- **Two saves per slot.** Each save replaces the older of the two, so a write that fails or is
  cut short leaves the last good one. If the latest is damaged, the one before opens and
  `recovered` is true. If both are damaged, nothing opens and nothing is changed.
- **A save from a newer game is refused,** and left as it is.
- **One tab at a time.** A second tab can look at a house but not open or delete it.
- **Nothing else in the browser's storage is touched,** such as a save from NRL Sim. Every key starts `brackenford-save-`.
- **Nothing throws** for bad saves or bad storage. Each call returns `ok`, or a `reason` and a
  `message` to show the player.

## Carry a house to another phone

**Draft, [#400](https://github.com/BAKERSLCB/knights-of-brackenford/issues/400).** Return to the title after the house has saved. Open **House files**.

1. On the old phone, choose **Export** under your house. Look in Downloads for a JSON file named for the house, season and week. In the app, choose where to save it in the phone’s file sheet.
2. Take that file to the other phone. In **House files**, tap **Import** under an empty slot. Check the banner, house, date, purse, roster and week. **Cancel** goes back without writing.
3. Tap **Import to slot …**, then **Carry on**. Keep the file until you’ve played a turn and reopened the house. The two copies go their own way after that. Export again when you want another backup.

The game keeps the transfer local. Anyone with the file can read its names and history. Only open a copy you trust. Sound, text size, other houses and open tabs stay on the original phone. A change of web address leaves local saves behind. To make a file you need a copy of the game with **House files** that can still see the original house.

If the picker does not appear, check file permissions and try a regular browser window on the same device and address. If Downloads is empty, allow downloads and try again. Keep the original browser data until you have the file. The game can ask a browser for a download but cannot tell whether the player kept it. All three slots full on the other device? You can still export. Import never offers to replace a house.

### What the file holds

- `HouseSaves.copy` reads just the chosen slot. It gives back the newest sound save unchanged. The card warns you if it must use the previous one. A newer version in either copy stops the export.
- The file is the ordinary `brackenford-house` save with its version, date and checksum. Its checksum catches damage. It does not say who made the file. No upload or account is involved.
- The picker checks the 5 MB limit before reading. It checks the envelope, the original game sections, the roster including wages and experience, the accounts and any riders waiting to play. It opens older sections in memory, compares the name, colours and week to the cover and makes the preview from the resulting house. Unfamiliar plain sections travel with it.
- Only the final tap calls `start`. It checks the slot again under the usual writer lock, begins a fresh pair of revisions and reads both back before reporting success. A failed start only cleans up copies it still recognises as its own. Where Web Locks are missing, the same checks for a changed slot as ordinary saves apply. Local storage cannot make writes in two separate tabs atomic.
- The [browser check](../../scripts/e2e-webkit/house/files.mjs) exports the unfinished week 14 lists, cancels the first import in a fresh profile, imports, compares every section and reopens after one call. Chromium at 844×390 and 568×320 also exercised the browser download and picker. The native file sheets and a physical phone still need a try.

## How to use it

```ts
const saves = new HouseSaves({ checks: { house: checkHouse, competitions: checkCompetitions } });

saves.list();                                       // three slots, for the title screen
const opened = await saves.open(1);                 // or: await saves.start(1, { summary, sections })
if (!opened.ok) return show(opened.message);

const auto = startAutosave(opened.house, collect, (problem) => show(problem.message));
auto.changed();                                     // something changed: saved once, right after this tap
if (!auto.now().ok) return;                         // before each joust pass: saved when this returns
```

`collect` returns `{ summary, sections }`. The sections are `house` and one per system in `src/knights/game/systems.ts`.

The [practice chapters](story-playtest.md) give `startAutosave` the same two operations, `save` and `close`, on a book in memory. No slot is opened, locked or written. Starting the chapter again reads a fresh copy. Text and sound changes last only until the page reloads. The browser walk checks the original slot and settings before and after a practice choice, a reload and a trip back to the title.

**Rules for a system's section:**

- Plain data only: text, finite numbers, true/false, null, lists and simple objects. Anything
  else (NaN, a Map, a Date) is refused, because it would not come back the same.
- Its check returns what is wrong, or `null`. It runs on every load and every save. Keep it quick.
- A section missing from an older save is not damage. Start that system fresh.
- A section nobody recognises is kept, and so is one you leave out of a save.

**Rules for a competition:** save the player's call before its pass plays, and save the prize and
"already paid" together in one save. All sections in a save land together or not at all.

## Changing the format

Raise `SAVE_VERSION` in `upgrades.ts` and add one step there. There are three so far, for the bigger map, for
plots of land ([land.md](land.md#saves)) and for longer seasons ([season.md](season.md#saves)). A system can add new fields without a new version if its check allows them to be missing.

The [Hall of Legends](house.md#the-hall-of-legends) adds an optional `hall` section. It keeps the first turn on file, a row for
each season served, up to three recent rivals, the six places on the wall and a likeness when someone leaves. Only the morning
of a retirement needs the rider's stats. Older houses keep the joust totals they have. The coach, cottages, graves, former
riders, an unfinished supper and earlier votes can supply names or faces. Missing seasons stay blank. A name alone never
decides how or when somebody left.

## Limits

- **A phone that dies suddenly can lose the last few seconds.** The browser takes a moment to put
  a save on disk. Killing Chromium 1 second after a save lost that save; after 6 seconds it was
  kept. The earlier save opened cleanly each time. Closing the browser normally lost nothing.
- **iPhone:** both saves in each slot are also copied to the phone's own files (`src/core/storage/nativeMirror.ts`). Android has no such copy.
- The title lists only the slot summary. An import preview reads one file in memory so it can also show who is coming.
