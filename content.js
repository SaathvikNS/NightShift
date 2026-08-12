(function () {
  'use strict';

  let currentSettings = null;
  let observer = null;
  let debounceTimer = null;

  // Calculate W3C relative luminance (0 to 255 scale)
  function getLuminance(r, g, b) {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Parse color string (rgb, rgba, hex) into RGB values
  function parseColor(colorStr) {
    if (!colorStr || colorStr === 'transparent' || colorStr.includes('rgba(0, 0, 0, 0)')) {
      return null;
    }
    const match = colorStr.match(/\d+/g);
    if (match && match.length >= 3) {
      return {
        r: parseInt(match[0], 10),
        g: parseInt(match[1], 10),
        b: parseInt(match[2], 10),
        a: match[3] !== undefined ? parseFloat(match[3]) : 1
      };
    }
    return null;
  }

  // Check if a domain is disabled in settings
  function isDomainDisabled(settings) {
    const domain = window.location.hostname;
    return settings.disabledDomains && settings.disabledDomains[domain];
  }

  function shouldApply(settings) {
    if (!settings || !settings.globalEnabled) return false;
    if (isDomainDisabled(settings)) return false;
    if (settings.mode === 'off') return false;
    if (settings.mode === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return false;
    }
    return true;
  }

  // Scan the page and selectively darken ONLY bright elements
  function processPageElements() {
    // Select containers, structural blocks, and text elements
    const elements = document.querySelectorAll(
      'div, section, article, main, header, footer, nav, aside, p, span, h1, h2, h3, h4, h5, h6, li, td, th'
    );

    elements.forEach((el) => {
      // Skip media elements or elements already processed
      if (el.tagName === 'IMG' || el.tagName === 'VIDEO' || el.tagName === 'CANVAS' || el.tagName === 'SVG') {
        return;
      }

      const style = window.getComputedStyle(el);

      // --- 1. HANDLE BACKGROUND LUMINANCE ---
      const bgRgb = parseColor(style.backgroundColor);
      if (bgRgb && bgRgb.a > 0.1) {
        const bgLuminance = getLuminance(bgRgb.r, bgRgb.g, bgRgb.b);

        // ONLY darken elements with HIGH brightness (> 130 out of 255)
        if (bgLuminance > 130) {
          if (bgLuminance > 220) {
            el.classList.add('ns-darkened-bg'); // Maps to #1e1e1e
          } else {
            el.classList.add('ns-darkened-elevated'); // Maps to #282828
          }
        } else {
          // It's already dark! Preserve it and mark it so rules don't overwrite it
          el.classList.add('ns-preserve-dark');
        }
      }

      // --- 2. HANDLE TEXT CONTRAST ---
      const textRgb = parseColor(style.color);
      if (textRgb) {
        const textLuminance = getLuminance(textRgb.r, textRgb.g, textRgb.b);

        // Lighten text ONLY if it's currently dark (< 100 out of 255)
        if (textLuminance < 100) {
          el.classList.add('ns-lightened-text');
        }
      }
    });
  }

  function applyTheme(settings) {
    currentSettings = settings;

    if (shouldApply(settings)) {
      document.documentElement.classList.add('nightshift-active');
      processPageElements();
      setupMutationObserver();
    } else {
      removeTheme();
    }
  }

  function removeTheme() {
    document.documentElement.classList.remove('nightshift-active');

    // Clean up injected classes across elements
    const modifiedElements = document.querySelectorAll('.ns-darkened-bg, .ns-darkened-elevated, .ns-lightened-text, .ns-preserve-dark');
    modifiedElements.forEach((el) => {
      el.classList.remove('ns-darkened-bg', 'ns-darkened-elevated', 'ns-lightened-text', 'ns-preserve-dark');
    });

    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function setupMutationObserver() {
    if (observer) return;

    observer = new MutationObserver(() => {
      if (!document.documentElement.classList.contains('nightshift-active')) return;

      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        processPageElements();
      }, 200);
    });

    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  // Load settings on startup
  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (settings) => {
    if (chrome.runtime.lastError) return;
    if (settings) applyTheme(settings);
  });

  // Listen for setting changes from popup/options
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SETTINGS_CHANGED') {
      applyTheme(message.payload);
    }
  });
})();
