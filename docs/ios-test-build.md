# iPhone test build

A way to put the game on Leon's own iPhone as a real app, for play-testing, with a
free Apple ID: no Apple Developer Program, no TestFlight, no App Store. It plays
exactly like the web build, with saves kept on that phone.

The app is wrapped with [Capacitor](https://capacitorjs.com/), the same as the
[Android test build](android-test-build.md): the same Vite build the website uses,
inside a thin native shell.

> **Not tried yet with Knights.** The shell was built and run in the Simulator with the rugby game this
> repo was forked from. The name, icon and saves have been changed over since, on a machine that
> can't build it.

> **Identity.** The app shows as **Knights of Brackenford**, a placeholder name. Its bundle id is still the
> rugby game's, `au.com.supercooked.bigrugbycoach.dev`. Changing the id makes a *different* app on the
> phone, so saves won't carry over; it waits for the real name
> ([#35](https://github.com/ch-leon/knights-of-brackenford/issues/35)). Both are set in the Xcode project
> (`ios/App/App.xcodeproj`, `ios/App/App/Info.plist`), not in `capacitor.config.ts`, whose `appId` and
> `appName` belong to the Android build.

## Build it

Needs a Mac with Xcode 26 or newer (27 is on Leon's Mac) and Node 22. Cloud agents run
Linux and cannot build it; CI does not build it either.

```bash
npm ci
npm run build:ios            # Vite build (native config: base '/', no service worker, obfuscated, marked as iPhone)
npx cap sync ios             # copy the build into the Xcode project
npx cap open ios             # open ios/App/App.xcodeproj in Xcode
```

`build:ios` is `build:android` with `NRL_PLATFORM=ios` added, so the game knows it is in the iPhone
app and keeps its copies of the saves (`src/platform.ts`).
Run `npx cap sync ios` after every `build:ios`, as `npx cap sync android` follows
`build:android`. Native dependencies come through Swift Package Manager
(`ios/App/CapApp-SPM`), which Xcode fetches on the first build; there is no CocoaPods.

### In the Simulator (no phone, no Apple ID)

Pick an iPhone simulator in Xcode's toolbar and press **Run**. The Simulator needs no
signing team. To check the project compiles, without a simulator, this is the command
the project was verified with:

```bash
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

**It runs in the Simulator** (first run 2026-11-25, iPhone 18 Pro, iOS 27.2). A Mac with
Xcode but no simulator runtime (`xcrun simctl runtime list` shows none) needs one first:
`xcodebuild -downloadPlatform iOS` (about 8 GB, no admin password). Capacitor's CLI needs
Node 22 or newer for `npx cap sync ios`. From the command line, with the app built as above
into `-derivedDataPath <dir>`:

```bash
xcrun simctl install booted <dir>/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch --console-pty booted au.com.supercooked.bigrugbycoach.dev
```

`--console-pty` prints the web view's `console.log` lines (`⚡️ [log] - …`) to the terminal.

## Run it on Leon's iPhone (by hand)

Once:

1. In Xcode, **Settings > Accounts**: add the Apple ID.
2. On the iPhone: **Settings > Privacy & Security > Developer Mode**, switch on, restart.
3. In Xcode (`npx cap open ios`), select the **App** target, **Signing & Capabilities**,
   and pick the **Personal Team** under Team. The project leaves the team unset on
   purpose, so nobody's team id is committed.
4. Plug in the phone, pick it in the toolbar, press **Run**.
5. First run only: on the phone, **Settings > General > VPN & Device Management**,
   tap the developer profile and **Trust** it. Then open the game.

Every 7 days: a free-signed install stops opening after 7 days. Plug in and press
**Run** again. Saves should survive this as long as the app is not deleted (unproven: check it on the first re-install).

Free Apple ID limits, per Apple's
[membership comparison](https://developer.apple.com/support/compare-memberships/): 3 devices, 3 free-signed apps per phone,
10 app ids. Do not
add Push, In-App Purchase, iCloud or any other capability in Signing & Capabilities:
they need the paid account and would stop the free team signing the app.

## Saves

Saves live **only on that phone** and persist across app restarts. They are **lost if
the app is deleted**. iOS may clear the web view's storage when the phone is very low on
space, so the app also keeps each house in its own files: one per save key, in
`Library/brackenford-saves/` (`src/core/storage/nativeMirror.ts`). A house missing from the web view is
put back from its file at launch. A deleted house is never put back.

To check it in the Simulator: start a house, quit, remove `Library/WebKit` and `Library/Caches` from the
app's data container (`xcrun simctl get_app_container booted <bundle id> data`), and open the app again.
The house should still be there. *Not yet done with Knights.*

## What the iPhone build does differently

- **Landscape only, iPhone only,** iOS 16.2 or newer (`Info.plist`).
- **Full screen,** with no status bar, and the swipe up from the bottom edge held back (`GameViewController.swift`).
- **No bounce.** `ios.scrollEnabled: false` in `capacitor.config.ts` turns off rubber-band scrolling.
- **Icon and launch screen** come from the brand (`scripts/gen-icons.mjs`).
- **Obfuscated** the same way as the Android app's JavaScript (see
  [its note](android-test-build.md#a-note-on-obfuscation-not-real-protection)).

## The old widget

The Xcode project still has the rugby game's lock screen widget, `BigCoachWidgets`, and the two plugins that fed
it. Nothing in the game talks to them any more. They come out with the app id, in
[#36](https://github.com/ch-leon/knights-of-brackenford/issues/36), because taking a target out of the project needs a Mac to check it.
Until then its **Signing & Capabilities** needs the same Personal Team as the app's.
