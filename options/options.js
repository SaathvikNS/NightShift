document.addEventListener('DOMContentLoaded', () => {
  const modeSelect = document.getElementById('mode-select');
  const domainList = document.getElementById('domain-list');
  const newDomainInput = document.getElementById('new-domain-input');
  const addDomainBtn = document.getElementById('add-domain-btn');
  const resetBtn = document.getElementById('reset-btn');
  let currentSettings = null;

  function send(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (response && response.status === 'ERROR') reject(new Error(response.error));
        else resolve(response);
      });
    });
  }

  async function loadSettings() {
    try {
      currentSettings = await send({ type: 'GET_SETTINGS' });
      modeSelect.value = currentSettings.mode;
      renderDomains();
    } catch (error) {
      showMessage(error.message);
    }
  }

  function showMessage(message) {
    let status = document.getElementById('status-message');
    if (!status) {
      status = document.createElement('p');
      status.id = 'status-message';
      status.className = 'section-desc';
      status.setAttribute('role', 'status');
      document.querySelector('.options-container').append(status);
    }
    status.textContent = message;
  }

  function renderDomains() {
    domainList.replaceChildren();
    const domains = Object.keys(currentSettings.disabledDomains || {}).sort();
    if (!domains.length) {
      const empty = document.createElement('li');
      empty.className = 'domain-item';
      empty.textContent = 'No excluded domains added.';
      domainList.append(empty);
      return;
    }

    for (const domain of domains) {
      const item = document.createElement('li');
      item.className = 'domain-item';
      const label = document.createElement('span');
      label.textContent = domain;
      const button = document.createElement('button');
      button.className = 'btn-remove';
      button.type = 'button';
      button.textContent = 'Remove';
      button.addEventListener('click', async () => {
        delete currentSettings.disabledDomains[domain];
        await saveSettings();
      });
      item.append(label, button);
      domainList.append(item);
    }
  }

  async function saveSettings() {
    try {
      const response = await send({ type: 'UPDATE_SETTINGS', payload: currentSettings });
      currentSettings = response.settings;
      renderDomains();
      showMessage('Settings saved.');
    } catch (error) {
      showMessage(`Could not save settings: ${error.message}`);
    }
  }

  modeSelect.addEventListener('change', () => {
    if (!currentSettings) return;
    currentSettings.mode = modeSelect.value;
    void saveSettings();
  });

  addDomainBtn.addEventListener('click', async () => {
    if (!currentSettings) return;
    const domain = NightShiftUtils.normalizeDomain(newDomainInput.value);
    if (!domain) {
      showMessage('Enter a valid domain or website URL (for example, example.com).');
      return;
    }
    currentSettings.disabledDomains[domain] = true;
    newDomainInput.value = '';
    await saveSettings();
  });

  newDomainInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') addDomainBtn.click();
  });

  resetBtn.addEventListener('click', async () => {
    if (!confirm('Are you sure you want to reset all NightShift settings?')) return;
    try {
      const response = await send({ type: 'RESET_SETTINGS' });
      currentSettings = response.settings;
      modeSelect.value = currentSettings.mode;
      renderDomains();
      showMessage('Settings restored to defaults.');
    } catch (error) {
      showMessage(`Could not reset settings: ${error.message}`);
    }
  });

  loadSettings();
});