# NightShift

NightShift is a Manifest V3 browser extension that applies a selective dark theme to websites. It inspects computed element colors and changes bright page surfaces and low-contrast text instead of applying a blanket inversion filter.

The extension includes a global toggle, per-domain exclusions, three operating modes and an adjustable darkness intensity.

## Features

- **Selective darkening:** identifies bright backgrounds and maps them to dark surface colors.
- **Existing dark-surface preservation:** leaves elements already using dark backgrounds unchanged.
- **Media protection:** does not apply image or video filters to images, video, canvas or SVG elements.
- **Adjustable intensity:** changes the dark palette from a softer setting to a deeper dark theme.
- **Global control:** enable or disable NightShift across supported pages.
- **Per-domain exclusions:** exclude a website; an exclusion also applies to its subdomains.
- **Operating modes:** always on, follow the operating-system dark preference, or off.
- **Dynamic page handling:** observes relevant DOM additions and class/style changes so modern pages can be updated without rescanning the entire document after every mutation.
- **Synchronized preferences:** stores settings using the browser's extension sync storage.

## How it works

NightShift uses a two-part content-script pipeline:

1. `theme-utils.js` parses computed CSS colors, calculates sRGB relative luminance, normalizes domain names and validates settings.
2. `content.js` inspects selected page elements and assigns theme classes only when their computed colors meet the configured thresholds.
3. `dark-mode.css` styles the tagged elements using CSS variables. The intensity setting adjusts the palette.
4. A `MutationObserver` processes affected nodes after page updates. It filters out NightShift's own class-only mutations to avoid an observer feedback loop.

The luminance calculation uses the sRGB transfer function and WCAG relative-luminance coefficients. The current thresholds are heuristic classification thresholds, not a guarantee that every website will have ideal contrast.

## Settings

| Setting | Behaviour |
|---|---|
| Global toggle | Enables or disables the extension globally |
| Darkness | Adjusts the generated dark palette (50–100%) |
| Always Dark | Applies the theme regardless of the OS preference |
| System | Applies the theme while the OS prefers a dark color scheme |
| Off | Disables the theme |
| Excluded domains | Skips the listed hostname and its subdomains |

Settings are stored under `nightshift_settings` in `chrome.storage.sync`.

## Install locally

NightShift currently uses the Chromium extension API and is intended for Chromium-based browsers such as Google Chrome and Microsoft Edge.

1. Download or clone this repository.
2. Open the browser's extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the repository directory containing `manifest.json`.

No build step is required to load the extension.

## Development

Node.js 22 or later is recommended for the repository checks.

```bash
npm install
npm run check
npm test
```

The icon generator uses Sharp:

```bash
npm run icons
```

The generated PNG icons are already included, so icon generation is only needed when changing the icon artwork.

## Tests and continuous integration

The unit tests cover:

- RGB, RGBA and hexadecimal color parsing
- Fractional and percentage alpha values
- sRGB relative luminance
- Domain normalization and exclusion matching
- Settings normalization and intensity bounds

GitHub Actions runs JavaScript syntax checks and the unit test suite on pushes and pull requests targeting `main`.

These tests validate the shared utility layer. They do not replace testing the extension in a real browser against different websites, embedded frames, complex themes and dynamically rendered applications.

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
├── package.json
└── theme-utils.js
```

## Limitations

- Website layouts and CSS vary significantly. Some pages may need site-specific handling.
- The extension cannot run on browser-internal pages or other restricted browser surfaces.
- The theme uses computed-color heuristics; it does not understand the semantic purpose of every page component.
- Canvas-rendered content and content inside cross-origin embedded documents may not be fully themeable.
- Automated tests cover utility logic, not visual rendering across the web.

NightShift is an independently developed browser-extension project. Its behaviour should be considered a prototype-quality general-purpose theme rather than a promise of perfect rendering on every website.
