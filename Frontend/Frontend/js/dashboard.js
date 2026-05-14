/* ================================================================
   DASHBOARD PAGE LOGIC
   ================================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  await loadDashboard();
});

async function loadDashboard() {
  try {
    // Load risks/KPI data
    const risks = await API.getRisks();
    const alerts = await API.getAlerts(1, 5);
    const graphData = await API.getGraph();

    // Update KPI cards
    updateKPICards(risks);

    // Update threat list
    updateThreatList(alerts.alerts);

    // Update activity timeline (filtering for containment/resolved actions)
    const containmentEvents = alerts.alerts.filter(a => a.status !== 'open' || a.actionRequired === false);
    // If not enough, pad with some mock simulation timeline events
    updateActivityTimeline(containmentEvents.length > 0 ? containmentEvents : alerts.alerts);

    // Update mini graph
    updateMiniGraph(graphData);

    // Apply dashboard fade-ins
    animateDashboardElements();
  } catch (error) {
    console.error('Error loading dashboard:', error);
    showToast('Error loading dashboard data', 'error');
  }
}

/**
 * Update KPI cards with data
 */
function updateKPICards(risks) {
  // Update Risk Score
  const riskCircle = document.querySelector('[data-score]');
  if (riskCircle) {
    const score = risks.riskScore || 73;
    riskCircle.setAttribute('data-score', score);

    // Update color based on score
    if (score >= 8) {
      riskCircle.classList.add('critical');
    } else if (score >= 6.5) {
      // Keep high
    } else {
      riskCircle.classList.add('medium');
    }

    // Animate the number
    const percentElement = riskCircle.querySelector('.risk-percentage');
    if (percentElement) {
      Animations.countUp(percentElement, 0, score, 800);
    }
  }

  // Update threat badges with counts
  const threatValue = document.querySelector('.threat-value');
  if (threatValue && risks.activeThreats) {
    Animations.countUp(threatValue, 0, risks.activeThreats, 800);
  }

  // Update protected systems
  const safeValue = document.querySelector('.safe-value');
  if (safeValue && risks.protectedSystems) {
    Animations.countUp(safeValue, 0, risks.protectedSystems, 800);
  }

  // Update quarantined
  const warningValue = document.querySelector('.warning-value');
  if (warningValue && risks.quarantinedAssets) {
    Animations.countUp(warningValue, 0, risks.quarantinedAssets, 800);
  }
}

/**
 * Update threat list
 */
function updateThreatList(alerts) {
  const threatList = document.getElementById('threat-list');
  if (!threatList) return;

  threatList.innerHTML = '';

  alerts.slice(0, 4).forEach((alert) => {
    const threatItem = document.createElement('div');
    threatItem.className = `threat-item ${alert.severity}`;
    threatItem.innerHTML = `
      <div class="threat-info">
        <div class="threat-title">${alert.title}</div>
        <div class="threat-time">${formatTime(alert.timestamp)}</div>
      </div>
      <span class="threat-badge">${alert.severity.toUpperCase()}</span>
    `;

    threatItem.addEventListener('click', () => {
      // Navigate to alerts page
      window.location.href = 'alerts.html';
    });

    threatList.appendChild(threatItem);
  });
}

/**
 * Update activity timeline
 */
function updateActivityTimeline(alerts) {
  const timeline = document.getElementById('activity-timeline');
  if (!timeline) return;

  timeline.innerHTML = '';

  if (alerts.length === 0) {
    timeline.innerHTML = '<div class="text-muted p-3">No recent containment activity.</div>';
    return;
  }

  alerts.slice(0, 5).forEach((alert) => {
    const event = document.createElement('div');
    event.className = 'timeline-event';
    event.style.cursor = 'pointer';
    
    // Determine action text based on status
    let actionText = 'CONTAINED';
    let actionClass = 'safe';
    if (alert.status === 'blocked') {
       actionText = 'BLOCKED';
       actionClass = 'critical';
    } else if (alert.status === 'investigating') {
       actionText = 'ISOLATED';
       actionClass = 'medium';
    }

    event.innerHTML = `
      <div class="timeline-dot" style="background: var(--color-${actionClass}); box-shadow: 0 0 8px var(--color-${actionClass})"></div>
      <div class="timeline-content">
        <div class="timeline-title">${alert.title}</div>
        <div class="timeline-description">${truncateText(alert.description, 80)}</div>
        <div class="timeline-time">${formatTime(alert.timestamp)}</div>
        <span class="timeline-action" style="color: var(--color-${actionClass}); border: 1px solid var(--color-${actionClass}); padding: 2px 6px; border-radius: 4px; font-size: 10px;">${actionText}</span>
      </div>
    `;

    event.addEventListener('click', () => {
       window.location.href = 'alerts.html';
    });

    timeline.appendChild(event);
  });
}

/**
 * Update mini graph placeholder
 */
function updateMiniGraph(graphData) {
  const miniGraph = document.getElementById('mini-graph');
  if (!miniGraph) return;

  miniGraph.innerHTML = '';
  
  const width = miniGraph.clientWidth || 300;
  const height = miniGraph.clientHeight || 250;
  
  if (typeof d3 === 'undefined') {
    // Fallback if D3 is missing
    const nodeCount = graphData.nodes.length;
    const edgeCount = graphData.edges.length;
    miniGraph.innerHTML = `
      <div style="display: flex; justify-content: space-around; padding: 20px; align-items:center; height:100%;">
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: bold; color: var(--color-accent-blue);">${nodeCount}</div>
          <div style="font-size: 12px; color: var(--color-text-muted);">Integrations</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 24px; font-weight: bold; color: var(--color-accent-blue);">${edgeCount}</div>
          <div style="font-size: 12px; color: var(--color-text-muted);">Connections</div>
        </div>
      </div>
    `;
    return;
  }

  // Draw simplified D3 Graph
  const svg = d3.select('#mini-graph').append('svg')
    .attr('width', '100%')
    .attr('height', '100%');

  const simulation = d3.forceSimulation(graphData.nodes)
    .force('link', d3.forceLink(graphData.edges).id(d => d.id).distance(50))
    .force('charge', d3.forceManyBody().strength(-100))
    .force('center', d3.forceCenter(width / 2, height / 2));

  // Fast-forward the layout invisibly
  simulation.stop();
  for (let i = 0; i < 300; i++) simulation.tick();

  // Pin all nodes in place
  graphData.nodes.forEach(d => {
    d.fx = d.x;
    d.fy = d.y;
  });

  const link = svg.append('g')
    .selectAll('line')
    .data(graphData.edges)
    .enter()
    .append('line')
    .attr('stroke', 'rgba(255,255,255,0.1)')
    .attr('stroke-width', 1);

  const node = svg.append('g')
    .selectAll('circle')
    .data(graphData.nodes)
    .enter()
    .append('circle')
    .attr('r', 5)
    .attr('fill', d => {
       if(d.riskLevel === 'critical') return 'var(--color-critical)';
       if(d.riskLevel === 'high') return 'var(--color-high)';
       if(d.riskLevel === 'medium') return 'var(--color-medium)';
       return 'var(--color-safe)';
    });

  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    node
      .attr('cx', d => Math.max(5, Math.min(width - 5, d.x)))
      .attr('cy', d => Math.max(5, Math.min(height - 5, d.y)));
  });

  // Trigger initial render
  simulation.alpha(0.1).restart();
}

/**
 * Animate dashboard elements
 */
function animateDashboardElements() {
  const cards = document.querySelectorAll('.card, .kpi-card, .threat-item, .timeline-event');
  cards.forEach((card, index) => {
    setTimeout(() => {
      if (Animations && Animations.fadeIn) {
         Animations.fadeIn(card, 500);
      }
    }, index * 100);
  });
}

/**
 * Auto-refresh dashboard data
 */
setInterval(() => {
  loadDashboard();
}, 30000); // Refresh every 30 seconds
