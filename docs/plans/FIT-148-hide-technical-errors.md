# FIT-148: Error messages show technical details (backend address, raw server and database text)

- Jira: https://inraasolution.atlassian.net/browse/FIT-148 (Bug, High priority, labels severity-high and information-disclosure)
- Found: 14 Dec 2026, stage app, while testing FIT-123 (no-network case)
- PR: #12 https://github.com/noormohammedj/fitcheq/pull/12, branch `fix/FIT-148-hide-technical-errors`
- Status: **DONE and live on prod (14 Dec 2026).** Merged by rebase-and-merge, prod deploy passed, Jira Done with a comment.

## Problem
When the backend failed, the raw error text from the libraries was shown on screen: the backend project address and request URL, a whole gateway error page, "Edge Function" wording, or raw database wording (table and column names). The old helper (`friendly()`) rewrote only three kinds of message (session, permission, duplicate) and showed everything else as received.

## Investigation
- Reproduced against the installed library by simulating each failure shape. A plain "cannot reach the server" gives only "Failed to fetch". A **gateway error page (522/503)** puts the whole HTML, with the host and full URL, into the message of a data read. A message that carries the address ("Failed to fetch https://...") and Edge Function failures ("Failed to send a request to the Edge Function", "returned a non-2xx status code") also leaked.
- Later confirmed in a real browser: current Chrome adds the address itself, "Failed to fetch (<project>.supabase.co)". That is almost certainly what was seen on screen.
- The owner function only returns plain curated sentences, so the fix is entirely in the app.
- The backend address is always visible in a browser's network tab and the public key is in the app bundle (the app talks to its backend directly). The fix removes it from on-screen messages only.

## Decision (Option A, agreed)
An allow-list at the one place where errors become text (`errorText()` in `native/src/auth/auth.ts`):
- Only a sentence the app wrote itself (a plain `Error`) is shown as it is, unless it describes the machinery.
- Anything from the libraries becomes a plain sentence by kind: cannot connect ("We can't connect right now. Please check your internet connection and try again."), something went wrong on our side, session ended, no access, already exists, password reuse, weak password, unknown.
- A safety net replaces any app sentence that carries an address, an error page or a technical word.
- The sign-in screen and the plan tab, which showed raw text directly, now go through it; the owner-actions wrapper no longer passes library text on.
- The raw error still goes to the logs. Rejected: scrubbing addresses out of the text (fragile, still leaks database wording).

## Tests and checks
- New tests for each failure shape (unreachable, address in the message, lookup failure, timeout, gateway page, bare 5xx, owner-function errors, database wording) assert that no address, backend name, HTML or database wording reaches the screen; screen tests for the sign-in screen and the member app's load error.
- Five older tests that expected the raw text on screen were updated. The full suite was not run before the first commit attempt; it then caught four member-screen tests that expected the literal word "Offline", fixed before the push.
- 479 tests at the PR. Tested by hand on staging with the browser offline.

## Notes
- Chrome's own wording contains the address; any "failed to fetch" text is classed as the offline sentence.
