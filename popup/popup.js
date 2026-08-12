document.addEventListener('DOMContentLoaded', async () => {
  const globalToggle = document.getElementById('global-toggle');
  const siteDomainEl = document.getElementById('site-domain');
  const siteToggleBtn = document.getElementById('site-toggle-btn');
  const intensitySlider = document.getElementById('intensity-slider');
  const intensityVal = document.getElementById('intensity-val');
  const openOptionsBtn = document.getElementById('open-options');

  let currentSettings = null;
  let currentDomain = '';

  // Retrieve current Active Tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab && tab.url && !isRestrictedUrl(tab.url)) {
    try {
      const urlObj = new URL(tab.url);
      currentDomain = urlObj.hostname;
      siteDomainEl.textContent = currentDomain;
    } catch (e) {
      siteDomainEl.textContent = 'Unavailable';
      siteToggleBtn.disabled = true;
    }
  } else {
    siteDomainEl.textContent = 'Restricted Page';
    siteToggleBtn.disabled = true;
  }

  // Load Settings
  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (settings) => {
    if (!settings) return;
    currentSettings = settings;

    globalToggle.checked = settings.globalEnabled;
    intensitySlider.value = settings.intensity || 100;
    intensityVal.textContent = `${intensitySlider.value}%`;

    updateSiteButtonState();
  });

  function updateSiteButtonState() {
    if (!currentDomain || !currentSettings) return;

    const isDisabled = currentSettings.disabledDomains && currentSettings.disabledDomains[currentDomain];
    if (isDisabled) {
      siteToggleBtn.textContent = 'Enable on this site';
      siteToggleBtn.classList.add('active-disabled');
    } else {
      siteToggleBtn.textContent = 'Disable on this site';
      siteToggleBtn.classList.remove('active-disabled');
    }
  }

  // Event Handlers
  globalToggle.addEventListener('change', () => {
    if (!currentSettings) return;
    currentSettings.globalEnabled = globalToggle.checked;
    saveSettings();
  });

  siteToggleBtn.addEventListener('click', () => {
    if (!currentDomain || !currentSettings) return;
    const isCurrentlyDisabled = currentSettings.disabledDomains && currentSettings.disabledDomains[currentDomain];

    chrome.runtime.sendMessage({
      type: 'TOGGLE_SITE_DOMAIN',
      payload: { domain: currentDomain, disabled: !isCurrentlyDisabled }
    }, (res) => {
      if (res && res.settings) {
        currentSettings = res.settings;
        updateSiteButtonState();
      }
    });
  });

  intensitySlider.addEventListener('input', () => {
    intensityVal.textContent = `${intensitySlider.value}%`;
  });

  intensitySlider.addEventListener('change', () => {
    if (!currentSettings) return;
    currentSettings.intensity = parseInt(intensitySlider.value, 10);
    saveSettings();
  });

  openOptionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  function saveSettings() {
    chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      payload: currentSettings
    });
  }

  function isRestrictedUrl(url) {
    return !url ||
      url.startsWith('chrome://') ||
      url.startsWith('chrome-extension://') ||
      url.startsWith('edge://') ||
      url.startsWith('about:');
  }
});
