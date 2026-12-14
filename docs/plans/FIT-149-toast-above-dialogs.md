# FIT-149: Error and confirmation messages hidden behind dialogs

- Jira: https://inraasolution.atlassian.net/browse/FIT-149 (Bug, High priority, label UI)
- Found: 14 Dec 2026, stage app, owner, Add member
- PR: #14 https://github.com/noormohammedj/fitcheq/pull/14, branch `fix/FIT-149-toast-above-dialogs`
- Status: **DONE and live on prod (14 Dec 2026).** Merged by rebase-and-merge, prod deploy passed, Jira Done with a comment.

## Problem
A dialog (Add member and 19 other screens) opens in a layer of its own above the page. Messages ("toasts") were drawn in the page layer underneath, so the dialog's dimmed overlay covered them. "Enter the name" or "This mobile number already has a login" could not be seen unless the dialog was closed straight away.

## Decision
- First version drew the message at the top of the dialog card, so it never covered a button. The product owner chose **the usual position** (bottom of the screen, same offset as every other message) for consistency across the app.
- While a dialog is open the message is drawn in the dialog's layer, in that position, and the page's own is hidden, so there is never a duplicate. With a dialog on top of a dialog, only the top one draws it. A message raised as a dialog closes ("Saved") is still shown in the page.
- Trade-off accepted: in a tall dialog such as Add member the message sits over part of the form for about 4 seconds; it does not block taps.

## Accessibility (found while testing the change)
- Beside the card the message was outside the area screen readers treat as the dialog, so it would be skipped. The whole dialog layer is now the modal region.
- That made the dimmed tap-outside area a second "Close" button for screen readers. It is now hidden from them, so Close is announced once (the ✕); tapping outside still closes the dialog. A full-suite run caught this (one existing test expected a single Close).

## Tests and checks
- Five new tests: a message while a dialog is open is shown once and inside it; with no dialog it shows in the page and goes after 4.2 s; "Saved" on close is still seen; a message moves into a dialog that opens and back when it closes; stacked dialogs show one message.
- Real-browser screenshots (headless Chrome, production build) at desktop and phone width; deployed to the fork's staging and tested by hand; 462 tests at the PR (512 on the combined staging code).
