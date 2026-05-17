# Seek Applicants Insights

A Chrome extension that reveals the exact number of applicants on Seek job listings — replacing vague labels like "High application volume" with real numbers like "426 applicants".

> **Disclaimer:** Unofficial learning project — not affiliated with SEEK. See [DISCLAIMER.md](DISCLAIMER.md).

> This repository is public for transparency. It is not accepting contributions or pull requests at this time.

## Distribution

This extension is distributed **through this GitHub repository only** ([download the ZIP](https://github.com/ma593y/seek-applicants-insights/archive/refs/heads/main.zip) or clone the repo, then use **Load unpacked** in Chrome or Edge). See [INSTALL.md](INSTALL.md) for full setup steps. It is **not** published on the Chrome Web Store. Install only from sources you trust; Seek may change their site at any time and break compatibility without notice.

## The Problem

When browsing jobs on [Seek](https://www.seek.com.au/), you see labels like **"High application volume"** or **"Medium application volume"** next to listings. But you never see the actual number. That count already exists — Seek's own API sends it to your browser, but the UI hides it behind those generic labels.

This extension reads that hidden count and displays it inline, right next to the volume label:

> High application volume **· 426 applicants**

No extra network requests. No scraping. Just surfacing data your browser already has.

## Features

- **Exact Counts** — See the precise number of applicants (e.g., "262 applicants") instead of vague volume labels
- **Works Everywhere** — Homepage, search results pages, and individual job detail pages
- **SPA-Aware** — Keeps working as you navigate between pages without reloading (Seek is a single-page React app)
- **Auto-Updates** — Badges re-render automatically when React updates the DOM
- **Zero Dependencies** — Pure vanilla JavaScript, no libraries, no build step, no background processes
- **Privacy First** — No data stored, no data transmitted, no tokens accessed — runs entirely in your browser

## Installation

### Quick install (Windows, Mac, or Linux)

No Git or terminal required.

1. **Download** the project as a ZIP: [Download ZIP](https://github.com/ma593y/seek-applicants-insights/archive/refs/heads/main.zip) (or on GitHub: **Code** → **Download ZIP**)
2. **Unzip** the file (Windows: right-click → **Extract All**; Mac: double-click the ZIP; Linux: extract in your file manager)
3. **Load in your browser** using the Chrome or Edge steps below

**Important:** When you click **Load unpacked**, select the unzipped folder that **directly contains** `manifest.json` (often named `seek-applicants-insights-main`), not your Downloads folder or a parent folder.

Developer mode is required for extensions installed outside the Chrome Web Store — that is expected for this project.

**Full guide:** Step-by-step instructions for every OS, folder checks, updates, and uninstall: **[INSTALL.md](INSTALL.md)**

### Chrome

1. Open `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top right)
3. Click **Load unpacked**
4. Select the folder that contains `manifest.json`

### Edge

1. Open `edge://extensions/`
2. Enable **Developer mode** (toggle in the bottom left)
3. Click **Load unpacked**
4. Select the folder that contains `manifest.json`

### Optional: install with Git

```bash
git clone https://github.com/ma593y/seek-applicants-insights.git
```

Then **Load unpacked** and select the cloned folder (the one that contains `manifest.json`).

## Usage

1. **Log in** to your Seek account (applicant data is only available for authenticated users)
2. **Browse jobs** at `https://www.seek.com.au/` or `https://www.seek.com/` — works on the homepage, search results, and individual job pages
3. Applicant counts appear automatically next to any job showing a volume label
4. Click the **extension icon** in the toolbar to see whether it's active on the current page

## Privacy

This extension has a minimal permission footprint:

- **Does not persist** any data (no localStorage, no cookies, no IndexedDB — only in-memory state during the session)
- **Does not transmit** any data (no external requests, no analytics, no telemetry)
- **Does not access** your authentication tokens or personal information
- **Only reads** applicant count data that Seek's API already sends to your browser
- **Runs entirely locally** — all processing happens in your browser
- **`activeTab` permission** is only used by the popup to detect if you're on a Seek page

Full disclaimer: [DISCLAIMER.md](DISCLAIMER.md).

## Requirements

- Google Chrome, Microsoft Edge, or any Chromium-based browser
- Logged in to a Seek account (applicant counts require authentication)

## Troubleshooting

**Applicant counts not showing?**

- Make sure you're logged in to Seek
- Refresh the page after installing the extension
- Check that the extension is enabled in your browser's extensions page
- Not all job listings have applicant counts — only those with volume labels

**Counts appear after a short delay?**

- This is expected. The extension waits for Seek's API to deliver the data, which arrives after the initial page render

**Popup says "Navigate to Seek"?**

- The extension only activates on Seek domains. Open `https://www.seek.com.au/` to use it

---

## Technical Details

For installation on Windows, Mac, and Linux, see [INSTALL.md](INSTALL.md). For architecture, data flow, design decisions, and debugging guidance, see [TECHNICAL.md](TECHNICAL.md).

## License

MIT