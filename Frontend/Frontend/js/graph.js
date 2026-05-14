/* ================================================================
   GRAPH PAGE LOGIC - D3.js VISUALIZATION
   ================================================================ */

let graphState = {
  nodes: [],
  links: [],
  simulation: null,
  svg: null,
  selectedNode: null,
  zoom: null
};

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  await initializeGraph();
});

/**
 * Initialize the D3.js graph
 */
async function initializeGraph() {
  try {
    // Load graph data
    const graphData = await API.getGraph();
    graphState.nodes = graphData.nodes || [];
    graphState.links = graphData.edges || [];

    // Create SVG
    const container = document.getElementById('graph-svg');
    if (!container) return;

    const width = container.parentElement.clientWidth;
    const height = container.parentElement.clientHeight;

    // Create D3 elements
    createGraphVisualization(width, height);

    // Setup controls
    setupGraphControls();

    // Update analytics
    updateGraphAnalytics();
  } catch (error) {
    console.error('Error initializing graph:', error);
    showToast('Error loading graph data', 'error');
  }
}

/**
 * Create D3 visualization
 */
function createGraphVisualization(width, height) {
  const svg = d3.select('#graph-svg')
    .attr('width', width)
    .attr('height', height);

  graphState.svg = svg;

  // Create container group
  const g = svg.append('g');

  // Add zoom behavior
  const zoom = d3.zoom()
    .on('zoom', (event) => {
      g.attr('transform', event.transform);
    });

  graphState.zoom = zoom;
  svg.call(zoom);

  // Create force simulation
  const simulation = d3.forceSimulation(graphState.nodes)
    .force('link', d3.forceLink(graphState.links)
      .id(d => d.id)
      .distance(100)
      .strength(0.5))
    .force('charge', d3.forceManyBody()
      .strength(-300)
      .distanceMax(500))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collide', d3.forceCollide(30));

  // Fast-forward the layout invisibly
  simulation.stop();
  for (let i = 0; i < 300; i++) {
    simulation.tick();
  }

  // Pin all nodes in place so they never bounce around
  graphState.nodes.forEach(d => {
    d.fx = d.x;
    d.fy = d.y;
  });

  graphState.simulation = simulation;

  // Create links
  const link = g.selectAll('line')
    .data(graphState.links)
    .enter()
    .append('line')
    .attr('class', d => `link ${d.riskLevel}`)
    .attr('stroke-width', d => d.riskLevel === 'critical' ? 2 : 1);

  // Create nodes
  const node = g.selectAll('circle')
    .data(graphState.nodes)
    .enter()
    .append('circle')
    .attr('class', d => `node ${d.riskLevel}`)
    .attr('r', d => {
      if (d.riskLevel === 'critical') return 25;
      if (d.riskLevel === 'high') return 20;
      return 15;
    })
    .on('click', (event, d) => selectNode(d))
    .on('mouseover', (event, d) => {
      d3.select(event.currentTarget).style('cursor', 'pointer');
    })
    .call(drag(simulation));

  // Add labels
  const labels = g.selectAll('text')
    .data(graphState.nodes)
    .enter()
    .append('text')
    .attr('class', 'node-label')
    .attr('text-anchor', 'middle')
    .attr('dy', '.3em')
    .text(d => d.name.substring(0, 8))
    .style('font-size', '10px')
    .style('fill', '#111') /* Dark text for the glowing nodes */
    .style('pointer-events', 'none');

  // Update positions on simulation tick
  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);

    node
      .attr('cx', d => d.x)
      .attr('cy', d => d.y);

    labels
      .attr('x', d => d.x)
      .attr('y', d => d.y);
  });

  // Trigger initial render
  simulation.alpha(0.1).restart();

  // Moving particles along trust paths
  function spawnParticle() {
    if (!graphState.links.length || !document.getElementById('graph-svg')) return;
    const linkData = graphState.links[Math.floor(Math.random() * graphState.links.length)];
    if (!linkData.source.x || !linkData.target.x) return;
    
    let particleColor = '#00E5FF';
    if (linkData.riskLevel === 'critical' || linkData.riskLevel === 'high') {
       particleColor = '#FF4444';
    }

    const particle = g.append('circle')
      .attr('class', 'particle')
      .attr('r', 2.5)
      .attr('fill', particleColor)
      .attr('cx', linkData.source.x)
      .attr('cy', linkData.source.y)
      .style('filter', `drop-shadow(0 0 4px ${particleColor})`)
      .style('pointer-events', 'none');

    particle.transition()
      .duration(1500 + Math.random() * 1500)
      .attr('cx', linkData.target.x)
      .attr('cy', linkData.target.y)
      .on('end', () => particle.remove());
  }

  setInterval(spawnParticle, 200);
}

/**
 * Drag behavior for nodes
 */
function drag(simulation) {
  function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
  }

  function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
  }

  function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
  }

  return d3.drag()
    .on('start', dragstarted)
    .on('drag', dragged)
    .on('end', dragended);
}

/**
 * Select a node and show details
 */
function selectNode(node) {
  graphState.selectedNode = node;

  // Update selected node styling
  d3.selectAll('.node').classed('selected', d => d.id === node.id);

  // Show intelligence panel
  const panel = document.getElementById('intelligence-panel');
  if (panel) {
    panel.classList.add('active');
    updateIntelligencePanel(node);
  }
}

/**
 * Update intelligence panel with node details
 */
function updateIntelligencePanel(node) {
  const content = document.getElementById('panel-content');
  if (!content) return;

  const html = `
    <div class="node-detail-item">
      <div class="detail-label">Integration Name</div>
      <div class="detail-value">${node.name}</div>
    </div>

    <div class="node-detail-item">
      <div class="detail-label">Risk Score</div>
      <div class="detail-value">
        ${createRiskBadge(node.riskLevel, node.riskLevel.toUpperCase()).outerHTML}
      </div>
    </div>

    <div class="node-detail-item">
      <div class="detail-label">OAuth Permissions</div>
      <div class="permissions-list">
        ${node.scopes.map(s => `<div class="permission-item">${s}</div>`).join('')}
      </div>
    </div>

    <div class="node-detail-item">
      <div class="detail-label">Blast Radius</div>
      <div class="detail-value">${node.blastRadius}%</div>
    </div>

    <div class="node-detail-item">
      <div class="detail-label">Connected Systems</div>
      <div class="detail-value">${node.connectedSystems}</div>
    </div>

    <div class="node-detail-item">
      <div class="detail-label">Active Tokens</div>
      <div class="detail-value">${node.tokenCount}</div>
    </div>

    <div class="node-detail-item">
      <div class="detail-label">Last Used</div>
      <div class="detail-value">${formatTime(node.lastUsed)}</div>
    </div>

    <div class="node-actions">
      <button class="btn btn-primary" onclick="performAction('revoke', '${node.id}')">Revoke Token</button>
      <button class="btn btn-danger" onclick="performAction('quarantine', '${node.id}')">Quarantine</button>
    </div>
  `;

  content.innerHTML = html;
}

/**
 * Setup graph controls
 */
function setupGraphControls() {
  // Search functionality
  const searchInput = document.getElementById('graph-search');
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      const query = e.target.value.toLowerCase();
      d3.selectAll('.node').style('opacity', d => {
        return !query || d.name.toLowerCase().includes(query) ? 1 : 0.3;
      });
    }, 300));
  }

  // Filter buttons
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');
      filterNodes(filter);
    });
  });

  // Reset zoom
  document.getElementById('reset-zoom')?.addEventListener('click', () => {
    const svg = d3.select('#graph-svg');
    svg.transition()
      .duration(750)
      .call(graphState.zoom.transform, d3.zoomIdentity
        .translate(svg.attr('width') / 2, svg.attr('height') / 2)
        .scale(1));
  });

  // Pause simulation
  document.getElementById('pause-simulation')?.addEventListener('click', (e) => {
    if (graphState.simulation.alpha() > 0) {
      graphState.simulation.stop();
      e.target.textContent = 'Resume Forces';
    } else {
      graphState.simulation.restart();
      e.target.textContent = 'Pause Forces';
    }
  });

  // Zoom controls
  document.getElementById('zoom-in')?.addEventListener('click', () => {
    d3.select('#graph-svg').transition().call(graphState.zoom.scaleBy, 1.3);
  });

  document.getElementById('zoom-out')?.addEventListener('click', () => {
    d3.select('#graph-svg').transition().call(graphState.zoom.scaleBy, 0.7);
  });

  // Close panel
  document.getElementById('close-panel')?.addEventListener('click', () => {
    document.getElementById('intelligence-panel')?.classList.remove('active');
  });
}

/**
 * Filter nodes by risk level
 */
function filterNodes(filter) {
  d3.selectAll('.node').style('opacity', d => {
    if (filter === 'all') return 1;
    return d.riskLevel === filter ? 1 : 0.2;
  });
}

/**
 * Update analytics bar
 */
function updateGraphAnalytics() {
  document.getElementById('node-count').textContent = graphState.nodes.length;
  document.getElementById('edge-count').textContent = graphState.links.length;

  const criticalCount = graphState.nodes.filter(n => n.riskLevel === 'critical').length;
  document.getElementById('critical-count').textContent = criticalCount;

  const quarantineCount = 0; // Would be loaded from data
  document.getElementById('quarantine-count').textContent = quarantineCount;
}

/**
 * Perform action on node
 */
async function performAction(action, nodeId) {
  try {
    let result;
    if (action === 'revoke') {
      result = await API.revokeToken(nodeId);
      showToast(`Token revoked for ${nodeId}`, 'success');
    } else if (action === 'quarantine') {
      result = await API.quarantineSystem(nodeId);
      showToast(`${nodeId} quarantined`, 'success');
    }

    // Update node styling
    const node = graphState.nodes.find(n => n.id === nodeId);
    if (node) {
      node.riskLevel = 'quarantined';
      d3.selectAll('.node').classed('quarantined', d => d.id === nodeId);
    }
  } catch (error) {
    console.error('Action failed:', error);
    showToast('Action failed', 'error');
  }
}
