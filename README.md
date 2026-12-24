# PII Guard

A Manifest V3 extension that finds personal information in ChatGPT, Claude and Gemini prompts, lets you mask it before sending, and shows how long you used each site today.

## Project structure

```
pii-guard/
├── manifest.json
├── background/
│   ├── service-worker.js      Chrome events -> usage tracker
│   └── usage-tracker.js       time accounting (testable, no Chrome APIs)
├── content/
│   ├── content.js             debounce, popup decisions
│   └── adapters/
│       ├── base.js            read, replace and observe editors
│       ├── chatgpt.js         selectors
│       ├── claude.js          selectors
│       └── gemini.js          selectors
├── pii/
│   ├── patterns.js            regexes and validators
│   ├── detector.js            overlaps and placeholders
│   └── masker.js              grouping and replacement
├── ui/detection-popup.js      Shadow DOM card
├── popup/                     toolbar dashboard (HTML, CSS, JS)
├── assets/                    icons
├── tests/                     pii.test.js, usage.test.js
├── package.json
└── README.md
```

## Install and test

Needs Chrome 116+ and, for tests only, Node 18+. There are no dependencies to install and no build step.

```bash
npm test
```

Load it in Chrome:
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select the `pii-guard` folder.
3. Reload any ChatGPT, Claude or Gemini tabs that were already open.

After editing code, press the reload icon on the extension card, then reload the site tabs.

## Architecture

- **Detection** is pure JavaScript with no DOM access. Aadhaar uses the Verhoeff checksum, cards use Luhn plus prefix and length checks, and PIN codes need address context. Longer matches win overlaps.
- **Adapters** supply only selectors; `base.js` handles editors. Replacements use the browser's `insertText` command on each matched range, so React, ProseMirror and Quill see ordinary typing and undo still works.
- **Usage tracking** credits time when the active tab of the focused window is a supported site and the screen is unlocked. A 30-second heartbeat covers the service worker being suspended. Gaps over 90 seconds are discarded, and sessions are split at local midnight.

To add a platform: create an adapter file with its selectors, add a `content_scripts` entry and host permission, and add the host to `HOSTS` in `usage-tracker.js` plus a row in `popup.html`.

## Privacy

The extension makes no network requests and logs nothing. It stores only today's time totals and the current session (platform and timestamp). Prompts and detected values are held in page memory only.

Permissions: `storage` (totals), `alarms` (heartbeat), `idle` (pause when the screen locks), and host access to the supported sites.

## Manual test checklist

Run on each of the three sites with made-up data:

- [ ] Type several kinds of PII, including one value twice; check the shared placeholder.
- [ ] Uncheck one item, press Mask; it stays, the rest change, nothing is sent.
- [ ] Press Cancel; the text is unchanged.
- [ ] Paste multi-line text; mask it; press Ctrl+Z.
- [ ] Start a new chat without reloading; check detection still works.
- [ ] Send the message and confirm the sent text is the masked text.
- [ ] Switch tabs, minimise, lock the screen; check the timer pauses.

## Known limitations

- **The website can see text before you mask it.** It is already in the page, and a site may save drafts as you type. The extension cannot prevent that.
- Pressing Enter within 700 ms, or ignoring the popup, sends the original text. There is no send blocking.
- Site markup changes can break the selectors in `content/adapters/`.
- Regex detection misses names and street addresses. A bare 10-digit number starting 6–9 is treated as a phone number. URLs without `http` or `www`, and IPv6, are not detected.
- A value typed again after it has been masked gets a new number, because originals are not remembered.
- Attached files and images are not scanned. Responses are not unmasked.
- Time tracking is approximate (up to about 90 seconds around sleep or a crash) and counts only today. Incognito needs to be enabled for the extension.
- Built for Chrome. Other Chromium browsers may work but are untested; Firefox and Safari are not supported.


## Team development

See [CONTRIBUTING.md](CONTRIBUTING.md) for the pull-request workflow and [TEAM_WORK_SPLIT.md](TEAM_WORK_SPLIT.md) for a suggested division of work across four contributors.

Recommended workflow: one GitHub repository, protected `main` branch, short-lived feature branches, pull requests, and at least one reviewer per change. Do not email ZIPs back and forth as the source of truth.

## Create the GitHub repository

1. On GitHub, sign in and choose **New repository**.
2. Name it `pii-guard`. Choose **Private** if this is an internal/team project, or **Public** if you intend to publish it.
3. Do not initialize it with a README, `.gitignore`, or license because this folder already contains project files.
4. On your computer, open PowerShell in this `pii-guard` folder (the folder containing `manifest.json`).
5. Run:

```bash
git init
git add .
git commit -m "Initial commit: PII Guard Chrome extension"
git branch -M main
git remote add origin https://github.com/YOUR-ORG/pii-guard.git
git push -u origin main
```

Replace `YOUR-ORG` with your GitHub username or organization. GitHub may ask you to authenticate in a browser.

## Invite teammates

In the GitHub repository, open **Settings → Collaborators** (or **Collaborators and teams**) and invite the other three members by their GitHub usernames. Give write access only to people who need to push branches. Use pull requests to merge changes.

## Load the extension on each teammate's computer

Every teammate should:
1. Clone the repository: `git clone https://github.com/YOUR-ORG/pii-guard.git`
2. Open the cloned `pii-guard` folder in their file manager.
3. Visit `chrome://extensions` in Chrome and enable **Developer mode**.
4. Choose **Load unpacked** and select the cloned folder containing `manifest.json`.
5. When code changes are merged, run `git pull` in the folder, click the extension's **Reload** button, and refresh ChatGPT, Claude and Gemini tabs.

Each teammate loads the extension locally in their own Chrome profile. A GitHub repository shares source code; it does not automatically install or update the extension on their browser.
