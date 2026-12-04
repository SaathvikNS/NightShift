(function () {
  'use strict';

  const utils = globalThis.NightShiftUtils;
  if (!utils) return;

  const SELECTOR = 'div, section, article, main, header, footer, nav, aside, p, span, h1, h2, h3, h4, h5, h6, li, td, th, a, label, button';
  const CLASS_SELECTOR = utils.NS_CLASSES.map((name) => `.${name}`).join(', ');
  let currentSettings = null;
  let observer = null;
  let debounceTimer = null;
  let mediaQuery = null;
  let mediaQueryHandler = null;

  function isDomainDisabled(settings) {
    return utils.isDomainDisabled(window.location.hostname, settings.disabledDomains);
  }

  function shouldApply(settings) {
    if (!settings || !settings.globalEnabled || settings.mode === 'off' || isDomainDisabled(settings)) return false;
    return settings.mode !== 'system' || !mediaQuery || mediaQuery.matches;
  }

  function setPalette(intensity) {
    const amount = (utils.clampIntensity(intensity) - 50) / 50;
    const mix = (light, dark) => {
      const parse = (hex) => [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
      const a = parse(light);
      const b = parse(dark);
      return `#${a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, '0')).join('')}`;
    };
    const root = document.documentElement;
    root.style.setProperty('--ns-bg-base', mix('#303030', '#121212'));
    root.style.setProperty('--ns-bg-surface', mix('#555555', '#1e1e1e'));
    root.style.setProperty('--ns-bg-elevated', mix('#666666', '#282828'));
    root.style.setProperty('--ns-text-primary', mix('#c0c0c0', '#e0e0e0'));
    root.style.setProperty('--ns-text-secondary', mix('#999999', '#aaaaaa'));
    root.style.setProperty('--ns-border-color', mix('#666666', '#333333'));
  }

  function clearElementClasses(root = document) {
    const elements = [];
    if (root instanceof Element && root.matches(CLASS_SELECTOR)) elements.push(root);
    if (root.querySelectorAll) elements.push(...root.querySelectorAll(CLASS_SELECTOR));
    elements.forEach((element) => element.classList.remove(...utils.NS_CLASSES));
  }

  function processElement(element) {
    if (!(element instanceof Element) || !element.matches(SELECTOR)) return;
    element.classList.remove(...utils.NS_CLASSES);

    const style = window.getComputedStyle(element);
    const background = utils.parseColor(style.backgroundColor);
    if (background && background.a > 0.05) {
      const luminance = utils.getRelativeLuminance(background);
      if (luminance > 220) element.classList.add('ns-darkened-bg');
      else if (luminance > 130) element.classList.add('ns-darkened-elevated');
      else element.classList.add('ns-preserve-dark');
    }

    const text = utils.parseColor(style.color);
    if (text && utils.getRelativeLuminance(text) < 100) {
      element.classList.add('ns-lightened-text');
    }
  }

  function processSubtree(node) {
    if (node instanceof Element) {
      processElement(node);
      node.querySelectorAll(SELECTOR).forEach(processElement);
    } else if (node && node.parentElement) {
      processElement(node.parentElement);
    }
  }

  function processPageElements() {
    document.querySelectorAll(SELECTOR).forEach(processElement);
  }

  function removeTheme() {
    document.documentElement.classList.remove('nightshift-active');
    clearElementClasses();
    ['--ns-bg-base', '--ns-bg-surface', '--ns-bg-elevated', '--ns-text-primary', '--ns-text-secondary', '--ns-border-color'].forEach((name) => {
      document.documentElement.style.removeProperty(name);
    });
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  function normalizedClassName(value) {
    return (value || '').split(/\s+/).filter((name) => name && !utils.NS_CLASSES.includes(name) && name !== 'nightshift-active').sort().join(' ');
  }

  function setupMutationObserver() {
    if (observer || !document.documentElement) return;
    observer = new MutationObserver((mutations) => {
      const affected = new Set();
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class' &&
            normalizedClassName(mutation.oldValue) === normalizedClassName(mutation.target.className)) continue;
        if (mutation.target === document.documentElement && mutation.type === 'attributes') continue;
        if (mutation.type === 'childList') {
          if (mutation.target instanceof Element) affected.add(mutation.target);
          mutation.addedNodes.forEach((node) => {
            if (node instanceof Element) affected.add(node);
          });
        } else if (mutation.type === 'characterData') {
          if (mutation.target.parentElement) affected.add(mutation.target.parentElement);
        } else if (mutation.target instanceof Element) {
          affected.add(mutation.target);
        }
      }
      if (!affected.size) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!document.documentElement.classList.contains('nightshift-active')) return;
        affected.forEach(processSubtree);
      }, 100);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['class', 'style']
    });
  }

  function applyTheme(settings) {
    currentSettings = utils.normalizeSettings(settings);
    if (!shouldApply(currentSettings)) {
      removeTheme();
      return;
    }
    setPalette(currentSettings.intensity);
    document.documentElement.classList.add('nightshift-active');
    processPageElements();
    setupMutationObserver();
  }

  function handleSystemThemeChange() {
    if (currentSettings && currentSettings.mode === 'system') applyTheme(currentSettings);
  }

  if (window.matchMedia) {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQueryHandler = handleSystemThemeChange;
    if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', mediaQueryHandler);
    else if (mediaQuery.addListener) mediaQuery.addListener(mediaQueryHandler);
  }

  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (settings) => {
    if (chrome.runtime.lastError) return;
    if (settings) applyTheme(settings);
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message && message.type === 'SETTINGS_CHANGED') applyTheme(message.payload);
  });
})();