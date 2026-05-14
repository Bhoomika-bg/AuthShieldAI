/* ================================================================
   ALERTS PAGE LOGIC
   ================================================================ */

let alertsState = {
  allAlerts: [],
  selectedAlertId: null
};

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  await loadAlerts();
});

async function loadAlerts() {
  try {
    const response = await API.getAlerts(1, 100);
    alertsState.allAlerts = response.alerts || [];
    
    // Sort by severity (critical first)
    const severityMap = { critical: 3, high: 2, medium: 1, low: 0 };
    alertsState.allAlerts.sort((a, b) => severityMap[b.severity] - severityMap[a.severity]);

    updateAlertSummary();
    renderAlerts();
  } catch (error) {
    console.error('Error loading alerts:', error);
    showToast('Error loading alerts data', 'error');
  }
}

function updateAlertSummary() {
  const isActive = (status) => ['open', 'investigating', 'acknowledged', 'pending'].includes(status);
  
  const critical = alertsState.allAlerts.filter(a => a.severity === 'critical' && isActive(a.status)).length;
  const high = alertsState.allAlerts.filter(a => a.severity === 'high' && isActive(a.status)).length;
  const medium = alertsState.allAlerts.filter(a => a.severity === 'medium' && isActive(a.status)).length;

  if (document.getElementById('critical-count')) document.getElementById('critical-count').textContent = critical;
  if (document.getElementById('high-count')) document.getElementById('high-count').textContent = high;
  if (document.getElementById('medium-count')) document.getElementById('medium-count').textContent = medium;
}

function renderAlerts() {
  const container = document.getElementById('alerts-container');
  if (!container) return;

  container.innerHTML = '';

  const isActive = (status) => ['open', 'investigating', 'acknowledged', 'pending'].includes(status);
  const activeAlerts = alertsState.allAlerts.filter(a => isActive(a.status));

  if (activeAlerts.length === 0) {
    container.innerHTML = '<div class="empty-state">No active alerts requiring attention</div>';
    return;
  }

  activeAlerts.forEach(alert => {
    const card = document.createElement('div');
    card.className = `alert-card ${alert.severity}`;
    
    card.innerHTML = `
      <div class="alert-card-header">
        <div class="alert-title">${alert.title}</div>
        ${createRiskBadge(alert.severity, alert.severity.toUpperCase()).outerHTML}
      </div>
      <div class="alert-meta">
        <span>${formatTime(alert.timestamp)}</span>
        <span>Source: ${alert.source}</span>
      </div>
      <div class="alert-description">
        ${alert.description}
      </div>
      <div class="alert-systems">
        <strong>Affected:</strong>
        <div class="system-tags mt-1">
          ${alert.affectedSystems.map(sys => `<span class="tag">${sys}</span>`).join('')}
        </div>
      </div>
      <div class="alert-controls">
        <button class="btn btn-sm btn-primary" onclick="revokeOAuth('${alert.id}')">Revoke Tokens</button>
        <button class="btn btn-sm btn-danger" onclick="quarantineSystems('${alert.id}')">Quarantine Systems</button>
        <button class="btn btn-sm btn-secondary" onclick="viewDetails('${alert.id}')">Details</button>
      </div>
    `;

    container.appendChild(card);
  });
}

async function revokeOAuth(alertId) {
  try {
    const alert = alertsState.allAlerts.find(a => a.id === alertId);
    if (!alert) return;
    
    // Simulate revoking tokens for affected systems
    for (let sys of alert.affectedSystems) {
      await API.revokeToken(sys.toLowerCase());
    }
    
    showToast(`OAuth tokens revoked for ${alert.affectedSystems.join(', ')}`, 'success');
  } catch (error) {
    showToast('Failed to revoke tokens', 'error');
  }
}

async function quarantineSystems(alertId) {
  try {
    const alert = alertsState.allAlerts.find(a => a.id === alertId);
    if (!alert) return;
    
    for (let sys of alert.affectedSystems) {
      await API.quarantineSystem(sys.toLowerCase());
    }
    
    alert.status = 'resolved'; // automatically mark resolved if quarantined
    updateAlertSummary();
    renderAlerts();
    
    showToast(`Systems quarantined for alert: ${alert.title}`, 'success');
  } catch (error) {
    showToast('Failed to quarantine systems', 'error');
  }
}

function viewDetails(alertId) {
  const alert = alertsState.allAlerts.find(a => a.id === alertId);
  if (!alert) return;
  
  alertsState.selectedAlertId = alertId;

  const modalBody = document.getElementById('modal-body');
  if (modalBody) {
    modalBody.innerHTML = `
      <div class="mb">
        <strong>Description:</strong>
        <p>${alert.description}</p>
      </div>
      <div class="mb">
        <strong>Event Type:</strong>
        <p>${alert.type}</p>
      </div>
      <div class="mb">
        <strong>Recommended Action:</strong>
        <p>Immediate quarantine of ${alert.affectedSystems.join(', ')} recommended to prevent lateral movement.</p>
      </div>
    `;
  }
  
  document.getElementById('threat-modal')?.classList.remove('hidden');
}

document.getElementById('acknowledge-threat')?.addEventListener('click', () => {
  if (alertsState.selectedAlertId) {
    const alert = alertsState.allAlerts.find(a => a.id === alertsState.selectedAlertId);
    if (alert) {
      alert.status = 'acknowledged';
      updateAlertSummary();
      renderAlerts();
    }
  }
  document.getElementById('threat-modal')?.classList.add('hidden');
});
