# NightShift — Smart Dark Mode

A browser extension that forces a beautiful, highly readable dark theme onto any website — without ruining images, videos, or pages that are already dark.

Rather than blindly slapping a CSS filter over everything, NightShift scans each page at runtime and selectively darkens **only** the bright background containers and lightens **only** the low-contrast text. Anything that is already dark, or is media like `<img>`/`<video>`/`<canvas>`/`<svg>`, is left completely untouched.

---

## What's happening in this project

NightShift is a **Manifest V3 Chrome extension** built with vanilla JavaScript. It is split into a few focused pieces:

### Architecture

| File / Folder | Purpose |
| --- | --- |
| `manifest.json` | MV3 extension manifest — declares permissions, the service worker, content scripts, popup, options page, and icons. |
| `background.js` | Service worker. Owns the settings storage, handles all cross-context messages (`GET_SETTINGS`, `UPDATE_SETTINGS`, `TOGGLE_SITE_DOMAIN`, `RESET_SETTINGS`), and broadcasts setting changes to every open tab. |
| `content.js` | The brain. Injected at `document_start` into every page. Decides whether dark mode should apply and scans the DOM to tag elements for theming. |
| `dark-mode.css` | The theme engine. Applies the dark palette exclusively to the classes tagged by `content.js`. |
| `popup/` | The toolbar popup — global on/off toggle, per-site enable/disable, and a darkness intensity slider. |
| `options/` | Full preferences page — scheduling mode, domain exclusion list, and reset to defaults. |
| `icons/` + `generate_icons.js` | Generated PNG icon assets (a moon logo) produced with the `sharp` library. |

### How the theming works

The key idea is a **two-phase "tag then style" pipeline**:

1. **Tag (content.js)** — On load and whenever the DOM changes (via a debounced `MutationObserver`), the script walks the page and measures each element's computed background and text colors with the W3C relative luminance formula:

   - Backgrounds with luminance `> 220` are tagged `ns-darkened-bg` (maps to `#1e1e1e`).
   - Backgrounds with luminance between `130` and `220` are tagged `ns-darkened-elevated` (maps to `#282828`).
   - Backgrounds already darker than `130` are tagged `ns-preserve-dark` so they are never overwritten.
   - Text darker than `100` is tagged `ns-lightened-text` so it can be lifted to a readable `#e0e0e0`.

2. **Style (dark-mode.css)** — All overrides are scoped under `html.nightshift-active` and target only those injected classes. Media elements and preserved-dark containers get an explicit `filter: none !important` guard so they always render as-is.

Because only bright elements get touched, dark websites stay looking exactly as designed, and images/media keep their original colors and contrast.

### Settings

All preferences are stored in `chrome.storage.sync` under a single `nightshift_settings` object:

| Setting | Description |
| --- | --- |
| `globalEnabled` | Master on/off switch. |
| `intensity` | Darkness intensity (50–100%), adjustable from the popup. |
| `mode` | `always` (always dark), `system` (follow the OS theme), or `off`. |
| `disabledDomains` | A set of domains where NightShift should never activate. |

Restricted pages (`chrome://`, `edge://`, `about:`, and extension pages) are always skipped automatically.

---

## Install / load in a browser

1. Run `npm install` (only needed if you want to regenerate icons via `node generate_icons.js`).
2. Open your browser's **Extensions** page (`chrome://extensions`).
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and select this project folder.

## Project layout

```
nightshift/
├── manifest.json          # MV3 manifest
├── background.js          # Service worker: settings + messaging
├── content.js             # DOM scanning & element tagging
├── dark-mode.css          # Selective dark theme rules
├── generate_icons.js      # Icon generator (needs `npm install`)
├── icons/                 # Generated PNG icons
├── popup/                 # Toolbar popup UI (HTML/CSS/JS)
└── options/               # Preferences page (HTML/CSS/JS)
```
