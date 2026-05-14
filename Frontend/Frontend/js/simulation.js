/* ================================================================
   BREACH SIMULATION PAGE LOGIC
   ================================================================ */

let simulationState = {
  isRunning: false,
  isPaused: false,
  timeElapsed: 0,
  currentStep: 0,
  timeline: [],
  simulationData: null,
  canvas: null,
  ctx: null,
  animationId: null,
  nodes: [],
  waves: [] // store attack waves
};

document.addEventListener('DOMContentLoaded', async () => {
  initializePage();
  await initializeSimulation();
});

/**
 * Initialize simulation
 */
async function initializeSimulation() {
  try {
    // Get simulation data
    const data = await API.getSimulation();
    simulationState.simulationData = data;
    simulationState.timeline = data.timeline;

    // Initialize canvas
    const canvas = document.getElementById('simulation-canvas');
    if (canvas) {
      simulationState.canvas = canvas;
      simulationState.ctx = canvas.getContext('2d');

      // Set canvas size
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;

      // Initialize mock nodes
      initializeSimulationNodes();
      
      // Draw initial state
      drawSimulation();
    }

    // Setup controls
    setupSimulationControls();

    // Populate timeline UI
    populateTimelineUI();
  } catch (error) {
    console.error('Error initializing simulation:', error);
    showToast('Error loading simulation data', 'error');
  }
}

/**
 * Initialize canvas nodes
 */
function initializeSimulationNodes() {
  const width = simulationState.canvas.width;
  const height = simulationState.canvas.height;

  // Create nodes in a grid pattern
  const nodeIds = ['GitHub', 'AWS', 'Slack', 'MongoDB', 'ChatGPT', 'Google'];
  const cols = 3;
  const rows = 2;

  simulationState.nodes = nodeIds.map((name, index) => ({
    id: name,
    x: (index % cols) * (width / cols) + width / (cols * 2),
    y: Math.floor(index / cols) * (height / rows) + height / (rows * 2),
    radius: 25, // Match network graph size
    status: 'safe', // safe, threat, compromised, contained
    color: '#00DD66' // var(--color-safe)
  }));
}

/**
 * Setup simulation controls
 */
function setupSimulationControls() {
  // Start button
  document.getElementById('start-simulation')?.addEventListener('click', startSimulation);

  // Pause button
  document.getElementById('pause-simulation')?.addEventListener('click', pauseSimulation);

  // Reset button
  document.getElementById('reset-simulation')?.addEventListener('click', resetSimulation);

  // Speed slider
  const speedSlider = document.getElementById('speed-slider');
  if (speedSlider) {
    speedSlider.addEventListener('input', (e) => {
      const speedLabel = document.querySelector('[data-speed-value]');
      const speedValue = parseFloat(e.target.value);
      if (speedLabel) {
        speedLabel.textContent = `${speedValue}x`;
      }
    });
  }

  // Auto-containment toggle
  document.getElementById('auto-contain-toggle')?.addEventListener('change', (e) => {
    // Toggle affects which actions are shown
  });
}

/**
 * Start simulation
 */
function startSimulation() {
  if (simulationState.isRunning) return;

  simulationState.isRunning = true;
  simulationState.isPaused = false;
  simulationState.currentStep = 0;
  simulationState.timeElapsed = 0;

  // Update button state
  document.getElementById('start-simulation').disabled = true;
  document.getElementById('pause-simulation').disabled = false;

  // Start animation loop
  runSimulationStep();
}

/**
 * Pause simulation
 */
function pauseSimulation() {
  simulationState.isPaused = !simulationState.isPaused;

  const btn = document.getElementById('pause-simulation');
  if (btn) {
    btn.textContent = simulationState.isPaused ? 'Resume' : 'Pause';
  }

  if (!simulationState.isPaused) {
    runSimulationStep();
  }
}

/**
 * Reset simulation
 */
function resetSimulation() {
  simulationState.isRunning = false;
  simulationState.isPaused = false;
  simulationState.currentStep = 0;
  simulationState.timeElapsed = 0;

  if (simulationState.animationId) {
    cancelAnimationFrame(simulationState.animationId);
  }

  // Reset button states
  document.getElementById('start-simulation').disabled = false;
  document.getElementById('pause-simulation').disabled = true;

  // Clear canvas
  clearCanvas();

  // Reset node states
  initializeSimulationNodes();
  simulationState.waves = [];

  // Hide results
  document.getElementById('results-section').style.display = 'none';

  // Clear timeline markers
  document.querySelectorAll('.timeline-event').forEach(event => {
    event.classList.remove('active', 'completed', 'failed');
  });

  // Redraw initial state
  drawSimulation();
}

/**
 * Run simulation step
 */
function runSimulationStep() {
  if (!simulationState.isRunning || simulationState.isPaused) {
    return;
  }

  // Get speed multiplier
  const speedSlider = document.getElementById('speed-slider');
  const speed = speedSlider ? parseFloat(speedSlider.value) : 1;
  const deltaTime = (16 * speed); // ~60fps base, scaled by speed

  simulationState.timeElapsed += deltaTime;

  // Process timeline events
  if (simulationState.currentStep < simulationState.timeline.length) {
    const event = simulationState.timeline[simulationState.currentStep];

    if (simulationState.timeElapsed >= event.time) {
      processTimelineEvent(event);
      simulationState.currentStep++;

      // Update timeline UI
      updateTimelineUI(event);
    }
  } else if (simulationState.isRunning) {
    // Simulation complete
    completeSimulation();
    return;
  }

  // Update waves
  simulationState.waves.forEach(wave => {
    wave.radius += 2 * speed;
    wave.opacity -= 0.02 * speed;
  });
  simulationState.waves = simulationState.waves.filter(w => w.opacity > 0);

  // Draw current state
  drawSimulation();

  // Continue animation loop
  simulationState.animationId = requestAnimationFrame(runSimulationStep);
}

/**
 * Process a timeline event
 */
function processTimelineEvent(event) {
  if (event.status === 'threat') {
    // Compromise affected nodes
    event.affected.forEach(nodeId => {
      const node = simulationState.nodes.find(n => n.id === nodeId);
      if (node && node.status !== 'compromised') {
        node.status = 'compromised';
        node.color = '#FF4444';
        
        // Spawn attack wave
        simulationState.waves.push({
          x: node.x,
          y: node.y,
          radius: node.radius,
          opacity: 1.0,
          color: '#FF4444'
        });
      }
    });
  } else if (event.status === 'containment') {
    // Contain affected nodes
    event.affected.forEach(nodeId => {
      const node = simulationState.nodes.find(n => n.id === nodeId);
      if (node && node.status === 'compromised') {
        node.status = 'contained';
        node.color = '#999999';
      }
    });
  }
}

/**
 * Update timeline UI with event
 */
function updateTimelineUI(event) {
  const timelineEvents = document.querySelectorAll('.timeline-event');
  if (simulationState.currentStep < timelineEvents.length) {
    const eventEl = timelineEvents[simulationState.currentStep];
    eventEl.classList.add('active');

    // Update analytics
    updateSimulationAnalytics();
  }
}

/**
 * Update simulation analytics
 */
function updateSimulationAnalytics() {
  const compromisedCount = simulationState.nodes.filter(n => n.status === 'compromised' || n.status === 'contained').length;
  const containedCount = simulationState.nodes.filter(n => n.status === 'contained').length;

  const elapsedSeconds = Math.floor(simulationState.timeElapsed / 1000);

  // Update display
  const analyticsPanel = document.querySelector('.analytics-panel');
  if (analyticsPanel) {
    analyticsPanel.innerHTML = `
      <div class="analytics-stat">
        <div class="stat-label">Time Elapsed</div>
        <div class="stat-value">${elapsedSeconds}s</div>
      </div>
      <div class="analytics-stat">
        <div class="stat-label">Systems Compromised</div>
        <div class="stat-value">${compromisedCount}</div>
      </div>
      <div class="analytics-stat">
        <div class="stat-label">Systems Contained</div>
        <div class="stat-value">${containedCount}</div>
      </div>
      <div class="analytics-stat">
        <div class="stat-label">Blast Radius</div>
        <div class="stat-value">${Math.round((compromisedCount / simulationState.nodes.length) * 100)}%</div>
      </div>
    `;
  }
}

/**
 * Draw simulation on canvas
 */
function drawSimulation() {
  const ctx = simulationState.ctx;
  const width = simulationState.canvas.width;
  const height = simulationState.canvas.height;

  // Clear canvas with dark background
  ctx.fillStyle = '#0F1419';
  ctx.fillRect(0, 0, width, height);

  // Draw grid background (optional)
  drawGrid(ctx, width, height);

  // Draw waves
  simulationState.waves.forEach(wave => {
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 68, 68, ${wave.opacity})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Draw nodes
  simulationState.nodes.forEach(node => {
    drawNode(ctx, node);
  });

  // Draw connections (simplified)
  drawConnections(ctx);
}

/**
 * Draw grid background
 */
function drawGrid(ctx, width, height) {
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.1)';
  ctx.lineWidth = 1;

  const gridSize = 50;
  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

/**
 * Draw node on canvas
 */
function drawNode(ctx, node) {
  // Save context for shadows
  ctx.save();
  
  // Set glow effect (simulating the CSS drop-shadow in graph.css)
  ctx.shadowColor = node.color;
  ctx.shadowBlur = node.status === 'compromised' ? 20 : 10;
  
  // Draw circle
  ctx.fillStyle = node.color;
  ctx.beginPath();
  ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
  ctx.fill();

  // Reset shadow for stroke
  ctx.shadowBlur = 0;

  // Draw border (thin transparent stroke like in graph.css)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 2;
  
  if (node.status === 'contained') {
    ctx.setLineDash([4, 2]); // Dashed for quarantined/contained
    ctx.lineWidth = 3;
    ctx.strokeStyle = node.color;
  }
  
  ctx.beginPath();
  ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
  ctx.stroke();
  
  ctx.setLineDash([]); // Reset line dash

  // Draw label (small dark text like in graph.js)
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Truncate text to fit inside the node
  const label = node.id.length > 8 ? node.id.substring(0, 8) : node.id;
  ctx.fillText(label, node.x, node.y);
  
  ctx.restore();
}

/**
 * Draw connections between nodes
 */
function drawConnections(ctx) {
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.2)';
  ctx.lineWidth = 1;

  // Draw simple connections
  for (let i = 0; i < simulationState.nodes.length - 1; i++) {
    const node1 = simulationState.nodes[i];
    const node2 = simulationState.nodes[i + 1];

    ctx.beginPath();
    ctx.moveTo(node1.x, node1.y);
    ctx.lineTo(node2.x, node2.y);
    ctx.stroke();
  }
}

/**
 * Clear canvas
 */
function clearCanvas() {
  if (simulationState.ctx) {
    simulationState.ctx.fillStyle = '#0F1419';
    simulationState.ctx.fillRect(0, 0, simulationState.canvas.width, simulationState.canvas.height);
  }
}

/**
 * Populate timeline UI
 */
function populateTimelineUI() {
  const timeline = document.querySelector('.timeline');
  if (!timeline) return;

  timeline.innerHTML = '';

  simulationState.timeline.forEach((event, index) => {
    const eventEl = document.createElement('div');
    eventEl.className = `timeline-event ${event.status}`;
    eventEl.innerHTML = `
      <div class="timeline-marker"></div>
      <div class="timeline-details">
        <div class="timeline-title">${event.event}</div>
        <div class="timeline-description">${event.description}</div>
        <div class="timeline-time">${(event.time / 1000).toFixed(1)}s</div>
      </div>
    `;
    timeline.appendChild(eventEl);
  });
}

/**
 * Complete simulation
 */
function completeSimulation() {
  simulationState.isRunning = false;

  // Show results section
  const resultsSection = document.getElementById('results-section');
  if (resultsSection) {
    resultsSection.style.display = 'block';

    // Populate results
    const stats = simulationState.simulationData.statistics;
    resultsSection.innerHTML = `
      <div class="results-header">
        <h3>Simulation Complete</h3>
      </div>
      <div class="results-grid">
        <div class="result-card">
          <div class="result-label">Total Duration</div>
          <div class="result-value">${(stats.totalDuration / 1000).toFixed(1)}s</div>
        </div>
        <div class="result-card">
          <div class="result-label">Systems Compromised</div>
          <div class="result-value">${stats.systemsCompromised}</div>
        </div>
        <div class="result-card">
          <div class="result-label">Containment Time</div>
          <div class="result-value">${(stats.containmentTime / 1000).toFixed(1)}s</div>
        </div>
        <div class="result-card">
          <div class="result-label">Max Blast Radius</div>
          <div class="result-value">${stats.maxBlastRadius}%</div>
        </div>
      </div>
      <div class="results-recommendations">
        <h4>Recommended Actions</h4>
        <ul>
          ${stats.recommendedActions.map(action => `<li>${action}</li>`).join('')}
        </ul>
      </div>
    `;

    // Update button state
    document.getElementById('start-simulation').disabled = false;
    document.getElementById('pause-simulation').disabled = true;
  }
}
