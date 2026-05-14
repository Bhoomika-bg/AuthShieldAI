/* ================================================================
   SECURITY FEED PAGE LOGIC
   ================================================================ */

let feedState = {
  currentPage: 1,
  itemsPerPage: 10,
  filters: {
    severity: 'all',
    status: 'all'
  },
  allAlerts: []
};

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  await loadFeed();
});

/**
 * Load feed data
 */
async function loadFeed() {
  try {
    // Load all alerts
    const response = await API.getAlerts(1, 100);
    feedState.allAlerts = response.alerts || [];

    // Setup filters
    setupFeedFilters();

    // Render feed
    renderFeedPage();

    // Start Threat Ticker
    startThreatTicker();
  } catch (error) {
    console.error('Error loading feed:', error);
    showToast('Error loading feed data', 'error');
  }
}

/**
 * Setup feed filters
 */
function setupFeedFilters() {
  // Severity filter
  const severityFilter = document.getElementById('severity-filter');
  if (severityFilter) {
    severityFilter.addEventListener('change', (e) => {
      feedState.filters.severity = e.target.value;
      feedState.currentPage = 1;
      renderFeedPage();
    });
  }

  // Status filter
  const statusFilter = document.getElementById('status-filter');
  if (statusFilter) {
    statusFilter.addEventListener('change', (e) => {
      feedState.filters.status = e.target.value;
      feedState.currentPage = 1;
      renderFeedPage();
    });
  }

  // Search
  const searchInput = document.getElementById('feed-search');
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      const query = e.target.value.toLowerCase();
      const filtered = feedState.allAlerts.filter(alert => {
        const matches =
          alert.title.toLowerCase().includes(query) ||
          alert.description.toLowerCase().includes(query);
        return matches;
      });

      feedState.allAlerts = filtered;
      feedState.currentPage = 1;
      renderFeedPage();
    }, 300));
  }
}

/**
 * Apply filters to alerts
 */
function getFilteredAlerts() {
  let filtered = feedState.allAlerts;

  // Filter by severity
  if (feedState.filters.severity !== 'all') {
    filtered = filtered.filter(a => a.severity === feedState.filters.severity);
  }

  // Filter by status
  if (feedState.filters.status !== 'all') {
    filtered = filtered.filter(a => a.status === feedState.filters.status);
  }

  return filtered;
}

/**
 * Render feed page with pagination
 */
function renderFeedPage() {
  const filtered = getFilteredAlerts();

  // Calculate pagination
  const totalPages = Math.ceil(filtered.length / feedState.itemsPerPage);
  const start = (feedState.currentPage - 1) * feedState.itemsPerPage;
  const pageItems = filtered.slice(start, start + feedState.itemsPerPage);

  // Render alerts
  const container = document.getElementById('feed-container');
  if (container) {
    container.innerHTML = '';

    if (pageItems.length === 0) {
      container.innerHTML = '<div class="empty-state">No alerts found</div>';
    } else {
      pageItems.forEach(alert => {
        const card = createFeedCard(alert);
        container.appendChild(card);
      });
    }
  }

  // Update pagination
  updatePagination(feedState.currentPage, totalPages);
}

/**
 * Create feed card element
 */
function createFeedCard(alert) {
  const card = document.createElement('div');
  // Use 'feed-event' class so CSS applies correctly
  card.className = `feed-event ${alert.severity}`;

  const timeAgo = formatTime(alert.timestamp);
  const badge = createRiskBadge(alert.severity, alert.severity.toUpperCase());
  
  // Apply glitch effect to critical alerts
  const titleHtml = alert.severity === 'critical' 
    ? `<div class="feed-event-title glitch-text" data-text="${alert.title}">${alert.title}</div>`
    : `<div class="feed-event-title">${alert.title}</div>`;

  card.innerHTML = `
    <div class="feed-event-header">
      ${titleHtml}
      <div class="feed-event-details">
        ${badge.outerHTML}
        <span class="feed-event-time ml">${timeAgo}</span>
      </div>
    </div>

    <div class="feed-event-description">
      ${alert.description}
    </div>

    <div class="feed-systems mb">
      <span class="label text-muted">Affected Systems:</span>
      <div class="system-tags mt" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
        ${alert.affectedSystems.map(sys => `<span class="badge badge-safe" style="padding: 4px 8px; font-size: 11px;">${sys}</span>`).join('')}
      </div>
    </div>

    <div class="feed-event-action" style="display:flex; align-items:center; justify-content:space-between; margin-top:16px;">
      <span class="badge badge-quarantined" data-status="${alert.status}">STATUS: ${alert.status.toUpperCase()}</span>
      ${
        alert.actionRequired
          ? `<button class="btn btn-primary" onclick="event.stopPropagation(); markAction(this)">Mark as Handled</button>`
          : ''
      }
    </div>
  `;

  // Add click handler
  card.addEventListener('click', () => {
    showAlertDetails(alert);
  });

  return card;
}

/**
 * Show alert details modal
 */
function showAlertDetails(alert) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3>${alert.title}</h3>
        <button class="close-btn" onclick="this.closest('.modal-overlay').remove()">×</button>
      </div>

      <div class="modal-body">
        <div class="detail-group">
          <label>Severity</label>
          <div>${createRiskBadge(alert.severity, alert.severity.toUpperCase()).outerHTML}</div>
        </div>

        <div class="detail-group">
          <label>Type</label>
          <div>${alert.type}</div>
        </div>

        <div class="detail-group">
          <label>Source</label>
          <div>${alert.source}</div>
        </div>

        <div class="detail-group">
          <label>Description</label>
          <div>${alert.description}</div>
        </div>

        <div class="detail-group">
          <label>Affected Systems</label>
          <div class="system-tags">
            ${alert.affectedSystems.map(sys => `<span class="tag">${sys}</span>`).join('')}
          </div>
        </div>

        <div class="detail-group">
          <label>Status</label>
          <div>${alert.status}</div>
        </div>

        <div class="detail-group">
          <label>Timestamp</label>
          <div>${formatDateTime(alert.timestamp)}</div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Close</button>
        <button class="btn btn-danger" onclick="updateAlertStatus('${alert.id}', 'resolved'); this.closest('.modal-overlay').remove()">Resolve Alert</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  // Close on outside click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
    }
  });
}

/**
 * Update pagination
 */
function updatePagination(current, total) {
  const paginationContainer = document.querySelector('.feed-pagination');
  if (!paginationContainer) return;

  paginationContainer.innerHTML = '';

  // Previous button
  if (current > 1) {
    const prevBtn = document.createElement('button');
    prevBtn.className = 'pagination-btn';
    prevBtn.textContent = '← Previous';
    prevBtn.addEventListener('click', () => {
      feedState.currentPage--;
      renderFeedPage();
      window.scrollTo(0, 0);
    });
    paginationContainer.appendChild(prevBtn);
  }

  // Page info
  const info = document.createElement('span');
  info.className = 'pagination-info';
  info.textContent = `Page ${current} of ${total}`;
  paginationContainer.appendChild(info);

  // Next button
  if (current < total) {
    const nextBtn = document.createElement('button');
    nextBtn.className = 'pagination-btn';
    nextBtn.textContent = 'Next →';
    nextBtn.addEventListener('click', () => {
      feedState.currentPage++;
      renderFeedPage();
      window.scrollTo(0, 0);
    });
    paginationContainer.appendChild(nextBtn);
  }
}

/**
 * Update alert status
 */
async function updateAlertStatus(alertId, newStatus) {
  try {
    await API.performAction('update-status', alertId, { status: newStatus });

    // Update UI
    const alert = feedState.allAlerts.find(a => a.id === alertId);
    if (alert) {
      alert.status = newStatus;
      renderFeedPage();
    }

    showToast('Alert status updated', 'success');
  } catch (error) {
    console.error('Error updating alert:', error);
    showToast('Failed to update alert', 'error');
  }
}

/**
 * Mark action
 */
function markAction(btn) {
  btn.textContent = 'Handled ✓';
  btn.disabled = true;
  btn.style.opacity = '0.5';
}

// Auto-refresh feed every 30 seconds
setInterval(() => {
  const autoRefreshCb = document.getElementById('auto-refresh');
  if (autoRefreshCb && autoRefreshCb.checked) {
    loadFeed();
  }
}, 30000);

/**
 * Live Threat Ticker
 */
function startThreatTicker() {
  let ticker = document.getElementById('threat-ticker');
  if (!ticker) {
    const header = document.querySelector('.feed-header');
    if (header) {
      ticker = document.createElement('div');
      ticker.id = 'threat-ticker';
      ticker.style.cssText = `
        background: rgba(255, 68, 68, 0.1);
        border: 1px solid rgba(255, 68, 68, 0.3);
        color: #ff5555;
        padding: 8px;
        border-radius: 4px;
        overflow: hidden;
        white-space: nowrap;
        display: flex;
        align-items: center;
        margin-top: 10px;
        font-family: monospace;
      `;
      
      const label = document.createElement('span');
      label.textContent = 'LIVE THREAT FEED: ';
      label.style.fontWeight = 'bold';
      label.style.marginRight = '10px';
      label.style.zIndex = '2';
      label.style.background = 'var(--color-bg-primary)';
      ticker.appendChild(label);

      const marquee = document.createElement('marquee');
      marquee.id = 'threat-marquee';
      marquee.style.flex = '1';
      ticker.appendChild(marquee);
      
      header.appendChild(ticker);
    }
  }

  const marquee = document.getElementById('threat-marquee');
  if (marquee) {
    const criticalAlerts = feedState.allAlerts.filter(a => a.severity === 'critical' || a.severity === 'high');
    if (criticalAlerts.length > 0) {
      marquee.innerHTML = criticalAlerts.map(a => `<span style="margin-right: 40px;">⚠️ [${a.severity.toUpperCase()}] ${a.title} - ${a.affectedSystems.join(', ')}</span>`).join('');
    } else {
      marquee.innerHTML = '<span>No critical threats detected at this time. Network is secure.</span>';
    }
  }
}
