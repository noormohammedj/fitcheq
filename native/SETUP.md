# Setting up a machine to build and test the mobile app

How to get the Android and iOS builds of the app running from a fresh Mac (the Android steps also work on Linux). For what the app is and how
the web build is checked, see [README.md](README.md).

Nothing has been run on a real Android or iOS device yet, so expect some first-run fixes (keyboard, safe areas, pickers, fonts, bottom sheets).

## What the project is

- Expo SDK 58, React Native 0.88, new architecture on, routing with Expo Router.
- There are no `android/` or `ios/` folders in the repository. Expo generates them (`expo prebuild`, or implicitly `expo run:android` / `expo run:ios`).
- Bundle id: `com.inraasolution.fitcheq` on both platforms (`app.json`).
- `eas.json` has three profiles: `development` and `preview` use the **staging** Supabase project, `production` uses **prod**.
- `npm start`, `npm run android`, `npm run ios` and debug builds all use staging. Only EAS `production` builds and `npm run export:web` use prod.

## 1. Tools (Mac)

| Tool | How | Needed for |
|---|---|---|
| Homebrew | https://brew.sh | installing the rest |
| Node 24 and git | `brew install node@24 git`, then `brew link --overwrite --force node@24` (the formula is keg-only, so without the link `node` stays on another version; check with `node -v`) | everything |
| Watchman | `brew install watchman` | Metro file watching |
| JDK 17 | `brew install --cask zulu@17` | Android |
| Xcode | App Store. Open it once and accept the license, then `xcode-select --install` and `sudo xcodebuild -runFirstLaunch`. Check with `xcodebuild -checkFirstLaunchStatus && echo OK` | iOS |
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

The work flows fork `staging` -> upstream `main`: dev changes are merged into the fork's `staging` branch (which deploys the staging web site),
and after testing a PR goes from `staging` to the upstream repository's `main`.

Clone your fork (it becomes `origin`), then add the upstream repository as `upstream`. Use your own GitHub user in the first URL.

```bash
git clone git@github.com:<your-github-user>/fitcheq.git
cd fitcheq
git remote add upstream git@github.com:noormohammedj/fitcheq.git   # the upstream (prod) repository
git fetch upstream && git checkout -b main upstream/main           # start from the upstream main
cd native
npm ci
```

(`git clone` already names the fork `origin`, so adding the upstream repository as a second `origin` fails with "remote origin already exists".)

## 3. Staging logins (optional)

The trial-login buttons on the sign-in screen read three passwords from a git-ignored file in the repository root,
`.secrets/staging.trial-logins.md`. Copy that file from the old machine, or ask the project owner for it (it is not in git), then:

```bash
npm run staging:logins    # writes native/.env.development.local (git-ignored)
```

Without it the app still runs, but the staging sign-in has no trial buttons and you need a real staging login.

- The file must be the **staging** one, `staging.trial-logins.md`. The sheet for the prod site (`prod.trial-logins.md`) has different accounts and passwords, and
  staging answers "mobile number or password wrong" to them.
- The sample-data preview (nothing is saved or sent) works **on web only**, because it is switched on by the `#preview=` part of the address:
  open `http://localhost:8081/#preview=member` (or `owner`, `trainer`). Phones have no address bar, so on a phone you sign in for real.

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
eas build --profile production --platform android    # PROD data; store release (autoincrements the version)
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

To check the installed app itself on a simulator or emulator, install Maestro (`brew install mobile-dev-inc/tap/maestro`), build and install a release app
(`npx expo run:ios --configuration Release` / `npx expo run:android --variant release`), then run a flow, e.g. `maestro test -e PHONE=… -e PASSWORD=… .maestro/member.yaml`. See `.maestro/` and the README.

None of these touch Supabase.

## 7. Troubleshooting

| Symptom | Try |
|---|---|
| `java: command not found` / Gradle cannot find Java | `JAVA_HOME` is not set; see step 1 |
| `SDK location not found` | `ANDROID_HOME` is not set, or the SDK is not installed |
| `adb` not found | add `platform-tools` to `PATH` |
| `pod install` fails or the iOS build cannot find a pod | `cd ios && pod install`, or `npx expo prebuild --clean` |
| Xcode says no signing team (real iPhone only) | choose a team in Xcode > Signing, or use the Simulator |
| Metro serves stale code | `npx expo start --clear` |
| Sign-in still says "(staging)" after switching to prod (or the other way round) | The environment is fixed when Metro bundles the app. Stop Metro, start it again with `EXPO_PUBLIC_APP_ENV=prod npm run android -- --clear` (or `npm run ios -- --clear`), then reload the app with `r` in the Metro terminal. If it persists, force-stop and reopen the app (`adb shell am force-stop com.inraasolution.fitcheq` on Android). Live is shared with Plotskart: keep to read-only use |
| Odd native errors after upgrading a package | `npx expo prebuild --clean`, then rebuild |
| Port 8081 busy | an older Metro (for example the web one) is still running: stop it, or `npx expo start --port 8082` |

## Android release build (for Google Play)
The signing key is not in git. Get `.secrets/fitcheq-upload.keystore` and `.secrets/android-upload.env` from the team's KeePassXC (`fitcheq-accounts.kdbx`). The app's `plugins/withReleaseSigning.js` (run by `expo prebuild`) signs release builds with it when these variables are set:
```bash
cd native && npx expo prebuild --platform android --no-install      # once, or after changing app.json or plugins
cd android && set -a && . ../../.secrets/android-upload.env && set +a
SENTRY_DISABLE_AUTO_UPLOAD=true EXPO_PUBLIC_APP_ENV=prod NODE_ENV=production ./gradlew :app:bundleRelease     # android/app/build/outputs/bundle/release/app-release.aab
```
Upload the `.aab`. Raise `versionCode` in `android/app/build.gradle` or `android.versionCode` in `app.json` for every upload (Play refuses a repeat). Without the variables the build is signed with the debug key and Gradle prints a warning; never upload that one. Use Play App Signing: Google keeps the final app key and this file is only the upload key.

For logs and crash reports from a release build, also set `EXPO_PUBLIC_SENTRY_DSN` (a GlitchTip DSN; see the README for source maps). See "Logging and diagnostics" in `README.md`.
