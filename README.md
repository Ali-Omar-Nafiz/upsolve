# Upsolve

**Contests, timers, spoiler control and a problem library for competitive programmers.**

Upsolve is a Manifest V3 browser extension for **Google Chrome** and **Microsoft Edge**. It mainly enhances [Codeforces](https://codeforces.com) and also lists contests from AtCoder, LeetCode and CodeChef. It has no build step and no dependencies.

**Video Demo:** https://www.youtube.com/watch?v=cTQ8dwx3SY0

## Features

**Practice**
- Save problems from a problem page into collections, with notes, search, filters, sorting, bulk actions and scheduled revisits.
- Practice tab: overview, library, revisit list, upsolve queue and suggestions from weak topics.

**Contests and timers**
- Contest list for Codeforces, AtCoder, LeetCode and CodeChef, with reminders for all rounds or per round.
- Focus countdown or stopwatch with warnings and sound.
- Per-problem stopwatch or fixed timer that stops on Accepted, with an optional reading delay.

**On Codeforces**
- Problem tags and rating hidden until you reveal them.
- Profile statistics: summary, heatmap, rating chart, tag chart and unsolved list.
- Rating graph comparison of up to five users in total, including the profile you are viewing.
- Division-wise problem picker and contest dates on the problemset.
- Country, city and organization standings, with official or estimated rating changes.

**Appearance**
- Light, dark, AMOLED and system themes. Most features can be switched off in Settings.

This list comes from the source code. The automated tests cover the underlying logic, not behaviour on the live sites.

## Screenshots

*Screenshots have not been added yet.*

| Placeholder | Suggested content |
|---|---|
| `docs/screenshots/popup-contests.png` | Popup, Contests tab |
| `docs/screenshots/popup-practice.png` | Popup, Practice tab |
| `docs/screenshots/problem-page.png` | Save Problem card and timer on a problem page |

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` or `edge://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the repository root (the folder with `manifest.json`).
4. Reload any open Codeforces tabs.

More detail, including updating: [docs/INSTALLATION.md](docs/INSTALLATION.md).

## Development

```bash
node test.js
```

Then reload the extension. See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Project structure

```text
manifest.json     extension definition
bg.js             service worker
popup.*           toolbar popup
*.js, content.css page features and shared logic
icons/            extension icons
test.js           unit tests
docs/             installation, development, architecture, history
archive/          historical snapshots (not loaded)
```

## Permissions

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Settings, timers, your library and cached Codeforces data |
| `alarms` | Contest reminders, timer warnings, periodic refresh |
| `notifications` | Showing those reminders |
| `offscreen` | Playing the timer sound |
| `codeforces.com` | Reading the API and adding features to pages |
| `atcoder.jp`, `leetcode.com`, `www.codechef.com` | Reading contest lists and site icons |

Your data stays in the browser. The extension has no server or analytics.

## Known limitations

- Reminders need the browser to be running.
- No gym standings; team entries are left out of standings.
- Performance and estimated rating changes are approximations.
- A problem's date is the date of the contest it is listed under.
- Tags are not hidden in Codeforces problem lists.
- Country comes from the user's Codeforces profile and is not verified.
- Site changes can break page features without failing any test.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## Credits

The original project notes list CF Analytics, FocusForces, CF Infinity, CF Stopwatch and CF World Standings as inspiration, and state that the code was written for Upsolve.

## License

Released under the [MIT License](LICENSE).
