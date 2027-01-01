# Architecture

Plain JavaScript, CSS and HTML under Manifest V3. Scripts share globals (`U`, `Lib`) and load in the order set by `manifest.json` and `popup.html`.

## Modules

| File | Runs in | Responsibility |
|---|---|---|
| `shared.js` | everywhere | `U`: time maths, statistics, rating prediction, reminder planning, Codeforces API queue, storage helpers |
| `library.js` | pages, popup | `Lib`: pure library logic (collections, status, filters, revisit, autosave) |
| `icons.js` | pages, popup | Inline SVG icons |
| `bg.js` | service worker | Contest fetching, alarms, notifications, timer sound |
| `sound.html`, `sound.js` | offscreen document | The beep |
| `popup.html`, `popup.css`, `popup.js` | popup | Contests, timer, settings |
| `ui.js` | popup | Element builder, toasts, dialogs, serialized library writes |
| `study.js` | popup | Queue, streak, weekly count and suggestions from submissions |
| `practice.js` | popup | Practice tab, backup export and restore |
| `content.js` | Codeforces pages | Theme, spoiler control, problem timer, profile statistics, problem-table dates |
| `content.css` | Codeforces pages | Styles for added components and dark themes |
| `bookmark.js` | problem pages | Save-problem control in a shadow root |
| `charts.js` | Codeforces pages | Profile charts |
| `extra.js` | problemset, profile | Division picker; enables comparison |
| `compare.js` | profile, page's own world | Adds users to the Codeforces rating graph |
| `standings.js` | standings pages | Group rankings and rating changes |

## Storage
Everything is in `chrome.storage.local`. `saved` is keyed `"contestId/index"`; custom collections are in `collections`. Version 1.5 added optional fields (`collectionId`, `status`, `statusAt`, `tags`, `savedAt`, `updatedAt`, `mistake`, `nextAction`, `revisitHistory`, `solveType`, `unqueued`) and reads older records without rewriting them. `note` is the "Key idea".

Timers are stored as timestamps, so sleeping tabs stay accurate. The comparison handle list is kept in the page's `localStorage`.

## Colors
Popup tokens are in `popup.css`, page tokens in `content.css`, and the save card has its own in `bookmark.js`. Change the accent in all three. The variant in `archive/versions/upsolve-1.5-variant-1` explored a single `theme.css`.
