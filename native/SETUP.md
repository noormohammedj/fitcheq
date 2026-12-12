# Setting up a machine to build and test the mobile app

How to get the Android and iOS builds of the app running from a fresh Mac (the Android steps also work on Linux). For what the app is and how
the web build is checked, see [README.md](README.md).

Nothing has been run on a real Android or iOS device yet, so expect some first-run fixes (keyboard, safe areas, pickers, fonts, bottom sheets).

## What the project is

- Expo SDK 58, React Native 0.88, new architecture on, routing with Expo Router.
- There are no `android/` or `ios/` folders in the repository. Expo generates them (`expo prebuild`, or implicitly `expo run:android` / `expo run:ios`).
- Bundle id: `com.inraasolution.fitcheq` on both platforms (`app.json`).
- `eas.json` has three profiles: `development` and `preview` use the **staging** Supabase project, `production` uses **live**.
- `npm start`, `npm run android`, `npm run ios` and debug builds all use staging. Only EAS `production` builds and `npm run export:web` use live.

## 1. Tools (Mac)

| Tool | How | Needed for |
|---|---|---|
| Homebrew | https://brew.sh | installing the rest |
| Node 24 and git | `brew install node@24 git` (the version used so far is 24.x) | everything |
| Watchman | `brew install watchman` | Metro file watching |
| JDK 17 | `brew install --cask zulu@17` | Android |
| Xcode | App Store. Open it once and accept the license, then `xcode-select --install` | iOS |
| iOS Simulator runtime | Xcode > Settings > Components | iOS |
| CocoaPods | `brew install cocoapods` | iOS |
| Android Studio | https://developer.android.com/studio | Android |

In Android Studio, open the SDK Manager and install an Android SDK platform, **Platform-Tools**, and the Emulator. In the Device Manager
create a virtual device (a Pixel image with a recent API level).

Add to `~/.zshrc`, then open a new terminal:

```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator"
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
```

Check: `node -v`, `java -version`, `adb version`, `xcodebuild -version`, `pod --version`.

On Linux only the Android part applies: install a JDK 17 and the Android command-line tools or Android Studio, and set `ANDROID_HOME` the same way
(usually `~/Android/Sdk`). iOS builds need a Mac or an EAS cloud build.

## 2. Get the code

The work flows fork `staging` -> live `main`: dev changes are merged into the fork's `staging` branch (which deploys the staging web site),
and after testing a PR goes from `staging` to the live repository's `main`.

```bash
git clone git@github.com:thiruppathi3/fitcheq.git
cd fitcheq
git remote add origin git@github.com:noormohammedj/fitcheq.git   # the live repository
git fetch origin && git checkout -b main origin/main             # start from the live main
cd native
npm ci
```

## 3. Staging logins (optional)

The trial-login buttons on the sign-in screen read three passwords from a git-ignored file in the repository root,
`.secrets/trial-logins.test.md`. Copy that file from the old machine by hand (it is not in git), then:

```bash
npm run staging:logins    # writes native/.env.development.local (git-ignored)
```

Without it the app still runs. Use the sample-data preview instead (nothing is saved or sent): on web open `http://localhost:8081/#preview=member`
(or `owner`, `trainer`).

## 4. Run it

```bash
npm start            # Expo dev server; press a for Android, i for the iOS Simulator
npm run android      # build and run on the emulator, or on a USB phone
npm run ios          # build and run on the iOS Simulator
npm run web          # the web app, http://localhost:8081
```

The first native build takes several minutes (it generates `android/` or `ios/` and compiles them); later builds are much faster.
If a build fails after a dependency or `app.json` change, regenerate the native folders: `npx expo prebuild --clean`.

**Real phones**

- Android: turn on Developer options and USB debugging, plug in, and check `adb devices` lists it. Then `npm run android`.
- iPhone: needs a paid Apple Developer account (signing). The Simulator does not.
- The Expo Go app is not the target here. Use a development build (`npm run android` / `npm run ios`, or an EAS `development` build), because this
  app uses its own native configuration.

## 5. Builds without the local toolchain (EAS)

```bash
npm i -g eas-cli
eas login
eas build --profile development --platform android   # installable APK, staging data
eas build --profile preview --platform android       # internal-test APK, staging data
eas build --profile production --platform android    # LIVE data; store release (autoincrements the version)
```

`--platform ios` works the same way and needs the Apple account. `development` iOS builds are Simulator builds (`"ios": {"simulator": true}`).
EAS builds run on Expo's servers and need an Expo account.

## 6. Check before you push

```bash
npm run typecheck
npm run lint
npm test                                   # Jest, sample data, fixed clock
npm run export:web && npm run smoke:web    # browser smoke test as each role
```

The root `npm run test:e2e` covers the old JS web app. None of these touch Supabase.

## 7. Troubleshooting

| Symptom | Try |
|---|---|
| `java: command not found` / Gradle cannot find Java | `JAVA_HOME` is not set; see step 1 |
| `SDK location not found` | `ANDROID_HOME` is not set, or the SDK is not installed |
| `adb` not found | add `platform-tools` to `PATH` |
| `pod install` fails or the iOS build cannot find a pod | `cd ios && pod install`, or `npx expo prebuild --clean` |
| Xcode says no signing team (real iPhone only) | choose a team in Xcode > Signing, or use the Simulator |
| Metro serves stale code | `npx expo start --clear` |
| Odd native errors after upgrading a package | `npx expo prebuild --clean`, then rebuild |
| Port 8081 busy | stop the other Metro server, or `npx expo start --port 8082` |
