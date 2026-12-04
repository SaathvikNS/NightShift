# NightShift

NightShift is a Chromium Manifest V3 extension that applies a selective dark theme to websites. It inspects computed colors on common page elements and assigns theme classes to bright surfaces and dark text, rather than inverting the entire page.

The extension provides a global enable switch, a per-site exclusion control, three operating modes, and an adjustable darkness level.

## Features

- **Selective page darkening:** maps bright backgrounds to dark surface colors and lightens dark text.
- **Existing dark-surface handling:** elements with already-dark backgrounds are marked so NightShift does not replace their background color.
- **Media handling:** images, videos, canvas elements, and SVGs are excluded from theme filters.
- **Adjustable darkness:** choose an intensity from 50% to 100%; this changes the generated palette.
- **Global enable/disable:** turn NightShift on or off across websites.
- **Per-domain exclusions:** exclude a hostname; the exclusion also covers its subdomains.
- **Three modes:**
  - **Always Dark:** apply the theme regardless of the operating-system preference.
  - **System:** apply the theme only while the operating system prefers a dark color scheme.
  - **Disabled:** do not apply the theme.
- **Dynamic page updates:** a mutation observer handles added elements and relevant text, class, and inline-style changes. It processes affected subtrees and ignores NightShift's own class-only changes to reduce redundant work.
- **Settings synchronization:** preferences are stored with `chrome.storage.sync` and updates are broadcast to open tabs where the extension is available.
- **Frame support:** the content script is configured to run in all frames on matching pages.

## How it works

NightShift is made up of a background service worker, a content script, and the popup/options interfaces.

1. **`background.js`** reads and normalizes settings, handles messages from the extension UI, persists changes, and notifies affected open tabs.
2. **`theme-utils.js`** provides shared helpers for parsing RGB/RGBA and hexadecimal colors, calculating sRGB relative luminance, validating hostnames, matching exclusions, and normalizing settings.
3. **`content.js`** checks computed background and text colors on common content elements. It assigns classes when a color crosses the configured luminance thresholds, sets the palette based on intensity, and observes relevant page mutations.
4. **`dark-mode.css`** applies the palette to tagged elements and styles common form controls and scrollbars. Images, videos, canvas, SVG, and elements classified as already dark are not given a theme filter.
5. **`popup/`** contains the quick controls for the global toggle, current-site exclusion, and darkness intensity.
6. **`options/`** contains the mode selector, excluded-domain list, and reset control.

The luminance helper uses the sRGB transfer function and WCAG relative-luminance coefficients. The classification cutoffs used by the content script are heuristic thresholds; they do not guarantee ideal contrast or correct treatment of every website.

## Settings

| Setting | Behaviour |
|---|---|
| Global toggle | Enables or disables NightShift across websites |
| Darkness | Adjusts the generated palette from 50% to 100% |
| Always Dark | Applies the theme regardless of the OS color-scheme preference |
| System | Applies the theme while the OS prefers a dark color scheme |
| Disabled | Turns the theme off |
| Excluded domains | Skips the listed hostname and its subdomains |

Settings are stored in `chrome.storage.sync` under the `nightshift_settings` key. The default settings enable NightShift, use 100% intensity, select Always Dark mode, and contain no excluded domains.

The popup can exclude or re-enable the current site's hostname. Use the options page to add or remove exclusions and change the operating mode. The reset control restores the defaults.

## Install locally

NightShift is a Chromium-based browser extension. You can load it unpacked in browsers such as Google Chrome and Microsoft Edge.

1. Clone or download this repository.
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Select the repository folder that contains `manifest.json`.

No build step is required. The repository already includes the PNG icons referenced by the manifest.

## Development

Node.js 22 or later is used by the repository's checks.

Install the development dependency and run the checks:

```bash
npm install
npm run check
npm test
```

Regenerate the extension icons after changing the icon artwork:

```bash
npm run icons
```

The icon generator uses [Sharp](https://sharp.pixelplumbing.com/) to create 16, 32, 48, and 128 pixel PNG files from the SVG artwork.

## Tests and continuous integration

The Node.js test suite currently covers the shared utility functions:

- RGB, RGBA, and hexadecimal color parsing, including fractional and percentage alpha values
- sRGB relative-luminance calculation
- Domain and URL normalization
- Exact-hostname and subdomain exclusion matching
- Intensity bounds and settings normalization

The `npm run check` script performs JavaScript syntax checks on the background script, content script, shared utilities, popup script, and options script.

GitHub Actions runs both checks on pushes and pull requests targeting `main`.

These automated checks do not exercise the extension inside a browser. They do not verify visual results across websites, browser-specific restrictions, cross-origin frames, or every dynamically rendered page.

## Project structure

```text
NightShift/
├── .github/
│   └── workflows/
│       └── ci.yml
├── icons/
│   ├── icon.svg
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── options/
│   ├── options.css
│   ├── options.html
│   └── options.js
├── popup/
│   ├── popup.css
│   ├── popup.html
│   └── popup.js
├── tests/
│   └── theme-utils.test.js
├── background.js
├── content.js
├── dark-mode.css
├── generate_icons.js
├── manifest.json
├── package-lock.json
├── package.json
└── theme-utils.js
```

## Limitations

- Website markup and CSS vary. The extension uses a fixed set of common element selectors and color thresholds, so some components may be missed or classified incorrectly.
- It does not understand the semantic purpose of each element or guarantee accessible contrast.
- Canvas-rendered content and content inside restricted or cross-origin embedded documents may not be fully themeable.
- Browser-internal pages and other restricted browser surfaces do not permit normal extension content-script injection.
- The automated tests cover utility logic, not end-to-end browser rendering. Test the unpacked extension on the sites you use before relying on its appearance.

NightShift is an independently developed browser-extension project. Its general-purpose theme is heuristic and should not be expected to render every website perfectly.
