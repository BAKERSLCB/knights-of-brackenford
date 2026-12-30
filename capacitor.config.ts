// capacitor.config.ts — the native Android and iPhone wraps around the Vite build (#89,
// first slice: a sideloadable test APK, docs/android-test-build.md; the iPhone shell,
// docs/ios-test-build.md). `npm run build:android` builds dist/ with
// base '/' (NRL_NATIVE=1, vite.config.ts); `npx cap sync android`
// copies it into android/; CI builds the debug APK (.github/workflows/android-apk.yml).
// `npm run build:ios` is the same build marked as the iPhone app (NRL_PLATFORM=ios,
// src/platform.ts), and `npx cap sync ios` copies it into ios/.
//
// The iPhone app does not use the id and name below: its bundle id
// (au.com.supercooked.bigrugbycoach.dev while on the free Apple ID) and its name
// are set in the Xcode project, ios/App/App.xcodeproj and ios/App/App/Info.plist.
//
// The name is a placeholder until the game has its real one. The id is still the rugby game's
// (#35, and #36 for the iPhone): changing it makes a different app on the phone (a fresh
// install, so a tester's saves don't carry over), so it waits for that name. After changing either,
// run `npx cap sync android` and update android/app/build.gradle (applicationId) and
// android/app/src/main/res/values/strings.xml to match (the debug test APK name is in
// android/app/src/debug/res/values/strings.xml).

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'au.straightcooked.bigrugbycoach', // stays until the game is named (#35)
  appName: 'Knights of Brackenford', // a placeholder, as in src/brand.ts; the debug test APK adds "(Test)" (android/app/src/debug)
  webDir: 'dist',
  // The WebView's colour until the first paint: ink (BRAND.colors.app), not
  // white (#622). A literal because the Capacitor CLI loads this file without the app's
  // TypeScript; tests/brand.test.ts pins it to the brand.
  backgroundColor: '#05070d',
  // Android links system Back, the share sheet for postcards (src/knights/postcard/native.ts),
  // and the buzz (src/fx/buzzNative.ts). The save mirror is iOS-only.
  android: {
    includePlugins: ['@capacitor/app', '@capacitor/filesystem', '@capacitor/haptics', '@capacitor/share'],
  },
  plugins: {
    App: { disableBackButtonHandler: true }, // enabled while the game can handle Back
    SystemBars: {
      // Full screen: no status bar or nav bar (a swipe from the edge shows them for a moment).
      // On iPhone the same setting hides the status bar and dims the home bar.
      hidden: true,
      // index.html asks for viewport-fit=cover, so the game runs edge to edge and
      // env(safe-area-inset-*) carries the notch / camera cutout, which the game's
      // stylesheets read (#347). 'css' also fixes those insets on WebViews
      // older than Chromium 140.
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
    },
  },
  ios: {
    includePlugins: ['@capacitor/filesystem', '@capacitor/haptics', '@capacitor/share'],
    // The game is one screen that never scrolls: no rubber-band bounce in the web view.
    scrollEnabled: false,
  },
};

export default config;
