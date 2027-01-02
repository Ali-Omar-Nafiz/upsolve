# Upsolve

**Contests, timers, spoiler control and a problem library for competitive programmers.**

Upsolve is a Manifest V3 browser extension for **Google Chrome** and **Microsoft Edge**. It mainly enhances [Codeforces](https://codeforces.com) and also lists contests from AtCoder, LeetCode and CodeChef. It has no build step and no dependencies.

**Video Demo:** https://www.youtube.com/watch?v=cTQ8dwx3SY0

## Features

**Practice**
- Save problems from a problem page into collections, with notes, search, filters, sorting, bulk actions and scheduled revisits.
- Practice tab: overview, library, solve history, revisit list, upsolve queue and suggestions from weak topics.
- Status is automatic: **To solve** when saved, **Practicing** after a submission, three minutes of active work or an editorial visit, **Completed** on Accepted. Collections are separate and never change it.

**Solving history and activity**
- Solving time saved per problem when a submission is Accepted, with the submission ID and date.
- Editorial visits recorded and used to classify each solve. "No editorial detected" is not proof of independent solving.
- Codeforces Activity tab: daily screen time by category, with daily, weekly and monthly charts.

**Contests and timers**
- Contest list for Codeforces, AtCoder, LeetCode and CodeChef, with reminders for all rounds or per round.
- Focus countdown or stopwatch with warnings and sound.
- Per-problem stopwatch or fixed timer that stops on Accepted, with an optional reading delay.

**On Codeforces**
- Problem tags and rating hidden until you reveal them.
- Profile statistics: summary, heatmap, rating chart, tag chart and unsolved list.
- Rating graph comparison of up to five users in total, including the profile you are viewing.
- Division-wise problem picker that looks like the native problemset and follows **Hide solved problems** and **Show tags for unsolved problems**, plus contest dates.
- **My country / city / organization** standings filtered in the page, with official or estimated rating changes.
- An automatic status box on each problem.

**Appearance**
- Light, dark, AMOLED and system themes. Most features can be switched off in Settings.

The automated tests cover the underlying logic, not behaviour on the live sites.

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
```

## Permissions

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Settings, timers, your library, solve history, screen time and cached Codeforces data |
| `alarms` | Contest reminders, timer warnings, periodic refresh |
| `notifications` | Showing those reminders |
| `offscreen` | Playing the timer sound |
| `codeforces.com` | Reading the API and adding features to pages |
| `atcoder.jp`, `leetcode.com`, `www.codechef.com` | Reading contest lists and site icons |

Your data stays in the browser. The extension has no server or analytics.

## Known limitations

- Group standings need the full standings and rated-user list from the API, which can be slow for large contests and is not available for private contests or hidden standings.
- Editorial detection covers Codeforces pages in this browser. An editorial covers a whole contest, so it marks every problem of that contest you are working on. Editorials read elsewhere are not seen.
- Solving time is the problem timer's time at the Accepted submission. Pause it when you stop: a running stopwatch counts time away from the page. It is paused while the browser is closed (applied at the next start). No duration is stored if there was no timer or a fixed timer had run out.
- Accepted submissions are noticed on the problem page within seconds, on other visible Codeforces tabs, when the popup opens, or within about five minutes for a problem opened in the last day.
- Screen time counts a focused, visible Codeforces tab with input in the last few minutes (default 5), or the Upsolve popup open over a Codeforces tab. Reload tabs that were open before an update. Time before installing this version is not known.
- History before this version has solved status but no solving time, except timers that had already stopped on Accepted.
- Reminders need the browser to be running. No gym standings.
- Performance and estimated rating changes are approximations.
- Site changes can break page features without failing any test.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## Credits

The original project notes list CF Analytics, FocusForces, CF Infinity, CF Stopwatch and CF World Standings as inspiration, and state that the code was written for Upsolve.

## License

Released under the [MIT License](LICENSE).
