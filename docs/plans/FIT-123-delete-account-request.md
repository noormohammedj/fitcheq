# FIT-123: No "Delete account" option in the member app (request workflow for members and trainers)

- Jira: https://inraasolution.atlassian.net/browse/FIT-123 (story FIT-14 "Member deletes their account in the app", subtasks FIT-15 and FIT-16)
- Type / priority: Bug, Highest. Blocks the store submission planned for 18 Dec 2026.
- Reported: 14 Dec 2026, stage app, Chrome desktop (1536 px) and 390 px phone width, member Arjun Mehta (Prozone)
- Branch: `fix/FIT-123-delete-account-request`, created from the latest prod `main` (not from `feature/flowmap-phase1`, which holds fork-only flowdelta work). Merged by rebase-and-merge; the branch can be deleted.
- Status of this document: **DONE and live on prod (14 Dec 2026).** Written as an investigation and plan, revised after review, and updated with the outcome. Merged as PR #13 (https://github.com/noormohammedj/fitcheq/pull/13); the prod database migration was applied before the merge.

## 1. The report

Steps: sign in as a member and look on every tab, including Gym > account actions.

Expected: the member can delete their account from inside the app. Apple App Store guideline 5.1.1(v) and Google Play both require it.

Actual: only "Change password" and "Sign out" exist. There is no delete option and nothing in the code for it.

## 2. Investigation (what the code does today)

- **Where the actions live.** The member Gym tab ends with Change password and Sign out (`native/src/screens/member/GymScreen.tsx`). A trainer or owner has Password and Sign out at the bottom of the sidebar or drawer (`native/src/ui/SideNav.tsx`, used by `StaffShell.tsx`). Nothing offers deletion.
- **How deletion works today.** Only the owner can delete a login, through the Edge Function `fitcheq-admin-users`, action `remove_user` (`supabase/functions/fitcheq-admin-users/index.ts`). It deletes the auth user; foreign keys then cascade to the profile, member row, weight, diet and meal logs, workout assignments, notices **and payments** (`fq_payments.member_id ... on delete cascade`). A trainer's clients stay with no trainer (`trainer_id ... on delete set null`). The function refuses the shared trial logins (`90000000xx`) and the owner's own login. The owner's UI for it is `RemoveSheet.tsx`, which already warns "This can't be undone".
- **Who can call it.** Only an active owner, inside their own gym. A member or trainer cannot call it for themselves.
- **Access rules.** Row-level security is in `supabase/migrations/20261119000000_fitcheq_core.sql` (helpers `fq_app_gym()`, `fq_app_role_of_me()`, `fq_is_admin()`), with table grants listed explicitly.
- **Existing decisions that matter** (from earlier work): there is no email or SMS channel (logins use a fake `<phone>@login...` email), so the owner is the recovery path; access is checked only when the app starts; the prod database project is shared with another application, so migrations go to staging first and prod only with approval.

## 3. What Apple and Google require (official documentation, read 14 Dec 2026)

Sources: [Apple, 5.1.1(v) Offering account deletion in your app](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/) and [Google Play Console Help, Understanding Google Play's app account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).

**Apple**
- Apps that support account creation "must also let people initiate deletion of their account within the app", easy to find, typically in account settings.
- It must offer to delete the entire account record and the personal data tied to it. Only deactivating or disabling is "insufficient".
- A manual process is acceptable: "Inform the person how long it will take to delete the account and provide a confirmation when the deletion is complete." No time limit is given.
- Apps outside highly regulated industries "should not require people to make a phone call, send an email, use a chat support flow, or go through other support flows."
- If data must be kept for legal reasons, say what is and is not kept.

**Google**
- In-app path to delete the account and associated data, prominent in account settings.
- Also a public web link where people can request deletion without reinstalling (a form or a customer-service email is allowed). It must name the app or developer as on the Play listing, and the link goes in the Data safety form.
- Requests should be completed "within a reasonably quick period of time". Retained data (security, fraud, regulatory) must be disclosed in the privacy policy.

**Reading for us.** A request workflow (the person asks in the app, the owner completes it) is allowed by both stores if the person is told how long it takes. It is the riskier route on Apple: a reviewer who sends a request and sees nothing happen may reject it, and we have no email or SMS to send a "deletion complete" confirmation. Google also needs the public web link, which this change does not build.

## 4. Decisions agreed with the product owner

1. A **request workflow**, not instant deletion: the member or trainer asks; the owner removes the account with the existing **Remove** (unchanged) or ignores the request.
2. Applies to **members and trainers**. The owner cannot request deletion of their own account.
3. The request page explains that **all the person's data is removed after the owner accepts, and that it cannot be undone**, warns them to review carefully and **talk to the owner (and, for a member, their trainer) first**, and asks for **consent** with a tick box that must be ticked before the button works.
4. After sending, the screen says **"request sent for approval"** and that deletion can take **up to 7 days**.
5. **No withdraw button.** Once sent, it is final. If the person changes their mind they ask the owner to **ignore** the request.
6. **Nothing is deleted automatically** after 7 days. The owner acts manually; the 7 days is the promise shown to the person. (The owner's list marks a request "overdue" after 7 days.)
7. While the request waits, the person **keeps using the app** and sees a **red banner**.
8. If the owner **ignores** the request, the person sees a **one-time notice** ("Your gym owner ignored your request... your account stays active") with a **Got it** button. Tapping it clears the request and the banner goes for good. They may ask again later.
9. **Owner's list:** a red label and a highlighted row on the member (and a label on the trainer's card). The owner's **Remove** flow continues exactly as it is, including its irreversible-action warning. It deletes the data as it does today, **including the member's fee records**, so the owner's "Fees collected" totals drop. (We considered keeping anonymised fee records, as FIT-14 asks; the decision here is to keep Remove as it is.)
10. **No new Edge Function.** Deletion stays in `fitcheq-admin-users` `remove_user`. Requests are a plain table with row-level security.
11. **Table access kept as designed** (decided after review): the owner reads every request in their gym and can only mark one ignored; a member or trainer sees and adds only their own row, and clears it only once ignored. Nobody else can see anyone's request. A strictly owner-only table (with functions for the person's own status) was considered and rejected: it protects nothing extra because the person needs their own status for the banner.
12. **One shared page.** A single standalone route `/delete-account` serves members and trainers (outside the member and staff frames, with a Back link to the Gym tab), instead of one route per role.
13. **Trainers get a Gym tab**, the same screen members have, so the Delete account button sits in the same place for both roles. It has the opening hours, address and phone, Events, Messages and Facilities; it has **no** Membership, Plan, Fee plans or "My trainer" (personal and financial), and it shows only gym-wide messages. Where members see "My trainer", the trainer sees a **Members summary**: Clients, Came today, Away 3+ days, and Plans ready for the next 3 days (the same four numbers as the Today page, for their own clients). Tapping it opens Members. The route is `gym`, the same name as the member route; a test showed the app's access guards send each role to its own page.

## 5. Approach

### Database (staging first)
New migration `supabase/migrations/20261214120000_fitcheq_delete_requests.sql` with rollback `supabase/rollbacks/20261214120000_fitcheq_delete_requests.down.sql`.
- Table `fq_deletion_requests`: `profile_id` (primary key, references `fq_profiles`, cascades so the request goes when the login is removed), `gym_id`, `role` (member or trainer only), `requested_at`, `status` (`pending` or `ignored`), `ignored_at`. One row per person.
- Row-level security:
  - insert: a member or trainer for themselves only, in their own gym, with their own role, always as pending (column grants limit what they can set);
  - select: their own row, or the owner of that gym (a trainer cannot see other people's);
  - update: the owner only, only `pending` -> `ignored`, and only the status and `ignored_at` columns;
  - delete: the person, on their own row, only once it is `ignored` ("Got it"). Nobody can withdraw a pending request. The owner has no delete (Remove cascades it).
- Tests in `supabase/tests/db.test.mjs` (26 new checks, run on first apply and again after rollback and re-apply) and the contract snapshot `supabase/contract/schema.json` regenerated.

### App (`native/`)
- Data: `src/data/deletion.ts` (send the request, read my own, owner ignores, person acknowledges), `DeletionRequest` type, and `loadPeople()` also reads the pending requests (only the owner gets rows). Helpers in `src/lib/deletion.ts` (`DELETION_DAYS = 7`, "3 days ago", overdue).
- Request page `src/screens/DeleteAccountScreen.tsx`, shown by one route, `src/app/delete-account.tsx`, that the root layout opens only to a signed-in member or trainer. Member wording lists the login, plans and ticks, weights and progress, payments and messages; trainer wording says clients stay with no trainer and workouts they wrote stay.
- Entry points: a "Delete account" button on the Gym tab, for members and for trainers (the trainer's Gym tab is new, see decision 13). Never for the owner.
- Trainer Gym tab: `src/screens/staff/GymTabScreen.tsx` with route `src/app/(staff)/gym.tsx`; a fifth tab on the trainer's phone bar and an item in the sidebar. The member Gym screen's sections (hours, events, messages, facilities) were moved to `src/screens/gymSections.tsx` and are shared. The four summary numbers come from `src/screens/staff/clientSummary.ts`, which the Today page now uses too. `loadGymView()` in `src/data/staff.ts` reads events, messages and facilities and drops messages meant for one person.
- Banner: `src/screens/DeletionBanner.tsx` (red while waiting; green "ignored" notice with Got it), shown on every page through a small `BannerSlot` context that the member layout and `StaffShell` fill. `Page` and `StaffPage` stay plain layout components. It refreshes when a page opens and when the app returns to the foreground; it is not live.
- Owner side: red "Deletion requested · N days ago" label and highlighted row in the Members list (`hot` option on `DataTable`); a red notice on the member's page with **Remove account** (opens the existing Remove sheet) and **Ignore request** (new confirm sheet); the same label and Ignore button on a trainer's card.
- Preview and test data: `lib/mockClient.ts` knows the new table.

## 6. Impacted areas
Database (one new table, policies, grants, contract snapshot); member Gym tab and a new member route; trainer sidebar/drawer and a new staff route; every member and staff page (banner slot); owner Members list, member page and Trainers screen; `ui/primitives.tsx` (Banner gets a green tone), `ui/staff.tsx` (`DataTable` hot rows); mock data and tests. The Edge Function, `RemoveSheet` and the Remove flow are unchanged.

## 7. Verification plan
1. Root: `npm run test:db`, `npm run test:contract`. App (`native/`): `npm test`, `npx tsc --noEmit`, `npx expo lint`.
2. App tests: consent button disabled until ticked and nothing sent while disabled; request sent state for member and trainer wording; asking twice is one request; red banner while waiting; owner ignoring shows the one-time notice and Got it clears it; ignored state on the page; the owner has no request page; the owner's list label, overdue wording, Ignore, and Remove still removing the request with the login; a trainer never sees other people's requests; the trainer sidebar has the item and the owner's does not.
3. Apply the migration to **staging only**, deploy the fork's `staging` branch, and test by hand as member Arjun, a trainer and the owner on desktop and at 390 px, and in the installed PWA. Prod is a separate step that needs approval.

## 8. Open items (not part of this change)
- **Reviewer and trial logins (`90000000xx`).** The owner cannot Remove them, so a request from the store reviewer's demo account could never be completed. Decide: hide the button for them, or let the owner only Ignore.
- **Google Play web link.** A public page (no login) where people can request deletion, plus the Data safety answers. A public form needs care: it must not let anyone delete another person's account by typing their number, so it should only create a request for the owner.
- **Privacy policy and store privacy / Data safety answers** must describe the request, the 7-day timeline and that payment history is deleted with the account.
- **Apple review risk** of a request workflow (see section 3). If App Review pushes back, the fallback is the in-app deletion that removes the account straight away.
- **Fee totals.** Removing a member also removes their fee records, so the owner's Fees collected drops; the owner should know before removing.
- **Prod rollout** of the migration to the shared prod project after staging sign-off.

## 9. Outcome (14 Dec 2026)
**Delivered, merged and deployed.**
- **PR #13** merged into prod `main` (rebase-and-merge, commits `dce0e06`, `8c28f94`, `a862c36`). Prod tests and the prod deploy passed. Jira FIT-123 is Done, with a comment.
- **Database:** migration `20261214120000_fitcheq_delete_requests.sql` applied to **staging** first (contract check matched exactly) and then to **prod** before the merge. The file was byte-identical on both (checksum compared). Prod contract check afterwards: "matches the contract exactly".
- **Deploys do not run migrations** in this repo. The PR description said so in its first section, and the order (migration, then merge) was followed.
- **Contract coverage:** the contract snapshot lists the table (17 tables). After review, the `DeletionRequest` app type was added to the contract's row-type check (97 fields checked, guard raised to 97), and shown to catch a renamed column and a lost "can be null".
- **Tests at merge:** 485 app tests, the database checks (26 new for this table, also after rollback and re-apply), the contract tests, and the web smoke test (68 checks) all passed; the PR's CI was green on the final commit.
- **Changes made after the first review:** one shared `/delete-account` page instead of two routes; a Gym tab for trainers (with a Members summary in place of "My trainer"); the Gym tab's Delete account button greys out as "Deletion requested" once a request is waiting; uniform layout of the owner's lists (equal-height trainer cards, one-line request label, lighter row tint); the sample-data preview `#preview=owner&requests`.
- **Staging and prod tested by hand** by the product owner: member and trainer requests, the owner's list, Ignore (the person is told once) and Remove.

## 10. Follow-ups, not part of this issue (also in the Jira comment)
1. **Store reviewer demo account.** The owner cannot Remove the trial logins (`90000000xx`), so a request from the reviewer's demo account can never be completed. Decide: hide the button for them, or let the owner only ignore.
2. **Google Play public deletion page.** A public page, no login, naming the app or developer, where people can request deletion without reinstalling; its link goes in the Data safety form. It must only create a request for the owner, never delete by itself.
3. **Privacy policy and store questionnaire wording** (Apple privacy answers, Google Data safety): the request, the "up to 7 days" timeline, what is deleted, and that payment history goes with the account.
4. **Jira parents FIT-14, FIT-15, FIT-16** still describe instant deletion and anonymised fee records; update or close them to match what was built.
5. **Apple review risk** of a request-then-approve flow; the fallback is instant in-app deletion.
6. **Fork branch clean-up** (merged branches).

## 11. Related work done the same day
FIT-148 (technical details in error messages), FIT-149 (messages hidden behind dialogs) and FIT-142 (gym hours): see their own documents in this folder (FIT-148, FIT-149) and the FIT-142 pull request. After FIT-142, owners of prod gyms whose hours were never saved must press Save once on Gym and hours, or members see no hours.
