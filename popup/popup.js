document.addEventListener('DOMContentLoaded', async () => {
  const globalToggle = document.getElementById('global-toggle');
  const siteDomainEl = document.getElementById('site-domain');
  const siteToggleBtn = document.getElementById('site-toggle-btn');
  const intensitySlider = document.getElementById('intensity-slider');
  const intensityVal = document.getElementById('intensity-val');
  const openOptionsBtn = document.getElementById('open-options');
  let currentSettings = null;
  let currentDomain = '';

  function send(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (response && response.status === 'ERROR') reject(new Error(response.error));
        else resolve(response);
      });
    });
  }

  function updateSiteButtonState() {
    if (!currentDomain || !currentSettings) return;
    const disabled = NightShiftUtils.isDomainDisabled(currentDomain, currentSettings.disabledDomains);
    siteToggleBtn.textContent = disabled ? 'Enable on this site' : 'Disable on this site';
    siteToggleBtn.classList.toggle('active-disabled', disabled);
  }

  function showError(error) {
    siteDomainEl.textContent = error;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    let tabUrl;
    try {
      tabUrl = tab && tab.url ? new URL(tab.url) : null;
    } catch {
      tabUrl = null;
    }
    if (tabUrl && ['http:', 'https:'].includes(tabUrl.protocol) && tabUrl.hostname) {
      currentDomain = tabUrl.hostname;
      siteDomainEl.textContent = currentDomain;
    } else {
      siteDomainEl.textContent = 'Restricted Page';
      siteToggleBtn.disabled = true;
    }
    currentSettings = await send({ type: 'GET_SETTINGS' });
    globalToggle.checked = currentSettings.globalEnabled;
    intensitySlider.value = currentSettings.intensity;
    intensityVal.textContent = `${currentSettings.intensity}%`;
    updateSiteButtonState();
  } catch (error) {
    showError(`Unable to load settings: ${error.message}`);
    globalToggle.disabled = true;
    siteToggleBtn.disabled = true;
    intensitySlider.disabled = true;
  }

  async function saveSettings() {
    if (!currentSettings) return;
    try {
      const response = await send({ type: 'UPDATE_SETTINGS', payload: currentSettings });
      currentSettings = response.settings;
    } catch (error) {
      showError(`Save failed: ${error.message}`);
    }
  }

  globalToggle.addEventListener('change', () => {
    if (!currentSettings) return;
    currentSettings.globalEnabled = globalToggle.checked;
    void saveSettings();
  });

  siteToggleBtn.addEventListener('click', async () => {
    if (!currentDomain || !currentSettings) return;
    const disabled = !NightShiftUtils.isDomainDisabled(currentDomain, currentSettings.disabledDomains);
    try {
      const response = await send({ type: 'TOGGLE_SITE_DOMAIN', payload: { domain: currentDomain, disabled } });
      currentSettings = response.settings;
      updateSiteButtonState();
    } catch (error) {
      showError(`Could not update this site: ${error.message}`);
    }
  });

  intensitySlider.addEventListener('input', () => {
    intensityVal.textContent = `${intensitySlider.value}%`;
  });

  intensitySlider.addEventListener('change', () => {
    if (!currentSettings) return;
    currentSettings.intensity = Number.parseInt(intensitySlider.value, 10);
    void saveSettings();
  });

  openOptionsBtn.addEventListener('click', () => chrome.runtime.openOptionsPage());
});
