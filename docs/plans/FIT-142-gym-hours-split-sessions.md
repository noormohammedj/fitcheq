# FIT-142: Member Gym tab showed continuous hours, but the gym closes 10:30 to 16:00

- Jira: FIT-142 (Bug, Medium; related FIT-63). Found 14 Dec 2026 on the stage app by the owner console.
- Shipped in PR #11 (with the PWA, see `PWA-installable-web-app.md`). Status: **DONE and live on prod.**

## Problem
Gym and hours was set to Mon to Sat 05:30-10:30 and 16:00-22:00, but the member Gym tab header said "Mon-Sat 5:30 am-10 pm · Sun 6 am-12 pm", so a member could turn up at noon to a closed gym.

## Investigation
- The code that turns saved sessions into the header text handles split sessions correctly. The wrong text was a different field.
- The gym's `schedule` column was added with `default '[]'`, so a gym whose hours were never saved from the new form has an empty schedule. The member header then fell back to the old free-text `hours` field.
- Checked on the staging database (read-only): `schedule` was `[]` and `hours` held the old text, which is exactly what the report showed. The owner's form showed a pre-filled default (Mon to Sat 05:30-10:30 and 16:00-22:00, Sun 06:00-12:00) that looked saved but was never stored.
- After the owner pressed Save, the stored schedule and the text both matched what was entered, so the save path itself was fine.

## Options and decision
A first fix (a notice on the owner's form only) was dropped because the product owner wanted to choose the approach. Chosen: **stop the member side showing the stale text**, and **show the owner what is not saved**:
- Member Gym tab: with no saved hours the header shows nothing; with saved hours it shows the open or closed line and the day-by-day rows with both sessions.
- Owner Gym and hours: an amber notice when the hours were never saved (with what members still see), and anything not yet saved drawn in red: every suggested time when nothing is stored, otherwise only the times or Closed boxes that were changed. The red clears on Save. A day ticked Closed saves no times, so its times are never red.

## Notes
- **After this ships, the owner of each existing gym must open Gym and hours and press Save once**, or members see no hours.
- The tests that expected the old one-line text were updated; new tests cover the notice and the red marks.
