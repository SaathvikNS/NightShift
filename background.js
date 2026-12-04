importScripts('theme-utils.js');

const DEFAULT_SETTINGS = Object.freeze({
  globalEnabled: true,
  intensity: 100,
  mode: 'always',
  disabledDomains: {}
});

function getSettings(callback) {
  chrome.storage.sync.get('nightshift_settings', (data) => {
    callback(NightShiftUtils.normalizeSettings(data.nightshift_settings || DEFAULT_SETTINGS));
  });
}

function isRestrictedUrl(url) {
  if (typeof url !== 'string' || !url) return true;
  try {
    const parsed = new URL(url);
    return !['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname;
  } catch {
    return true;
  }
}

async function notifyTab(tabId, message) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch {
    // Restricted pages and tabs without an injected content script are expected.
  }
}

function broadcastSettings(settings, predicate = () => true) {
  chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      if (tab.id && !isRestrictedUrl(tab.url) && predicate(tab)) {
        void notifyTab(tab.id, { type: 'SETTINGS_CHANGED', payload: settings });
      }
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  getSettings((settings) => {
    chrome.storage.sync.set({ nightshift_settings: settings });
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return false;

  if (message.type === 'GET_SETTINGS') {
    getSettings(sendResponse);
    return true;
  }

  if (message.type === 'UPDATE_SETTINGS') {
    const settings = NightShiftUtils.normalizeSettings(message.payload);
    chrome.storage.sync.set({ nightshift_settings: settings }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ status: 'ERROR', error: chrome.runtime.lastError.message });
        return;
      }
      sendResponse({ status: 'SUCCESS', settings });
      broadcastSettings(settings);
    });
    return true;
  }

  if (message.type === 'TOGGLE_SITE_DOMAIN') {
    const domain = NightShiftUtils.normalizeDomain(message.payload && message.payload.domain);
    if (!domain) {
      sendResponse({ status: 'ERROR', error: 'Invalid domain.' });
      return false;
    }
    getSettings((settings) => {
      if (message.payload.disabled) settings.disabledDomains[domain] = true;
      else delete settings.disabledDomains[domain];
      chrome.storage.sync.set({ nightshift_settings: settings }, () => {
        if (chrome.runtime.lastError) {
          sendResponse({ status: 'ERROR', error: chrome.runtime.lastError.message });
          return;
        }
        sendResponse({ status: 'SUCCESS', settings });
        broadcastSettings(settings, (tab) => {
          try {
            const hostname = new URL(tab.url).hostname;
            return hostname === domain || hostname.endsWith(`.${domain}`);
          } catch {
            return false;
          }
        });
      });
    });
    return true;
  }

  if (message.type === 'RESET_SETTINGS') {
    const settings = NightShiftUtils.normalizeSettings(DEFAULT_SETTINGS);
    chrome.storage.sync.set({ nightshift_settings: settings }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ status: 'ERROR', error: chrome.runtime.lastError.message });
        return;
      }
      sendResponse({ status: 'SUCCESS', settings });
      broadcastSettings(settings);
    });
    return true;
  }

  return false;
});
