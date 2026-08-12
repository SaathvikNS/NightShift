document.addEventListener('DOMContentLoaded', () => {
  const modeSelect = document.getElementById('mode-select');
  const domainList = document.getElementById('domain-list');
  const newDomainInput = document.getElementById('new-domain-input');
  const addDomainBtn = document.getElementById('add-domain-btn');
  const resetBtn = document.getElementById('reset-btn');

  let currentSettings = null;

  function loadSettings() {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (settings) => {
      if (!settings) return;
      currentSettings = settings;
      modeSelect.value = settings.mode || 'always';
      renderDomains();
    });
  }

  function renderDomains() {
    domainList.innerHTML = '';
    const domains = Object.keys(currentSettings.disabledDomains || {});

    if (domains.length === 0) {
      domainList.innerHTML = '<li class="domain-item" style="color:#777;">No excluded domains added.</li>';
      return;
    }

    domains.forEach((domain) => {
      const li = document.createElement('li');
      li.className = 'domain-item';
      li.innerHTML = `
        <span>${domain}</span>
        <button class="btn-remove" data-domain="${domain}">Remove</button>
      `;
      domainList.appendChild(li);
    });

    document.querySelectorAll('.btn-remove').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const domain = e.target.getAttribute('data-domain');
        delete currentSettings.disabledDomains[domain];
        saveSettings();
      });
    });
  }

  modeSelect.addEventListener('change', () => {
    currentSettings.mode = modeSelect.value;
    saveSettings();
  });

  addDomainBtn.addEventListener('click', () => {
    const rawVal = newDomainInput.value.trim().toLowerCase();
    if (!rawVal) return;

    // Simple domain extraction
    const domain = rawVal.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").split('/')[0];

    if (!currentSettings.disabledDomains) {
      currentSettings.disabledDomains = {};
    }

    currentSettings.disabledDomains[domain] = true;
    newDomainInput.value = '';
    saveSettings();
  });

  resetBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all NightShift settings?')) {
      chrome.runtime.sendMessage({ type: 'RESET_SETTINGS' }, () => {
        loadSettings();
      });
    }
  });

  function saveSettings() {
    chrome.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      payload: currentSettings
    }, () => {
      renderDomains();
    });
  }

  loadSettings();
});
