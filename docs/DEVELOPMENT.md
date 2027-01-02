# Development

## Requirements
- Git
- Node.js, current LTS (only for tests)
- VS Code (or any editor)
- Chrome or Edge

There is no package.json and nothing to install.

## Clone and test
```bash
git clone <repository URL>
cd <repository folder>
node test.js
```

The tests cover time maths, statistics, rating prediction, reminder planning, the practice logic, the library, solve and screen-time tracking, the division filter and the service worker against a mocked Chrome API. They do not run a browser.

## Load locally
Follow [INSTALLATION.md](INSTALLATION.md). After each change, click reload on the extension card and refresh Codeforces.

## Inspect errors
- Background: on the extensions page, click **service worker** under Upsolve.
- Popup: right-click inside the popup and choose **Inspect**.
- Page scripts: open DevTools on the Codeforces page and look at the Console.
- Load-time problems: the **Errors** button on the extension card.

## Manual browser checklist
- [ ] Extension loads with no errors in Chrome
- [ ] Extension loads with no errors in Edge
- [ ] Popup: all five tabs open in each theme
- [ ] Contest list loads for all four sites
- [ ] A contest reminder and a timer warning fire, with sound
- [ ] Problem page: save, edit and remove a problem; spacing above the timer looks right
- [ ] Problem timer stops after an Accepted submission
- [ ] Tags and rating stay hidden until revealed
- [ ] Profile statistics and rating comparison work
- [ ] Problemset picker and date column work
- [ ] Standings filters and rating changes work
- [ ] Backup export and restore work
- [ ] Submit from the editor under a problem; the verdict appears, the stopwatch stops and the status box turns green (live Codeforces)
- [ ] Toggling Hide solved and Show tags updates the division table (live Codeforces)
- [ ] Opening a Tutorial link is recorded on the solve
- [ ] Activity tab grows only while Codeforces is focused

## Prepare a release
1. Finish the checklist and `node test.js`.
2. Raise `version` in `manifest.json`.
3. Move the Unreleased notes in CHANGELOG.md under the new version.
4. Commit, then tag. See section G of [../GITHUB_SETUP_GUIDE.md](../GITHUB_SETUP_GUIDE.md).
