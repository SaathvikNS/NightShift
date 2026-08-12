// Default settings schema
const DEFAULT_SETTINGS = {
  globalEnabled: true,
  intensity: 100, // 0 to 100%
  mode: 'always', // 'always' | 'system' | 'off'
  disabledDomains: {} // Key-value pairs: e.g. {"example.com": true}
};

// Initialize settings on installation
chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.sync.get('nightshift_settings');
  if (!data.nightshift_settings) {
    await chrome.storage.sync.set({ nightshift_settings: DEFAULT_SETTINGS });
  }
});

// Broadcast state updates to active tabs
async function notifyTab(tabId, message) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch (err) {
    // Content script might not be injected in chrome:// or restricted pages
  }
}

// Handle runtime messages from Popup & Content Scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.sync.get('nightshift_settings', (data) => {
      sendResponse(data.nightshift_settings || DEFAULT_SETTINGS);
    });
    return true; // Keep message channel open for async response
  }

  if (message.type === 'UPDATE_SETTINGS') {
    const updated = message.payload;
    chrome.storage.sync.set({ nightshift_settings: updated }, () => {
      sendResponse({ status: 'SUCCESS', settings: updated });
      // Notify all tabs about setting change
      chrome.tabs.query({}, (tabs) => {
        for (const tab of tabs) {
          if (tab.id && tab.url && !isRestrictedUrl(tab.url)) {
            notifyTab(tab.id, { type: 'SETTINGS_CHANGED', payload: updated });
          }
        }
      });
    });
    return true;
  }

  if (message.type === 'TOGGLE_SITE_DOMAIN') {
    const { domain, disabled } = message.payload;
    chrome.storage.sync.get('nightshift_settings', (data) => {
      const settings = data.nightshift_settings || DEFAULT_SETTINGS;
      if (disabled) {
        settings.disabledDomains[domain] = true;
      } else {
        delete settings.disabledDomains[domain];
      }
      chrome.storage.sync.set({ nightshift_settings: settings }, () => {
        sendResponse({ status: 'SUCCESS', settings });
        // Notify tabs matching domain
        chrome.tabs.query({}, (tabs) => {
          for (const tab of tabs) {
            if (tab.id && tab.url && tab.url.includes(domain)) {
              notifyTab(tab.id, { type: 'SETTINGS_CHANGED', payload: settings });
            }
          }
        });
      });
    });
    return true;
  }

  if (message.type === 'RESET_SETTINGS') {
    chrome.storage.sync.set({ nightshift_settings: DEFAULT_SETTINGS }, () => {
      sendResponse({ status: 'SUCCESS', settings: DEFAULT_SETTINGS });
    });
    return true;
  }
});

function isRestrictedUrl(url) {
  return !url ||
    url.startsWith('chrome://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('edge://') ||
    url.startsWith('about:');
}
