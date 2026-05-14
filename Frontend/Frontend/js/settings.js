/* ================================================================
   SETTINGS PAGE LOGIC
   ================================================================ */

let settingsState = {
  integrations: [],
  tokens: [],
  policies: [],
  zeroTrust: []
};

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  setupTabs();
  await loadSettings();
});

function setupTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  const contents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.add('hidden'));
      contents.forEach(c => c.classList.remove('active'));

      // Add active to clicked
      tab.classList.add('active');
      const targetId = `${tab.getAttribute('data-tab')}-tab`;
      document.getElementById(targetId)?.classList.remove('hidden');
      document.getElementById(targetId)?.classList.add('active');
    });
  });
}

async function loadSettings() {
  try {
    const data = await API.getSettings();
    settingsState.integrations = data.integrations || [];
    settingsState.tokens = data.tokens || [];
    settingsState.policies = data.policies || [];
    settingsState.zeroTrust = data.zeroTrust || [];

    renderIntegrations();
    renderTokens();
    renderPolicies();
    renderZeroTrust();
    setupTokenModal();
  } catch (error) {
    console.error('Error loading settings:', error);
    showToast('Failed to load settings data', 'error');
  }
}

function renderIntegrations() {
  const grid = document.getElementById('integrations-grid');
  if (!grid) return;

  grid.innerHTML = '';
  settingsState.integrations.forEach(integration => {
    const card = document.createElement('div');
    card.className = 'integration-card card';
    
    card.innerHTML = `
      <div class="integration-header mb">
        <div class="integration-icon">${integration.icon}</div>
        <div class="integration-title">
          <h4>${integration.name}</h4>
          <span class="status-badge ${integration.status}">${integration.status}</span>
        </div>
      </div>
      <p class="text-muted text-sm mb">${integration.description}</p>
      <div class="mb">
        <strong>Permissions:</strong>
        <div class="system-tags mt-1">
          ${integration.permissions.map(p => `<span class="tag">${p}</span>`).join('')}
        </div>
      </div>
      <div class="text-xs text-muted mb">Last Synced: ${formatTime(integration.lastSynced)}</div>
      <button class="btn btn-secondary w-100" onclick="toggleIntegration('${integration.id}')">
        ${integration.status === 'connected' ? 'Disconnect' : 'Connect'}
      </button>
    `;
    grid.appendChild(card);
  });
}

function toggleIntegration(id) {
  const integration = settingsState.integrations.find(i => i.id === id);
  if (integration) {
    integration.status = integration.status === 'connected' ? 'disconnected' : 'connected';
    renderIntegrations();
    showToast(`${integration.name} ${integration.status}`, 'success');
  }
}

function renderTokens() {
  const tbody = document.getElementById('tokens-body');
  if (!tbody) return;

  tbody.innerHTML = '';
  settingsState.tokens.forEach(token => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="font-weight-bold">${token.name}</td>
      <td class="font-mono text-muted">${token.prefix}</td>
      <td>
        <div class="system-tags">
          ${token.permissions.map(p => `<span class="tag">${p}</span>`).join('')}
        </div>
      </td>
      <td>${formatDate(token.created)}</td>
      <td>${formatTime(token.lastUsed)}</td>
      <td><span class="status-badge ${token.status}">${token.status}</span></td>
      <td>
        <button class="btn btn-sm btn-danger" onclick="revokeApiToken('${token.id}')">Revoke</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function setupTokenModal() {
  const modal = document.getElementById('token-modal');
  document.getElementById('create-token-btn')?.addEventListener('click', () => {
    modal?.classList.remove('hidden');
  });

  document.getElementById('save-token')?.addEventListener('click', () => {
    const name = document.getElementById('token-name').value;
    if (!name) {
      showToast('Token name is required', 'error');
      return;
    }

    const newToken = {
      id: `token-${Date.now()}`,
      name: name,
      prefix: 'sk_live_...',
      permissions: ['read'],
      created: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
      status: 'active'
    };

    settingsState.tokens.push(newToken);
    renderTokens();
    modal?.classList.add('hidden');
    document.getElementById('token-name').value = '';
    showToast('Token created successfully', 'success');
  });
}

function revokeApiToken(id) {
  const index = settingsState.tokens.findIndex(t => t.id === id);
  if (index !== -1) {
    settingsState.tokens.splice(index, 1);
    renderTokens();
    showToast('Token revoked successfully', 'success');
  }
}

function renderPolicies() {
  const list = document.getElementById('policies-list');
  if (!list) return;

  list.innerHTML = '';
  settingsState.policies.forEach(policy => {
    const card = document.createElement('div');
    card.className = 'policy-card card mb';
    card.innerHTML = `
      <div class="flex-between mb">
        <div>
          <h4>${policy.name}</h4>
          <p class="text-muted text-sm">${policy.description}</p>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" ${policy.enabled ? 'checked' : ''} onchange="togglePolicy('${policy.id}')">
          <span class="toggle-slider"></span>
        </label>
      </div>
    `;
    list.appendChild(card);
  });
}

function togglePolicy(id) {
  const policy = settingsState.policies.find(p => p.id === id);
  if (policy) {
    policy.enabled = !policy.enabled;
    showToast(`Policy ${policy.name} ${policy.enabled ? 'enabled' : 'disabled'}`, 'success');
  }
}

function renderZeroTrust() {
  const settings = document.getElementById('zero-trust-settings');
  if (!settings) return;

  settings.innerHTML = '';
  settingsState.zeroTrust.forEach(zt => {
    const card = document.createElement('div');
    card.className = 'policy-card card mb';
    card.innerHTML = `
      <div class="flex-between mb">
        <div>
          <h4>${zt.name}</h4>
          <p class="text-muted text-sm">${zt.description}</p>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" ${zt.enabled ? 'checked' : ''} onchange="toggleZeroTrust('${zt.id}')">
          <span class="toggle-slider"></span>
        </label>
      </div>
    `;
    settings.appendChild(card);
  });
}

function toggleZeroTrust(id) {
  const zt = settingsState.zeroTrust.find(z => z.id === id);
  if (zt) {
    zt.enabled = !zt.enabled;
    showToast(`Zero Trust: ${zt.name} ${zt.enabled ? 'enabled' : 'disabled'}`, 'success');
  }
}

function formatDate(dateStr) {
  if (!dateStr) return 'Never';
  const d = new Date(dateStr);
  return d.toLocaleDateString();
}
