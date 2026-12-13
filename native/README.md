# Fitcheq, React Native app (Android, iOS and web)

The same gym app as the web app in the repository root (`index.html`, `js/`, `style.css`), rebuilt with Expo and React Native so one codebase
gives an Android app, an iOS app and a web app. The goal is **no change in what the app does**: the same screens, numbers, messages and rules,
on the same Supabase backend. The old web app stays where it is and keeps serving users until this one reaches parity and is switched over.

Status: all three roles (owner, trainer, member) are ported and tested on the web build. Nothing has been run on a real Android or iOS device yet.

## Run it

```bash
cd native
npm install
npm run web                 # dev server with the web app, http://localhost:8081
npm start                   # Expo dev server for a phone (Expo Go) or an emulator
```

Open `http://localhost:8081/#preview=owner` (or `trainer`, `member`) for **sample data, nothing is saved or sent**. This is the safe way to look around.
The walkthrough (`/start/`) and demo pages (`/demo/`) are the current site's own. `scripts/site-pages.mjs` copies them into `public/` before
`npm run web` and the web exports, so edit them in the repository root. On staging the walkthrough lists the staging logins.

## Environments: same layout, only the files and credentials change

Two environments, `staging` and `prod`. The code is the same in both; the environment name is the only switch (`EXPO_PUBLIC_APP_ENV`).

| | staging | prod |
|---|---|---|
| Public address and key | `src/config.ts` → `staging` | `src/config.ts` → `prod` |
| Project URL, keys, tokens (git-ignored; same variable names in both) | `.secrets/staging.env` | `.secrets/prod.env` |
| Sample-gym logins | `.secrets/staging.trial-logins.md` | `.secrets/prod.trial-logins.md` |
| Start / export web | `npm run web`, `npm run export:web:staging` | `npm run web:prod`, `npm run export:web` |
| Checks | `npm run staging:check` (writes, then cleans up) | `npm run prod:read` (read only) |

Rules: every script reads secrets through `scripts/lib/secrets.mjs`, which refuses a `staging.env` that mentions the prod project. Database
changes and the Edge Function go to staging first, are tested, and only then go to prod as a separate step. `*.remote.ts` files talk to a real
Supabase project, so they are never part of `npm test` or CI.

## Staging and prod

| How you run or build it | Supabase project |
|---|---|
| `npm start`, `npm run web`, `npm run android`, `npm run ios`, debug builds | **staging** |
| EAS `development` and `preview` builds | **staging** |
| EAS `production` builds, `npm run export:web`, local release builds | **prod** (shared with Plotskart; changes are real) |

To choose explicitly, set `EXPO_PUBLIC_APP_ENV=staging` or `prod` (`npm run web:prod`, `npm run export:web:staging`). Both sets of public
settings are in `src/config.ts`. The sign-in screen says "(staging)" on staging.

For the trial-login buttons on staging, run `npm run staging:logins` once. It copies the three passwords from `../.secrets/staging.trial-logins.md`
into `.env.development.local` (git-ignored). Only development runs read that file, so installed staging builds have no trial buttons.
`scripts/staging-setup.mjs` (in the repository root) sets up an empty staging project.

## Staging site

`.github/workflows/deploy-staging.yml` publishes the web app with staging settings to the GitHub Pages site of a fork (it never runs in the
main repository, whose Pages site is live). Merge into the fork's `staging` branch to deploy; after testing, open a PR to the upstream repository's `main`. The site has no trial-login buttons; give testers a login.

## Check it

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint (`expo lint`) |
| `npm test` | Jest component and logic tests, all on sample data, with a fixed clock (Sunday 6 Dec 2026, 10:00) |
| `npm run export:web` | Builds the web app into `dist/` |
| `npm run smoke:web` | Opens `dist/` in headless Chrome as each role, visits every menu item, reloads on a deep link, and fails on any page error. Run `export:web` first. `DUMP=1` prints each page's visible text |

The real apps are checked with [Maestro](https://maestro.mobile.dev) flows in `.maestro/` (`member.yaml`, `trainer.yaml`, `owner.yaml`): each signs in by typing a phone number and password (the prod build has no sign-in buttons),
opens every tab and menu page, checks each page's content, and signs out. They are read-only and need an installed **release** app on one running simulator or emulator
(`npx expo run:ios --configuration Release` or `npx expo run:android --variant release`, which use the prod project). Run one with
`maestro test -e PHONE=<number> -e PASSWORD=<password> .maestro/member.yaml` (for the sample gym, take them from `.secrets/<env>.trial-logins.md`; a release build uses the prod project, so prefer the member or trainer login and keep it read-only). Add `--device <id>` if more than one device is running. Not part of CI.

The same steps run on every pull request in `.github/workflows/test.yml` (job `native`). Those tests never touch Supabase.

Two checks that do, run by hand only: `npm run staging:check` signs in to staging and exercises the saves, the admin actions, the login hardening and the start-up check for switched-off and removed people, and
`npm run prod:read` sends the app's read queries to prod with every write refused.

The expected values in the tests were read from the **old app** running on the same sample data, not from this app's own output, so a test that
passes means the new screen agrees with the old one. Where the old app has a quirk that looks like a bug, the test keeps it and says so
(search the tests for `CURRENT BEHAVIOR`).

## Where things are

| Folder | What is in it |
|---|---|
| `src/app/` | Routes (Expo Router). `(member)` is the five-tab member app, `(staff)` is the trainer and owner app. Each route file just points at a screen and exports the error page |
| `src/screens/member/`, `src/screens/staff/` | The screens. `staff/member/` is the staff view of one member (Plan, Progress, Membership) |
| `src/sheets/` | The pop-up forms (member, trainer, fee plan, payment, reminder, and so on) |
| `src/ui/` | The shared building blocks: text, buttons, fields, the bottom sheet, toast, charts, tables |
| `src/lib/` | Logic ported from `js/core.js` (goal maths, opening hours, fee status, consistency) and the sample-data client `mockClient.ts` (ported from `js/mock.js`) |
| `src/data/` | Reads and writes against Supabase, one module per area, with row types written from `supabase/migrations/` |
| `src/auth/`, `src/session/` | Sign-in, session restore and the sample-data preview |
| `src/theme/tokens.ts` | Colours, fonts and breakpoints copied from `style.css` |
| `scripts/smoke-web.mjs` | The browser smoke test |

Layout switches follow the old stylesheet: the staff sidebar from 900 px up, tables become cards under 600 px. Below 900 px the owner and trainer get the member app's bottom tab bar (owner: Business, Members, Performance, Facilities; trainer: Members, Today, Diet, Workouts) and a menu button that slides the other pages in from the left (`src/screens/staff/nav.ts`, `StaffShell.tsx`, `src/app/(staff)/_layout.tsx`).

## Differences from the old app

Deliberate or unavoidable, and all small:

- **Try again.** The "Something went wrong" page has a Try again button, because a phone has no refresh button.
- **Pickers.** The goal dropdown opens a pop-up list and time fields use the system picker on phones.
- **Android back button.** Back from a member's page goes to Members, from any other staff page to Home, and on Home it leaves the app.
- **Staff URLs.** The staff Today and Workouts pages are `/daily` and `/library`, because the member app already uses `/today` and `/workouts`.
- **Messages for checks the browser used to do.** Where the old forms relied on the browser's own validation (for example a negative quantity),
  the new forms show a short message instead. These wordings are new.
- **Icons and splash** are stand-ins generated from the logo style, not designed artwork.

## Not done yet

- **Native builds.** `eas.json` and the bundle ids (`com.inraasolution.fitcheq`) are set, but no Android or iOS build has been made. Android can be built
  locally once the Android SDK and JDK are installed; iOS needs a Mac or an EAS cloud build, and a paid Apple Developer account to install on a phone.
- **Replacing the old web app.** The web build is not deployed. Switching GitHub Pages over is a separate step.
- **Known issues carried over unchanged.** The public prod trial passwords in `src/config.ts`, the trial-login pattern that misses `9000000101` to `9000000104`,
  and the Supabase rule gaps are the same as in the old app; they are tracked in the root tests and are not fixed here.
