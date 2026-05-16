# Technical Details

> Back to [README.md](README.md)

The sections below are for developers and contributors interested in how the extension works under the hood.

## Architecture

The extension uses a two-layer architecture to bridge Chrome's content script sandbox with Seek's page context:

```
┌──────────────────────────────────────────────────────────────────────┐
│  Page Context (seek.com.au)                                          │
│                                                                      │
│  hook.js                                                             │
│  ├── Wraps window.fetch and XMLHttpRequest                           │
│  ├── Intercepts jobDetails GraphQL responses                         │
│  │   (including jobDetailsWithPersonalised from homepage)            │
│  ├── Extracts ApplicantCount from insights array                     │
│  └── Dispatches CustomEvent with {jobId, count, label}               │
│                                                                      │
│         │ CustomEvent: "seek-applicant-count"                        │
│         ▼                                                            │
│  Content Script Sandbox                                              │
│                                                                      │
│  index.js                                                            │
│  ├── Listens for applicant count events                              │
│  ├── Stores data in a Map (keyed by jobId)                           │
│  ├── Finds <span> elements with "application volume"                 │
│  ├── Matches elements to jobIds via DOM traversal                    │
│  └── Inserts badge: " · 426 applicants"                              │
│                                                                      │
│  MutationObserver                                                    │
│  ├── Re-renders badges after React DOM updates                       │
│  └── Detects SPA navigation (URL changes)                            │
└──────────────────────────────────────────────────────────────────────┘
```

## Data Extraction Strategies

The extension uses different strategies depending on the page type:

**Homepage** — When you click a job from the Seek homepage, Seek fires a `jobDetailsWithPersonalised` GraphQL query via `fetch`. [hook.js](src/injected/hook.js) intercepts that operation (along with `jobDetails`) and reads applicant data from `data.data.jobDetails` when present. If Seek changes the response shape, update `extractApplicantCount` in `hook.js`.

**Search results pages** — When you click a job in search results, Seek fires a `jobDetails` GraphQL query via `fetch`. The injected `hook.js` script intercepts this response, extracts the `ApplicantCount` insight (which includes the numeric count and the volume label text), and sends it to the content script via a `CustomEvent`. The content script then finds the matching volume label in the DOM and inserts a badge next to it.

**Individual job pages** — When you navigate directly to a job URL (e.g., `seek.com.au/job/12345`), the applicant data is embedded in a `window.SEEK_REDUX_DATA` object inside an inline `<script>` tag. The content script polls for this script element (every 500ms, up to 10 attempts), parses the JSON, extracts the `ApplicantCount`, and renders the badge.

## SPA Navigation

Seek is a React single-page application. Navigating between pages changes the URL without a full page reload. A single `MutationObserver` on `document.body` handles both:

- **DOM changes** — When React re-renders (e.g., new search results load), badges are re-applied after a 100ms debounce
- **URL changes** — When `location.href` changes, the extension re-evaluates the page type and starts Redux data polling if needed

## Key Design Decisions

| Decision | Reason |
|---|---|
| Two extraction strategies | GraphQL interception works for search/homepage where data arrives via async fetch. Redux parsing works for job detail pages where data is embedded in an inline `<script>` tag as `window.SEEK_REDUX_DATA`. The content script polls for this element (every 500ms, up to 10 attempts) since it may be injected dynamically rather than present in the initial HTML. Each strategy covers a case the other can't. |
| Retry mechanism (200ms, 500ms, 1000ms) | Race condition: data often arrives before React renders the volume label element. This applies to both GraphQL interception (response before DOM) and Redux polling (data parsed before DOM). Retries ensure the badge is inserted once the DOM catches up. |
| Store eviction at 50 entries | During long browsing sessions, the jobId-to-count Map would grow indefinitely. Oldest entries are evicted when the limit is reached. |
| Double-injection guard | Since hook.js is injected via a DOM script element and Seek is an SPA, navigation could theoretically trigger re-injection. The `window.__seekApplicantsInsightsHooked` flag prevents wrapping `fetch`/`XHR` twice. |
| Badge inherits className | Instead of custom CSS, the badge copies the `className` from the volume label element it sits next to. This ensures visual consistency with Seek's UI without maintaining separate styles. |
| No background service worker | The extension has no persistent background process. Everything runs in content scripts that activate only on Seek domains. |

## File Structure

No build step or npm scripts — load unpacked from this folder in Chrome. Legal disclaimer: see [DISCLAIMER.md](DISCLAIMER.md).

```
seek-applicants-insights/
├── manifest.json              # Extension manifest (MV3)
├── popup.html                 # Extension toolbar popup
├── popup.js                   # Popup logic (active tab detection, dynamic version)
├── src/
│   ├── content/
│   │   └── index.js           # Content script — DOM rendering, event handling, Redux parsing
│   └── injected/
│       └── hook.js            # Injected into page context — fetch/XHR interception
├── icons/
│   ├── icon.svg               # Source icon (popup hero)
│   ├── icon16.png             # Toolbar icon
│   ├── icon48.png             # Extensions page icon
│   └── icon128.png            # Store listing icon
├── README.md                  # User-facing documentation
├── DISCLAIMER.md              # Learning project / non-affiliation disclaimer
├── LICENSE
└── TECHNICAL.md               # Developer documentation (this file)
```

## Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Allows the popup to query the current tab's URL to show whether the extension is active on a Seek page |
| `host_permissions` (`*://seek.com.au/*`, etc.) | Required for the content script to be injected on Seek domains. Covers both `seek.com.au` and `seek.com` with all subdomains and protocols |

The popup may show “Active on Seek” for `seek.co.nz` and `seek.co.uk` URLs, but content scripts only run on hosts listed in [manifest.json](manifest.json) (`.com` and `.com.au` today).

No other permissions are requested. The extension does not use `storage`, `cookies`, `webRequest`, or any other Chrome APIs beyond content script injection and the popup tab query.

## Debugging

All logs are prefixed with `[Seek Applicants Insights]` and use structured log levels:

| Level | How to see | What it contains |
|---|---|---|
| `debug` | Enable "Verbose" in DevTools console | DOM path traversal, store state, retry attempts, skipped GraphQL operations |
| `info` | Visible at "Default levels" | Data extraction results, badge insertions, navigation events |
| `warn` | Visible at "Default levels" | Matching failures with diagnostic context (text mismatches, missing jobIds) |
| `error` | Always visible | Parse failures, fetch processing errors |

To filter, type `[Seek Applicants Insights]` in the DevTools console filter box.
