# Raise a champion · Stud Book handover

## Play offline

Download this folder from the `handover/raise-a-champion` branch and keep the three HTML files together. On a new machine with Git, the following gets just this folder plus root files.

```sh
git clone --depth 1 --filter=blob:none --sparse --branch handover/raise-a-champion https://github.com/ch-leon/knights-of-brackenford.git brackenford-play
cd brackenford-play
git sparse-checkout set prototypes/stud-book
```

Open [Raise-a-champion.html](Raise-a-champion.html) from disk. It opens the game at `#tour`. The game clears the URL fragment after reading it. On a fresh profile look for **A first pair** in week 10 and the **Book this pair** button. Compare Pudding and Bramble before committing. Use **Guide** for the next decision and **Stories** to switch scenarios. The ordinary economy starts under **A new house**. The other stories can start with extra resources.

[Start-here.html](Start-here.html) contains the pairing and food planners, rules and links to all 17 stories. The in-game **What Pickle learnt** replay replaces the separate movie. The repository copy omits screen captures, recordings, test logs and saves. If storage is unavailable keep the tab open. Copying this folder does not transfer browser progress.

## What to review

Follow the [playtest plan](Plan.md) through the first foal, graduation, a tournament and a rival sale. Decide how much to reveal at booking, how long growth should take, whether winter oats and wages make breeding too expensive, and how strongly training should affect a well-timed call. Fees, visitor unlocks and commercial deals remain provisional. Check a physical phone and a fresh ordinary career before tuning.

Read the [playtest findings](../../docs/knights/stud-review.md), [Stud Book](../../docs/knights/stud-book.md), [farm year](../../docs/knights/farm-year.md) and [workshop](../../docs/knights/workshop.md).

## Resume development

Use a full clone for source work, or run `git sparse-checkout disable` and `git fetch --unshallow origin` in the new shallow clone above. Run commands from the repository root.

- Original base `59618dc96adbd07d4efac05e647ee1b4398302a6`
- Tested game source `6df3c15289e048ecf0b038426458bd4ee50ea7ef` (25 commits on feature/stud-book)
- Portable package including Plan.md `cd749424bea28b625c25f0f11eaac930a2aeb3f5`

This is a preservation branch. At handover origin/main had advanced 346 commits from the base to `e32a2dbc44c7bd804c3cfbe984161c59cfc12195`. Review overlap before porting any changes to a fresh branch. No integration, independent review or release is implied.

With Node 22.23.5 and npm, rebuild and exercise the game in isolated browser contexts.

```sh
npm ci
npx playwright-core install chromium webkit
node scripts/stud-review/build.mjs
cmp e2e-output/stud-book/Knights-of-Brackenford.html prototypes/stud-book/Knights-of-Brackenford.html
node scripts/stud-review/check.mjs webkit prototypes/stud-book/Knights-of-Brackenford.html 844 390
node scripts/stud-review/check.mjs chromium prototypes/stud-book/Knights-of-Brackenford.html 667 375
npx vitest run tests/knights
```

The guide is a static snapshot. Rebuilding updates the game under e2e-output only. For the regular game use `npm run dev` and open `/#house` on the printed local URL in a fresh profile.

Recreate the original Stud-book.patch from full history if needed. The branch already contains these changes.

```sh
git diff --binary --abbrev=9 59618dc96adbd07d4efac05e647ee1b4398302a6 6df3c15289e048ecf0b038426458bd4ee50ea7ef > Stud-book.patch
shasum -a 256 Stud-book.patch
```

## Verification

- The rebuilt game matched the original offline file byte for byte. SHA-256 `de13e0d023045159c3ae547770a29e77facb3b6cca3310c98832f971f1414d91`.
- The Git diff matched the local patch byte for byte. SHA-256 `0b83d21a6fa39891eadf1871cd82e67c3717ddb2d06c39269fe329a13bbb10fb`.
- The earlier full local run recorded 11,087 tests passing across 817 files.
- Handover rerun passed all 2,324 Knights tests across 133 files.
- WebKit at 844 × 390 and Chromium at 667 × 375 passed all 17 stories, replay, save isolation and session fallback with no network requests. The first Chromium pass hit a 12-second timeout. The unchanged rerun passed.
- In fresh profiles on both engines, changing the mare updated the planner and the launcher reached **A first pair** with **Book this pair** available. No booking was made.
