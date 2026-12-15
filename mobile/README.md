# @readlexia/mobile

The Readlexia Android app: React Native 0.89 (bare, not Expo) with TypeScript in strict mode.
It is built with Gradle into an APK. Android only, minSdk 26.

## What works now (Phase 4)

- First-launch onboarding, then Home and the four bottom tabs: Home, Library, Practice, Settings.
- Guest mode is the only mode in the main flow. There is no login screen.
- Local SQLite database (op-sqlite) with a migration system. The tables mirror the server ERD.
- Four backgrounds (light, dark, beige, high contrast) applied to every screen, not only the reader.
- Reading settings screen with a live preview: font (OpenDyslexic, Lexend, Atkinson Hyperlegible,
  phone font), text size, line, letter and word spacing, ruler options, reading speed. Saved in SQLite.
- Help guide (bundled, works offline), About and licences.
- The shared phonics engine (`packages/engine`) is wired in. The skill path on the Practice tab reads
  the skills and words the engine provides. A debug-only "Engine check" screen in Settings runs the
  engine on the phone.

## What is NOT built yet (shown as "Soon" or a plain note in the app)

Opening files, sharing into the app, camera and OCR, the reader, text-to-speech, the reading ruler
behaviour, the practice exercises, the feedback form, accounts and sync, and the AI features.

## Content and Safeguard 4

Words and skills drafted by us are `pending` until the evaluator approves them. A debug build
(`__DEV__`) copies pending content into the local database so the app can be tested. A release build
copies only approved content, so a release build shows no practice words until Ms. Tampos approves
them in the review.

## Run it

You need Node 22 or newer, JDK 17 (not 21 or 25), and the Android SDK (platform 37, build tools 37,
NDK 28.2) with an emulator or a phone. Set `JAVA_HOME` and `ANDROID_HOME`.

```bash
npm install                      # once, from the repo root
npm run start -w mobile          # Metro bundler
npm run android -w mobile        # build, install and start on the emulator or phone
cd mobile/android && ./gradlew assembleDebug   # the debug APK only
```

**Windows: path length.** The native (C++) part of the build fails with "Filename longer than 260
characters" when the repo sits in a long folder such as an OneDrive Desktop path. Either clone the
repo to a short path (for example `C:\\dev\\readlexia`) or map a drive letter first:
`subst R: "C:\\path\\to\\Readlexia"`, then build from `R:\\mobile\\android`. Remove it later
with `subst R: /D`. Run npm and ESLint from the real path, not the drive letter.

**The debug APK does not contain the JavaScript.** It loads it from the Metro dev server, so on a
phone run `npm run start -w mobile` on the computer and `adb reverse tcp:8081 tcp:8081`. A release
build (not tried yet) bundles the JavaScript.

The APK is written to `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
The debug build contains the architectures `arm64-v8a` and `x86_64`. A release build must also add
`armeabi-v7a` (edit `reactNativeArchitectures` in `android/gradle.properties`).

## Checks

```bash
npm run type-check -w mobile
npm run lint -w mobile
npm test -w mobile
```

The tests run the app's real SQL (migrations, seeding, settings) on Node's built-in SQLite, so they
need Node 22.5 or newer.

## Layout

```
src/
  App.tsx            opens the database, then shows the app
  navigation/        root stack, bottom tabs, theme for the navigator
  screens/           Onboarding, Home, Library, Practice, Settings, Reading settings, info screens
  components/        themed text, buttons, cards, steppers, preview (all with TalkBack labels)
  theme/             the four palettes, contrast helper, ThemeContext
  settings/          the reading settings type, limits and defaults
  state/             SettingsContext (saves to SQLite), bootstrap (migrate, seed, load)
  db/                SQL interface, migrations, migrator, op-sqlite adapter, repositories
  engine/            a small check that the shared engine runs in the app
  content/           the help guide text
```

Fonts and their licences are bundled from `../assets/android-assets` (see `../assets/fonts/README.md`).
