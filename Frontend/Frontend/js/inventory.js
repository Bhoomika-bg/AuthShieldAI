/* ================================================================
   TOOL INVENTORY PAGE LOGIC
   ================================================================ */

let inventoryState = {
  currentPage: 1,
  itemsPerPage: 10,
  filters: {
    risk: 'all',
    status: 'all',
    search: '',
    sort: 'risk-desc'
  },
  allTools: []
};

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  await loadInventory();
});

async function loadInventory() {
  try {
    const response = await API.getInventory(1, 100);
    inventoryState.allTools = response.tools || [];
    
    setupInventoryControls();
    renderInventoryTable();
    updateStatistics();
  } catch (error) {
    console.error('Error loading inventory:', error);
    showToast('Error loading inventory data', 'error');
  }
}

function setupInventoryControls() {
  const searchInput = document.getElementById('inventory-search');
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      inventoryState.filters.search = e.target.value.toLowerCase();
      inventoryState.currentPage = 1;
      renderInventoryTable();
    }, 300));
  }

  const riskFilter = document.getElementById('risk-filter');
  if (riskFilter) {
    riskFilter.addEventListener('change', (e) => {
      inventoryState.filters.risk = e.target.value;
      inventoryState.currentPage = 1;
      renderInventoryTable();
    });
  }

  const statusFilter = document.getElementById('status-filter');
  if (statusFilter) {
    statusFilter.addEventListener('change', (e) => {
      inventoryState.filters.status = e.target.value;
      inventoryState.currentPage = 1;
      renderInventoryTable();
    });
  }

  const sortSelect = document.getElementById('sort-by');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      inventoryState.filters.sort = e.target.value;
      renderInventoryTable();
    });
  }
  
  document.getElementById('prev-page')?.addEventListener('click', () => {
    if (inventoryState.currentPage > 1) {
      inventoryState.currentPage--;
      renderInventoryTable();
    }
  });

  document.getElementById('next-page')?.addEventListener('click', () => {
    const filtered = getFilteredTools();
    const totalPages = Math.ceil(filtered.length / inventoryState.itemsPerPage);
    if (inventoryState.currentPage < totalPages) {
      inventoryState.currentPage++;
      renderInventoryTable();
    }
  });
}

function getFilteredTools() {
  let filtered = [...inventoryState.allTools];

  if (inventoryState.filters.search) {
    filtered = filtered.filter(t => 
      t.name.toLowerCase().includes(inventoryState.filters.search) || 
      t.type.toLowerCase().includes(inventoryState.filters.search)
    );
  }

  if (inventoryState.filters.risk !== 'all') {
    filtered = filtered.filter(t => t.riskLevel === inventoryState.filters.risk);
  }

  if (inventoryState.filters.status !== 'all') {
    filtered = filtered.filter(t => t.status === inventoryState.filters.status);
  }

  // Sort
  filtered.sort((a, b) => {
    switch (inventoryState.filters.sort) {
      case 'risk-desc':
        return b.riskScore - a.riskScore;
      case 'risk-asc':
        return a.riskScore - b.riskScore;
      case 'name':
        return a.name.localeCompare(b.name);
      case 'last-used':
        return new Date(b.lastActive) - new Date(a.lastActive);
      default:
        return 0;
    }
  });

  return filtered;
}

function renderInventoryTable() {
  const filtered = getFilteredTools();
  const totalPages = Math.ceil(filtered.length / inventoryState.itemsPerPage) || 1;
  const start = (inventoryState.currentPage - 1) * inventoryState.itemsPerPage;
  const pageItems = filtered.slice(start, start + inventoryState.itemsPerPage);

  const tbody = document.getElementById('inventory-body');
  if (tbody) {
    tbody.innerHTML = '';

    if (pageItems.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center empty-state">No tools found matching criteria</td></tr>';
    } else {
      pageItems.forEach(tool => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>
            <div class="font-weight-bold">${tool.name}</div>
            <div class="text-muted text-sm">${tool.id}</div>
          </td>
          <td>${createRiskBadge(tool.riskLevel, tool.riskScore.toFixed(1)).outerHTML}</td>
          <td>${tool.type}</td>
          <td>${tool.connectedSystems}</td>
          <td>${formatTime(tool.lastActive)}</td>
          <td>
            <span class="status-badge ${tool.status}">${tool.status.toUpperCase()}</span>
          </td>
          <td>
            <div class="actions-group">
              ${tool.status !== 'quarantined' ? `<button class="btn btn-sm btn-danger" onclick="quarantineTool('${tool.id}')">Quarantine</button>` : `<button class="btn btn-sm btn-secondary" disabled>Quarantined</button>`}
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }
  }

  const pageInfo = document.getElementById('page-info');
  if (pageInfo) {
    pageInfo.textContent = `Page ${inventoryState.currentPage} of ${totalPages}`;
  }
}

async function quarantineTool(toolId) {
  try {
    await API.quarantineSystem(toolId);
    const tool = inventoryState.allTools.find(t => t.id === toolId);
    if (tool) {
      tool.status = 'quarantined';
      tool.riskLevel = 'quarantined';
      renderInventoryTable();
      updateStatistics();
    }
    showToast(`${toolId} has been quarantined successfully.`, 'success');
  } catch (err) {
    showToast(`Failed to quarantine ${toolId}.`, 'error');
  }
}

function updateStatistics() {
  const total = inventoryState.allTools.length;
  const critical = inventoryState.allTools.filter(t => t.riskLevel === 'critical' || t.riskLevel === 'high').length;
  const tokens = inventoryState.allTools.reduce((acc, t) => acc + (t.tokens || 0), 0);
  
  const totalBlast = inventoryState.allTools.reduce((acc, t) => acc + (t.blastRadius || 0), 0);
  const avgBlast = total > 0 ? Math.round(totalBlast / total) : 0;

  if (document.getElementById('stat-total')) document.getElementById('stat-total').textContent = total;
  if (document.getElementById('stat-critical')) document.getElementById('stat-critical').textContent = critical;
  if (document.getElementById('stat-avg-radius')) document.getElementById('stat-avg-radius').textContent = `${avgBlast}%`;
  if (document.getElementById('stat-tokens')) document.getElementById('stat-tokens').textContent = tokens;
}
