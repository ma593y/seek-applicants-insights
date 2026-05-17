# Installation Guide

Step-by-step setup for **Seek Applicants Insights** on Windows, macOS, and Linux. No coding, no build tools, and no Git required for the recommended method.

> **Disclaimer:** Unofficial learning project — not affiliated with SEEK. See [DISCLAIMER.md](DISCLAIMER.md).

## Before you start

You will need:

- A **Chromium-based browser** — Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi, or similar
- A **Seek account** — log in at [seek.com.au](https://www.seek.com.au/) or [seek.com](https://www.seek.com/) so applicant counts can load (the extension only shows data Seek already sends to your browser)
- A few minutes to download files and enable **Developer mode** in your browser

This extension is **not** on the Chrome Web Store. You install it from this GitHub repository by loading the folder into your browser. Turning on **Developer mode** is normal for that type of install and does not mean anything is wrong with the extension.

There is **no install program** and **no build step** — you download a ZIP, unzip it, and point your browser at the folder.

## Quick summary

1. [Download the ZIP](#step-1-get-the-extension-files)
2. [Unzip it](#step-1-get-the-extension-files) on your computer
3. In Chrome or Edge: [Load unpacked](#step-3-install-in-google-chrome) and select the folder that [contains `manifest.json`](#step-2-which-folder-to-select)
4. [Verify](#verify-it-worked) on Seek

For a shorter version, see the [Installation](README.md#installation) section in the README.

---

## Step 1: Get the extension files

### Recommended: Download ZIP (no Git)

1. Open the repository: [github.com/ma593y/seek-applicants-insights](https://github.com/ma593y/seek-applicants-insights)
2. Click the green **Code** button
3. Click **Download ZIP**

Or use this direct link: [Download ZIP (main branch)](https://github.com/ma593y/seek-applicants-insights/archive/refs/heads/main.zip)

You do not need a GitHub account to download.

### Unzip on your operating system

#### Windows

1. Open your **Downloads** folder
2. Right-click `seek-applicants-insights-main.zip` (or similar name)
3. Choose **Extract All…** and confirm
4. You should get a folder like `C:\Users\YourName\Downloads\seek-applicants-insights-main\`

#### macOS

1. Open **Downloads** in Finder
2. Double-click the ZIP file — macOS creates a folder automatically
3. You should get something like `/Users/YourName/Downloads/seek-applicants-insights-main/`

#### Linux

1. Open the ZIP in your file manager and choose **Extract Here**, or
2. In a terminal (optional): `unzip seek-applicants-insights-main.zip -d ~/Downloads`

You should get `~/Downloads/seek-applicants-insights-main/` (path may vary).

---

## Step 2: Which folder to select

When you click **Load unpacked**, you must choose the folder that **directly contains** `manifest.json` — not a parent folder and not a random subfolder.

### Checklist

Open the folder in your file manager. At the **same level** you should see all of these:

- `manifest.json`
- `popup.html`
- `popup.js`
- `src/` (folder)
- `icons/` (folder)

If you only see another folder with a similar name inside, open **that** inner folder and use it.

### Correct vs wrong

**Correct** — select this folder:

```
seek-applicants-insights-main/
├── manifest.json    ← must be here
├── popup.html
├── popup.js
├── src/
└── icons/
```

**Wrong** — do not select only `Downloads/` if it only contains:

```
Downloads/
└── seek-applicants-insights-main/
    └── manifest.json   ← too high; go one level deeper
```

### If something goes wrong

| Problem | What to try |
|--------|-------------|
| “Manifest file is missing or unreadable” | You picked the wrong folder. Select the folder that contains `manifest.json` at its top level. |
| **Load unpacked** is greyed out | Turn on **Developer mode** first (see Chrome or Edge steps below). |
| Extension loads but does nothing on Seek | Confirm the extension is **enabled**, you are **logged in** to Seek, and you **refreshed** the page. See [Verify it worked](#verify-it-worked) and [Install troubleshooting](#install-troubleshooting). |

---

## Step 3: Install in Google Chrome

1. Open Chrome
2. In the address bar, type `chrome://extensions/` and press Enter
3. Turn on **Developer mode** (toggle in the **top right**)
4. Click **Load unpacked**
5. Browse to your unzipped folder (e.g. `seek-applicants-insights-main`) and click **Select Folder**
6. **Seek Applicants Insights** should appear in the list with no errors

Optional: click the **puzzle** icon in the toolbar → pin the extension so the icon stays visible.

---

## Step 3 (alternative): Install in Microsoft Edge

1. Open Edge
2. In the address bar, type `edge://extensions/` and press Enter
3. Turn on **Developer mode** (toggle in the **bottom left**)
4. Click **Load unpacked**
5. Browse to your unzipped folder (e.g. `seek-applicants-insights-main`) and click **Select Folder**
6. The extension should appear in the list

Optional: pin the extension from the toolbar extensions menu.

---

## Other Chromium browsers

Browsers such as **Brave**, **Opera**, and **Vivaldi** use the same idea: open their extensions page, enable developer or developer-mode options if prompted, then use **Load unpacked** (or equivalent) and select the same folder that contains `manifest.json`.

Examples:

- Brave: `brave://extensions/`
- Opera: `opera://extensions/`

Exact labels may differ slightly; look for **Developer mode** and **Load unpacked**.

---

## Verify it worked

1. On the extensions page, confirm **Seek Applicants Insights** is listed and the switch is **on**
2. Click the extension icon in the toolbar — on a non-Seek page you may see a message to open Seek; that is expected
3. Go to [seek.com.au](https://www.seek.com.au/) and **log in**
4. **Refresh** the page (or open a job search with listings that show “High application volume” / “Medium application volume”)
5. You should see counts such as **· 426 applicants** next to those labels (after a short delay while Seek loads data)

If counts do not appear, see [Install troubleshooting](#install-troubleshooting) and the [README Troubleshooting](README.md#troubleshooting) section.

---

## Updating after a new release

Unpacked extensions do **not** update automatically.

1. On `chrome://extensions/` or `edge://extensions/`, remove the old **Seek Applicants Insights** entry (or click **Remove**)
2. [Download a fresh ZIP](#recommended-download-zip-no-git) from GitHub
3. Unzip to a new folder (you can delete the old folder afterward)
4. **Load unpacked** again and select the new folder

---

## Optional: Install with Git

If you already use Git:

```bash
git clone https://github.com/ma593y/seek-applicants-insights.git
cd seek-applicants-insights
```

Then follow [Step 3 for Chrome](#step-3-install-in-google-chrome) or [Edge](#step-3-alternative-install-in-microsoft-edge), but select the `seek-applicants-insights` folder (the one that contains `manifest.json` after cloning).

---

## Uninstall

1. Open `chrome://extensions/` or `edge://extensions/`
2. Find **Seek Applicants Insights** and click **Remove**
3. Optionally delete the downloaded or cloned folder from your computer

---

## Install troubleshooting

**Extension installed but popup says “Navigate to Seek”?**

- The extension only runs on Seek domains. Open [seek.com.au](https://www.seek.com.au/) or [seek.com](https://www.seek.com/).

**No applicant counts on listings?**

- Log in to Seek
- Refresh the page after installing
- Not every job shows a volume label — counts only appear where Seek shows “High/Medium application volume”

**Counts appear after a few seconds?**

- Normal. Seek sends applicant data after the page first renders.

For more help, see [README — Troubleshooting](README.md#troubleshooting).

---

## Security note

Install only from this official repository: [github.com/ma593y/seek-applicants-insights](https://github.com/ma593y/seek-applicants-insights). Do not trust random forks or repackaged ZIPs from others. Read [DISCLAIMER.md](DISCLAIMER.md) for limitations and risks.
