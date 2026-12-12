# Fitcheq

Gym member app, owner console and sales site, by [Inraa Solution](https://inraasolution.com).

The app is a React Native (Expo) app in `native/`: one codebase for the web, Android and iOS. The web build is hosted on GitHub Pages. The earlier plain-JS web app was removed; it lives in git history (`js/core.js` and friends, before the commit that removed them).

| File | What it is |
| --- | --- |
| `native/` | The app: web (https://fitcheq.inraasolution.com), Android and iOS. See `native/README.md` |
| `demo/` | Sales site with live, self-playing app demos and pricing (https://fitcheq.inraasolution.com/demo/) |
| `demo/member.html` | Member app prototype (Today, Diet, Progress, Gym, Account) |
| `demo/admin.html` | Owner console prototype (members, trainers, sessions, diet plans, equipment, promotions, billing) |
| `data.js` | Sample gym data, diet and workout generator, weight projection model, shared state |
| `app.js` / `app.css` | Member app |
| `admin.js` / `admin.css` | Owner console |
| `demo.js` | Plays scripted taps inside the live app for the sales site |

The Inraa Solution website embeds the demo member app from `demo/`, so keep `demo/data.js`, `demo/app.js`,
`demo/app.css` and `demo/demo.js` at these paths.

## What each role can do (v2, 24 Nov 2026)
- **Owner (admin):** Business overview (fees collected by month, overdue, renewals, members at risk, trainer scores); Trainer performance (follow-up score, plans ready, away clients reminded, client results); Client performance; add, edit (name, mobile, details) and remove trainers and members; fee plans; opening hours (two sessions a day); facilities; members, payments, reminders; events and messages. Can also do everything a trainer does.
- **Trainer:** own follow-up score on Today; Client performance for their clients; each member's own meals and workout, day by day (14-day strip), with "Copy to other days" and "Fill from template"; attendance (from workouts marked done) with WhatsApp "we missed you" reminders; consistency chart; weights (current, ideal, target, BMI).
- **Member:** this week and this month summaries; their own meals and workouts; tick had or skip; mark workout done or skipped; current, ideal and target weight; height; gym hours (open now) and fee plans.

## Tests
`npm test` runs everything below (about a minute). GitHub Actions (`.github/workflows/test.yml`) runs the same on every pull request and push to `main`. None of it touches the prod Supabase project.
- `npm run test:db`: every permission on an in-memory Postgres (159 checks, run twice around a rollback). Checks marked `CURRENT BEHAVIOR` pin known gaps in the rules; flip them when a rule is tightened.
- `npm run test:contract`: the Supabase contract, offline. The migrations must produce exactly `supabase/contract/schema.json`, and everything the apps use (tables, columns they read, functions, the new app's row types in `native/src/data/types.ts`, admin-function actions) must exist in it. It also proves the comparer notices drift. After a migration, run `npm run contract:update` and review the diff.
- `npm run test:onboard`: gym onboarding (`scripts/lib/onboard.mjs`) against a fake Supabase client, including undo when a step fails.
- `npm run test:function`: the `fitcheq-admin-users` Edge Function against a fake Supabase client and an in-memory database.
- App tests (types, lint, component tests, and the web build opened in headless Chrome as each role) are in `native/` and run in CI as the `native` job.
- Tests marked `todo` are known bugs that are written down but do not fail the run.
- `npm run contract:check -- staging` (or `prod`): compares a real project with the contract, read-only. With `SUPABASE_ACCESS_TOKEN` in `.secrets/<env>.env` it is a full check (columns, types, row-level security, policies, grants, functions, triggers); without one it is a limited check of tables, columns and functions. Run it after applying a migration and whenever Supabase or another product sharing the project may have changed something.
- `node scripts/prod-check.mjs`: checks the deployed admin function and the app's data calls on the prod project as the trial logins, using an admin-issued sign-in link (no passwords). Cleans up after itself. Run by hand, not in CI.
- `node scripts/upgrade-v2.mjs`: one-off data step after the v2 migration (hours, fee plans, member meals). Safe to re-run.

## Secrets: what exists and where it lives
Nothing secret is committed. The real values live in the team's password manager (Bitwarden, see below), and each person keeps a local copy in `.secrets/`, which is git-ignored. This list has names only, never values.

| Secret | Used for | Where it lives | Who needs it |
| --- | --- | --- | --- |
| `.secrets/staging.env`: `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | Migrations, the admin function, onboarding, contract and staging checks | Bitwarden collection **Fitcheq staging** | The whole team |
| `.secrets/staging.trial-logins.md` | The staging sample logins (also shown on the staging site on purpose) | **Fitcheq staging** | The whole team |
| `.secrets/prod.env`: `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN` | Prod migrations, onboarding a gym, `contract:check -- prod`, `prod:read`. The prod project is shared with Plotskart. | Bitwarden collection **Fitcheq prod** | One or two people only |
| `.secrets/prod.trial-logins.md` | The shared Prozone sample logins (to be switched off) | **Fitcheq prod** | Same as above |
| `.secrets/<env>.owners/` | The login message made for each new gym owner by `onboard:owner` | Generated locally; send it to the owner, then delete it | The operator |
| Fork repository variables `STAGING_OWNER_PASSWORD`, `STAGING_TRAINER_PASSWORD`, `STAGING_MEMBER_PASSWORD` | The staging site's sign-in buttons. They end up in the public page on purpose. | GitHub: Settings > Secrets and variables > Actions > Variables | Whoever changes the staging logins |
| GitHub, Expo/EAS, Apple Developer, Google Play, domain registrar and DNS logins | Hosting, builds, store releases, the custom domain | Bitwarden collection **Fitcheq accounts** | Owners and admins |

The Supabase anon key and project URLs are public by design and are also written in `native/src/config.ts`. Service-role keys, access tokens and the database password are not: never put them in the app, in a commit, in chat, or in a GitHub Actions variable.

**New teammate:** get added to the Bitwarden organization and the collections you need, then fill `.secrets/`:
```bash
mkdir -p .secrets && chmod 700 .secrets
export BW_SESSION="$(bw unlock --raw)"            # after `bw login` once
bw get notes "fitcheq staging env" > .secrets/staging.env
bw get notes "fitcheq staging trial logins" > .secrets/staging.trial-logins.md
chmod 600 .secrets/*
```
Each file is stored as the **notes** of one Bitwarden item, named exactly as above (`fitcheq prod env` and `fitcheq prod trial logins` for prod). When a secret changes (a rotated token, a reset password), update the Bitwarden item first, then the local file. Revoke a Supabase access token as soon as the job it was made for is done.

## Onboarding a gym (operator)
A new gym and its first owner are created by you, the platform operator, with the service-role key (the admin function only works for an owner who already exists, inside their own gym). After that, the owner adds trainers and members in the app.
```bash
npm run onboard:owner -- --env staging --gym "Iron Works" --owner "Ravi Kumar" --phone 9876543210 --address "Madurai"      # add --dry-run to see the login message first
npm run onboard:owner -- --env prod ... --confirm "Iron Works"            # prod needs --confirm with the exact gym name
npm run onboard:owner -- --env staging --reset-owner-password --phone 9876543210      # an owner who forgot their password (no email recovery)
```
It creates the gym, the owner's login and an admin profile, undoing earlier steps if a later one fails. It prints the login message to give the owner and keeps a copy in `.secrets/<env>.owners/` (git-ignored). Tests: `npm run test:onboard` (offline, in `npm test`) and `npm run onboard:check` (staging only: onboards a throwaway gym, adds a member, checks self-service and owner password changes and that the two gyms see nothing of each other, then removes it all).

## Run locally
See `native/README.md` (`npm run web` in `native/` runs the web app against staging).

## Live app (site root)

A working app on Supabase for Prozone, Dindigul. Live at https://fitcheq.inraasolution.com/ (the old `/app/` link redirects there).
Everyone signs in with their mobile number and a password the owner gives them.

**Logins:** the owner adds people, resets a member's or trainer's password, switches a login off or on, and removes people. Everyone (owner, trainer,
member) can also change their own password in the app. *Switch off* stops a person signing in and keeps all their history; it can be switched back on.
*Remove* deletes the person and their history for good. The apps check the account when they start: a person who is switched off or removed is signed
out and told "Your login has been switched off. Please contact your gym." An app that is already open is not interrupted (the database already hides
all data from them). A login's mobile number, on/off state and role can only be changed through the `fitcheq-admin-users` function, not directly on the table.

| Role | Can do |
| --- | --- |
| Owner (admin) | Members (add, edit, payments, reminders, reset password, switch login off), trainers, weekly veg and non-veg diet plans, workouts, facilities, events, messages, gym profile |
| Trainer | See members, assign workouts for any day, mark workouts and meals done or skipped, log weight, load the weekly veg and non-veg diet plan, manage the workout library |
| Member | Diet chart for the week, tick or skip each meal, see progress to goal and a target date, today's and the next 7 days' workouts, log weight, set target weight and veg / non-veg |

| Path | What it is |
| --- | --- |
| `native/src/config.ts` | Supabase URL and public anon key, for staging and prod |
| `supabase/migrations/` | Tables (prefixed `fq_`), row-level security, helper functions. Each has a matching `.down.sql` in `supabase/rollbacks/` |
| `supabase/functions/fitcheq-admin-users/` | Creates logins, resets passwords, switches logins on or off, edits and removes people (owner only; the only way to change a login's number, on/off state or role) |
| `scripts/seed-trial.mjs` | Creates the Prozone (Dindigul) trial gym with sample members and history |

**Where the data lives:** for the trial, Fitcheq shares the Plotskart Supabase project (Supabase's free plan allows two
projects). Every Fitcheq table and function starts with `fq_`, so nothing touches Plotskart's tables. To move out later,
create a new project, apply the migration there, copy the `fq_` tables, and change `native/src/config.ts`.

**Changing the database:** write the migration and its rollback, run `npm run test:db` and `npm run test:function`, run `npm run contract:update` and review the diff, apply it to **staging** first, then run
`npm run contract:check -- staging` and `npm run staging:check` (in `native/`), and only then apply it to prod as a separate step. The project ids are in `.secrets/staging.env` and `.secrets/prod.env`.

**Commands**
```bash
npm run test:db
```
```bash
npx supabase db query --linked --project-ref <project ref> -f supabase/migrations/<file>.sql   # staging first, then prod
```
```bash
npx supabase functions deploy fitcheq-admin-users --project-ref <project ref> --use-api   # staging first, then prod
```
Seeding needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the environment (kept in `.secrets/`, never committed).
