# Changelog

Reconstructed from preserved snapshots. Release dates are unknown. See [docs/VERSION_HISTORY.md](docs/VERSION_HISTORY.md).

## 2.0.0
- Added an Editorial section in Activity and a paste box above Codeforces' Submit button.
- Fixed popup tab spacing and the standings message after Show all.
- Removed the submit editor; Codeforces' own submit form is used.
- Consistent 8px spacing, and feedback in the division picker on its own line.

## 1.9.0
- Fixed: standings actions no longer overwrite each other's messages.
- Smaller submit editor with a new look and a new C++ template.
- One feedback style across pages and popup.

## 1.8.0
- Submit editor now sits inside Codeforces' submit box, styled like FocusForces, in light and dark.
- Fixed: solving a previously solved problem again now lists it in Solved.
- Shorter, matching feedback messages and a smaller status label.

## 1.7.0
- Fixed: an Accepted now stops the stopwatch and shows Completed even for a problem solved before, and when this computer's clock differs from Codeforces.
- Added a submit box under the problem statement: editor, drafts, templates, file open and live verdict.
- A coloured status box (To solve, Practicing, Completed) on the save card; the collection picker matches the revisit picker.
- Country, city and organization standings are filtered in the page again, with progress messages. Upsolve no longer creates Codeforces user lists; lists made by 1.6.0 stay on your account until you delete them.
- Activity keeps counting while the popup is open over Codeforces, shows seconds, and says why it is paused.

## 1.6.0
- Division picker follows the native "Hide solved" and "Show tags" checkboxes and uses the native table design, with pages.
- My country, city and organization open Codeforces user lists; other groups show a native-style table with problem results.
- Solving status is automatic and separate from collections. The "To Solve", "Practicing" and "Completed" collections are gone; records keep their status.
- Added solve-time and editorial tracking, the Solved view, new library sorts and filters, and the Codeforces Activity tab.
- Shared data is now written only by the service worker, so tabs cannot overwrite each other.
- A problem timer running when the browser closes is paused and resumes when you return to the problem.
- Saving a problem no longer shows To Solve, Practicing and Completed twice.
- Saving a problem no longer shows To Solve, Practicing and Completed twice: they are statuses, and Collection is optional.
- The Compare button and other page buttons use the same blue as the popup.
- Fixed the missing gap between the Save Problem card and the problem timer.
- Compare now shows up to five users in total, and retries when the Codeforces API limits requests.

## 1.5.0
- Added the Problem Library: collections, notes, filters, bulk actions and scheduled revisits.
- Added the Practice tab and dialog and toast components.
- Separate, unmerged variant (`1.5-variant-1`): all colors moved to `theme.css`.

## Redesign snapshots (manifest 1.4.1, not separate releases)
- Popup redesign, then a fix for Codeforces contest start times.
- Last snapshot adds early versions of problem saving and practice.

## 1.4.1
- Standings ranking buttons are disabled while loading.

## 1.4.0
- Added buttons to get a problem's rating and tags.

## 1.3.0
- Comparison now draws on the official Codeforces rating graph.

## 1.2.0
- Added user comparison, profile charts module, and city and organization rankings.

## 1.1.0
- Added the division-wise problem picker and a switch for each feature.

## 1.0.0
- Added settings reset and fuller documentation.

## 0.9.0
- Reworked standings loading and caching.

## 0.8.0
- Reworked standings and rating prediction.

## 0.7.0
- Added timer sound, warnings and reading delay.

## 0.6.0
- Added data clearing.

## 0.5.0
- Added standings features and themes. Removed the Ranks tab.

## 0.4.0
- Added a Ranks tab for users from your country.

## 0.3.0
- Added AtCoder, LeetCode and CodeChef contests.

## 0.2.0
- Added the problem timer card and profile statistics.

## 0.1.0
- First snapshot: contest reminders, focus and problem timers, tag and rating hiding.
