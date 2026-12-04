(() => {
  'use strict';

  const NS_CLASSES = ['ns-darkened-bg', 'ns-darkened-elevated', 'ns-lightened-text', 'ns-preserve-dark'];
  const COLOR_RE = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i;

  function parseColor(value) {
    if (typeof value !== 'string') return null;
    const color = value.trim().toLowerCase();
    if (!color || color === 'transparent') return null;

    const rgb = color.match(COLOR_RE);
    if (rgb) {
      const alpha = rgb[4] === undefined ? 1 : (rgb[4].endsWith('%') ? Number.parseFloat(rgb[4]) / 100 : Number.parseFloat(rgb[4]));
      return {
        r: Math.min(255, Math.max(0, Number(rgb[1]))),
        g: Math.min(255, Math.max(0, Number(rgb[2]))),
        b: Math.min(255, Math.max(0, Number(rgb[3]))),
        a: Math.min(1, Math.max(0, alpha))
      };
    }

    const hex = color.match(/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i);
    if (!hex) return null;
    let digits = hex[1];
    if (digits.length <= 4) digits = [...digits].map((part) => part + part).join('');
    const hasAlpha = digits.length === 8;
    return {
      r: Number.parseInt(digits.slice(0, 2), 16),
      g: Number.parseInt(digits.slice(2, 4), 16),
      b: Number.parseInt(digits.slice(4, 6), 16),
      a: hasAlpha ? Number.parseInt(digits.slice(6, 8), 16) / 255 : 1
    };
  }

  function getRelativeLuminance({ r, g, b }) {
    const linearize = (channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    return (0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)) * 255;
  }

  function normalizeDomain(input) {
    if (typeof input !== 'string') return null;
    const value = input.trim();
    if (!value || /\s/.test(value)) return null;
    try {
      const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
      if (url.pathname !== '/' || url.search || url.hash || !url.hostname) return null;
      const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
      if (hostname.length > 253 || !/^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)(?:\.(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?))*$/i.test(hostname)) return null;
      return hostname;
    } catch {
      return null;
    }
  }

  function isDomainDisabled(hostname, disabledDomains = {}) {
    const host = normalizeDomain(hostname);
    if (!host || !disabledDomains || typeof disabledDomains !== 'object') return false;
    return Object.keys(disabledDomains).some((entry) => {
      const domain = normalizeDomain(entry);
      return Boolean(domain && disabledDomains[entry] && (host === domain || host.endsWith(`.${domain}`)));
    });
  }

  function clampIntensity(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(100, Math.max(50, Math.round(number))) : 100;
  }

  function normalizeSettings(input = {}) {
    const source = input && typeof input === 'object' ? input : {};
    const domains = {};
    if (source.disabledDomains && typeof source.disabledDomains === 'object' && !Array.isArray(source.disabledDomains)) {
      for (const [key, value] of Object.entries(source.disabledDomains)) {
        const domain = normalizeDomain(key);
        if (domain && value) domains[domain] = true;
      }
    }
    return {
      globalEnabled: source.globalEnabled !== false,
      intensity: clampIntensity(source.intensity),
      mode: ['always', 'system', 'off'].includes(source.mode) ? source.mode : 'always',
      disabledDomains: domains
    };
  }

  const api = { parseColor, getRelativeLuminance, normalizeDomain, isDomainDisabled, clampIntensity, normalizeSettings, NS_CLASSES };
  globalThis.NightShiftUtils = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();